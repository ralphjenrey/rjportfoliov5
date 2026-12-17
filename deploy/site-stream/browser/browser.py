import json
import os
import socket
import subprocess
import time
from urllib.parse import urlsplit

from playwright.sync_api import Error, sync_playwright

site = json.loads(os.environ["STREAM_SITE"])
warehouse = site["mode"] == "warehouse"
url = site["url"]
start = urlsplit(url)
origin = f"{start.scheme}://{start.netloc}"

environment = {name: os.environ[name] for name in ("PATH", "DISPLAY", "HOME", "XAUTHORITY")
               if name in os.environ}
dns_host = start.hostname if warehouse else "site-egress"
proxy = None if warehouse else {"server": "http://site-egress:3128", "bypass": "<-loopback>"}
if proxy:
    for attempt in range(10):
        try:
            with socket.create_connection(("site-egress", 3128), timeout=0.5):
                break
        except OSError:
            time.sleep(0.25)
    else:
        raise RuntimeError("The website egress relay could not start")

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(
        headless=False, chromium_sandbox=True, env=environment, proxy=proxy,
        args=["--kiosk", "--no-first-run", "--disable-notifications", "--disable-features=Translate",
              "--force-webrtc-ip-handling-policy=disable_non_proxied_udp",
              f"--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE {dns_host}",
              "--window-size=1366,768"],
    )
    context = browser.new_context(no_viewport=True, accept_downloads=False, service_workers="block")
    page = context.new_page()
    signing_in = warehouse
    resource_origins = {origin} if warehouse else {f"https://{host}" for host in site["hosts"]}

    def restrict(route):
        request = route.request
        target = urlsplit(request.url)
        request_origin = f"{target.scheme}://{target.netloc}"
        if request_origin not in resource_origins:
            route.abort()
        elif request.is_navigation_request() and request.frame == page.main_frame and request_origin != origin:
            route.abort()
        elif warehouse and request.is_navigation_request() and (
            request.frame != page.main_frame
            or target.path.rstrip("/") not in (
                ("", "/login", "/dashboard", "/warehouse") if signing_in else ("/warehouse",)
            )
        ):
            route.abort()
        else:
            route.continue_()

    def restrict_socket(connection):
        destination = urlsplit(connection.url)
        if not warehouse and destination.scheme == "wss" and f"https://{destination.netloc}" in resource_origins:
            connection.connect_to_server()
        else:
            connection.close()

    if warehouse:
        context.route(lambda requested: not requested.startswith(f"{origin}/build/"), restrict)
    else:
        context.route("**/*", restrict)
    context.route_web_socket("**/*", restrict_socket)
    context.on("page", lambda popup: popup.close())
    page.on("dialog", lambda dialog: dialog.dismiss())
    page.on("filechooser", lambda chooser: chooser.set_files([]))
    page.add_init_script("""window.addEventListener('contextmenu', event => event.preventDefault(), true)""")
    if warehouse:
        page_errors = []
        page.on("pageerror", lambda error: page_errors.append(str(error).split("\n", 1)[0][:160]))
        page.on("requestfailed", lambda request: page_errors.append(f"{urlsplit(request.url).path}: {request.failure}")
                if urlsplit(request.url).path.endswith(".css") else None)
        page.on("console", lambda event: page_errors.append(event.text[:160])
                if event.type == "error" and ("stylesheet" in event.text or "AppTheme" in event.text) else None)
        page.goto(url, wait_until="domcontentloaded")
        try:
            page.locator('input[name="email"]').fill(os.environ["WAREHOUSE_STREAM_USER"], timeout=9000)
            page.locator('input[name="passwd"]').fill(os.environ["WAREHOUSE_STREAM_PASSWORD"], timeout=9000)
        except Error:
            raise RuntimeError("Warehouse login form could not be filled") from None
        list_paths = {"/api/shipping_items/list", "/api/shipping_items/list_all_consignees"}
        try:
            with page.expect_response(lambda response: urlsplit(response.url).path in list_paths,
                                      timeout=19000) as inventory_response:
                with page.expect_response(lambda response: urlsplit(response.url).path == "/api/login",
                                          timeout=10000) as login_response:
                    page.locator('button[type="submit"]').click()
                login_result = login_response.value.json() if login_response.value.ok else {}
                if login_result.get("success") is not True or login_result.get("message") != "success":
                    raise RuntimeError("Warehouse account authentication failed")
                page.wait_for_function("sessionStorage.getItem('authToken') && sessionStorage.getItem('authUser')",
                                       timeout=7500)
                if urlsplit(page.url).path == "/login":
                    page.goto(url, wait_until="domcontentloaded")
        except Error:
            raise RuntimeError(f"Warehouse inventory did not load on {urlsplit(page.url).path}; "
                               f"browser errors: {page_errors[:6]}") from None
        if not inventory_response.value.ok:
            raise RuntimeError("Warehouse inventory could not load")
        signing_in = False
    else:
        response = page.goto(url, wait_until="domcontentloaded", timeout=16000)
        if not response or not response.ok or urlsplit(page.url).netloc != start.netloc:
            raise RuntimeError("Configured website could not load")

    # The x11vnc port only opens after the warehouse has loaded.
    vnc = subprocess.Popen([
        "x11vnc", "-display", os.environ["DISPLAY"], "-no6", "-rfbport", "5900",
        "-rfbversion", "3.8", "-nopw", "-forever", "-shared", "-norc", "-quiet",
        "-nosel", "-noclipboard", "-noprimary", "-nosetclipboard", "-nosetprimary",
    ], env=environment)
    try:
        while vnc.poll() is None and browser.is_connected() and not page.is_closed():
            # Keep processing Playwright events such as request filtering.
            page.wait_for_timeout(250)
            if warehouse and urlsplit(page.url).path.rstrip("/") != "/warehouse":
                page.goto(url, wait_until="domcontentloaded", timeout=5000)
    finally:
        if vnc.poll() is None:
            vnc.terminate()
