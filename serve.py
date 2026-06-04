#!/usr/bin/env python3
"""Tiny static file server for the AskHR dashboard.

The page is fully static, so you can also just open index.html directly.
This server is handy if you'd rather load it over HTTP (e.g. after switching
css/fonts.css to reference the external .woff2 files in assets/fonts/).

    python3 serve.py            # serves this folder on http://localhost:8000
    python3 serve.py 9000       # ...or on a port you choose
"""

import http.server
import socketserver
import sys
import os

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8000


class Handler(http.server.SimpleHTTPRequestHandler):
    # Make sure web fonts are served with the right MIME type.
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".woff2": "font/woff2",
        ".woff": "font/woff",
        ".js": "text/javascript",
        ".css": "text/css",
    }


if __name__ == "__main__":
    os.chdir(os.path.dirname(os.path.abspath(__file__)))
    with socketserver.TCPServer(("", PORT), Handler) as httpd:
        print(f"AskHR dashboard at http://localhost:{PORT}  (Ctrl+C to stop)")
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nStopped.")
