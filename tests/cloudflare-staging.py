"""Run after packaging. Uses local Wrangler, a disposable secret and loopback TLS only."""
import base64
import http.client
import json
import os
from pathlib import Path
import secrets
import signal
import socket
import ssl
import subprocess
import tempfile
import time
from urllib.parse import quote, unquote

root = Path("cloudflare-guest")
config = json.loads(Path("wrangler.jsonc").read_text())
assert config["assets"]["run_worker_first"] is True
assert Path(config["assets"]["directory"]) == root
assert config["preview_urls"] is False and not config.get("routes")
assert config["secrets"]["required"] == ["STAGING_PASSWORD"]
assert (root / "_headers").is_file()
if not __debug__:
    raise RuntimeError("Run without optimization")


def check(server, url, status, headers=None, method="GET"):
    server.request(method, url, headers=headers or {})
    reply = server.getresponse()
    data = reply.read()
    assert reply.status == status, (url, method, reply.status, status)
    assert "no-store" in reply.getheader("Cache-Control", ""), url
    assert "authorization" in reply.getheader("Vary", "").lower(), url
    if status == 401:
        assert not data and not reply.getheader("Location")
        assert reply.getheader("WWW-Authenticate", "").startswith("Basic ")
    if status == 200:
        csp = reply.getheader("Content-Security-Policy", "")
        for directive in ["worker-src 'none'", "connect-src 'self'", "form-action 'none'"]:
            assert directive in csp, url
    return reply, data


def exercise(server, password):
    auth = {"Authorization": "Basic " + base64.b64encode(
        ("staging:" + password).encode()).decode()}
    count = 0
    for path in root.rglob("*"):
        if not path.is_file() or path.name in ("_headers", "_redirects"):
            continue
        url = "/" + quote(path.relative_to(root).as_posix())
        check(server, url, 401)
        reply, data = check(server, url, 200, auth)
        assert data == path.read_bytes(), url
        check(server, url, 401, {"If-None-Match": reply.getheader("ETag", "*")})
        count += 1
    rules = (root / "_redirects").read_text().splitlines()
    for rule in rules:
        url, target, code = rule.split()
        check(server, url, 401)
        reply, body = check(server, url, int(code), auth)
        if code == "301":
            assert reply.getheader("Location") == target, url
        else:
            assert body == (root / unquote(target[1:])).read_bytes(), url
    for url in ["/%69ndex.html", "/a/../index.js", "//index.html", "/_headers",
                "/_redirects", "/retro-game-hub.html?cached=1", "/missing",
                "/minigame/retro-classics/index.html?game=simon", "/tools/cloudflare-staging.mjs"]:
        check(server, url, 401, {"Range": "bytes=0-10", "Sec-Fetch-Mode": "navigate"})
    for value in ["Bearer junk", "Basic !!!", "Basic " + base64.b64encode(("staging:" + secrets.token_hex(32)).encode()).decode()]:
        check(server, "/", 401, {"Authorization": value})
    for method in ["POST", "OPTIONS", "HEAD"]:
        check(server, "/", 401, method=method)
        check(server, "/", 200 if method == "HEAD" else 405, auth, method)
    for url in ["/arcade-sw.js", "/daycurrent-worker.js", "/projects/captains-book/sw.js",
                "/projects/clearledger/app/sw.js", "/sharktoothify/sw.js", "/tools/cloudflare-staging.mjs"]:
        check(server, url, 404, auth)
    print(f"PASS {count} files, {len(rules)} rules, cache, alternate paths, methods and worker exclusions")


def run(directory, password):
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        port = sock.getsockname()[1]
    env_file = Path(directory) / "test.env"
    env_file.write_text("STAGING_PASSWORD=" + password + "\n")
    cmd = [os.environ["WRANGLER"]] if "WRANGLER" in os.environ else ["npx", "--yes", "wrangler@4.176.0"]
    process = subprocess.Popen(cmd + ["dev", "--local", "--ip", "127.0.0.1",
        "--local-protocol", "https", "--port", str(port), "--env-file", str(env_file)],
        start_new_session=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        for _ in range(300):
            if process.poll() is not None:
                raise RuntimeError("Local Wrangler exited before readiness")
            # Only local Wrangler uses a self-signed certificate.
            server = http.client.HTTPSConnection("127.0.0.1", port, timeout=10,
                context=ssl._create_unverified_context())
            try:
                server.connect()
                break
            except OSError:
                time.sleep(0.2)
        else:
            raise TimeoutError("Local Wrangler did not start")
        if len(password) == 64:
            exercise(server, password)
        else:
            check(server, "/index.html", 503)
            print("PASS invalid secret fails closed")
        server.close()
    finally:
        if process.poll() is None:
            os.killpg(process.pid, signal.SIGTERM)
        process.wait(timeout=10)


with tempfile.TemporaryDirectory() as directory:
    run(directory, secrets.token_hex(32))
    run(directory, "invalid")
