import asyncio
import fcntl
import hashlib
import json
import logging
import os
import secrets
import sqlite3
import time
from collections import defaultdict, deque
from pathlib import Path

from aiohttp import WSMsgType, web

from rfb import ClientMessages
from targets import load_targets

BASE = Path(__file__).resolve().parent
SLOTS = range(1, 6)
COOKIE = "__Host-site_demo"
START_SECONDS = 30
RECONNECT_SECONDS = 15
IDLE_SECONDS = 300
MAX_SECONDS = 1800
IMAGE = "site-stream-browser:local"
LOG = logging.getLogger("site-stream")


def no_cache(payload, *, status=200):
    return web.json_response(payload, status=status, headers={"Cache-Control": "no-store"})


def digest(token):
    return hashlib.sha256(token.encode()).hexdigest()


async def docker(*args):
    process = await asyncio.create_subprocess_exec(
        "docker", *args, stdout=asyncio.subprocess.PIPE, stderr=asyncio.subprocess.PIPE
    )
    try:
        out, error = await asyncio.wait_for(process.communicate(), timeout=12)
    except (TimeoutError, asyncio.CancelledError):
        if process.returncode is None:
            process.kill()
        await process.wait()
        raise
    if process.returncode:
        raise RuntimeError(error.decode().strip())
    return out.decode().strip()


class Sessions:
    def __init__(self, state, origin, browser_env, seccomp, targets):
        self.lock = open(state / "manager.lock", "a")
        fcntl.flock(self.lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        self.db = sqlite3.connect(state / "slots.sqlite3", isolation_level=None)
        self.db.row_factory = sqlite3.Row
        self.db.execute("PRAGMA journal_mode=WAL")
        self.db.execute("""
            CREATE TABLE IF NOT EXISTS slots (
                id INTEGER PRIMARY KEY CHECK (id BETWEEN 1 AND 5),
                token TEXT UNIQUE, phase TEXT NOT NULL DEFAULT 'free',
                started REAL, deadline REAL, idle REAL, site TEXT
            )
        """)
        if "site" not in {column["name"] for column in self.db.execute("PRAGMA table_info(slots)")}:
            self.db.execute("ALTER TABLE slots ADD COLUMN site TEXT")
        self.db.executemany("INSERT OR IGNORE INTO slots (id) VALUES (?)", [(i,) for i in SLOTS])
        self.origin = origin
        self.browser_env = browser_env
        self.seccomp = seccomp
        self.targets = targets
        self.default_site = next(iter(targets))
        self.jobs = {}
        self.streams = {}
        self.locks = {i: asyncio.Lock() for i in SLOTS}
        self.attempts = defaultdict(deque)
        self.global_attempts = deque()

    def status(self):
        counts = dict(self.db.execute("SELECT phase, COUNT(*) FROM slots GROUP BY phase"))
        return {"activeViewers": counts.get("active", 0), "maxViewers": len(SLOTS),
                "canJoin": counts.get("free", 0) > 0}

    def session(self, request):
        token = request.cookies.get(COOKIE, "")
        if len(token) != 43:
            return None
        return self.db.execute(
            "SELECT * FROM slots WHERE token = ? AND phase NOT IN ('free', 'stopping') "
            "AND deadline > ? AND idle > ?", (digest(token), time.time(), time.time())
        ).fetchone()

    def reserve(self, token, site):
        now = time.time()
        self.db.execute("BEGIN IMMEDIATE")
        try:
            slot = self.db.execute("""
                UPDATE slots SET token = ?, phase = 'starting', started = ?, deadline = ?, idle = ?, site = ?
                WHERE id = (SELECT MIN(id) FROM slots WHERE phase = 'free') RETURNING id
            """, (digest(token), now, now + START_SECONDS, now + IDLE_SECONDS, site)).fetchone()
            self.db.execute("COMMIT")
        except Exception:
            self.db.execute("ROLLBACK")
            raise
        return slot["id"] if slot else None

    def name(self, slot):
        return f"site-stream-slot-{slot}"

    def network(self, slot):
        return f"site-stream-{slot}"

    async def container_ip(self, slot, token):
        template = ('{{index .Config.Labels "site.stream.lease"}} '
                    '{{with index .NetworkSettings.Networks "%s"}}{{.IPAddress}}{{end}}' % self.network(slot))
        lease, _, ip = (await docker("inspect", "--format", template, self.name(slot))).partition(" ")
        if lease != token or not ip:
            raise RuntimeError("Slot lease or network address missing")
        return ip

    async def start(self, slot, token, target):
        try:
            async with self.locks[slot]:
                if not self.owns(slot, token, "starting"):
                    return
                credentials = []
                if target["mode"] == "https":
                    await docker("run", "-d", "--name", f"{self.name(slot)}-egress",
                                 "--network", f"name={self.network(slot)},alias=site-egress",
                                 "--network", "name=site-stream-egress,gw-priority=1",
                                 "--memory=96m", "--cpus=.5", "--pids-limit=64",
                                 "--cap-drop=ALL", "--read-only", "--security-opt=no-new-privileges",
                                 "--env", f"STREAM_ALLOWED_HOSTS={json.dumps(target['hosts'])}",
                                 "--entrypoint", "python", IMAGE, "-u", "/opt/site-stream/egress.py")
                elif self.browser_env:
                    credentials = ["--env-file", self.browser_env]
                await docker("run", "-d", "--name", self.name(slot), "--network", self.network(slot),
                             "--label", f"site.stream.lease={token}",
                             "--init", "--restart=no", "--cpus=1.5", "--memory=1g",
                             "--pids-limit=256", "--shm-size=256m", "--cap-drop=ALL",
                             "--security-opt=no-new-privileges", "--security-opt", f"seccomp={self.seccomp}", "--read-only",
                             "--tmpfs", "/tmp:rw,nosuid,nodev,size=256m,mode=1777",
                             "--env", f"STREAM_SITE={json.dumps(target)}", *credentials, IMAGE)
                ip = await self.container_ip(slot, token)
            while self.owns(slot, token, "starting"):
                try:
                    _, writer = await asyncio.wait_for(asyncio.open_connection(ip, 5900), 1)
                    writer.close()
                    await writer.wait_closed()
                except (OSError, TimeoutError):
                    await asyncio.sleep(0.25)
                    continue
                self.db.execute(
                    "UPDATE slots SET phase = 'ready' WHERE id = ? AND phase = 'starting' AND token = ?",
                    (slot, token),
                )
                return
        except (OSError, RuntimeError, TimeoutError) as exc:
            LOG.warning("Slot %s startup failed: %s", slot, exc)
        self.stop(slot)

    def owns(self, slot, token, phase):
        return self.db.execute(
            "SELECT 1 FROM slots WHERE id = ? AND token = ? AND phase = ? AND deadline > ?",
            (slot, token, phase, time.time())
        ).fetchone() is not None

    def stop(self, slot):
        self.db.execute(
            "UPDATE slots SET phase = 'stopping', token = NULL WHERE id = ? AND phase != 'free'", (slot,)
        )
        stream = self.streams.get(slot)
        if stream:
            asyncio.create_task(stream.close(code=1008, message=b"Session ended"))

    async def remove(self, slot):
        async with self.locks[slot]:
            # Treat failed Docker commands as unknown state. Reopen a slot only
            # after a successful daemon query confirms its container is absent.
            for name in (self.name(slot), f"{self.name(slot)}-egress"):
                query = ("ps", "-aq", "--filter", f"name=^/{name}$")
                if await docker(*query):
                    await docker("rm", "-f", name)
                if await docker(*query):
                    return
            self.db.execute(
                "UPDATE slots SET phase = 'free', token = NULL, started = NULL, deadline = NULL, "
                "idle = NULL, site = NULL WHERE id = ? AND phase = 'stopping'", (slot,)
            )

    async def sweep(self):
        while True:
            now = time.time()
            for row in self.db.execute("SELECT * FROM slots WHERE phase != 'free'").fetchall():
                slot = row["id"]
                if row["phase"] != "stopping" and (row["deadline"] <= now or row["idle"] <= now):
                    self.stop(slot)
                if row["phase"] != "stopping" or slot in self.jobs:
                    continue
                self.launch(slot, self.remove(slot))
            for identity, attempts in list(self.attempts.items()):
                if attempts[-1] <= now - 60:
                    del self.attempts[identity]
            await asyncio.sleep(0.5)

    def launch(self, slot, coroutine):
        task = asyncio.create_task(coroutine)
        self.jobs[slot] = task

        def finished(completed):
            self.jobs.pop(slot, None)
            if not completed.cancelled() and completed.exception():
                LOG.warning("Slot %s will retry after error: %s", slot, completed.exception())

        task.add_done_callback(finished)

    def allowed(self, request):
        # The loopback reverse proxy replaces this header with a verified client address.
        identity = request.headers.get("X-Real-IP") or request.remote
        now = time.time()
        while self.global_attempts and self.global_attempts[0] <= now - 60:
            self.global_attempts.popleft()
        if len(self.global_attempts) >= 60:
            return False
        attempts = self.attempts[identity]
        while attempts and attempts[0] <= now - 60:
            attempts.popleft()
        if len(attempts) >= 10:
            return False
        attempts.append(now)
        self.global_attempts.append(now)
        return True

    async def get_status(self, request):
        return no_cache(self.status())

    async def get_sites(self, request):
        return no_cache({"sites": [{"id": site, "title": target["title"]}
                                    for site, target in self.targets.items()]})

    async def join(self, request):
        if request.headers.get("Origin") != self.origin:
            raise web.HTTPForbidden()
        site = request.headers.get("X-Demo-Site", self.default_site)
        if site not in self.targets:
            return no_cache({"code": "UNKNOWN_SITE", **self.status()}, status=404)
        existing = self.session(request)
        if existing:
            if request.headers.get("X-Demo-Resume") == "1" or existing["site"] == site:
                return no_cache({**self.status(), "site": existing["site"]})
            return no_cache({"code": "SESSION_ACTIVE", **self.status()}, status=409)
        if request.headers.get("X-Demo-Resume") == "1":
            return no_cache(self.status(), status=401)
        if not self.allowed(request):
            return no_cache({"code": "RATE_LIMITED", **self.status()}, status=429)
        token = secrets.token_urlsafe(32)
        slot = self.reserve(token, site)
        if slot is None:
            return no_cache({"code": "DEMO_FULL", **self.status()}, status=503)
        self.launch(slot, self.start(slot, digest(token), self.targets[site]))
        response = no_cache({**self.status(), "site": site}, status=201)
        response.set_cookie(COOKIE, token, path="/", secure=True, httponly=True,
                            samesite="Strict", max_age=MAX_SECONDS)
        return response

    async def leave(self, request):
        if request.headers.get("Origin") != self.origin:
            raise web.HTTPForbidden()
        session = self.session(request)
        if session:
            self.stop(session["id"])
        response = no_cache(self.status())
        # Keep the cookie prefix requirements valid even on deletion.
        response.set_cookie(COOKIE, "", path="/", secure=True, httponly=True,
                            samesite="Strict", max_age=0)
        return response

    async def stream(self, request):
        if request.headers.get("Origin") != self.origin:
            raise web.HTTPForbidden()
        session = self.session(request)
        if not session:
            raise web.HTTPUnauthorized()
        slot, token = session["id"], session["token"]
        if session["phase"] == "starting":
            raise web.HTTPServiceUnavailable()
        async with self.locks[slot]:
            current = self.session(request)
            if not current or current["id"] != slot:
                raise web.HTTPUnauthorized()
            previous = self.streams.get(slot)
            if previous:
                await previous.close(code=1000, message=b"Session reconnected")
            try:
                ip = await self.container_ip(slot, token)
                reader, writer = await asyncio.wait_for(asyncio.open_connection(ip, 5900), 2)
            except (OSError, RuntimeError, TimeoutError):
                self.stop(slot)
                raise web.HTTPServiceUnavailable()
            ws = web.WebSocketResponse(heartbeat=5, max_msg_size=8192, compress=False)
            try:
                if not self.session(request):
                    raise web.HTTPUnauthorized()
                await ws.prepare(request)
            except BaseException:
                writer.close()
                raise
            self.streams[slot] = ws
            self.db.execute(
                "UPDATE slots SET phase = 'connecting', deadline = MIN(deadline, ?) WHERE id = ? AND token = ?",
                (time.time() + RECONNECT_SECONDS, slot, token),
            )
        try:
            await self.bridge(ws, reader, writer, slot, token, session["started"])
        finally:
            writer.close()
            if self.streams.get(slot) is ws:
                self.streams.pop(slot, None)
                self.db.execute(
                    "UPDATE slots SET phase = 'disconnected', deadline = CASE WHEN phase = 'active' "
                    "THEN MIN(started + ?, ?) ELSE deadline END "
                    "WHERE id = ? AND token = ?",
                    (MAX_SECONDS, time.time() + RECONNECT_SECONDS, slot, token),
                )
        return ws

    async def bridge(self, ws, reader, writer, slot, token, started):
        client = ClientMessages()

        async def desktop():
            while data := await reader.read(65536):
                await ws.send_bytes(data)

        async def input_events():
            active = False
            async for message in ws:
                if message.type != WSMsgType.BINARY:
                    break
                data, changed = client.receive(message.data)
                if data:
                    writer.write(data)
                    await writer.drain()
                if client.ready and not active:
                    self.db.execute(
                        "UPDATE slots SET phase = 'active', deadline = ? WHERE id = ? AND token = ?",
                        (started + MAX_SECONDS, slot, token),
                    )
                    active = True
                if changed:
                    self.db.execute("UPDATE slots SET idle = ? WHERE id = ? AND token = ?",
                                    (time.time() + IDLE_SECONDS, slot, token))

        tasks = [asyncio.create_task(desktop()), asyncio.create_task(input_events())]
        try:
            await asyncio.wait(tasks, return_when=asyncio.FIRST_COMPLETED)
        finally:
            for task in tasks:
                task.cancel()
            await asyncio.gather(*tasks, return_exceptions=True)
            await ws.close()


SESSION_STORE = web.AppKey("sessions", Sessions)


async def manage(app):
    sessions = app[SESSION_STORE]
    sessions.db.execute("UPDATE slots SET phase = 'stopping', token = NULL")
    sweep = asyncio.create_task(sessions.sweep())
    yield
    sweep.cancel()
    await asyncio.gather(sweep, return_exceptions=True)
    jobs = list(sessions.jobs.values())
    for job in jobs:
        job.cancel()
    await asyncio.gather(*jobs, return_exceptions=True)
    sessions.db.close()
    sessions.lock.close()


def make_app(state, origin, browser_env, seccomp, targets=None):
    sessions = Sessions(state, origin, browser_env, seccomp, targets or load_targets(None))
    app = web.Application(client_max_size=4096)
    app[SESSION_STORE] = sessions
    app.cleanup_ctx.append(manage)

    async def home(request):
        socket_origin = origin.replace("https://", "wss://", 1)
        return web.FileResponse(BASE / "web" / "index.html", headers={
            "Cache-Control": "no-store",
            "Content-Security-Policy": "default-src 'none'; script-src 'self'; "
            "style-src 'self' 'unsafe-inline'; img-src 'self' data:; "
            f"connect-src 'self' {socket_origin}; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
            "X-Content-Type-Options": "nosniff",
            "Referrer-Policy": "no-referrer",
        })

    app.add_routes([
        web.get("/", home),
        web.get("/api/demo/status", sessions.get_status),
        web.get("/api/demo/sites", sessions.get_sites),
        web.post("/api/demo/sessions", sessions.join),
        web.delete("/api/demo/sessions/current", sessions.leave),
        web.get("/demo/stream", sessions.stream, allow_head=False),
        web.static("/viewer/", BASE / "web" / "assets"),
    ])
    return app


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    state = Path(os.environ.get("STREAM_STATE_DIR", "/var/lib/site-stream"))
    state.mkdir(mode=0o700, parents=True, exist_ok=True)
    origin = os.environ["STREAM_ORIGIN"]
    if not origin.startswith("https://") or "/" in origin.removeprefix("https://"):
        raise ValueError("STREAM_ORIGIN must be the HTTPS origin without a path")
    if not (BASE / "web" / "assets" / "viewer.js").is_file():
        raise RuntimeError("Build the viewer before starting the manager")
    targets = load_targets(os.environ.get("STREAM_TARGETS"))
    web.run_app(make_app(state, origin, os.environ.get("STREAM_BROWSER_ENV"), os.environ["STREAM_SECCOMP"], targets),
                host=os.environ.get("STREAM_HOST", "127.0.0.1"),
                port=int(os.environ.get("STREAM_PORT", 3095)))
