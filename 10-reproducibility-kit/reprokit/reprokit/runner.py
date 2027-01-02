"""격리 재실행.

- docker: 데몬이 있고 명세에 image 또는 Dockerfile이 있으면 컨테이너에서 실행 (--network none)
- local: 저장소를 임시 폴더로 복사하고, 빈 HOME·최소 PATH·고정 시드로 실행.
  `unshare -rn`을 쓸 수 있으면 네트워크 이름공간을 비워 외부 연결을 끊는다.
"""

from __future__ import annotations

import os
import shutil
import subprocess
import sys
import tempfile
import time
from dataclasses import dataclass, field

from .spec import Spec

COPY_IGNORE = shutil.ignore_patterns(".git", "node_modules", ".venv", "venv", "__pycache__",
                                     ".lake", ".reprokit*", ".pytest_cache", ".mypy_cache")
LOG_LIMIT = 20_000

SITECUSTOMIZE = '''\
# reprokit이 넣은 시드 고정 훅. 없는 라이브러리는 건너뛴다.
import os as _os
_seed = _os.environ.get("REPROKIT_SEED")
if _seed is not None:
    _seed = int(_seed)
    import random as _random
    _random.seed(_seed)
    try:
        import numpy as _np
        _np.random.seed(_seed % (2**32))
    except Exception:
        pass
    try:
        import torch as _torch
        _torch.manual_seed(_seed)
        _torch.use_deterministic_algorithms(True, warn_only=True)
    except Exception:
        pass
'''


@dataclass
class RunResult:
    mode: str
    exit_code: int | None
    timed_out: bool
    duration_sec: float
    workdir: str
    network_isolated: bool
    stdout_tail: str = ""
    stderr_tail: str = ""
    setup_ok: bool = True
    notes: list[str] = field(default_factory=list)

    def as_dict(self) -> dict:
        return {
            "mode": self.mode,
            "exit_code": self.exit_code,
            "timed_out": self.timed_out,
            "duration_sec": round(self.duration_sec, 2),
            "network_isolated": self.network_isolated,
            "setup_ok": self.setup_ok,
            "notes": self.notes,
        }


def pinned_env(spec: Spec, home: str, extra_path: list[str]) -> dict[str, str]:
    path_parts = extra_path + ["/usr/local/bin", "/usr/bin", "/bin"]
    seed = spec.seed if spec.seed is not None else 0
    env = {
        "PATH": os.pathsep.join(path_parts),
        "HOME": home,
        "TMPDIR": os.path.join(home, "tmp"),
        "LANG": "C.UTF-8",
        "LC_ALL": "C.UTF-8",
        "TZ": "UTC",
        "PYTHONHASHSEED": str(seed),
        "PYTHONDONTWRITEBYTECODE": "1",
        "REPROKIT_SEED": str(seed),
        "SOURCE_DATE_EPOCH": "0",
        "OMP_NUM_THREADS": "1",
        "MKL_NUM_THREADS": "1",
        "OPENBLAS_NUM_THREADS": "1",
        "NUMEXPR_NUM_THREADS": "1",
        "CUBLAS_WORKSPACE_CONFIG": ":4096:8",
        "TF_DETERMINISTIC_OPS": "1",
        "MPLBACKEND": "Agg",
    }
    env.update(spec.env)
    return env


def docker_available() -> bool:
    if shutil.which("docker") is None:
        return False
    try:
        proc = subprocess.run(["docker", "info", "--format", "{{.ServerVersion}}"],
                              capture_output=True, text=True, timeout=15)
    except (OSError, subprocess.TimeoutExpired):
        return False
    return proc.returncode == 0 and proc.stdout.strip() != ""


def netns_available() -> bool:
    if shutil.which("unshare") is None:
        return False
    try:
        return subprocess.run(["unshare", "-rn", "true"], capture_output=True, timeout=10).returncode == 0
    except (OSError, subprocess.TimeoutExpired):
        return False


def _limits(memory_mb: int | None):
    def apply():  # pragma: no cover - 자식 프로세스에서만 실행
        os.setsid()
        if memory_mb:
            try:
                import resource
                limit = memory_mb * 1024 * 1024
                resource.setrlimit(resource.RLIMIT_AS, (limit, limit))
            except (ImportError, ValueError, OSError):
                pass
    return apply


def _tail(data: bytes | str | None) -> str:
    if data is None:
        return ""
    if isinstance(data, bytes):
        data = data.decode("utf-8", errors="replace")
    return data[-LOG_LIMIT:]


def _run(cmd: list[str], cwd: str, env: dict[str, str], timeout: int, memory_mb: int | None):
    start = time.monotonic()
    try:
        proc = subprocess.Popen(cmd, cwd=cwd, env=env, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                                preexec_fn=_limits(memory_mb) if os.name == "posix" else None)
    except FileNotFoundError as exc:
        return 127, False, time.monotonic() - start, "", f"명령을 찾지 못했습니다: {exc}"
    try:
        out, err = proc.communicate(timeout=timeout)
        return proc.returncode, False, time.monotonic() - start, _tail(out), _tail(err)
    except subprocess.TimeoutExpired:
        try:
            os.killpg(proc.pid, 9)
        except (ProcessLookupError, PermissionError, OSError):
            proc.kill()
        out, err = proc.communicate()
        return None, True, time.monotonic() - start, _tail(out), _tail(err)


def prepare_workdir(repo: str, base: str | None = None) -> tuple[str, str]:
    root = tempfile.mkdtemp(prefix="reprokit-", dir=base)
    work = os.path.join(root, "repo")
    shutil.copytree(repo, work, ignore=COPY_IGNORE, symlinks=True)
    home = os.path.join(root, "home")
    os.makedirs(os.path.join(home, "tmp"))
    hook = os.path.join(root, "hook")
    os.makedirs(hook)
    with open(os.path.join(hook, "sitecustomize.py"), "w", encoding="utf-8") as fh:
        fh.write(SITECUSTOMIZE)
    return work, home


def run_local(repo: str, spec: Spec, allow_network: bool = False) -> RunResult:
    work, home = prepare_workdir(repo)
    root = os.path.dirname(work)
    notes: list[str] = []
    extra_path = []
    exe_dir = os.path.dirname(sys.executable)
    if exe_dir:
        extra_path.append(exe_dir)
    # 명세가 밝힌 도구가 있는 폴더만 PATH에 더한다 (그 밖의 사용자 PATH는 넘기지 않음)
    for tool in list(spec.toolchain) + [spec.entrypoint[0]]:
        found = shutil.which(tool)
        if found and os.path.dirname(found) not in extra_path:
            extra_path.append(os.path.dirname(found))
    env = pinned_env(spec, home, extra_path)
    env["PYTHONPATH"] = os.path.join(root, "hook")

    for step in spec.setup:
        code, timed_out, _dur, out, err = _run(step, work, env, spec.timeout_sec, spec.memory_mb)
        if code != 0 or timed_out:
            return RunResult("local", code, timed_out, 0.0, work, False, out, err, setup_ok=False,
                             notes=[f"setup 실패: {' '.join(step)}"])
        venv_bin = os.path.join(work, ".venv", "bin")
        if os.path.isdir(venv_bin) and venv_bin not in env["PATH"]:
            env["PATH"] = venv_bin + os.pathsep + env["PATH"]

    cmd = list(spec.entrypoint)
    isolated = False
    if not (spec.network or allow_network):
        if netns_available():
            cmd = ["unshare", "-rn", "--"] + cmd
            isolated = True
        else:
            notes.append("이 환경에서 네트워크 이름공간을 만들 수 없어 네트워크를 끊지 못했습니다")
    code, timed_out, dur, out, err = _run(cmd, work, env, spec.timeout_sec, spec.memory_mb)
    return RunResult("local", code, timed_out, dur, work, isolated, out, err, notes=notes)


def run_docker(repo: str, spec: Spec) -> RunResult:
    work, home = prepare_workdir(repo)
    image = spec.container.get("image")
    notes = []
    if not image:
        dockerfile = spec.container.get("dockerfile", "Dockerfile")
        tag = "reprokit-audit:" + os.path.basename(os.path.dirname(work)).lower()
        build = ["docker", "build", "-t", tag, "-f", os.path.join(work, dockerfile), work]
        code, timed_out, _d, out, err = _run(build, work, dict(os.environ), spec.timeout_sec, None)
        if code != 0 or timed_out:
            return RunResult("docker", code, timed_out, 0.0, work, True, out, err, setup_ok=False,
                             notes=["컨테이너 빌드 실패"])
        image = tag
    env = pinned_env(spec, "/tmp/home", [])
    env.pop("PATH")
    args = [
        "docker", "run", "--rm",
        "--cap-drop", "ALL",
        "--security-opt", "no-new-privileges:true",
        "--pids-limit", "256",
        "-v", f"{work}:/work", "-w", "/work",
        "--network", "bridge" if spec.network else "none",
    ]
    if spec.memory_mb:
        args += ["--memory", f"{spec.memory_mb}m"]
    for key, value in env.items():
        args += ["-e", f"{key}={value}"]
    setup = " && ".join(" ".join(_q(p) for p in step) for step in spec.setup)
    entry = " ".join(_q(p) for p in spec.entrypoint)
    script = f"mkdir -p /tmp/home/tmp && {setup + ' && ' if setup else ''}{entry}"
    if spec.setup and not spec.network:
        notes.append("컨테이너 모드에서는 setup도 네트워크 없이 실행됩니다. 의존성은 이미지에 넣어 두세요")
    code, timed_out, dur, out, err = _run(args + [image, "sh", "-c", script], work, dict(os.environ),
                                          spec.timeout_sec, None)
    return RunResult("docker", code, timed_out, dur, work, not spec.network, out, err, notes=notes)


def _q(part: str) -> str:
    import shlex
    return shlex.quote(part)


def choose_mode(spec: Spec, requested: str) -> str:
    if requested in ("local", "docker"):
        return requested
    wants_container = bool(spec.container.get("image") or spec.container.get("dockerfile"))
    if wants_container and docker_available():
        return "docker"
    return "local"


def execute(repo: str, spec: Spec, mode: str = "auto") -> RunResult:
    chosen = choose_mode(spec, mode)
    if chosen == "docker":
        if not docker_available():
            return RunResult("docker", None, False, 0.0, "", False, "", "docker 데몬에 연결할 수 없습니다",
                             setup_ok=False, notes=["컨테이너 실행 불가"])
        return run_docker(repo, spec)
    result = run_local(repo, spec)
    if spec.container and chosen == "local":
        result.notes.append("명세에 컨테이너 정보가 있지만 docker 데몬이 없어 임시 폴더 격리로 실행했습니다")
    return result
