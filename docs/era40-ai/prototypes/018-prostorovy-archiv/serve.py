"""Read-only local server for prototype 018. Serves only this folder's listed
files, public media/fonts/brand and GSAP. Never serves web/data or docs/private."""
import sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit

HERE = Path(__file__).resolve().parent
WEB = HERE.parents[3] / "web"
FILES = {"index.html", "style.css", "app.js", "world.js", "data.js", "facts.js", "quiz-data.js", "shell.css", "shell.js",
         "vyroci.html", "vyroci.css", "vyroci.js", "kviz.html", "kviz.css", "kviz.js",
         "zapojte-se.html", "zapojte-se.css", "zapojte-se.js"}
ASSETS = {"/assets/media/": WEB / "public/media", "/assets/fonts/": WEB / "public/fonts", "/assets/brand/": WEB / "public/brand"}


class Handler(SimpleHTTPRequestHandler):
    def translate_path(self, path):
        requested = unquote(urlsplit(path).path)
        if requested == "/vendor/gsap.min.js":
            return str(WEB / "node_modules/gsap/dist/gsap.min.js")
        for prefix, root in ASSETS.items():
            if requested.startswith(prefix):
                target = (root / requested[len(prefix):]).resolve()
                if target.is_relative_to(root.resolve()) and target.is_file():
                    return str(target)
        name = "index.html" if requested == "/" else requested.lstrip("/")
        return str(HERE / (name if name in FILES else "__missing__"))

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def log_message(self, *args):
        pass


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 3081
    print(f"http://127.0.0.1:{port}", flush=True)
    ThreadingHTTPServer.request_queue_size = 128  # a page asks for many photos at once
    ThreadingHTTPServer(("127.0.0.1", port), Handler).serve_forever()
