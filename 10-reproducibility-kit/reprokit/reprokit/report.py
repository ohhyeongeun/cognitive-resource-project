"""스코어카드 판정과 scorecard.json, diff-report.html 출력."""

from __future__ import annotations

import html
import json
import os
import re
from datetime import datetime, timezone

from . import __version__

ADVICE = {
    "E_MANIFEST_MISSING": "저장소 루트에 repro.yaml을 두세요. `reprokit init`이 틀을 만들어 줍니다.",
    "E_MANIFEST_INVALID": "repro.yaml 형식 오류를 고치세요. 메시지에 문제 위치가 있습니다.",
    "E_REFERENCE_MISSING": "outputs의 reference 경로에 논문 표·지표의 참조 결과 파일을 커밋하세요.",
    "W_NO_REFERENCE": "논문 핵심 수치를 JSON·CSV 참조 파일로 남겨 두면 수치 비교가 가능합니다.",
    "E_LOCKFILE_MISSING": "의존성 버전을 고정한 잠금파일(uv.lock, poetry.lock, renv.lock, lean-toolchain+lake-manifest.json 등)을 커밋하세요.",
    "W_LOCK_PARTIAL": "requirements.txt의 모든 항목을 == 로 고정하거나 잠금파일을 생성하세요.",
    "W_SEED_UNPINNED": "난수를 쓰는 곳에서 시드를 고정하고 repro.yaml에 seed를 적으세요.",
    "W_SEED_UNDECLARED": "코드의 시드 값을 repro.yaml의 seed에도 적어 두세요.",
    "W_SEED_NOT_READ": "코드가 REPROKIT_SEED 환경변수나 명세의 seed 값을 읽어 시드를 고정하도록 하세요.",
    "E_DATA_CHECKSUM": "데이터 파일이 바뀌었거나 없습니다. 원본을 복구하거나 체크섬을 갱신하고 변경 이유를 기록하세요.",
    "W_CHECKSUM_UNDECLARED": "data 항목마다 sha256을 적어 두세요 (리포트의 '현재' 값을 쓸 수 있습니다).",
    "E_HARDCODED_PATH": "로컬 절대 경로를 저장소 기준 상대 경로나 설정값으로 바꾸세요.",
    "E_TOOLCHAIN_MISSING": "실행 도구를 컨테이너(Dockerfile·devcontainer.json)에 담거나, 버전 고정 파일과 설치 방법을 README에 적으세요.",
    "E_SETUP_FAILED": "setup 명령이 깨끗한 환경에서 실패했습니다. 잠금파일 기준으로 설치되는지 확인하세요.",
    "E_RUN_EXIT": "엔트리포인트가 0이 아닌 코드로 끝났습니다. 리포트의 stderr 끝부분을 보세요.",
    "E_TIMEOUT": "시간 상한을 넘었습니다. smoke 블록으로 소형 데이터 경로를 만들어 두세요.",
    "E_OUTPUT_MISSING": "명세에 적은 산출물이 실행 후 생기지 않았습니다. 경로와 생성 단계를 확인하세요.",
    "E_NUMERIC_DRIFT": "허용 오차를 넘는 수치 차이가 있습니다. 시드·스레드 수·라이브러리 버전을 확인하고, 의도한 변경이면 참조 결과를 갱신하세요.",
    "W_NONDETERMINISTIC": "같은 조건으로 두 번 돌린 산출물이 바이트 단위로 다릅니다. 비결정적 연산이나 시각·경로가 산출물에 들어가는지 보세요.",
    "W_NETWORK_OPEN": "네트워크를 끊지 못한 채 실행했습니다. 외부 다운로드에 기대는 단계가 없는지 확인하세요.",
}

ACM_NOTE = ("ACM Artifact Review and Badging v1.1의 배지는 심사위원이 부여한다. "
            "reprokit의 판정은 심사 전 자동 점검 결과이며 배지가 아니다.")


def _archive_ids(repo: str, spec) -> dict:
    ids = {"doi": None, "swhid": None}
    if spec is not None and spec.archive:
        ids["doi"] = spec.archive.get("doi")
        ids["swhid"] = spec.archive.get("swhid")
    for name in (".zenodo.json", "CITATION.cff"):
        path = os.path.join(repo, name)
        if ids["doi"] is None and os.path.exists(path):
            with open(path, encoding="utf-8", errors="replace") as fh:
                m = re.search(r"10\.\d{4,9}/[^\s\"']+", fh.read())
            if m:
                ids["doi"] = m.group(0)
    return ids


def score(repo: str, spec, findings, run_result, diffs, nondeterministic, mode_note=None,
          repeat_results=None) -> dict:
    codes = []
    checks: dict = {}
    for f in findings:
        checks[f.check] = f.status
        if f.code:
            codes.append(f.code)
    static_fail = any(f.status == "fail" for f in findings)

    if run_result is None:
        acm_level = "not_evaluated"
        checks["isolated_run"] = "skip"
    else:
        checks["isolated_run"] = run_result.mode
        checks["network_isolated"] = run_result.network_isolated
        checks["exit_code"] = run_result.exit_code
        if not run_result.network_isolated:
            codes.append("W_NETWORK_OPEN")
        if not run_result.setup_ok:
            codes.append("E_SETUP_FAILED")
        elif run_result.timed_out:
            codes.append("E_TIMEOUT")
        elif run_result.exit_code != 0 and not (run_result.exit_code == 127 and checks.get("toolchain") == "fail"):
            codes.append("E_RUN_EXIT")
        ran_ok = run_result.setup_ok and not run_result.timed_out and run_result.exit_code == 0
        missing = [d for d in diffs if d.status in ("missing", "error")]
        if missing:
            codes.append("E_OUTPUT_MISSING")
        compared = [d for d in diffs if d.status in ("match", "drift")]
        drift = [d for d in compared if d.status == "drift"]
        if drift:
            codes.append("E_NUMERIC_DRIFT")
        if any(d.status == "no_reference" for d in diffs):
            codes.append("W_NO_REFERENCE")
        if nondeterministic:
            codes.append("W_NONDETERMINISTIC")
        # 반복 실행(runs>1)도 판정에 포함한다: 뒤 실행의 setup 실패·시간 초과·
        # 비정상 종료·산출물 누락은 첫 실행이 맞아도 재현 실패다.
        repeat_failed = False
        if repeat_results:
            repeat_checks = []
            for index, repeat in enumerate(repeat_results, start=2):
                missing_repeat: list[str] = []
                if not repeat.setup_ok:
                    codes.append("E_SETUP_FAILED")
                    repeat_failed = True
                elif repeat.timed_out:
                    codes.append("E_TIMEOUT")
                    repeat_failed = True
                elif repeat.exit_code != 0:
                    codes.append("E_RUN_EXIT")
                    repeat_failed = True
                elif spec is not None and repeat.workdir:
                    missing_repeat = [o.path for o in spec.outputs
                                      if not os.path.exists(os.path.join(repeat.workdir, o.path))]
                    if missing_repeat:
                        codes.append("E_OUTPUT_MISSING")
                        repeat_failed = True
                repeat_checks.append({
                    "run": index,
                    "exit_code": repeat.exit_code,
                    "timed_out": repeat.timed_out,
                    "setup_ok": repeat.setup_ok,
                    "missing_outputs": missing_repeat,
                })
            checks["repeat_runs"] = repeat_checks
        checks["numeric_diff"] = {
            "matched": sum(d.matched for d in compared),
            "total": sum(d.total for d in compared),
            "max_abs_err": max((d.max_abs_err for d in compared), default=0.0),
            "max_rel_err": max((d.max_rel_err for d in compared), default=0.0),
        }
        # results_matched는 선언한 산출물 전부가 참조 결과와 비교돼 일치할 때만.
        # 일부만 비교됐거나(no_reference 등) 비교 자체가 없으면 functional_pass다.
        declared = len(spec.outputs) if spec is not None else len(diffs)
        all_matched = bool(diffs) and len(diffs) >= declared and all(d.status == "match" for d in diffs)
        if not ran_ok or missing or repeat_failed:
            acm_level = "fail"
        elif all_matched:
            acm_level = "results_matched"
        else:
            acm_level = "functional_pass"

    if acm_level == "results_matched" and not static_fail:
        grade = "Pass"
    elif acm_level in ("results_matched", "functional_pass"):
        grade = "Partial"
    else:
        grade = "Fail"

    seen = []
    for c in codes:
        if c not in seen:
            seen.append(c)
    card = {
        "schema": "reprokit/v0.1",
        "tool": f"reprokit {__version__}",
        "generated_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "target": os.path.basename(os.path.abspath(repo)),
        "spec": os.path.basename(spec.path) if spec is not None and spec.path else None,
        "grade": grade,
        "acm_level": acm_level,
        "acm_alignment": {
            "artifacts_evaluated_functional": "candidate" if acm_level in ("functional_pass", "results_matched") else "no",
            "results_reproduced": "candidate" if acm_level == "results_matched" else "no",
            "note": ACM_NOTE,
        },
        "checks": checks,
        "causes": [{"code": c, "advice": ADVICE.get(c, "")} for c in seen],
        "findings": [f.as_dict() for f in findings],
        "outputs": [d.as_dict() for d in diffs],
        "run": run_result.as_dict() if run_result else None,
        "artifacts": _archive_ids(repo, spec),
        "duration_sec": round(run_result.duration_sec, 2) if run_result else 0,
    }
    if mode_note:
        card["notes"] = [mode_note]
    return card


STATUS_COLOR = {"pass": "#1b7f3b", "warn": "#9a6700", "fail": "#b42318", "skip": "#6b7280",
                "match": "#1b7f3b", "drift": "#b42318", "missing": "#b42318", "error": "#b42318",
                "no_reference": "#6b7280"}
GRADE_COLOR = {"Pass": "#1b7f3b", "Partial": "#9a6700", "Fail": "#b42318"}


def _e(value) -> str:
    return html.escape(str(value), quote=True)


def render_html(card: dict, stdout_tail: str = "", stderr_tail: str = "") -> str:
    rows = []
    for f in card["findings"]:
        color = STATUS_COLOR.get(f["status"], "#333")
        details = "".join(f"<li><code>{_e(d)}</code></li>" for d in f.get("details", []))
        rows.append(
            f"<tr><td>{_e(f['check'])}</td><td style='color:{color};font-weight:600'>{_e(f['status'])}</td>"
            f"<td>{_e(f.get('code', ''))}</td><td>{_e(f['message'])}{'<ul>' + details + '</ul>' if details else ''}</td></tr>"
        )
    out_rows = []
    for d in card["outputs"]:
        color = STATUS_COLOR.get(d["status"], "#333")
        mism = "".join(
            f"<tr><td><code>{_e(m['key'])}</code></td><td>{_e(m['expected'])}</td><td>{_e(m['actual'])}</td>"
            f"<td>{_e(m['abs_err'])}</td><td>{_e(m['rel_err'])}</td></tr>"
            for m in d.get("mismatches", [])
        )
        table = (f"<table class='inner'><tr><th>항목</th><th>기대</th><th>실제</th><th>절대 오차</th>"
                 f"<th>상대 오차</th></tr>{mism}</table>") if mism else ""
        out_rows.append(
            f"<tr><td><code>{_e(d['path'])}</code></td><td>{_e(d['type'])}</td>"
            f"<td style='color:{color};font-weight:600'>{_e(d['status'])}</td>"
            f"<td>{_e(d['matched'])}/{_e(d['total'])}</td><td>{_e(d['max_rel_err'])}</td>"
            f"<td>{_e(d['message'])}{table}</td></tr>"
        )
    causes = "".join(f"<li><b>{_e(c['code'])}</b> — {_e(c['advice'])}</li>" for c in card["causes"]) or "<li>없음</li>"
    run = card.get("run") or {}
    nd = card["checks"].get("numeric_diff", {})
    logs = ""
    if stdout_tail or stderr_tail:
        logs = (f"<h2>실행 로그 (끝부분)</h2><h3>stdout</h3><pre>{_e(stdout_tail[-4000:])}</pre>"
                f"<h3>stderr</h3><pre>{_e(stderr_tail[-4000:])}</pre>")
    grade_color = GRADE_COLOR.get(card["grade"], "#333")
    return f"""<!DOCTYPE html>
<html lang="ko"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>reprokit 점검 리포트 — {_e(card['target'])}</title>
<style>
body{{font-family:system-ui,-apple-system,"Noto Sans KR",sans-serif;max-width:1000px;margin:2rem auto;padding:0 1rem;color:#1f2328;line-height:1.5}}
table{{border-collapse:collapse;width:100%;margin:.5rem 0 1.5rem}}td,th{{border:1px solid #d0d7de;padding:.4rem .5rem;vertical-align:top;text-align:left}}
th{{background:#f6f8fa}}table.inner{{font-size:.85em;margin:.4rem 0 0}}code,pre{{font-family:ui-monospace,monospace;font-size:.85em}}
pre{{background:#f6f8fa;padding:.75rem;overflow:auto;white-space:pre-wrap}}.grade{{font-size:1.6rem;font-weight:700;color:{grade_color}}}
.kpi{{display:flex;gap:1rem;flex-wrap:wrap}}.kpi div{{border:1px solid #d0d7de;border-radius:6px;padding:.5rem .8rem}}
</style></head><body>
<h1>reprokit 점검 리포트</h1>
<p>대상 <code>{_e(card['target'])}</code> · 명세 <code>{_e(card['spec'])}</code> · {_e(card['generated_at'])} · {_e(card['tool'])}</p>
<div class="kpi">
<div>등급<br><span class="grade">{_e(card['grade'])}</span></div>
<div>수준<br><b>{_e(card['acm_level'])}</b></div>
<div>종료 코드<br><b>{_e(run.get('exit_code'))}</b></div>
<div>수치 일치<br><b>{_e(nd.get('matched', '-'))}/{_e(nd.get('total', '-'))}</b></div>
<div>실행 방식<br><b>{_e(run.get('mode', '-'))}</b>{' · 네트워크 차단' if run.get('network_isolated') else ''}</div>
<div>소요<br><b>{_e(card['duration_sec'])}초</b></div>
</div>
<p><small>{_e(card['acm_alignment']['note'])}</small></p>
<h2>실패 원인과 권고</h2><ul>{causes}</ul>
<h2>정적 점검</h2>
<table><tr><th>점검</th><th>상태</th><th>코드</th><th>내용</th></tr>{''.join(rows)}</table>
<h2>산출물 비교</h2>
<table><tr><th>산출물</th><th>형식</th><th>상태</th><th>일치</th><th>최대 상대 오차</th><th>내용</th></tr>{''.join(out_rows) or '<tr><td colspan=6>비교한 산출물이 없습니다</td></tr>'}</table>
{logs}
</body></html>
"""


def write_reports(card: dict, out_dir: str, stdout_tail: str = "", stderr_tail: str = "") -> tuple[str, str]:
    os.makedirs(out_dir, exist_ok=True)
    json_path = os.path.join(out_dir, "scorecard.json")
    html_path = os.path.join(out_dir, "diff-report.html")
    with open(json_path, "w", encoding="utf-8") as fh:
        json.dump(card, fh, ensure_ascii=False, indent=2)
        fh.write("\n")
    with open(html_path, "w", encoding="utf-8") as fh:
        fh.write(render_html(card, stdout_tail, stderr_tail))
    return json_path, html_path
