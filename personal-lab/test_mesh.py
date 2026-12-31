import io
import json
import subprocess
import unittest
from types import SimpleNamespace
from unittest.mock import patch
from mesh import Handler, WORKER, peers, reference, report


class MeshTests(unittest.TestCase):
    def test_split(self):
        for count in (1, 2, 7, 32):
            code = WORKER + f'console.log(JSON.stringify(Array.from({{length:{count}}},(_,i)=>compute(i+1,{count}))))'
            parts = json.loads(subprocess.check_output(['node','-e',code]))
            self.assertEqual(parts, [reference(i,count) for i in range(1,count+1)])
            self.assertEqual(report(parts), report([reference(1,1)]))

    def test_devices(self):
        status = dict(BackendState='Running', Self=dict(TailscaleIPs=['100.64.0.1']),
                      Peer={'a':dict(HostName='PC',Online=True,TailscaleIPs=['100.64.0.2']),
                            'b':dict(HostName='off',Online=False,TailscaleIPs=['100.64.0.3'])})
        with patch('subprocess.check_output', return_value=json.dumps(status)):
            self.assertEqual(peers(['pc']),('100.64.0.1',['100.64.0.2']))
            self.assertEqual(peers(['off','pc','missing'], True),('100.64.0.1',['100.64.0.2'],['pc']))
            for names in (['pc','pc'],['off'],['missing']):
                with self.assertRaises(ValueError):
                    peers(names)

    def test_requests(self):
        server = SimpleNamespace(endpoint='100.64.0.1:8765', jobs={'100.64.0.2':1}, done={})

        def request(data=None, ip='100.64.0.2', origin='http://100.64.0.1:8765'):
            body = json.dumps(data) if data is not None else ''
            path = 'POST /result' if body else 'GET /'
            raw = (f'{path} HTTP/1.0\r\nHost: {server.endpoint}\r\nOrigin: {origin}\r\n'
                   f'Content-Type: application/json\r\nContent-Length: {len(body)}\r\n\r\n{body}')
            out = io.BytesIO()
            class Connection:
                def settimeout(self, value): pass
                def makefile(self, *args): return io.BytesIO(raw.encode())
                def sendall(self, data): out.write(data)
            Handler(Connection(), (ip,3333), server)
            return out.getvalue()
        self.assertIn(b'compute(1,1)',request())
        self.assertIn(b'403',request(ip='100.64.0.3'))
        self.assertIn(b'403',request([], origin='http://example.org'))
        self.assertIn(b'422',request([]))
        self.assertIn(b'413',request('x'*1025))
        self.assertFalse(server.done)
        for _ in range(2):
            self.assertIn(b'200 OK',request(reference(1,1)))
        self.assertEqual(len(server.done),1)


if __name__=='__main__':
    unittest.main()
