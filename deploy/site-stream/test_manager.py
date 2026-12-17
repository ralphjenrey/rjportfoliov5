import asyncio
import json
import struct
import tempfile
import unittest
from contextlib import suppress
from pathlib import Path
from unittest.mock import patch

from aiohttp import WSServerHandshakeError
from aiohttp.test_utils import TestClient, TestServer

import manager
from rfb import ClientMessages, VERSION
from targets import WAREHOUSE, load_targets

ORIGIN = "https://demo.example"


class SessionTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.containers = {}
        self.container_arguments = {}
        self.state = tempfile.TemporaryDirectory()
        self.addCleanup(self.state.cleanup)

        async def fake_docker(command, *args):
            if command == "ps":
                name = args[-1].removeprefix("name=^/").removesuffix("$")
                return name if name in self.containers else ""
            if command == "run":
                name = args[args.index("--name") + 1]
                assert name not in self.containers
                self.container_arguments[name] = args
                self.containers[name] = args[args.index("--label") + 1].split("=")[1] if "--label" in args else None
            elif command == "inspect":
                return self.containers[args[-1]] + " 127.0.0.1"
            elif command == "rm":
                del self.containers[args[-1]]
            else:
                raise AssertionError(command)
            return ""

        async def fake_vnc(reader, writer):
            writer.write(VERSION + b"\x01\x01" + b"\x00" * 4 + b"mock desktop")
            with suppress(ConnectionError):
                await writer.drain()
                while await reader.read(8192):
                    pass
            writer.close()
            with suppress(ConnectionError):
                await writer.wait_closed()

        vnc = await asyncio.start_server(fake_vnc, "127.0.0.1", 0)
        self.addAsyncCleanup(vnc.wait_closed)
        self.addCleanup(vnc.close)
        dial = asyncio.open_connection

        async def connect(host, port):
            return await dial(host, vnc.sockets[0].getsockname()[1])

        docker = patch.object(manager, "docker", fake_docker)
        socket = patch.object(manager.asyncio, "open_connection", connect)
        docker.start()
        socket.start()
        self.addCleanup(docker.stop)
        self.addCleanup(socket.stop)
        targets = {"warehouse": WAREHOUSE, "public": {"id": "public", "title": "Public site", "mode": "https",
                   "url": "https://example.com/", "hosts": ["example.com"]}}
        app = manager.make_app(Path(self.state.name), ORIGIN, "browser.env", "seccomp.json", targets)
        self.client = TestClient(TestServer(app))
        await self.client.start_server()
        self.addAsyncCleanup(self.client.close)

    async def status(self):
        async with self.client.get("/api/demo/status") as response:
            self.assertEqual(response.headers["Cache-Control"], "no-store")
            return await response.json()

    async def until(self, condition):
        async with asyncio.timeout(4):
            while not condition(await self.status()):
                await asyncio.sleep(0.05)

    async def join(self):
        return await self.client.post("/api/demo/sessions", headers={"Origin": ORIGIN})

    async def test_selects_configured_site_and_cleans_up_egress(self):
        await self.until(lambda status: status["canJoin"])
        async with self.client.get("/api/demo/sites") as response:
            self.assertEqual(await response.json(), {"sites": [
                {"id": "warehouse", "title": "Harbor Logistics warehouse"},
                {"id": "public", "title": "Public site"},
            ]})
        headers = {"Origin": ORIGIN, "X-Demo-Site": "https://unknown.example"}
        async with self.client.post("/api/demo/sessions", headers=headers) as response:
            self.assertEqual(response.status, 404)
        async with self.client.post("/api/demo/sessions", headers={**headers, "X-Demo-Site": "public"}) as response:
            self.assertEqual(response.status, 201)
            self.assertEqual((await response.json())["site"], "public")
            cookie = response.cookies[manager.COOKIE].value
        await self.until(lambda _: len(self.containers) == 2)
        browser = self.container_arguments["site-stream-slot-1"]
        self.assertNotIn("--env-file", browser)
        self.assertIn('STREAM_ALLOWED_HOSTS=["example.com"]', self.container_arguments["site-stream-slot-1-egress"])
        async with self.client.delete("/api/demo/sessions/current", headers={
            "Origin": ORIGIN, "Cookie": f"{manager.COOKIE}={cookie}",
        }) as response:
            self.assertTrue(response.ok)
        await self.until(lambda _: not self.containers)

    async def test_capacity_disconnect_and_reconnect(self):
        await self.until(lambda status: status["canJoin"])
        results = await asyncio.gather(*(self.join() for _ in range(6)))
        self.assertEqual(sorted(response.status for response in results), [201] * 5 + [503])
        full = next(response for response in results if response.status == 503)
        self.assertEqual(await full.json(), {
            "code": "DEMO_FULL", "activeViewers": 0, "maxViewers": 5, "canJoin": False,
        })
        first = next(response for response in results if response.status == 201)
        cookie = first.cookies[manager.COOKIE]
        self.assertTrue(cookie["secure"] and cookie["httponly"])
        headers = {"Origin": ORIGIN, "Cookie": f"{manager.COOKIE}={cookie.value}"}
        await self.until(lambda _: len(self.containers) == 5)
        await asyncio.sleep(0.15)
        with self.assertRaises(WSServerHandshakeError) as forbidden:
            await self.client.ws_connect("/demo/stream", headers={**headers, "Origin": "https://other.example"})
        self.assertEqual(forbidden.exception.status, 403)
        with self.assertRaises(WSServerHandshakeError) as unauthorized:
            await self.client.ws_connect("/demo/stream", headers={"Origin": ORIGIN})
        self.assertEqual(unauthorized.exception.status, 401)
        stream = await self.client.ws_connect("/demo/stream", headers=headers)
        await stream.receive_bytes()
        update = struct.pack(">BBHHHH", 3, 0, 0, 0, 1366, 768)
        await stream.send_bytes(VERSION + b"\x01\x01" + update)
        others = []
        for response in results:
            if response is first or response.status != 201:
                continue
            other = response.cookies[manager.COOKIE].value
            peer = await self.client.ws_connect("/demo/stream", headers={
                "Origin": ORIGIN, "Cookie": f"{manager.COOKIE}={other}",
            })
            await peer.receive_bytes()
            await peer.send_bytes(VERSION + b"\x01\x01" + update)
            others.append(peer)
        await self.until(lambda status: status["activeViewers"] == 5 and not status["canJoin"])
        await stream.close()
        await self.until(lambda status: status["activeViewers"] == 4 and not status["canJoin"])
        stream = await self.client.ws_connect("/demo/stream", headers=headers)
        await stream.receive_bytes()
        await stream.send_bytes(VERSION + b"\x01\x01" + update)
        await self.until(lambda status: status["activeViewers"] == 5)
        async with self.client.delete("/api/demo/sessions/current", headers=headers) as response:
            self.assertEqual((await response.json())["activeViewers"], 4)
        await self.until(lambda status: status["canJoin"])
        self.assertEqual(len(self.containers), 4)
        await stream.close()
        await asyncio.gather(*(peer.close() for peer in others))


class RfbTests(unittest.TestCase):
    def test_suppresses_shortcuts_clipboard_and_right_click(self):
        messages = ClientMessages()
        self.assertEqual(messages.receive(VERSION[:4]), (b"", False))
        self.assertEqual(messages.receive(VERSION[4:] + b"\x01\x01"), (VERSION + b"\x01\x01", False))
        key = struct.pack(">BBHI", 4, 1, 0, ord("x"))
        control = struct.pack(">BBHI", 4, 1, 0, 0xffe3)
        clipboard = struct.pack(">B3xI", 6, 3) + b"foo"
        pointer = struct.pack(">BBHH", 5, 4, 1, 1)
        forwarded = key + struct.pack(">BBHH", 5, 0, 1, 1)
        self.assertEqual(messages.receive(control + clipboard + key + pointer), (forwarded, True))

    def test_target_configuration_rejects_ip_and_http(self):
        with tempfile.TemporaryDirectory() as state:
            path = Path(state) / "sites.json"
            for url in ("http://example.com/", "https://127.0.0.1/", "https://user@example.com/"):
                path.write_text(json.dumps([{"id": "test", "title": "Test", "url": url}]))
                with self.assertRaises(ValueError):
                    load_targets(path)


if __name__ == "__main__":
    unittest.main()
