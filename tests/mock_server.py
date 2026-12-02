import http.server, socketserver, os, sys
ROOT=os.path.join(os.path.dirname(__file__),'mock')
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    def do_GET(self):
        path=self.path.split('?')[0]
        f={'/':'home.html','/watch':'watch.html'}.get(path)
        if not f:
            self.send_response(200); self.send_header('Content-Type','text/html'); self.end_headers()
            self.wfile.write(b'<html><body>results page</body></html>'); return
        self.send_response(200); self.send_header('Content-Type','text/html'); self.end_headers()
        self.wfile.write(open(os.path.join(ROOT,f),'rb').read())
socketserver.TCPServer.allow_reuse_address=True
with socketserver.TCPServer(('127.0.0.1',int(sys.argv[1]) if len(sys.argv)>1 else 8765),H) as s: s.serve_forever()
