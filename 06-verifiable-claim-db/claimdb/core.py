"""주장 레코드를 읽고, 검사하고, 상태를 판정한다. 표준 라이브러리만 쓴다."""
import hashlib
import json
import re
import shutil
import subprocess
from fractions import Fraction
from pathlib import Path

from .checks import FUNCTIONS

ROOT = Path(__file__).resolve().parent
CLAIMS_DIR = ROOT / "claims"

STATUSES = ("supported", "arithmetic_only", "mixed", "contradicted", "unverified")
SOURCE_STATUSES = ("primary_confirmed", "secondary_confirmed", "unchecked", "contradicted")
SOURCE_ROLES = ("claimed_in", "primary", "secondary")
REQUIRED = ("claim_id", "text", "qualifiers", "premises", "sources",
            "source_check", "checks", "status", "counter_refs", "history")
QUALIFIER_KEYS = ("time", "scope", "unit")
ID_RE = re.compile(r"^[A-Z0-9]+(-[A-Z0-9]+)+$")
NUM_RE = re.compile(r"^-?\d+(\.\d+)?$")
FORBIDDEN_LEAN = re.compile(r"\b(sorry|admit|axiom)\b")


class ClaimError(ValueError):
    """레코드 형식이 잘못되었을 때."""


def inputs_digest(inputs):
    """입력값의 정규화 JSON(키 정렬, 공백 없음, UTF-8)에 대한 SHA-256."""
    canonical = json.dumps(inputs, sort_keys=True, separators=(",", ":"), ensure_ascii=False)
    return hashlib.sha256(canonical.encode("utf-8")).hexdigest()


def load_claims(directory=CLAIMS_DIR):
    claims = []
    for path in sorted(Path(directory).glob("*.json")):
        with open(path, encoding="utf-8") as fh:
            data = json.load(fh)
        records = data if isinstance(data, list) else [data]
        for record in records:
            record["_file"] = path.name
            claims.append(record)
    return claims


def _need(cond, claim_id, message):
    if not cond:
        raise ClaimError(f"{claim_id}: {message}")


def validate(claims):
    """스키마(schema/claim.schema.json)의 핵심 규칙을 의존성 없이 확인한다."""
    ids = set()
    for c in claims:
        cid = c.get("claim_id", "?")
        for key in REQUIRED:
            _need(key in c, cid, f"필수 필드 {key} 없음")
        _need(bool(ID_RE.match(cid)), cid, "claim_id 형식은 대문자·숫자와 하이픈(예: KFM-PB-BASE)")
        _need(cid not in ids, cid, "claim_id 중복")
        ids.add(cid)
        for key in QUALIFIER_KEYS:
            _need(bool(c["qualifiers"].get(key)), cid, f"한정자 {key} 비어 있음")
        _need(len(c["sources"]) > 0, cid, "출처가 하나 이상 필요")
        for s in c["sources"]:
            _need(s.get("source_uri") or s.get("doi"), cid, "출처마다 source_uri 또는 doi 필요")
            _need(s.get("role") in SOURCE_ROLES, cid, f"출처 role은 {SOURCE_ROLES} 중 하나")
        _need(c["source_check"].get("status") in SOURCE_STATUSES, cid, "source_check.status 값 오류")
        _need(c["status"] in STATUSES, cid, f"status는 {STATUSES} 중 하나")
        _need(len(c["history"]) > 0, cid, "변경 이력이 하나 이상 필요")
        for chk in c["checks"]:
            kind = chk.get("kind")
            _need(kind in ("python", "lean"), cid, "check.kind는 python 또는 lean")
            if kind == "python":
                _need(chk.get("function") in FUNCTIONS, cid, f"등록되지 않은 함수 {chk.get('function')}")
                for key in ("inputs", "inputs_sha256", "expected", "tolerance"):
                    _need(key in chk, cid, f"python 검사에 {key} 없음")
                for name, value in chk["inputs"].items():
                    _need(isinstance(value, str) and NUM_RE.match(value), cid,
                          f"입력 {name}는 \"48.3\" 같은 숫자 문자열")
                for key in ("expected", "tolerance"):
                    _need(isinstance(chk[key], str) and NUM_RE.match(chk[key]), cid, f"{key}는 숫자 문자열")
            else:
                _need(chk.get("file") and chk.get("theorem"), cid, "lean 검사에 file과 theorem 필요")
    for c in claims:
        refs = [p.get("ref") for p in c["premises"]] + [x.get("ref") for x in c["counter_refs"]]
        for ref in refs:
            _need(ref is None or ref in ids, c["claim_id"], f"없는 주장 {ref}를 참조")
    return ids


def run_python_check(chk):
    digest = inputs_digest(chk["inputs"])
    if digest != chk["inputs_sha256"]:
        return {"result": "input_changed", "detail": f"입력 해시 불일치: 기록 {chk['inputs_sha256'][:12]}…, 현재 {digest[:12]}…"}
    args = {k: Fraction(v) for k, v in chk["inputs"].items()}
    value = FUNCTIONS[chk["function"]](**args)
    expected, tol = Fraction(chk["expected"]), Fraction(chk["tolerance"])
    ok = abs(value - expected) <= tol
    return {"result": "pass" if ok else "fail",
            "computed": f"{float(value):.6g}", "expected": chk["expected"], "tolerance": chk["tolerance"]}


def run_lean_check(chk, base_dir, compile_lean):
    path = Path(base_dir) / chk["file"]
    if not path.exists():
        return {"result": "fail", "detail": f"{chk['file']} 없음"}
    text = path.read_text(encoding="utf-8")
    if not re.search(rf"\btheorem\s+{re.escape(chk['theorem'])}\b", text):
        return {"result": "fail", "detail": f"정리 {chk['theorem']} 없음"}
    if FORBIDDEN_LEAN.search(re.sub(r"--.*", "", text)):
        return {"result": "fail", "detail": "sorry/admit/axiom 사용"}
    if not compile_lean:
        return {"result": "static_ok", "detail": "선언만 확인(컴파일은 --lean)"}
    lean = shutil.which("lean")
    if lean is None:
        return {"result": "fail", "detail": "--lean을 줬지만 lean 실행 파일이 없음"}
    try:
        proc = subprocess.run(
            [lean, path.name],
            cwd=path.parent,
            capture_output=True,
            text=True,
            timeout=60,
        )
    except subprocess.TimeoutExpired:
        return {"result": "fail", "detail": "Lean 컴파일 시간 초과(60초)"}
    if proc.returncode != 0:
        return {"result": "fail", "detail": (proc.stdout + proc.stderr)[-400:]}
    return {"result": "pass"}


def allowed_statuses(check_results, source_status, has_counter):
    """검사 결과와 출처 확인 상태로부터 허용되는 status 집합을 정한다.

    수치가 재현되지 않으면 supported로 적을 수 없고, 출처를 확인하지 않았으면
    계산이 맞아도 supported가 아니라 arithmetic_only다. 반론이 연결되어 있으면 mixed도 허용한다.
    """
    results = [r["result"] for r in check_results]
    if "input_changed" in results:
        return set()  # 입력이 바뀌면 사람이 다시 판정해야 한다
    if "fail" in results:
        allowed = {"contradicted", "mixed"}
    elif source_status == "contradicted":
        allowed = {"contradicted", "mixed"}
    elif source_status in ("primary_confirmed", "secondary_confirmed"):
        allowed = {"supported"}
    elif results:
        allowed = {"arithmetic_only"}
    else:
        allowed = {"unverified"}
    if has_counter:
        allowed.add("mixed")
    return allowed


def evaluate(claims, base_dir=ROOT, compile_lean=False):
    report = []
    for c in claims:
        results = []
        for chk in c["checks"]:
            if chk["kind"] == "python":
                res = run_python_check(chk)
            else:
                res = run_lean_check(chk, base_dir, compile_lean)
            res["check"] = chk.get("id", chk["kind"])
            res["kind"] = chk["kind"]
            results.append(res)
        allowed = allowed_statuses(results, c["source_check"]["status"], bool(c["counter_refs"]))
        report.append({
            "claim_id": c["claim_id"],
            "declared_status": c["status"],
            "allowed_statuses": sorted(allowed),
            "consistent": c["status"] in allowed,
            "checks": results,
        })
    return report


def dependents(claims):
    """claim_id → 그 주장을 전제로 쓰는 주장 목록 (역방향 간선)."""
    rev = {c["claim_id"]: set() for c in claims}
    for c in claims:
        for p in c["premises"]:
            if p.get("ref"):
                rev[p["ref"]].add(c["claim_id"])
    return rev


def affected(claims, changed_ids):
    """바뀐 주장과, 그것에 직·간접으로 기대는 주장 전체. 이 집합만 다시 평가하면 된다."""
    rev = dependents(claims)
    seen, stack = set(), list(changed_ids)
    while stack:
        cid = stack.pop()
        if cid in seen:
            continue
        seen.add(cid)
        stack.extend(rev.get(cid, ()))
    return sorted(seen)
