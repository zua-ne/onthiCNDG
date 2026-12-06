"""Chạy kiem_thu.js trên đúng file HTML bàn giao, mở bằng file:// trong Chrome ẩn với hồ sơ tạm (không đụng dữ liệu thật)."""
import subprocess, tempfile, pathlib, sys, shutil, time
from http.server import BaseHTTPRequestHandler, HTTPServer
sys.stdout.reconfigure(encoding='utf8')
H = pathlib.Path(__file__).resolve().parent
B = next(p for p in (r'C:\Program Files\Google\Chrome\Application\chrome.exe', r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe') if pathlib.Path(p).exists())
page = (H.parent/'On_thi_EAM4004.html').read_text('utf8').replace('</body>', '<script>' + (H/'kiem_thu.js').read_text('utf8') + '</script></body>')
got = []
class R(BaseHTTPRequestHandler):
    def do_POST(s): got.append(s.rfile.read(int(s.headers['Content-Length'])).decode('utf8')); s.send_response(200); s.end_headers()
    def log_message(*a): pass
srv = HTTPServer(('127.0.0.1', 8766), R); srv.timeout = 5; fail = 0
for size in sys.argv[1:] or ['1366,800', '800,1000', '500,850']:
    d = pathlib.Path(tempfile.mkdtemp()); (d/'t.html').write_text(page, 'utf8'); got.clear()
    p = subprocess.Popen([B, '--headless=new', '--disable-gpu', '--no-first-run', '--remote-debugging-port=0', f'--user-data-dir={d/"p"}', f'--window-size={size}', (d/'t.html').as_uri()], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    t0 = time.time()
    while not got and time.time() - t0 < 180: srv.handle_request()
    subprocess.run(['taskkill', '/F', '/T', '/PID', str(p.pid)], capture_output=True); time.sleep(1); shutil.rmtree(d, ignore_errors=True)
    t = got[0] if got else 'LỖI  Không nhận được kết quả'; fail += t.count('LỖI  ')
    print('=== Cửa sổ', size); print(t if size == '1366,800' else '\n'.join(x for x in t.split('\n') if not x.startswith('ĐẠT') or 'tràn' in x))
sys.exit(bool(fail))
