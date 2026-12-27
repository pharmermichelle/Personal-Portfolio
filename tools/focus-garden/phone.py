"""Serve the game only on loopback for USB debugging. No hub or account endpoints."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

root = Path(__file__).resolve().parents[2] / 'minigame' / 'focus-garden'
allowed = {'index.html': 'text/html', 'style.css': 'text/css', 'meadow.svg': 'image/svg+xml'}
allowed.update({name + '.mjs': 'text/javascript' for name in ('game', 'glade', 'engine', 'beds', 'art')})


class Garden(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.headers.get('Host') != '127.0.0.1:4177':
            return self.send_error(403)
        file = 'index.html' if self.path == '/' else self.path[1:]
        if file not in allowed:
            return self.send_error(404)
        data = (root / file).read_bytes()
        if file == 'index.html':
            data = data.replace(b'../../retro-game-hub.html', b'/')
            data = data.replace('‹ Retro Game Hub'.encode(), b'Reload garden')
        self.send_response(200)
        self.send_header('Content-Type', allowed[file])
        self.send_header('Content-Length', str(len(data)))
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('Content-Security-Policy', "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self'; frame-ancestors 'none'; base-uri 'none'")
        self.end_headers()
        self.wfile.write(data)


if __name__ == '__main__':
    print('USB playtest at http://127.0.0.1:4177/ · Ctrl+C to stop')
    ThreadingHTTPServer(('127.0.0.1', 4177), Garden).serve_forever()
