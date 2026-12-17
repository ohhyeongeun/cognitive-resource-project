"""실행 전 정적 점검: 명세, 잠금파일, 시드, 데이터 체크섬, 하드코딩 경로, 도구."""

from __future__ import annotations

import hashlib
import os
import re
import shutil
from dataclasses import dataclass, field
from typing import Iterable

from .spec import Spec

SKIP_DIRS = {".git", ".hg", ".svn", "node_modules", ".venv", "venv", "__pycache__",
             ".lake", ".mypy_cache", ".pytest_cache", ".tox", "build", "dist"}
SOURCE_EXT = {".py", ".r", ".R", ".rmd", ".Rmd", ".ipynb", ".jl", ".m", ".sh", ".do",
              ".js", ".ts", ".lean", ".yaml", ".yml", ".toml", ".cfg", ".ini", ".json"}
MAX_SCAN_BYTES = 2_000_000

# 잠금파일: (경로, 생태계). 버전이 고정된 파일만 '잠금'으로 친다.
LOCKFILES = [
    ("uv.lock", "python"), ("poetry.lock", "python"), ("Pipfile.lock", "python"),
    ("pdm.lock", "python"), ("conda-lock.yml", "conda"), ("requirements.lock", "python"),
    ("renv.lock", "r"), ("Manifest.toml", "julia"), ("package-lock.json", "node"),
    ("pnpm-lock.yaml", "node"), ("yarn.lock", "node"), ("Cargo.lock", "rust"),
    ("go.sum", "go"), ("lake-manifest.json", "lean"),
]
TOOLCHAIN_PINS = [("lean-toolchain", "lean"), ("rust-toolchain.toml", "rust"),
                  ("rust-toolchain", "rust"), (".python-version", "python"),
                  (".tool-versions", "asdf"), ("Dockerfile", "container"),
                  (".devcontainer/devcontainer.json", "container"),
                  ("devcontainer.json", "container")]

ABS_PATH_RE = re.compile(
    r"""(?P<q>["'])(?P<path>(?:/(?:home|Users|mnt|media|Volumes|scratch|data|net|gpfs)/[^"'\s]+)"""
    r"""|(?:[A-Za-z]:\\\\?[^"'\s]+)|(?:~/[^"'\s]+))(?P=q)"""
)
SEED_USE_RE = re.compile(
    r"\b(np\.random|numpy\.random|torch\.|tf\.random|random\.(random|choice|shuffle|randint|sample)"
    r"|sample\(|runif\(|rnorm\(|set\.seed|jax\.random|sklearn\.model_selection)"
)
SEED_SET_RE = re.compile(
    r"(random\.seed\(|np\.random\.seed\(|default_rng\(\s*\d|manual_seed\(|set_seed\(|set\.seed\(|"
    r"tf\.random\.set_seed\(|random_state\s*=\s*\d|PRNGKey\(\s*\d|REPROKIT_SEED)"
)


@dataclass
class Finding:
    check: str
    status: str  # pass | warn | fail | skip
    code: str | None = None
    message: str = ""
    details: list[str] = field(default_factory=list)

    def as_dict(self) -> dict:
        out = {"check": self.check, "status": self.status, "message": self.message}
        if self.code:
            out["code"] = self.code
        if self.details:
            out["details"] = self.details
        return out


def sha256_file(path: str) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as fh:
        for chunk in iter(lambda: fh.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def iter_source_files(root: str) -> Iterable[str]:
    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = sorted(d for d in dirnames if d not in SKIP_DIRS and not d.startswith(".reprokit"))
        for name in sorted(filenames):
            ext = os.path.splitext(name)[1]
            if ext in SOURCE_EXT or name in ("Makefile", "Snakefile"):
                full = os.path.join(dirpath, name)
                try:
                    if os.path.getsize(full) <= MAX_SCAN_BYTES:
                        yield full
                except OSError:
                    continue


def _read_text(path: str) -> str:
    try:
        with open(path, encoding="utf-8", errors="replace") as fh:
            return fh.read()
    except OSError:
        return ""


def check_manifest(repo: str, spec: Spec | None, spec_error: str | None) -> Finding:
    if spec_error:
        return Finding("manifest", "fail", "E_MANIFEST_INVALID", spec_error)
    if spec is None:
        return Finding("manifest", "fail", "E_MANIFEST_MISSING",
                       "repro.yaml이 없어 실행·결과 비교를 하지 못하고 정적 점검만 했습니다")
    details = []
    status = "pass"
    if not spec.outputs:
        status = "warn"
        details.append("outputs가 비어 있어 결과 비교를 할 수 없습니다")
    elif not any(o.reference for o in spec.outputs):
        status = "warn"
        details.append("참조 결과(reference)가 하나도 없어 수치 비교를 할 수 없습니다")
    for out in spec.outputs:
        if out.reference and not os.path.exists(os.path.join(repo, out.reference)):
            status = "fail"
            details.append(f"참조 파일 없음: {out.reference}")
    code = None if status == "pass" else ("E_REFERENCE_MISSING" if status == "fail" else "W_NO_REFERENCE")
    return Finding("manifest", status, code, "명세를 읽었습니다", details)


def check_lockfile(repo: str, spec: Spec | None) -> Finding:
    found = []
    if spec and spec.lockfile:
        if os.path.exists(os.path.join(repo, spec.lockfile)):
            found.append(spec.lockfile)
        else:
            return Finding("lockfile", "fail", "E_LOCKFILE_MISSING",
                           f"명세의 lockfile이 없습니다: {spec.lockfile}")
    for name, _eco in LOCKFILES:
        if os.path.exists(os.path.join(repo, name)):
            found.append(name)
    req = os.path.join(repo, "requirements.txt")
    unpinned = []
    if os.path.exists(req):
        for line in _read_text(req).splitlines():
            line = line.split("#", 1)[0].strip()
            if not line or line.startswith(("-", "--")):
                continue
            if "==" in line or "@" in line:
                continue
            unpinned.append(line)
        if not unpinned:
            found.append("requirements.txt (모두 == 고정)")
    env_yml = os.path.join(repo, "environment.yml")
    if os.path.exists(env_yml) and "=" in _read_text(env_yml):
        found.append("environment.yml (버전 표기 있음)")
    pins = [name for name, _ in TOOLCHAIN_PINS if os.path.exists(os.path.join(repo, name))]
    details = [f"잠금: {f}" for f in found] + [f"도구 버전 고정: {p}" for p in pins]
    if unpinned:
        details.append("requirements.txt에서 버전이 고정되지 않은 항목: " + ", ".join(unpinned[:10]))
    if found and not unpinned:
        return Finding("lockfile", "pass", None, "의존성 잠금파일이 있습니다", details)
    if found or pins:
        return Finding("lockfile", "warn", "W_LOCK_PARTIAL", "일부 의존성 버전만 고정되어 있습니다", details)
    lean_files = any(f.endswith(".lean") for f in iter_source_files(repo))
    if lean_files:
        details.append("Lean 파일이 있으나 lean-toolchain·lakefile·lake-manifest.json이 없습니다")
    return Finding("lockfile", "fail", "E_LOCKFILE_MISSING",
                   "의존성 버전을 고정한 파일이 없습니다", details)


def check_seed(repo: str, spec: Spec | None) -> Finding:
    uses, sets = [], []
    for path in iter_source_files(repo):
        if path.endswith((".json", ".yaml", ".yml", ".toml", ".cfg", ".ini")):
            continue
        text = _read_text(path)
        rel = os.path.relpath(path, repo)
        if SEED_USE_RE.search(text):
            uses.append(rel)
        if SEED_SET_RE.search(text):
            sets.append(rel)
    if spec and spec.seed is not None:
        if uses and not sets:
            return Finding("seed_pinned", "warn", "W_SEED_NOT_READ",
                           f"명세의 seed={spec.seed}는 환경변수로 전달되지만 코드가 시드를 직접 고정하지는 않습니다",
                           [f"난수 사용: {u}" for u in uses[:10]])
        return Finding("seed_pinned", "pass", None, f"seed={spec.seed} 고정")
    if not uses:
        return Finding("seed_pinned", "pass", None, "난수를 쓰는 코드를 찾지 못했습니다")
    if sets:
        return Finding("seed_pinned", "warn", "W_SEED_UNDECLARED",
                       "코드 안에서 시드를 고정하지만 repro.yaml에 seed가 선언되지 않았습니다",
                       [f"시드 설정: {s}" for s in sets[:10]])
    return Finding("seed_pinned", "warn", "W_SEED_UNPINNED", "난수를 쓰지만 시드를 고정한 곳이 없습니다",
                   [f"난수 사용: {u}" for u in uses[:10]])


def check_data(repo: str, spec: Spec | None) -> Finding:
    if not spec or not spec.data:
        return Finding("data_checksums", "skip", None, "명세에 데이터 파일이 없습니다")
    details, status = [], "pass"
    for item in spec.data:
        full = os.path.join(repo, item.path)
        if not os.path.exists(full):
            details.append(f"없음: {item.path}")
            status = "fail"
            continue
        actual = sha256_file(full)
        if not item.sha256:
            details.append(f"체크섬 미선언: {item.path} (현재 {actual})")
            status = "warn" if status == "pass" else status
        elif actual.lower() != str(item.sha256).lower():
            details.append(f"불일치: {item.path} 기대 {item.sha256} 실제 {actual}")
            status = "fail"
        else:
            details.append(f"일치: {item.path}")
    code = {"pass": None, "warn": "W_CHECKSUM_UNDECLARED", "fail": "E_DATA_CHECKSUM"}[status]
    return Finding("data_checksums", status, code, "데이터 SHA-256 대조", details)


def check_paths(repo: str) -> Finding:
    hits = []
    for path in iter_source_files(repo):
        rel = os.path.relpath(path, repo)
        for lineno, line in enumerate(_read_text(path).splitlines(), 1):
            for m in ABS_PATH_RE.finditer(line):
                hits.append(f"{rel}:{lineno}: {m.group('path')}")
    if hits:
        return Finding("hardcoded_paths", "fail", "E_HARDCODED_PATH",
                       f"로컬 절대 경로 {len(hits)}곳", hits[:20])
    return Finding("hardcoded_paths", "pass", None, "로컬 절대 경로를 찾지 못했습니다")


def check_toolchain(spec: Spec | None) -> Finding:
    if not spec:
        return Finding("toolchain", "skip", None, "명세가 없어 도구를 확인하지 않았습니다")
    tools = list(spec.toolchain) or [spec.entrypoint[0]]
    missing = [t for t in tools if shutil.which(t) is None and not os.path.isabs(t)
               and not t.startswith(("./", "../"))]
    if missing:
        return Finding("toolchain", "fail", "E_TOOLCHAIN_MISSING",
                       "실행에 필요한 도구가 이 환경에 없습니다: " + ", ".join(missing))
    return Finding("toolchain", "pass", None, "필요한 도구를 찾았습니다: " + ", ".join(tools))


def run_static(repo: str, spec: Spec | None, spec_error: str | None) -> list[Finding]:
    return [
        check_manifest(repo, spec, spec_error),
        check_lockfile(repo, spec),
        check_seed(repo, spec),
        check_data(repo, spec),
        check_paths(repo),
        check_toolchain(spec),
    ]
