"""Local static server for the atlas's parallel ES module requests."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from functools import partial
from pathlib import Path

class AtlasServer(ThreadingHTTPServer):
    request_queue_size = 128

if __name__ == '__main__':
    root = Path(__file__).resolve().parents[1] / 'dist'
    handler = partial(SimpleHTTPRequestHandler, directory=str(root))
    with AtlasServer(('127.0.0.1', 4173), handler) as server:
        print('Serving Serbia Civ at http://127.0.0.1:4173/', flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
