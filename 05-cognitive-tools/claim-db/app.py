"""Local claim ledger. Python 3.10+, standard library only."""
import argparse
from decimal import Decimal, localcontext
from fractions import Fraction
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parent
OPS = {"ratio_percent": (2, "%"), "difference_pp": (4, "%p")}
LABELS = {"match": "산술 일치", "mismatch": "산술 불일치", "not_applicable": "산술로 판정 불가"}
NUM = re.compile(r"-?[0-9]{1,12}(?:\.[0-9]{1,8})?\Z")


def number(value):
    if not isinstance(value, str) or not NUM.fullmatch(value):
        raise ValueError("숫자는 유한한 십진 문자열이어야 합니다.")
    return Fraction(value)


def display(value):
    """Round only the presentation, not the equality comparison."""
    with localcontext() as ctx:
        ctx.prec = 48
        out = Decimal(value.numerator) / Decimal(value.denominator)
        return format(out.quantize(Decimal("0.00000001")).normalize(), "f")


def percentage(a, b):
    if not 0 <= a <= b or b == 0:
        raise ValueError("비율에는 0 ≤ 분자 ≤ 분모 및 양의 분모가 필요합니다.")
    return 100 * a / b


def verify(claim):
    calc = claim["calculation"]
    if calc is None:
        return {"status": "not_applicable", "label": LABELS["not_applicable"]}
    if not isinstance(calc, dict) or calc.get("operation") not in OPS:
        raise ValueError("허용된 계산법이 아닙니다.")
    op = calc["operation"]
    length, unit = OPS[op]
    values = calc.get("values")
    if not isinstance(values, list) or len(values) != length or calc.get("unit") != unit:
        raise ValueError("피연산자 개수 또는 단위가 계산법과 맞지 않습니다.")
    vals = list(map(number, values))
    reported, tolerance = number(calc.get("reported")), number(calc.get("tolerance"))
    if tolerance < 0:
        raise ValueError("허용 오차는 음수일 수 없습니다.")
    observed = percentage(*vals[:2])
    formula = f"100 × {values[0]} / {values[1]}"
    if op == "difference_pp":
        observed -= percentage(*vals[2:])
        formula += f" − 100 × {values[2]} / {values[3]}"
    status = "match" if abs(observed - reported) <= tolerance else "mismatch"
    return {"status": status, "label": LABELS[status], "observed": display(observed),
            "observedExact": str(observed), "reported": calc["reported"],
            "tolerance": calc["tolerance"], "formula": formula, "unit": unit}


def load_claims(path):
    rows = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(rows, list):
        raise ValueError("주장 배열이 필요합니다.")
    known = set()
    items = []
    for c in rows:
        if not isinstance(c, dict):
            raise ValueError("각 주장은 객체여야 합니다.")
        for field in ("id", "topic", "statement", "source"):
            if not isinstance(c.get(field), str) or not c[field].strip():
                raise ValueError(f"필수 텍스트: {field}")
        for field in ("premises", "assumptions", "counterarguments"):
            if not isinstance(c.get(field), list) or not c[field] or any(
                not isinstance(x, str) or not x.strip() for x in c[field]
            ):
                raise ValueError(f"비어 있지 않은 텍스트 목록: {field}")
        if c["id"] in known or "calculation" not in c:
            raise ValueError("중복 ID 또는 누락된 계산 항목")
        known.add(c["id"])
        items.append({**c, "verification": verify(c)})
    return items


def handler_for(claims):
    body = json.dumps(claims, ensure_ascii=False).encode()
    class Handler(BaseHTTPRequestHandler):
        routes = {
            "/": ("text/html; charset=utf-8", (ROOT / "index.html").read_bytes()),
            "/app.js": ("text/javascript; charset=utf-8", (ROOT / "app.js").read_bytes()),
            "/style.css": ("text/css; charset=utf-8", (ROOT / "style.css").read_bytes()),
            "/api/claims": ("application/json; charset=utf-8", body),
        }

        def do_GET(self):
            if self.headers.get("Host") != f"127.0.0.1:{self.server.server_port}":
                self.send_error(400, "Unexpected Host")
                return
            route = self.routes.get(self.path)
            if not route:
                self.send_error(404, "Not Found")
                return
            content_type, content = route
            self.send_response(200)
            self.send_header("Content-Type", content_type)
            self.send_header("Content-Length", str(len(content)))
            self.send_header("Cache-Control", "no-store")
            self.send_header("X-Content-Type-Options", "nosniff")
            self.send_header("Content-Security-Policy", "default-src 'self'; base-uri 'none'; frame-ancestors 'none'")
            self.end_headers()
            self.wfile.write(content)

    return Handler


def main():
    parser = argparse.ArgumentParser(description="주장 검증 노트 · 로컬·읽기 전용")
    parser.add_argument("--data", type=Path, default=ROOT / "claims.json")
    parser.add_argument("--port", type=int, default=8765)
    parser.add_argument("--verify", action="store_true", help="서버 없이 계산 결과를 JSON으로 출력")
    args = parser.parse_args()
    try:
        claims = load_claims(args.data)
    except (ValueError, OSError, TypeError, ArithmeticError) as err:
        parser.exit(2, f"입력 오류: {err}\n")
    if args.verify:
        print(json.dumps([{"id": c["id"], **c["verification"]} for c in claims], ensure_ascii=True, indent=2))
        return
    with ThreadingHTTPServer(("127.0.0.1", args.port), handler_for(claims)) as server:
        print(f"주장 검증 노트: http://127.0.0.1:{server.server_port}", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()

