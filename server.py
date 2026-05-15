import http.server
import socketserver
import json
import time

PORT = 8080

class MyHttpRequestHandler(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        # Handle the download API route
        if self.path.startswith('/api/download'):
            self.send_response(200)
            self.send_header('Content-type', 'text/plain')
            self.send_header('Content-Disposition', 'attachment; filename="skillbyte_app.txt"')
            self.end_headers()
            self.wfile.write(b"This is a placeholder for the actual app installer file.\nCongratulations on downloading SkillByte!")
            return
        
        # Serve static files as usual
        return super().do_GET()

    def do_POST(self):
        # Handle the generate curriculum API route
        if self.path == '/api/generate':
            content_length = int(self.headers['Content-Length'])
            post_data = self.rfile.read(content_length)
            
            try:
                data = json.loads(post_data.decode('utf-8'))
            except json.JSONDecodeError:
                data = {}
            
            role = data.get('role', 'Professional')
            goal = data.get('goal', 'General Skills')

            if not role:
                role = 'Professional'
            if not goal:
                goal = 'General Skills'

            # Simulate processing time
            time.sleep(1.5)

            courses = [
                f"Advanced Communication for {role}s",
                f"Productivity Hacks for {goal}",
                "AI-Assisted Workflows in 5 Minutes",
                f"Strategic Thinking for {role} Leadership"
            ]

            self.send_response(200)
            self.send_header('Content-type', 'application/json')
            self.end_headers()
            
            response = json.dumps({"curriculum": courses})
            self.wfile.write(response.encode('utf-8'))
            return
        
        # Method not allowed for other POSTs
        self.send_error(405, "Method Not Allowed")

Handler = MyHttpRequestHandler

# Allow reusing the port if the server is restarted quickly
socketserver.TCPServer.allow_reuse_address = True

with socketserver.TCPServer(("", PORT), Handler) as httpd:
    print(f"Serving at http://localhost:{PORT}")
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        pass
    print("Server stopped.")
