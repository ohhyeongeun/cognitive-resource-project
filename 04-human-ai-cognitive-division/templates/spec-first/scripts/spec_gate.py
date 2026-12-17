#!/usr/bin/env python3
"""명세 우선(Spec-First) 게이트.

PR의 기준 커밋(base)과 현재 작업 트리(head)에 있는 .lean 파일을 비교해
'명세'와 '증명'의 변경을 나눠 보여 준다.

- 명세: theorem/lemma 의 서술부(이름·가정·결론, `:=` 앞까지)와
  def/structure/abbrev/instance/axiom 선언 전체.
- 증명: theorem/lemma 의 `:=` 뒤.

명세가 바뀌었는데 PR에 사람이 붙인 승인 라벨(기본 `spec-approved`)이 없으면
실패한다. 또한 head의 .lean 파일에 sorry/admit 또는 새 axiom 선언이 있으면
실패한다. 외부 패키지가 필요 없다.

사용법:
  python3 scripts/spec_gate.py --base <commit> [--labels a,b] [--summary FILE]
"""
from __future__ import annotations

import argparse
import re
import subprocess
import sys
from pathlib import Path

DECL_RE = re.compile(
    r"^(?:(?:private|protected|noncomputable|partial|unsafe|@\[[^\]]*\])\s+)*"
    r"(theorem|lemma|def|abbrev|structure|class|instance|axiom|inductive|opaque)\b\s*([^\s(:{\[]*)",
    re.M,
)
PROOF_KINDS = {"theorem", "lemma"}
FORBIDDEN_RE = re.compile(r"(?<![\w.])(sorry|admit)(?![\w.])")


def strip_comments(src: str) -> str:
    # 블록 주석(중첩 포함)과 한 줄 주석을 지운다. 문자열 안의 '--'는 드물어서 무시.
    out, i, depth = [], 0, 0
    while i < len(src):
        if src.startswith("/-", i):
            depth += 1
            i += 2
            continue
        if depth and src.startswith("-/", i):
            depth -= 1
            i += 2
            continue
        if depth:
            if src[i] == "\n":
                out.append("\n")  # 줄 번호를 지키려고 줄바꿈은 남긴다
            i += 1
            continue
        if src.startswith("--", i):
            j = src.find("\n", i)
            i = len(src) if j < 0 else j
            continue
        out.append(src[i])
        i += 1
    return "".join(out)


def norm(text: str) -> str:
    return " ".join(text.split())


def split_decls(src: str) -> dict[str, tuple[str, str, str]]:
    """선언 이름 -> (종류, 명세, 증명)."""
    clean = strip_comments(src)
    matches = list(DECL_RE.finditer(clean))
    decls: dict[str, tuple[str, str, str]] = {}
    for k, m in enumerate(matches):
        end = matches[k + 1].start() if k + 1 < len(matches) else len(clean)
        body = clean[m.start():end]
        # namespace/end/section 줄은 선언 몸통에서 뺀다.
        body = re.split(r"^\s*(?:end|namespace|section|open|variable)\b", body, flags=re.M)[0]
        kind, name = m.group(1), m.group(2) or f"<anonymous@{m.start()}>"
        if kind in PROOF_KINDS and ":=" in body:
            stmt, proof = body.split(":=", 1)
        else:
            stmt, proof = body, ""
        decls[name] = (kind, norm(stmt), norm(proof))
    return decls


def lean_files_at(base: str) -> dict[str, str]:
    try:
        names = subprocess.run(
            ["git", "ls-tree", "-r", "--name-only", base],
            check=True, capture_output=True, text=True,
        ).stdout.split()
    except subprocess.CalledProcessError as e:
        sys.exit(f"기준 커밋을 읽지 못했어요: {e.stderr.strip()}")
    files = {}
    for n in names:
        if n.endswith(".lean") and not n.startswith(".lake/"):
            files[n] = subprocess.run(
                ["git", "show", f"{base}:{n}"], check=True, capture_output=True, text=True
            ).stdout
    return files


def lean_files_head(root: Path) -> dict[str, str]:
    return {
        str(p.relative_to(root)): p.read_text(encoding="utf-8")
        for p in sorted(root.rglob("*.lean"))
        if ".lake" not in p.parts
    }


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--base", required=True, help="비교 기준 커밋(보통 PR의 base sha)")
    ap.add_argument("--labels", default="", help="PR에 붙은 라벨, 쉼표 구분")
    ap.add_argument("--approve-label", default="spec-approved")
    ap.add_argument("--summary", help="결과를 덧붙일 마크다운 파일(GITHUB_STEP_SUMMARY)")
    ap.add_argument("--root", default=".")
    args = ap.parse_args()

    root = Path(args.root).resolve()
    before = {f: split_decls(s) for f, s in lean_files_at(args.base).items()}
    after_src = lean_files_head(root)
    after = {f: split_decls(s) for f, s in after_src.items()}

    spec_changes: list[str] = []
    proof_changes: list[str] = []
    for f in sorted(set(before) | set(after)):
        b, a = before.get(f, {}), after.get(f, {})
        for name in sorted(set(b) | set(a)):
            if name not in b:
                spec_changes.append(f"추가 `{name}` ({a[name][0]}, {f})")
            elif name not in a:
                spec_changes.append(f"삭제 `{name}` ({b[name][0]}, {f})")
            elif b[name][1] != a[name][1]:
                spec_changes.append(f"변경 `{name}` ({a[name][0]}, {f})")
            elif b[name][2] != a[name][2]:
                proof_changes.append(f"`{name}` ({f})")

    problems: list[str] = []
    for f, src in after_src.items():
        clean = strip_comments(src)
        for lineno, line in enumerate(clean.splitlines(), 1):
            if FORBIDDEN_RE.search(line):
                problems.append(f"{f}:{lineno} 에 sorry/admit 이 있어요")
            if re.match(r"^\s*axiom\b", line):
                problems.append(f"{f}:{lineno} 에 axiom 선언이 있어요 (명세 승인과 별도로 검토 필요)")

    labels = {l.strip() for l in args.labels.split(",") if l.strip()}
    approved = args.approve_label in labels
    if spec_changes and not approved:
        problems.append(
            f"명세가 {len(spec_changes)}곳 바뀌었는데 `{args.approve_label}` 라벨이 없어요. "
            "사람이 명세를 읽고 라벨을 붙여야 통과해요."
        )

    lines = ["## 명세 우선 게이트", ""]
    lines.append(f"- 명세 변경: {len(spec_changes)}곳" + (" (승인 라벨 있음)" if approved and spec_changes else ""))
    lines += [f"  - {c}" for c in spec_changes]
    lines.append(f"- 증명만 바뀐 선언: {len(proof_changes)}곳 (Lean 커널이 확인)")
    lines += [f"  - {c}" for c in proof_changes]
    if problems:
        lines += ["", "### 막힌 이유"] + [f"- {p}" for p in problems]
    else:
        lines += ["", "통과했어요."]
    report = "\n".join(lines) + "\n"
    print(report)
    if args.summary:
        with open(args.summary, "a", encoding="utf-8") as fh:
            fh.write(report)
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
