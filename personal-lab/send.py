#!/usr/bin/env python3
"""Send one explicitly selected lab export over Taildrop."""
import argparse
import json
from pathlib import Path
import re
import subprocess
import tempfile


def send(path, target):
    if not re.fullmatch(r'[a-zA-Z0-9][a-zA-Z0-9.-]{0,252}', target):
        raise ValueError('기기 이름이나 IPv4 주소를 확인하세요.')
    if not path.is_file() or path.suffix.lower() != '.json':
        raise ValueError('실험 JSON 파일을 지정하세요.')
    with path.open('rb') as src:
        data = src.read(65537)
    if len(data) > 65536:
        raise ValueError('파일이 너무 큽니다.')
    x = json.loads(data)
    if (not isinstance(x, dict) or x.get('version') != 1
            or not isinstance(x.get('rows'), list) or not 1 <= len(x['rows']) <= 16
            or not isinstance(x.get('order'), list) or len(x['order']) != 16
            or not isinstance(x.get('task'), str) or not x['task'].strip()):
        raise ValueError('저장된 회차가 있는 실험 파일이 필요합니다.')
    payload = {k: x[k] for k in ('version', 'task', 'goal', 'order')}
    payload['rows'] = [{k: row[k] for k in ('id', 'time', 'n', 'good', 'min', 'load')}
                       for row in x['rows']]
    subprocess.run(['tailscale', 'file', 'cp', '--targets'], check=True, timeout=20)
    print(f"{len(x['rows'])}회 기록의 과제명, 기준, 순서, 시각과 성적을 {target}에 보냅니다.")
    if input('위 목록에서 본인 기기를 확인하고 대상 이름 또는 IP를 다시 입력하세요. ').strip() != target:
        raise ValueError('전송을 취소했습니다.')
    with tempfile.TemporaryDirectory() as folder:
        with tempfile.NamedTemporaryFile(dir=folder, prefix='personal-lab-', suffix='.json',
                                         delete=False, mode='w', encoding='utf8') as f:
            json.dump(payload, f, ensure_ascii=False, allow_nan=False)
        subprocess.run(['tailscale', 'file', 'cp', f.name, target + ':'], check=True, timeout=120)
    print('전송 명령 성공. 수신 기기에서 파일을 열고 회차를 확인하세요.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('file', type=Path)
    parser.add_argument('target', help='Taildrop device name or IPv4 without colon')
    args = parser.parse_args()
    try:
        send(args.file, args.target)
    except (OSError, ValueError, KeyError, TypeError, EOFError, RecursionError,
            subprocess.SubprocessError) as exc:
        raise SystemExit(f'전송 완료를 확인할 수 없습니다. {exc}')
