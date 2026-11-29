"""Serve tracked arcade files locally with synthetic accounts and no live services."""

import argparse
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import re
import subprocess
from urllib.parse import unquote, urlsplit

SDK_PATH = "/__retro_preview__/supabase.js"
SDK_URL = re.compile(rb"https://cdn\.jsdelivr\.net/npm/@supabase/supabase-js@[^\s'\"<>]+/dist/umd/supabase\.min\.js")
CSP = (
    "default-src 'self'; script-src 'self' 'unsafe-inline'; "
    "style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; "
    "connect-src 'self'; frame-src 'none'; object-src 'none'; base-uri 'none'"
)
STATIC_SUFFIXES = {
    ".html", ".css", ".js", ".json", ".png", ".webp", ".svg", ".jpg",
    ".jpeg", ".gif", ".ico", ".wav", ".mp3", ".ogg", ".mp4", ".woff2",
}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=Path.cwd())
    parser.add_argument("--bind", choices=["127.0.0.1", "0.0.0.0"], default="127.0.0.1")
    parser.add_argument("--audio-preview", action="store_true")
    parser.add_argument("--port", type=int, default=4181)
    args = parser.parse_args()
    root = args.root.resolve()
    fixture = (Path(__file__).resolve().parent.parent / "browser/supabase-mock.js").read_bytes()
    paths = subprocess.check_output(["git", "-C", str(root), "ls-files", "-z"]).decode().split("\0")
    allowed = {
        name for name in paths
        if Path(name).suffix.lower() in STATIC_SUFFIXES
        and (name.startswith(("minigame/", "images/", "assets/", "retro-audio-assets/"))
             or ("/" not in name and name.startswith(("retro-", "arcade-floor.", "style.css"))))
    }

    class Preview(SimpleHTTPRequestHandler):
        def do_GET(self):
            name = unquote(urlsplit(self.path).path).lstrip("/")
            if name == SDK_PATH.lstrip("/"):
                return self.send_file(fixture, "text/javascript")
            if not name:
                name = "retro-game-hub.html"
            elif (root / name).is_dir():
                name = name.rstrip("/") + "/index.html"
            path = (root / name).resolve()
            if name not in allowed or not path.is_relative_to(root) or not path.is_file():
                return self.send_error(404)
            payload = path.read_bytes()
            if path.suffix in {".html", ".js"}:
                payload = SDK_URL.sub(SDK_PATH.encode(), payload)
            if args.audio_preview and path.suffix == ".html":
                payload = re.sub(rb"(<head\b[^>]*>)", rb"\1<script>window.RETRO_ARCADE_AUDIO_PREVIEW=true;</script>", payload, count=1, flags=re.I)
            if name == "retro-game-hub.html":
                payload = payload.replace(b"<body>", b'<body><p role="status">Local preview with synthetic accounts</p>', 1)
            self.send_file(payload, self.guess_type(str(path)))

        def do_HEAD(self):
            self.send_error(405)

        def end_headers(self):
            self.send_header("Content-Security-Policy", CSP)
            self.send_header("Cache-Control", "no-store")
            self.send_header("X-Retro-Preview", "synthetic-accounts")
            super().end_headers()

        def send_file(self, payload, content_type):
            self.send_response(200)
            self.send_header("Content-Type", content_type)
            self.send_header("Content-Length", str(len(payload)))
            self.end_headers()
            self.wfile.write(payload)

    with ThreadingHTTPServer((args.bind, args.port), Preview) as server:
        print(f"Arcade preview at http://{args.bind}:{args.port}", flush=True)
        server.serve_forever()


if __name__ == "__main__":
    main()
