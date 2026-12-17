"""reprokit 명령줄.

    reprokit audit <repo> [--spec repro.yaml] [--tolerance 1e-4] [--out ./audit-report/]
    reprokit init <repo>
"""

from __future__ import annotations

import argparse
import os
import shutil
import sys

from . import __version__
from .diff import compare_output, compare_runs
from .report import score, write_reports
from .runner import execute
from .spec import TEMPLATE, SpecError, load_spec
from .static import run_static

EXIT = {"Pass": 0, "Partial": 1, "Fail": 2}


def _find_spec(repo: str, given: str | None) -> str | None:
    if given:
        return given if os.path.isabs(given) or os.path.exists(given) else os.path.join(repo, given)
    for name in ("repro.yaml", "repro.yml", "repro.json"):
        path = os.path.join(repo, name)
        if os.path.exists(path):
            return path
    return None


def audit(args: argparse.Namespace) -> int:
    repo = os.path.abspath(args.repo)
    if not os.path.isdir(repo):
        print(f"저장소 폴더가 없습니다: {repo}", file=sys.stderr)
        return 3
    spec_path = _find_spec(repo, args.spec)
    spec, spec_error = None, None
    if spec_path:
        if not os.path.exists(spec_path):
            spec_error = f"명세 파일이 없습니다: {spec_path}"
        else:
            try:
                spec = load_spec(spec_path, smoke=args.smoke)
            except (SpecError, ValueError, OSError) as exc:
                spec_error = f"{os.path.basename(spec_path)}: {exc}"
    if spec is not None:
        if args.tolerance is not None:
            spec.tolerance = args.tolerance
        if args.rel_tolerance is not None:
            spec.rel_tolerance = args.rel_tolerance
        if args.runs is not None:
            spec.runs = args.runs
        if args.timeout is not None:
            spec.timeout_sec = args.timeout

    findings = run_static(repo, spec, spec_error)
    if spec is not None and args.isolation == "docker":
        # 컨테이너 안의 도구는 호스트 PATH로 확인할 수 없다
        findings = [f for f in findings if f.check != "toolchain"]

    run_result, diffs, nondet, repeat_results = None, [], [], []
    kept_dirs = []
    if spec is not None and not args.static_only:
        atol = spec.tolerance if spec.tolerance is not None else 1e-6
        rtol = spec.rel_tolerance if spec.rel_tolerance is not None else atol
        run_result = execute(repo, spec, args.isolation)
        if run_result.workdir:
            kept_dirs.append(os.path.dirname(run_result.workdir))
        if run_result.setup_ok and run_result.workdir:
            diffs = [compare_output(run_result.workdir, repo, o, atol, rtol, args.min_ssim) for o in spec.outputs]
        if spec.runs > 1 and run_result.setup_ok and not run_result.timed_out \
                and run_result.exit_code == 0 and run_result.workdir:
            for _ in range(spec.runs - 1):
                again = execute(repo, spec, args.isolation)
                # 뒤 실행의 실패도 판정에 들어가므로 결과 자체를 모두 넘긴다
                repeat_results.append(again)
                if again.workdir:
                    kept_dirs.append(os.path.dirname(again.workdir))
                if again.setup_ok and not again.timed_out and again.exit_code == 0 and again.workdir:
                    for path in compare_runs(run_result.workdir, again.workdir, spec.outputs):
                        if path not in nondet:
                            nondet.append(path)
    card = score(repo, spec, findings, run_result, diffs, nondet, repeat_results=repeat_results)
    json_path, html_path = write_reports(
        card, args.out,
        run_result.stdout_tail if run_result else "",
        run_result.stderr_tail if run_result else "",
    )
    if not args.keep_workdir:
        for d in kept_dirs:
            if d and os.path.basename(d).startswith("reprokit-"):
                shutil.rmtree(d, ignore_errors=True)

    nd = card["checks"].get("numeric_diff")
    summary = f"[reprokit] {card['grade']} ({card['acm_level']})"
    if nd and nd["total"]:
        summary += f" · 수치 {nd['matched']}/{nd['total']} 일치"
    if card["causes"]:
        summary += " · 원인: " + ", ".join(c["code"] for c in card["causes"])
    print(summary)
    print(f"[reprokit] {json_path}")
    print(f"[reprokit] {html_path}")
    return EXIT[card["grade"]] if not args.no_fail else 0


def init(args: argparse.Namespace) -> int:
    path = os.path.join(os.path.abspath(args.repo), "repro.yaml")
    if os.path.exists(path) and not args.force:
        print(f"이미 있습니다: {path} (--force로 덮어쓰기)", file=sys.stderr)
        return 1
    with open(path, "w", encoding="utf-8") as fh:
        fh.write(TEMPLATE)
    print(f"[reprokit] 명세 틀을 만들었습니다: {path}")
    return 0


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(prog="reprokit", description="연구 코드 재현성 자동 점검 키트")
    parser.add_argument("--version", action="version", version=f"reprokit {__version__}")
    sub = parser.add_subparsers(dest="command", required=True)

    a = sub.add_parser("audit", help="정적 점검, 격리 재실행, 결과 대조, 스코어카드 출력")
    a.add_argument("repo")
    a.add_argument("--spec", help="명세 파일 (기본: 저장소의 repro.yaml)")
    a.add_argument("--tolerance", type=float, help="절대 허용 오차 ε (명세보다 우선)")
    a.add_argument("--rel-tolerance", type=float, help="상대 허용 오차 (기본: --tolerance와 같음)")
    a.add_argument("--out", default="audit-report", help="리포트 폴더")
    a.add_argument("--isolation", choices=["auto", "local", "docker"], default="auto")
    a.add_argument("--runs", type=int, help="반복 실행 횟수 (2 이상이면 실행 간 산출물도 비교)")
    a.add_argument("--timeout", type=int, help="실행 시간 상한(초)")
    a.add_argument("--smoke", action="store_true", help="명세의 smoke 블록으로 실행")
    a.add_argument("--static-only", action="store_true", help="실행하지 않고 정적 점검만")
    a.add_argument("--min-ssim", type=float, default=0.99, help="이미지 일치 기준 SSIM")
    a.add_argument("--keep-workdir", action="store_true", help="임시 실행 폴더를 지우지 않음")
    a.add_argument("--no-fail", action="store_true", help="등급과 상관없이 종료 코드 0")
    a.set_defaults(func=audit)

    i = sub.add_parser("init", help="repro.yaml 틀 만들기")
    i.add_argument("repo", nargs="?", default=".")
    i.add_argument("--force", action="store_true")
    i.set_defaults(func=init)
    return parser


def main(argv: list[str] | None = None) -> int:
    args = build_parser().parse_args(argv)
    return args.func(args)


if __name__ == "__main__":
    raise SystemExit(main())
