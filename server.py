import os
import sys
import gzip
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler

SERVE_DIR = 'dist' if os.path.isdir('dist') else '.'


class OptimizedStaticHandler(SimpleHTTPRequestHandler):
    extensions_map = {
        **SimpleHTTPRequestHandler.extensions_map,
        '.html': 'text/html; charset=utf-8',
        '.js': 'application/javascript; charset=utf-8',
        '.mjs': 'application/javascript; charset=utf-8',
        '.css': 'text/css; charset=utf-8',
        '.svg': 'image/svg+xml',
        '.webp': 'image/webp',
        '.avif': 'image/avif',
        '.woff2': 'font/woff2',
        '.webmanifest': 'application/manifest+json; charset=utf-8',
        '.xml': 'application/xml; charset=utf-8',
        '.pdf': 'application/pdf',
        '.ico': 'image/x-icon',
    }

    def end_headers(self):
        path = self.path.split('?')[0]
        if any(seg in path for seg in ('/assets/chunks/', '/assets/fonts/', '/assets/img/', '/assets/icons/')) or (
            path.startswith('/assets/') and (path.endswith('.js') or path.endswith('.css')) and '.' in path[:-3]
        ):
            self.send_header('Cache-Control', 'public, max-age=31536000, immutable')
        elif path in ('/', '/index.html', '/sw.js'):
            self.send_header('Cache-Control', 'public, max-age=0, must-revalidate')
        else:
            self.send_header('Cache-Control', 'public, max-age=3600')
        super().end_headers()

    def send_error(self, code, message=None, explain=None):
        if code == 404:
            not_found_path = os.path.join(SERVE_DIR, '404.html')
            if os.path.isfile(not_found_path):
                with open(not_found_path, 'rb') as f:
                    body = f.read()
                self.send_response(404)
                self.send_header('Content-Type', 'text/html; charset=utf-8')
                self.send_header('Content-Length', str(len(body)))
                self.end_headers()
                self.wfile.write(body)
                return
        super().send_error(code, message, explain)

    def do_GET(self):
        # Serve gzip-compressed text assets when client supports gzip
        path = self.translate_path(self.path)
        accept_enc = self.headers.get('Accept-Encoding', '')
        if os.path.isdir(path):
            index = os.path.join(path, 'index.html')
            if os.path.isfile(index):
                path = index
        ext = os.path.splitext(path)[1].lower()
        compressible = ext in ('.html', '.css', '.js', '.mjs', '.svg', '.json', '.webmanifest', '.xml', '.txt')
        if compressible and 'gzip' in accept_enc and os.path.isfile(path):
            with open(path, 'rb') as f:
                raw = f.read()
            compressed = gzip.compress(raw, compresslevel=6)
            self.send_response(200)
            self.send_header('Content-Type', self.guess_type(path))
            self.send_header('Content-Encoding', 'gzip')
            self.send_header('Vary', 'Accept-Encoding')
            self.send_header('Content-Length', str(len(compressed)))
            self.end_headers()
            self.wfile.write(compressed)
            return
        super().do_GET()


if __name__ == '__main__':
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8080
    handler = partial(OptimizedStaticHandler, directory=SERVE_DIR)
    server = ThreadingHTTPServer(('0.0.0.0', port), handler)
    print(f"Serving ./{SERVE_DIR} on port {port} (gzip + immutable asset headers)")
    server.serve_forever()
