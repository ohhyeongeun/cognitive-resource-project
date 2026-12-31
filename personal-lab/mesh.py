"""Bounded browser experiment for a private tailnet. Python 3.9+, stdlib only."""
import argparse
from pathlib import Path
import tempfile
import ipaddress
import itertools
import json
import subprocess
import time
from http.server import BaseHTTPRequestHandler, HTTPServer

# Four independent budgets, each 1..32 units of MW, MW, tonnes, Gbit/s.
# Per slot: p W, p W heat, 1 kg and 1 Mbit/s. Compare doubling power only.
POWERS = (100, 1000, 10000)
GRID = 32
WORKER = """
function compute(start,step){
 const totals=[]
 for(const p of [100,1000,10000]){
  let n=0, base=0, doubled=0, improved=0
  for(let a=start;a<=32;a+=step)
   for(let b=1;b<=32;b++)
    for(let c=1;c<=32;c++)
     for(let d=1;d<=32;d++){
      const limit=Math.min(b*1000000/p,c*1000,d*1000)
      const x=Math.min(a*1000000/p,limit), y=Math.min(2*a*1000000/p,limit)
      n++; base+=x; doubled+=y; improved+=Number(y>x)
     }
  totals.push([n,base,doubled,improved])
 }
 return totals
}
"""
PAGE = """<!doctype html><html lang="ko"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>인지자원 실험실</title>
<style>body{font:18px/1.7 system-ui;background:#f3f6ef;color:#173e36;margin:9vh auto;padding:20px;max-width:640px}
button{background:#175746;color:white;padding:14px 20px;font:inherit;border:0;border-radius:9px}
small{letter-spacing:2px}h1{font-size:1.65em}pre{white-space:pre-wrap}</style>
<small>개인 인지자원 실험실 / __ID__</small>
<h1>전력만 두 배가 되면 얼마나 더 계산할 수 있을까?</h1>
<p>폐열·장치 질량·통신 한도를 함께 적용합니다. 이 기기는 배정된 가상 시나리오를 한 번 계산하고 합계만 보냅니다. 개인 파일은 읽지 않습니다.</p>
<button id="run">계산 시작</button><pre id="out" role="status"></pre>
<script>""" + WORKER + """
const run=document.querySelector('#run'), out=document.querySelector('#out')
run.onclick=async()=>{
 run.disabled=true
 try{
  const data=compute(__START__,__STEP__)
  const response=await fetch('/result',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
  if(!response.ok)throw Error()
  out.textContent=data.reduce((n,r)=>n+r[0],0).toLocaleString()+'개 조건 검증 완료. 이 탭을 닫아도 됩니다.'
 }catch{out.textContent='전송 실패. 민트에서 실행 상태를 확인하고 페이지를 새로 여세요.';run.disabled=false}
}
</script></html>"""


def reference(start, step):
    # Collapse the mass/network loops by counting pairs with minimum k.
    result = []
    for p in POWERS:
        n = base = doubled = improved = 0
        for a, b, k in itertools.product(range(start, GRID+1, step), range(1, GRID+1), range(1, GRID+1)):
            count = 2*(GRID-k)+1
            x = min(min(a, b)*1_000_000//p, k*1000)
            y = min(min(2*a, b)*1_000_000//p, k*1000)
            n += count
            base += count*x
            doubled += count*y
            improved += count*(y > x)
        result.append([n, base, doubled, improved])
    return result


def report(parts):
    rows = []
    for p, blocks in zip(POWERS, zip(*parts)):
        n, x, y, up = map(sum, zip(*blocks))
        if n != GRID**4:
            raise ValueError('incomplete grid')
        rows.append(dict(watts=p, cases=n, mean_slots=x/n, doubled_mean_slots=y/n,
                         aggregate_gain_pct=round(100*(y-x)/x, 4),
                         improved_cases_pct=round(100*up/n, 4)))
    return rows


def address(value):
    ip = ipaddress.IPv4Address(value)
    if ip not in ipaddress.ip_network('100.64.0.0/10'):
        raise ValueError('Tailscale IPv4 required')
    return str(ip)


def peers(names, available=False):
    status = json.loads(subprocess.check_output(['tailscale','status','--json'], timeout=12))
    if status['BackendState'] != 'Running':
        raise ValueError('Tailscale이 실행 중이어야 합니다.')
    def ipv4(item):
        return address(next(v for v in item['TailscaleIPs'] if ':' not in v))
    host = ipv4(status['Self'])
    selected = []
    active = []
    for name in names:
        matches = [v for v in status['Peer'].values() if v['HostName'].lower()==name.lower()
                   or v.get('DNSName','').split('.')[0].lower()==name.lower()]
        if available and (not matches or (len(matches)==1 and not matches[0].get('Online'))):
            print('현재 제외한 기기:', name)
            continue
        if len(matches)!=1 or not matches[0].get('Online'):
            raise ValueError(name+' 기기가 오프라인이거나 이름이 모호합니다. 목록에서 제외하고 다시 시작하세요.')
        selected.append(ipv4(matches[0]))
        active.append(name)
    if not 1 <= len(set(selected)) == len(active) <= GRID or host in selected:
        raise ValueError('서로 다른 원격 기기 1~32대를 지정하세요.')
    return (host, selected, active) if available else (host, selected)


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def setup(self):
        self.request.settimeout(4)
        super().setup()

    def reply(self, status, body=''):
        data = body.encode()
        self.send_response(status)
        self.send_header('Content-Type','text/html; charset=utf-8')
        self.send_header('Content-Length',str(len(data)))
        self.send_header('Cache-Control','no-store')
        self.send_header('Content-Security-Policy',"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'")
        self.end_headers()
        self.wfile.write(data)

    def job(self):
        if self.headers.get('Host') != self.server.endpoint:
            return None
        return self.server.jobs.get(self.client_address[0])

    def do_GET(self):
        i = self.job()
        if not i or self.path != '/':
            return self.reply(403)
        size = str(len(self.server.jobs))
        self.reply(200, PAGE.replace('__ID__',str(i)+' / '+size).replace('__START__',str(i)).replace('__STEP__',size))

    def do_POST(self):
        i = self.job()
        if (not i or self.path != '/result' or self.headers.get('Origin') != 'http://'+self.server.endpoint
                or self.headers.get_content_type() != 'application/json'):
            return self.reply(403)
        try:
            length = int(self.headers.get('Content-Length','0'))
            if not 0 < length <= 1024:
                return self.reply(413)
            data = json.loads(self.rfile.read(length))
            expected = reference(i, len(self.server.jobs))
            if json.dumps(data) != json.dumps(expected):
                return self.reply(422)
        except (ValueError, RecursionError):
            return self.reply(400)
        self.server.done[i] = data
        print(f'검증 완료 {len(self.server.done)}/{len(self.server.jobs)} · 구간 {i}', flush=True)
        self.reply(200)


def serve(names, available=False):
    if available:
        host, clients, names = peers(names, True)
    else:
        host, clients = peers(names)
    print('참여 대상:', ', '.join(names))
    with HTTPServer((host, 8765), Handler) as server:
        server.jobs = dict(zip(clients, range(1,len(clients)+1)))
        server.endpoint = host+':8765'
        server.done = {}
        server.timeout = 1
        print('선택한 각 기기의 브라우저에서 http://'+server.endpoint+'/ 를 열고 계산 시작을 누르세요.',flush=True)
        until = time.monotonic()+900
        while len(server.done)<len(clients) and time.monotonic()<until:
            server.handle_request()
        missing = [name for i,name in enumerate(names,1) if i not in server.done]
        if missing:
            raise SystemExit('15분 종료. 누락 기기 '+', '.join(missing)+' · 부분 결과를 전체로 집계하지 않았습니다.')
        return report(server.done.values()), len(server.done)


if __name__=='__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('devices',nargs='*',help='Tailscale hostnames. Omit for local reference only.')
    parser.add_argument('--available', action='store_true', help='skip offline or absent peers before starting')
    parser.add_argument('--save', action='store_true', help='save completed result in home directory')
    args = parser.parse_args()
    count = 0
    if args.devices:
        try:
            result, count = serve(args.devices, args.available)
        except (OSError, subprocess.SubprocessError, ValueError, KeyError, StopIteration) as exc:
            raise SystemExit(f'서버를 시작하거나 실행할 수 없습니다. Tailscale 상태와 기기 목록을 확인하세요. {exc}')
    else:
        print('로컬 기준 계산 · 원격 참여 없음')
        result = report([reference(1,1)])
    print(json.dumps(result,indent=2))

    if args.save:
        folder = Path.home() / 'personal-lab-results'
        folder.mkdir(mode=0o700, exist_ok=True)
        with tempfile.NamedTemporaryFile('w', dir=folder, prefix=time.strftime('%Y%m%d-%H%M%S-'), suffix='.json', delete=False) as f:
            json.dump(dict(remote_participants=count, results=result), f, indent=2)
        print('저장 완료', f.name)
