"""Lance Filigrane sur cet ordinateur : python3 serveur.py"""
import http.server, os, webbrowser
os.chdir(os.path.dirname(os.path.abspath(__file__)))
class H(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.mjs': 'text/javascript', '.js': 'text/javascript', '.wasm': 'application/wasm'}
    def end_headers(self):
        self.send_header('Cross-Origin-Opener-Policy', 'same-origin'); self.send_header('Cross-Origin-Embedder-Policy', 'credentialless'); self.send_header('Cache-Control', 'no-cache'); super().end_headers()
    def log_message(self, *a): pass
if __name__ == '__main__':
    s = http.server.ThreadingHTTPServer(('127.0.0.1', 8420), H)
    print('Filigrane est ouvert sur http://localhost:8420 (Ctrl+C pour arrêter)')
    if not os.environ.get('SANS_NAVIGATEUR'): webbrowser.open('http://localhost:8420')
    try: s.serve_forever()
    except KeyboardInterrupt: pass
