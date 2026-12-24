"""Test a candidate build on an isolated port and disposable database."""
import json
import os
import subprocess
import sys
import tempfile
import time
from urllib.request import Request, urlopen

with tempfile.TemporaryDirectory() as tmp:
    env = dict(os.environ, DAYBOOK_DB=tmp+'/test.sqlite', DAYBOOK_STATIC='frontend/dist')
    server = subprocess.Popen([sys.executable, '-m', 'uvicorn', 'backend.main:app',
                               '--port', '18081', '--log-level', 'error'], env=env)
    try:
        base = 'http://127.0.0.1:18081'
        for attempt in range(50):
            assert server.poll() is None
            try:
                assert b'Daybook' in urlopen(base, timeout=2).read()
                break
            except OSError:
                time.sleep(.1)
        else:
            raise RuntimeError('No candidate server')
        endpoint = base+'/api/state'
        assert json.load(urlopen(endpoint))['tasks'] == []
        body = {'note': 'smoke', 'tasks': [{'id':'1','text':'Read','star':True,'done':False}]}
        urlopen(Request(endpoint, method='PATCH', data=json.dumps(body).encode(),
                        headers={'Content-Type':'application/json','X-Daybook':'1'})).close()
        result = json.load(urlopen(endpoint))
        assert result['tasks'] == body['tasks'] and result['note'] == 'smoke'
    finally:
        server.terminate()
        server.wait(timeout=5)
