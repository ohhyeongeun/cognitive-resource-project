"""격리 재실행.

- docker: 데몬이 있고 명세에 image 또는 Dockerfile이 있으면 컨테이너에서 실행 (--network none)
- local: 저장소를 임시 폴더로 복사하고, 빈 HOME·최소 PATH·고정 시드로 실행.
  `unshare -rn`을 쓸 수 있으면 네트워크 이름공간을 비워 외부 연결을 끊는다.
"""

from __future__ import annotations

import os
import selectors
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
# 꼬리 버퍼는 바이트 단위로 자르되, UTF-8 한 글자가 최대 4바이트이므로
# LOG_LIMIT 글자 꼬리를 온전히 담을 만큼만 유지한다 (스트림당 상한 고정).
LOG_BUFFER_BYTES = LOG_LIMIT * 4
_READ_CHUNK = 65_536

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


def _append_tail(buf: bytearray, chunk: bytes) -> None:
    buf += chunk
    overflow = len(buf) - LOG_BUFFER_BYTES
    if overflow > 0:
        del buf[:overflow]


def _kill_group(proc: subprocess.Popen) -> None:
    try:
        os.killpg(proc.pid, 9)
    except (ProcessLookupError, PermissionError, OSError):
        try:
            proc.kill()
        except OSError:
            pass


def _run(cmd: list[str], cwd: str, env: dict[str, str], timeout: int, memory_mb: int | None):
    """명령을 실행하며 stdout·stderr를 상한 있는 꼬리 버퍼로만 흘려보낸다.

    communicate()는 전체 출력을 메모리에 쌓으므로, 파이프를 직접 읽어
    스트림마다 LOG_BUFFER_BYTES까지만 유지한다. 시간 상한을 넘기면
    프로세스 그룹을 죽이고, 그때까지의 꼬리를 돌려준다.
    """
    start = time.monotonic()
    try:
        proc = subprocess.Popen(cmd, cwd=cwd, env=env, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                                preexec_fn=_limits(memory_mb) if os.name == "posix" else None)
    except FileNotFoundError as exc:
        return 127, False, time.monotonic() - start, "", f"명령을 찾지 못했습니다: {exc}"
    if os.name != "posix":  # pragma: no cover - 선택자 기반 배수는 POSIX 전용
        try:
            out, err = proc.communicate(timeout=timeout)
            return proc.returncode, False, time.monotonic() - start, _tail(out), _tail(err)
        except subprocess.TimeoutExpired:
            proc.kill()
            out, err = proc.communicate()
            return None, True, time.monotonic() - start, _tail(out), _tail(err)

    buffers: dict[int, bytearray] = {}
    selector = selectors.DefaultSelector()
    for stream in (proc.stdout, proc.stderr):
        assert stream is not None
        fd = stream.fileno()
        os.set_blocking(fd, False)
        buffers[fd] = bytearray()
        selector.register(fd, selectors.EVENT_READ)
    out_fd = proc.stdout.fileno() if proc.stdout else -1
    err_fd = proc.stderr.fileno() if proc.stderr else -1
    deadline = start + timeout if timeout is not None else None
    kill_deadline: float | None = None
    timed_out = False
    try:
        while True:
            now = time.monotonic()
            if deadline is not None and not timed_out and now >= deadline:
                timed_out = True
                kill_deadline = now + 5
                _kill_group(proc)
            if timed_out and kill_deadline is not None and now >= kill_deadline:
                break
            if proc.poll() is not None and not selector.get_map():
                break
            if selector.get_map():
                wait = 0.05
                if deadline is not None and not timed_out:
                    wait = min(wait, max(0.0, deadline - now))
                elif kill_deadline is not None:
                    wait = min(wait, max(0.0, kill_deadline - now))
                for key, _ in selector.select(wait):
                    try:
                        chunk = os.read(key.fd, _READ_CHUNK)
                    except BlockingIOError:
                        continue
                    except OSError:
                        chunk = b""
                    if chunk:
                        _append_tail(buffers[key.fd], chunk)
                    else:
                        selector.unregister(key.fd)
            else:
                # 파이프는 닫혔지만 프로세스가 아직 살아 있음
                wait = 0.05
                if deadline is not None and not timed_out:
                    wait = min(wait, max(0.0, deadline - now))
                try:
                    proc.wait(timeout=wait)
                except subprocess.TimeoutExpired:
                    pass
    finally:
        selector.close()
        if proc.poll() is None:
            _kill_group(proc)
            try:
                proc.wait(timeout=5)
            except subprocess.TimeoutExpired:  # pragma: no cover - SIGKILL 뒤에도 안 죽는 경우
                proc.kill()
                proc.wait()
        for stream in (proc.stdout, proc.stderr):
            if stream is not None:
                try:
                    stream.close()
                except OSError:
                    pass
    return (None if timed_out else proc.returncode), timed_out, time.monotonic() - start, \
        _tail(bytes(buffers.get(out_fd, b""))), _tail(bytes(buffers.get(err_fd, b"")))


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


def clear_declared_outputs(workdir: str, outputs) -> list[str]:
    """실행 폴더에 이미 들어 있는 선언 산출물을 지운다. 실패 목록을 돌려준다.

    복사된 저장소에 산출물이 커밋돼 있으면 아무것도 만들지 않는
    엔트리포인트도 그 파일을 근거로 통과할 수 있으므로, 감사 대상 코드를
    돌리기 전에 지워 실행이 실제로 만든 것만 비교하게 한다.

    링크를 따라 작업 폴더 밖을 지우지 않는다: 산출물 자체가 링크면 링크만
    지우고, 중간 폴더가 밖을 가리키는 링크면 그 링크를 지운다. 중간 링크가
    작업 폴더 안을 가리키면 따라 들어가 그 안의 산출물만 지운다.
    """
    errors: list[str] = []
    root = os.path.realpath(workdir)
    for out in outputs:
        rel = os.path.normpath(out.path)
        if rel in ("", ".", "..") or os.path.isabs(rel) or rel.startswith(".." + os.sep):
            errors.append(f"선언 산출물 경로가 작업 폴더 밖입니다: {out.path}")
            continue
        parts = rel.split(os.sep)
        current = root
        try:
            for part in parts[:-1]:
                current = os.path.join(current, part)
                if os.path.islink(current):
                    target = os.path.realpath(current)
                    if target != root and not target.startswith(root + os.sep):
                        os.unlink(current)
                        current = ""
                        break
                    current = target
                elif not os.path.lexists(current):
                    current = ""
                    break
                elif not os.path.isdir(current):
                    current = ""  # 중간이 파일이면 그 아래 산출물은 있을 수 없음
                    break
            if not current:
                continue
            target_path = os.path.join(current, parts[-1])
            if os.path.islink(target_path) or os.path.isfile(target_path) \
                    or (os.path.lexists(target_path) and not os.path.isdir(target_path)):
                os.unlink(target_path)
            elif os.path.isdir(target_path):
                shutil.rmtree(target_path)
        except OSError as exc:
            errors.append(f"기존 산출물을 지우지 못했습니다: {out.path}: {exc}")
    return errors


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

    # 커밋돼 있던 산출물은 감사 대상 코드를 돌리기 전에 지운다
    clear_errors = clear_declared_outputs(work, spec.outputs)
    if clear_errors:
        return RunResult("local", None, False, 0.0, work, False, "", "\n".join(clear_errors),
                         setup_ok=False, notes=clear_errors)
    for step in spec.setup:
        code, timed_out, _dur, out, err = _run(step, work, env, spec.timeout_sec, spec.memory_mb)
        if code != 0 or timed_out:
            return RunResult("local", code, timed_out, 0.0, work, False, out, err, setup_ok=False,
                             notes=[f"setup 실패: {' '.join(step)}"])
        venv_bin = os.path.join(work, ".venv", "bin")
        if os.path.isdir(venv_bin) and venv_bin not in env["PATH"]:
            env["PATH"] = venv_bin + os.pathsep + env["PATH"]

    # setup이 만들어 둔 산출물도 엔트리포인트의 결과로 치지 않는다
    clear_errors = clear_declared_outputs(work, spec.outputs)
    if clear_errors:
        return RunResult("local", None, False, 0.0, work, False, "", "\n".join(clear_errors),
                         setup_ok=False, notes=clear_errors)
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
    # 커밋돼 있던 산출물은 빌드·실행 전에 지운다 (이미지에도 들어가지 않게)
    clear_errors = clear_declared_outputs(work, spec.outputs)
    if clear_errors:
        return RunResult("docker", None, False, 0.0, work, True, "", "\n".join(clear_errors),
                         setup_ok=False, notes=clear_errors)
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
    args = ["docker", "run", "--rm", "-v", f"{work}:/work", "-w", "/work",
            "--network", "bridge" if spec.network else "none"]
    if spec.memory_mb:
        args += ["--memory", f"{spec.memory_mb}m"]
    for key, value in env.items():
        args += ["-e", f"{key}={value}"]
    setup = " && ".join(" ".join(_q(p) for p in step) for step in spec.setup)
    entry = " ".join(_q(p) for p in spec.entrypoint)
    # setup이 만들어 둔 산출물도 엔트리포인트의 결과로 치지 않는다
    clear = ""
    if spec.outputs:
        clear = "rm -rf -- " + " ".join(_q("./" + os.path.normpath(o.path)) for o in spec.outputs) + " && "
    script = f"mkdir -p /tmp/home/tmp && {setup + ' && ' if setup else ''}{clear}{entry}"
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
