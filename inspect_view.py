import subprocess
import time
import json
import urllib.request
import sys
from diagnose_overflow import SimpleWebSocket

def main():
    import socket
    s = socket.socket()
    server_proc = None
    try:
        s.connect(('localhost', 8089))
        s.close()
    except:
        server_proc = subprocess.Popen([sys.executable, '-m', 'http.server', '8089'])
        time.sleep(1)
    chrome_cmd = [
        r'C:\Program Files\Google\Chrome\Application\chrome.exe',
        '--headless=new',
        '--remote-debugging-port=9223',
        '--user-data-dir=C:/temp/c1',
        '--window-size=390,844',
        '--disable-gpu',
        'http://localhost:8089/index.html'
    ]
    p = subprocess.Popen(chrome_cmd)
    time.sleep(2)
    try:
        resp = urllib.request.urlopen('http://localhost:9223/json')
        pages = json.loads(resp.read().decode('utf-8'))
        ws_url = [x['webSocketDebuggerUrl'] for x in pages if x.get('type') == 'page'][0]
        ws = SimpleWebSocket(ws_url)

        def cdp(m, params=None):
            cmd = {'id': 1, 'method': m, 'params': params or {}}
            ws.send(json.dumps(cmd))
            while True:
                r = json.loads(ws.recv())
                if r.get('id') == 1:
                    return r

        cdp('Emulation.setDeviceMetricsOverride', {'width': 390, 'height': 844, 'deviceScaleFactor': 3, 'mobile': True})
        
        # Switch to search and do NOT apply test CSS
        cdp('Runtime.evaluate', {'expression': 'App.switchView("search");'})
        time.sleep(0.5)
        code = """(() => {
            const el = document.querySelector('.app-content-wrapper');
            const parent = el.parentElement;
            const cs = window.getComputedStyle(el);
            const pcs = window.getComputedStyle(parent);
            return {
                wrapper: {
                    width: el.getBoundingClientRect().width,
                    offsetWidth: el.offsetWidth,
                    clientWidth: el.clientWidth,
                    scrollWidth: el.scrollWidth,
                    cssWidth: cs.width,
                    minWidth: cs.minWidth,
                    maxWidth: cs.maxWidth,
                    flex: cs.flex,
                    flexShrink: cs.flexShrink,
                    flexGrow: cs.flexGrow,
                    flexBasis: cs.flexBasis
                },
                parent: {
                    tag: parent.tagName,
                    cls: parent.className,
                    width: parent.getBoundingClientRect().width,
                    scrollWidth: parent.scrollWidth,
                    clientWidth: parent.clientWidth,
                    display: pcs.display,
                    flexDirection: pcs.flexDirection
                }
            };
        })()"""
        res = cdp('Runtime.evaluate', {'expression': code, 'returnByValue': True})
        print("=== WRAPPER & PARENT ===")
        print(json.dumps(res['result']['result']['value'], indent=2))
        ws.close()
    finally:
        p.terminate()

if __name__ == '__main__':
    main()
