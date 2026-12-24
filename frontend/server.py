"""Loopback-only interface for the geometry library."""
import json
import sys
from pathlib import Path
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT.parent))
import circle, rectangle, square

FILES = {"/": ("public/index.html", "text/html"),
         "/app.js": ("public/app.js", "text/javascript"),
         "/style.css": ("public/style.css", "text/css"),
         "/bootstrap.css": ("node_modules/bootstrap/dist/css/bootstrap.min.css", "text/css")}
SHAPES = {"circle": (circle, 1), "rectangle": (rectangle, 2), "square": (square, 1)}


class Handler(BaseHTTPRequestHandler):
    def reply(self, body, mime="application/json", status=200):
        self.send_response(status)
        self.send_header("Content-Type", mime + "; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path not in FILES:
            return self.send_error(404)
        path, mime = FILES[self.path]
        self.reply((ROOT / path).read_bytes(), mime)

    def do_POST(self):
        if self.path != "/api/calculate":
            return self.send_error(404)
        try:
            length = int(self.headers.get("Content-Length", 0))
            if not 0 < length <= 2048:
                raise ValueError
            data = json.loads(self.rfile.read(length))
            module, count = SHAPES[data["shape"]]
            args = data["values"]
            if not isinstance(args, list) or len(args) != count or not all(
                type(x) in (int, float) and 0.01 <= x <= 10000 for x in args
            ):
                raise ValueError
        except (ValueError, KeyError, TypeError, RecursionError):
            return self.reply(b'{"error":"invalid dimensions"}', status=400)
        self.reply(json.dumps(dict(area=module.area(*args),
                                   perimeter=module.perimeter(*args))).encode())


if __name__ == "__main__":
    ThreadingHTTPServer(("127.0.0.1", int(sys.argv[1]) if len(sys.argv)>1 else 8080), Handler).serve_forever()
