import http.server
import json
import os

# Cambiar al directorio donde está el script para evitar errores 404
os.chdir(os.path.dirname(os.path.abspath(__file__)))

PORT = 8000
DATA_FILE = 'adagames_data.json'

class AdaGamesHandler(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.path == '/api/data':
            self.send_response(200)
            self.send_header('Content-type', 'application/json')
            self.end_headers()
            if os.path.exists(DATA_FILE):
                with open(DATA_FILE, 'r') as f:
                    self.wfile.write(f.read().encode())
            else:
                self.wfile.write(json.dumps([]).encode())
        else:
            return super().do_GET()

    def do_POST(self):
        if self.path == '/api/data':
            content_length = int(self.headers['Content-Length'])
            post_data = self.rfile.read(content_length)
            
            try:
                # Validar que sea JSON
                data = json.loads(post_data)
                with open(DATA_FILE, 'w') as f:
                    json.dump(data, f, indent=4)
                
                self.send_response(200)
                self.end_headers()
                self.wfile.write(b'OK')
                print(f"Respaldo guardado en {DATA_FILE}")
            except Exception as e:
                self.send_response(500)
                self.end_headers()
                self.wfile.write(str(e).encode())

print(f"Servidor Adagames en puerto {PORT}")
print(f"Respaldo automático en: {os.path.abspath(DATA_FILE)}")
http.server.HTTPServer(('0.0.0.0', PORT), AdaGamesHandler).serve_forever()
