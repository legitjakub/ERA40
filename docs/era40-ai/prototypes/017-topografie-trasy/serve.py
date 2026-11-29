#!/usr/bin/env python3
"""Local study server. Never exposes the repository or private materials."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit
import argparse

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[3]
ASSETS = {
    "/_fonts/roboto-flex-latin-ext.woff2": ROOT / "web/public/fonts/roboto-flex-latin-ext.woff2",
}
STATIC = {"/": "index.html", "/index.html": "index.html", "/style.css": "style.css",
          "/scene.js": "scene.js", "/topo-field.js": "topo-field.js"}

class StudyHandler(SimpleHTTPRequestHandler):
    def do_GET(self):
        path = unquote(urlsplit(self.path).path)
        if path not in ASSETS and path not in STATIC:
            self.send_error(404)
            return
        super().do_GET()

    def translate_path(self, path):
        clean = unquote(urlsplit(path).path)
        return str(ASSETS.get(clean, HERE / STATIC.get(clean, "__not_found__")))

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--port", type=int, default=3077)
    args = parser.parse_args()
    server = ThreadingHTTPServer(("127.0.0.1", args.port), StudyHandler)
    print(f"ERA40 scene studies: http://127.0.0.1:{args.port}", flush=True)
    server.serve_forever()
