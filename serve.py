#!/usr/bin/env python3
"""Tiny static server for Armonia Illustrata (default port 8640).

Standalone — no dependencies beyond the standard library, no DB. Adds two
things a plain `python -m http.server` lacks:

  * GET /health  → {"status": "ok", ...}   (curl http://localhost:8640/health)
  * Cache-Control: no-cache on every response, so a `git pull` is picked
    up on the next browser reload instead of being masked by stale cache.
"""

import json
import os
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

PORT = int(os.environ.get("ARMONIA_ILLUSTRATA_PORT", "8640"))
ROOT = os.path.dirname(os.path.abspath(__file__))


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def do_GET(self):
        if self.path == "/health":
            body = json.dumps(
                {"status": "ok", "service": "armonia-illustrata", "port": PORT}
            ).encode()
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        super().do_GET()

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def log_message(self, fmt, *args):
        pass  # keep launchd log files quiet


if __name__ == "__main__":
    print(f"Armonia Illustrata → http://localhost:{PORT}", flush=True)
    ThreadingHTTPServer(("0.0.0.0", PORT), Handler).serve_forever()
