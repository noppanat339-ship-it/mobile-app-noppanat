import subprocess
import time
import json
import urllib.request
import urllib.parse
import socket
import base64
import os
import sys

class SimpleWebSocket:
    def __init__(self, ws_url):
        parsed = urllib.parse.urlparse(ws_url)
        self.host = parsed.hostname
        self.port = parsed.port
        self.path = parsed.path
        self.sock = socket.create_connection((self.host, self.port), timeout=10)
        self._handshake()

    def _handshake(self):
        key = base64.b64encode(os.urandom(16)).decode('utf-8')
        req = (
            f"GET {self.path} HTTP/1.1\r\n"
            f"Host: {self.host}:{self.port}\r\n"
            f"Upgrade: websocket\r\n"
            f"Connection: Upgrade\r\n"
            f"Sec-WebSocket-Key: {key}\r\n"
            f"Sec-WebSocket-Version: 13\r\n\r\n"
        )
        self.sock.sendall(req.encode('utf-8'))
        resp = b""
        while b"\r\n\r\n" not in resp:
            data = self.sock.recv(1024)
            if not data:
                break
            resp += data
        if b"101" not in resp:
            raise RuntimeError(f"WebSocket handshake failed: {resp.decode('latin1', errors='ignore')}")

    def send(self, msg_str):
        payload = msg_str.encode('utf-8')
        length = len(payload)
        frame = bytearray([0x81])
        mask_key = os.urandom(4)
        if length <= 125:
            frame.append(0x80 | length)
        elif length <= 65535:
            frame.append(0x80 | 126)
            frame.extend(length.to_bytes(2, 'big'))
        else:
            frame.append(0x80 | 127)
            frame.extend(length.to_bytes(8, 'big'))
        frame.extend(mask_key)
        masked_payload = bytearray(b ^ mask_key[i % 4] for i, b in enumerate(payload))
        frame.extend(masked_payload)
        self.sock.sendall(frame)

    def recv(self):
        header = self._recv_exact(2)
        b1, b2 = header[0], header[1]
        length = b2 & 0x7F
        if length == 126:
            length = int.from_bytes(self._recv_exact(2), 'big')
        elif length == 127:
            length = int.from_bytes(self._recv_exact(8), 'big')
        has_mask = (b2 & 0x80) != 0
        mask_key = self._recv_exact(4) if has_mask else None
        payload = self._recv_exact(length)
        if has_mask:
            payload = bytearray(b ^ mask_key[i % 4] for i, b in enumerate(payload))
        return payload.decode('utf-8', errors='ignore')

    def _recv_exact(self, n):
        buf = bytearray()
        while len(buf) < n:
            chunk = self.sock.recv(n - len(buf))
            if not chunk:
                raise EOFError("Socket closed")
            buf.extend(chunk)
        return buf

    def close(self):
        try:
            self.sock.close()
        except:
            pass

def main():
    # 1. Start HTTP Server
    server_proc = subprocess.Popen([sys.executable, '-m', 'http.server', '8089'])
    time.sleep(1)

    # 2. Start Chrome Headless
    import tempfile
    user_data_dir = tempfile.mkdtemp()
    chrome_cmd = [
        r'C:\Program Files\Google\Chrome\Application\chrome.exe',
        '--headless=new',
        '--remote-debugging-port=9222',
        f'--user-data-dir={user_data_dir}',
        '--window-size=390,844',
        '--disable-gpu',
        '--no-sandbox',
        'http://localhost:8089/index.html'
    ]
    chrome_proc = subprocess.Popen(chrome_cmd)
    time.sleep(2.5)

    ws = None
    try:
        # Get target page
        resp = urllib.request.urlopen('http://localhost:9222/json')
        pages = json.loads(resp.read().decode('utf-8'))
        page_ws_url = None
        for p in pages:
            if p.get('type') == 'page' and 'webSocketDebuggerUrl' in p:
                page_ws_url = p['webSocketDebuggerUrl']
                break
        if not page_ws_url:
            page_ws_url = pages[0]['webSocketDebuggerUrl']
        ws = SimpleWebSocket(page_ws_url)

        msg_id = 1
        def call_cdp(method, params=None):
            nonlocal msg_id
            cmd = {'id': msg_id, 'method': method, 'params': params or {}}
            msg_id += 1
            ws.send(json.dumps(cmd))
            while True:
                r = json.loads(ws.recv())
                if r.get('id') == cmd['id']:
                    return r

        # Set device metrics to mobile (width 390, height 844)
        call_cdp('Emulation.setDeviceMetricsOverride', {
            'width': 390,
            'height': 844,
            'deviceScaleFactor': 3,
            'mobile': True
        })

        # Navigate
        call_cdp('Page.navigate', {'url': 'http://localhost:8089/index.html'})
        time.sleep(2)

        views = ['search', 'books', 'status', 'borrow', 'return', 'history', 'dashboard', 'login']

        for v in views:
            # Switch view
            js_code = f"App.switchView('{v}');"
            call_cdp('Runtime.evaluate', {'expression': js_code})
            time.sleep(0.5)

            # Check for overflowing elements inside the active view or layout
            eval_js = f"""
            (() => {{
                const docWidth = document.documentElement.clientWidth;
                const docScroll = document.documentElement.scrollWidth;
                const bodyWidth = document.body.clientWidth;
                const bodyScroll = document.body.scrollWidth;
                
                const activeSection = document.getElementById('view-{v}');
                const sectionRect = activeSection ? activeSection.getBoundingClientRect() : null;
                const sectionScrollWidth = activeSection ? activeSection.scrollWidth : 0;

                const overflowing = [];
                // Look through activeSection descendants and main layout components
                const targets = activeSection ? Array.from(activeSection.querySelectorAll('*')) : [];
                targets.push(document.querySelector('.app-topbar'));
                targets.push(document.querySelector('.app-main-content'));
                targets.push(document.querySelector('.app-bottom-nav'));
                
                targets.forEach(el => {{
                    if (!el) return;
                    const rect = el.getBoundingClientRect();
                    const sw = el.scrollWidth;
                    const cw = el.clientWidth;
                    if (rect.right > docWidth + 1 || rect.width > docWidth + 1 || sw > docWidth + 1) {{
                        overflowing.push({{
                            tag: el.tagName.toLowerCase(),
                            id: el.id,
                            className: (el.className && typeof el.className === 'string') ? el.className : '',
                            right: Math.round(rect.right),
                            left: Math.round(rect.left),
                            width: Math.round(rect.width),
                            scrollWidth: sw,
                            clientWidth: cw,
                            text: (el.innerText || '').slice(0, 30).replace(/\\s+/g, ' ')
                        }});
                    }}
                }});

                // Sort by width descending
                overflowing.sort((a, b) => b.width - a.width);

                return {{
                    docWidth,
                    docScroll,
                    sectionWidth: sectionRect ? Math.round(sectionRect.width) : 0,
                    sectionScrollWidth,
                    overflowing: overflowing.slice(0, 15)
                }};
            }})()
            """
            res = call_cdp('Runtime.evaluate', {'expression': eval_js, 'returnByValue': True})
            val = res['result']['result']['value']
            print(f"\n==========================================")
            print(f"VIEW: {v} -> docWidth: {val['docWidth']}, docScroll: {val['docScroll']}, sectionWidth: {val['sectionWidth']}, sectionScroll: {val['sectionScrollWidth']}")
            if val['overflowing']:
                print(f"Elements overflowing ({len(val['overflowing'])} shown):")
                for item in val['overflowing']:
                    print(f"  - <{item['tag']} id='{item['id']}' class='{item['className']}'> width={item['width']}, right={item['right']}, scrollWidth={item['scrollWidth']}, text='{item['text']}'")
            else:
                print("  => NO OVERFLOW! Perfectly fits viewport width.")

    finally:
        if ws:
            ws.close()
        chrome_proc.terminate()
        server_proc.terminate()

if __name__ == '__main__':
    main()
