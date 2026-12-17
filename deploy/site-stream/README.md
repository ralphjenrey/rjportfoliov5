# Website streaming service

The public root lists the websites configured by the operator, and `/?site=website` preselects one. The viewer manager serves the landing page, status API, session API and authenticated WebSocket. All sites share five browser slots. Each session starts a fresh Chromium profile.

Copy [sites.example.json](sites.example.json) and point `STREAM_TARGETS` at the copy. Set each site's `id`, `title`, and public HTTPS `url`. Add `allowHosts` for exact HTTPS hostnames used by its assets or APIs. Use the final hostname in `url` if the site redirects to another origin. The viewer accepts site IDs from the configured catalogue. The egress relay accepts only HTTPS tunnels to configured hosts, rejects non-public IPv4 destinations and dials the validated IP. Websites can receive regular interactions from the remote browser, so add sites and accounts intended for this use.

The warehouse is an optional preset with its own private Laravel app and read-only account. Set `WAREHOUSE_STREAM_URL=https://flytning.kadenlabs.com/?site=warehouse` in the portfolio build environment after that HTTPS origin serves this viewer.

## Prepare the Linux VPS

Place this directory at `/opt/site-stream`, or adjust the supplied systemd unit. Use Docker Engine with support for multiple networks on `docker run` for public site relays. The optional warehouse integration uses the demo copy of `mww-systems-demo` with the warehouse stream middleware and `WarehouseStreamSeeder`.

Build the worker image and browser viewer.

```sh
cd /opt/site-stream
docker build -t site-stream-browser:local browser
npm --prefix web ci
npm --prefix web run build
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
for slot in 1 2 3 4 5; do
  docker network inspect "site-stream-$slot" >/dev/null 2>&1 ||
    docker network create --internal "site-stream-$slot"
done
docker network inspect site-stream-egress >/dev/null 2>&1 ||
  docker network create site-stream-egress
```

Use the [Playwright Chromium seccomp profile](https://github.com/microsoft/playwright/blob/v1.57.0/utils/docker/seccomp_profile.json) at `/etc/site-stream/seccomp.json`. On runc 1.3.3, add `openat2` to the browser profile’s syscall allowlist for [runc startup with a custom profile](https://github.com/opencontainers/runc/issues/5007). For a worker running without `CAP_SYS_ADMIN`, deny `clone3` with `SCMP_ACT_ERRNO` and `errnoRet: 38` so the thread library can fall back to `clone`. These two rules match [Docker 29.1.3’s default profile](https://github.com/moby/moby/blob/docker-v29.1.3/vendor/github.com/moby/profiles/seccomp/default.json). Allow `chroot` in this browser profile so Chromium can complete its own namespace sandbox. Keep all container capabilities dropped and Chromium sandboxing enabled. The Linux host manager needs to reach each internal Docker bridge address. Each browser slot can reach the Laravel container on its own bridge. The browsers have fresh container storage, and the VNC ports have no Docker host bindings.

## Run the optional private Laravel app

Retain the existing demo-only application keys in the app’s `.env.demo`. For a fresh demo instance, `php .docker/demo/generate-keys.php` emits the values for that file. Set `DB_CONNECTION=mongodb`, `DB_URI=mongodb://mongo:27017`, `DB_DATABASE=mww_demo`, `DB2_DATABASE=mww_demo` and `REDIS_HOST=redis` for the isolated stack. Add `WAREHOUSE_STREAM_USER` as a dedicated demo email and `WAREHOUSE_STREAM_PASSWORD` as a generated password of at least 20 characters. Keep those values in the protected app environment file. Use the same two entries in `/etc/site-stream/browser.env`, readable by the service account. Keep the demo databases and secrets separate from staff systems.

From the Laravel directory, use the private Compose override to remove the public app port and disable the legacy demo sign-in.

```sh
docker compose -p site-stream-app --profile build-base -f compose.demo.yaml \
  -f /opt/site-stream/compose.private.yaml up -d --build app
docker compose -p site-stream-app --profile build-base -f compose.demo.yaml \
  -f /opt/site-stream/compose.private.yaml exec -T app php artisan db:seed --class=IamSeeder --force
docker compose -p site-stream-app --profile build-base -f compose.demo.yaml \
  -f /opt/site-stream/compose.private.yaml exec -T app php artisan db:seed --class=WarehouseStreamSeeder --force
```

## Serve the public root

Set the values below in `/etc/site-stream/manager.env`. Install the systemd unit for a `site-stream` service account with permission to issue Docker commands. The manager runs on the host. Browser containers do not receive access to the Docker socket.

```dotenv
STREAM_ORIGIN=https://flytning.kadenlabs.com
STREAM_TARGETS=/etc/site-stream/sites.json
STREAM_BROWSER_ENV=/etc/site-stream/browser.env
STREAM_SECCOMP=/etc/site-stream/seccomp.json
```

`STREAM_BROWSER_ENV` supplies credentials only to warehouse workers. Leave it unset when the catalogue contains only public HTTPS sites. When Nginx Proxy Manager runs in Docker, set `STREAM_HOST` to its private bridge gateway and allow port `3095` from the proxy container. Forward HTTP port `3095`, enable Websockets Support and keep HTTPS on the public proxy host.

Start the unit. Replace the demo domain’s existing app upstream and asset locations with the supplied Nginx locations, preserving TLS. If a trusted CDN sits in front, configure Nginx to derive `$remote_addr` only from that proxy’s trusted address ranges and purge cached app assets after cutover. Remove the old public demo app container or its public port so the preview and its assets are only reachable privately.

## Verify before enabling the portfolio button

- Open six isolated browser profiles and join concurrently. Check five connected viewers, no stream for the sixth, and an unchanged count from visits to the landing page alone.
- Search from two sessions at once. Confirm separate input and browser state. Verify mutations, downloads, right click, browser shortcuts and clipboard transfer are unavailable.
- Leave, reload and drop a connection. Confirm that the live count updates and a briefly disconnected session holds its slot. Stop one browser during startup and verify that the slot reopens only after cleanup.
- Try joining without a valid cookie or from a different origin. Check that direct public warehouse requests fail and visitor DevTools show only the viewer’s files and stream traffic.
- Restart the manager with five sessions active. Confirm reconciliation finishes before it admits replacement sessions.
- Record the VPS’s peak CPU, RAM, bandwidth and input responsiveness with five real Chromium streams before setting `WAREHOUSE_STREAM_URL` and rebuilding the portfolio.
