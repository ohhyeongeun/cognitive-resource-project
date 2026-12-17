"""repro.yaml 읽기와 검증.

PyYAML이 있으면 그것으로 읽고, 없으면 이 파일의 작은 파서로 읽는다.
작은 파서는 repro.yaml에 필요한 부분(매핑, 목록, 스칼라, 주석)만 다룬다.
"""

from __future__ import annotations

import json
import os
import shlex
from dataclasses import dataclass, field
from typing import Any

SCHEMA_VERSION = "0.1"
OUTPUT_TYPES = {"json", "csv", "text", "image", "binary"}


class SpecError(ValueError):
    """repro.yaml의 형식이 잘못되었을 때."""


# ---------------------------------------------------------------- YAML 읽기


def _scalar(text: str) -> Any:
    text = text.strip()
    if text == "" or text in ("~", "null", "Null", "NULL"):
        return None
    if text[0] in "\"'" and text[-1] == text[0] and len(text) >= 2:
        body = text[1:-1]
        return body.replace("\\\"", "\"") if text[0] == '"' else body.replace("''", "'")
    if text.startswith("[") and text.endswith("]"):
        inner = text[1:-1].strip()
        if not inner:
            return []
        return [_scalar(part) for part in _split_flow(inner)]
    if text.startswith("{") and text.endswith("}"):
        inner = text[1:-1].strip()
        out: dict[str, Any] = {}
        if inner:
            for part in _split_flow(inner):
                key, _, value = part.partition(":")
                out[key.strip().strip("\"'")] = _scalar(value)
        return out
    lowered = text.lower()
    if lowered in ("true", "yes", "on"):
        return True
    if lowered in ("false", "no", "off"):
        return False
    for cast in (int, float):
        try:
            return cast(text)
        except ValueError:
            pass
    return text


def _split_flow(inner: str) -> list[str]:
    parts, depth, quote, buf = [], 0, "", ""
    for ch in inner:
        if quote:
            buf += ch
            if ch == quote:
                quote = ""
            continue
        if ch in "\"'":
            quote = ch
        elif ch in "[{":
            depth += 1
        elif ch in "]}":
            depth -= 1
        elif ch == "," and depth == 0:
            parts.append(buf)
            buf = ""
            continue
        buf += ch
    if buf.strip():
        parts.append(buf)
    return parts


def _strip_comment(line: str) -> str:
    quote = ""
    for i, ch in enumerate(line):
        if quote:
            if ch == quote:
                quote = ""
        elif ch in "\"'":
            quote = ch
        elif ch == "#" and (i == 0 or line[i - 1] in " \t"):
            return line[:i].rstrip()
    return line.rstrip()


def _try_json_document(text: str) -> tuple[bool, Any]:
    """JSON으로 쓴 YAML 문서(흐름 매핑·목록)를 읽는다. JSON은 YAML의 부분집합이다.

    문서 표시(``---``/``...``)를 걷어낸 뒤 최상위가 ``{``나 ``[``로 시작할 때만
    시도한다. YAML 흐름 표기(``{a: 1}``)처럼 JSON이 아니면 (False, None)을 돌려
    일반 YAML 파서로 넘긴다.
    """
    body = text.strip().lstrip("\ufeff").strip()
    if body.startswith("---") and (len(body) == 3 or body[3] in " \t\r\n"):
        body = body[3:].strip()
    if body.endswith("...") and (len(body) == 3 or body[-4] in " \t\r\n"):
        body = body[:-3].strip()
    if not body.startswith(("{", "[")):
        return False, None
    try:
        return True, json.loads(body)
    except ValueError:
        return False, None


def _mini_yaml(text: str) -> Any:
    is_json, value = _try_json_document(text)
    if is_json:
        return value
    lines = []
    for raw in text.splitlines():
        if raw.strip().startswith("---"):
            continue
        line = _strip_comment(raw)
        if line.strip():
            lines.append((len(line) - len(line.lstrip(" ")), line.strip()))
    if lines and lines[0][1].startswith(("{", "[")):
        # 최상위 흐름 매핑·목록 (JSON이 아닌 YAML 흐름 표기 포함, 여러 줄 가능)
        flow = _scalar(" ".join(text for _, text in lines))
        if isinstance(flow, (dict, list)):
            return flow

    def parse_block(i: int, indent: int) -> tuple[Any, int]:
        if i >= len(lines):
            return None, i
        if lines[i][1].startswith("- ") or lines[i][1] == "-":
            items: list[Any] = []
            while i < len(lines) and lines[i][0] == indent and (lines[i][1].startswith("- ") or lines[i][1] == "-"):
                rest = lines[i][1][1:].strip()
                if not rest:
                    value, i = parse_block(i + 1, lines[i + 1][0] if i + 1 < len(lines) else indent + 2)
                    items.append(value)
                    continue
                if ":" in rest and not rest.startswith(("[", "{", '"', "'")) and _is_key(rest):
                    # 목록 안의 매핑: "- key: value" 다음 줄들이 같은 매핑에 속함
                    child_indent = indent + 2
                    lines[i] = (child_indent, rest)
                    value, i = parse_block(i, child_indent)
                    items.append(value)
                else:
                    items.append(_scalar(rest))
                    i += 1
            return items, i
        mapping: dict[str, Any] = {}
        while i < len(lines) and lines[i][0] == indent and not lines[i][1].startswith("- "):
            key, _, rest = lines[i][1].partition(":")
            key = key.strip().strip("\"'")
            rest = rest.strip()
            if rest in ("|", ">"):
                j = i + 1
                block = []
                while j < len(lines) and lines[j][0] > indent:
                    block.append(lines[j][1])
                    j += 1
                mapping[key] = ("\n" if rest == "|" else " ").join(block)
                i = j
            elif rest:
                mapping[key] = _scalar(rest)
                i += 1
            elif i + 1 < len(lines) and lines[i + 1][0] > indent:
                mapping[key], i = parse_block(i + 1, lines[i + 1][0])
            elif i + 1 < len(lines) and lines[i + 1][0] == indent and lines[i + 1][1].startswith("- "):
                mapping[key], i = parse_block(i + 1, indent)
            else:
                mapping[key] = None
                i += 1
        return mapping, i

    if not lines:
        return {}
    value, end = parse_block(0, lines[0][0])
    if end != len(lines):
        raise SpecError(f"YAML을 끝까지 읽지 못했습니다: {lines[end][1]!r} 근처")
    return value


def _is_key(text: str) -> bool:
    key, sep, _ = text.partition(":")
    return bool(sep) and " " not in key.strip() and bool(key.strip())


def load_yaml(text: str) -> Any:
    # JSON 형식으로 쓴 repro.yaml은 PyYAML 유무와 무관하게 같은 값으로 읽는다.
    is_json, value = _try_json_document(text)
    if is_json:
        return value
    try:
        import yaml  # type: ignore
    except ImportError:
        return _mini_yaml(text)
    return yaml.safe_load(text)


# ---------------------------------------------------------------- 명세 객체


@dataclass
class DataFile:
    path: str
    sha256: str | None = None


@dataclass
class OutputSpec:
    path: str
    reference: str | None = None
    type: str = "auto"
    tolerance: float | None = None
    rel_tolerance: float | None = None


@dataclass
class Spec:
    entrypoint: list[str]
    path: str | None = None
    version: str = SCHEMA_VERSION
    setup: list[list[str]] = field(default_factory=list)
    seed: int | None = None
    env: dict[str, str] = field(default_factory=dict)
    timeout_sec: int = 600
    memory_mb: int | None = 4096
    network: bool = False
    tolerance: float | None = None
    rel_tolerance: float | None = None
    runs: int = 1
    lockfile: str | None = None
    toolchain: list[str] = field(default_factory=list)
    container: dict[str, Any] = field(default_factory=dict)
    data: list[DataFile] = field(default_factory=list)
    outputs: list[OutputSpec] = field(default_factory=list)
    smoke: dict[str, Any] = field(default_factory=dict)
    archive: dict[str, Any] = field(default_factory=dict)
    raw: dict[str, Any] = field(default_factory=dict)


def _command(value: Any, field_name: str) -> list[str]:
    if isinstance(value, str):
        cmd = shlex.split(value)
    elif isinstance(value, list) and all(isinstance(v, (str, int, float)) for v in value):
        cmd = [str(v) for v in value]
    else:
        raise SpecError(f"{field_name}은(는) 문자열 또는 문자열 목록이어야 합니다")
    if not cmd:
        raise SpecError(f"{field_name}이(가) 비어 있습니다")
    return cmd


def _as_float(value: Any, name: str) -> float | None:
    if value is None:
        return None
    try:
        out = float(value)
    except (TypeError, ValueError) as exc:
        raise SpecError(f"{name}은(는) 숫자여야 합니다: {value!r}") from exc
    if out < 0:
        raise SpecError(f"{name}은(는) 0 이상이어야 합니다")
    return out


def _safe_rel(path: Any, name: str) -> str:
    if not isinstance(path, str) or not path:
        raise SpecError(f"{name} 경로가 비어 있습니다")
    norm = os.path.normpath(path)
    if os.path.isabs(norm) or norm == "." or norm == ".." or norm.startswith(".." + os.sep):
        raise SpecError(f"{name} 경로는 저장소 안의 상대 경로여야 합니다: {path}")
    return norm


def parse_spec(data: Any, path: str | None = None, smoke: bool = False) -> Spec:
    if not isinstance(data, dict):
        raise SpecError("repro.yaml 최상위는 매핑이어야 합니다")
    raw = dict(data)
    if smoke:
        smoke_block = data.get("smoke") or {}
        if not isinstance(smoke_block, dict) or not smoke_block:
            raise SpecError("--smoke를 쓰려면 repro.yaml에 smoke 블록이 있어야 합니다")
        data = {**data, **smoke_block}
    if "entrypoint" not in data:
        raise SpecError("entrypoint가 없습니다")
    setup_value = data.get("setup") or []
    if isinstance(setup_value, str):
        setup_value = [setup_value]
    setup = [_command(v, "setup") for v in setup_value]
    seed = data.get("seed")
    if seed is not None and not isinstance(seed, int):
        raise SpecError("seed는 정수여야 합니다")
    env = data.get("env") or {}
    if not isinstance(env, dict):
        raise SpecError("env는 매핑이어야 합니다")
    toolchain = data.get("toolchain") or []
    if isinstance(toolchain, str):
        toolchain = [toolchain]
    datafiles = []
    for item in data.get("data") or []:
        if isinstance(item, str):
            item = {"path": item}
        if not isinstance(item, dict):
            raise SpecError("data 항목은 path·sha256 매핑이어야 합니다")
        datafiles.append(DataFile(_safe_rel(item.get("path"), "data"), item.get("sha256")))
    outputs = []
    for item in data.get("outputs") or []:
        if isinstance(item, str):
            item = {"path": item}
        if not isinstance(item, dict):
            raise SpecError("outputs 항목은 매핑이어야 합니다")
        kind = str(item.get("type", "auto"))
        if kind != "auto" and kind not in OUTPUT_TYPES:
            raise SpecError(f"알 수 없는 산출물 형식: {kind}")
        ref = item.get("reference")
        outputs.append(
            OutputSpec(
                path=_safe_rel(item.get("path"), "outputs"),
                reference=_safe_rel(ref, "reference") if ref else None,
                type=kind,
                tolerance=_as_float(item.get("tolerance"), "tolerance"),
                rel_tolerance=_as_float(item.get("rel_tolerance"), "rel_tolerance"),
            )
        )
    runs = int(data.get("runs", 1) or 1)
    if runs < 1 or runs > 5:
        raise SpecError("runs는 1~5 사이여야 합니다")
    return Spec(
        entrypoint=_command(data["entrypoint"], "entrypoint"),
        path=path,
        version=str(data.get("version", SCHEMA_VERSION)),
        setup=setup,
        seed=seed,
        env={str(k): str(v) for k, v in env.items()},
        timeout_sec=int(data.get("timeout_sec", 600)),
        memory_mb=None if data.get("memory_mb") is None and "memory_mb" in data else int(data.get("memory_mb", 4096)),
        network=bool(data.get("network", False)),
        tolerance=_as_float(data.get("tolerance"), "tolerance"),
        rel_tolerance=_as_float(data.get("rel_tolerance"), "rel_tolerance"),
        runs=runs,
        lockfile=data.get("lockfile"),
        toolchain=[str(t) for t in toolchain],
        container=data.get("container") or {},
        data=datafiles,
        outputs=outputs,
        smoke=data.get("smoke") or {},
        archive=data.get("archive") or {},
        raw=raw,
    )


def load_spec(path: str, smoke: bool = False) -> Spec:
    with open(path, encoding="utf-8") as fh:
        text = fh.read()
    if path.endswith(".json"):
        data = json.loads(text)
    else:
        data = load_yaml(text)
    return parse_spec(data, path=path, smoke=smoke)


TEMPLATE = """# reprokit 명세 (schema reprokit/v0.1)
version: "0.1"
# 저장소 루트에서 실행할 명령
entrypoint: python run.py
# 네트워크가 열린 상태에서 먼저 실행할 설치 명령 (선택)
setup: []
seed: 42
timeout_sec: 600
memory_mb: 4096
network: false
# 모든 산출물에 쓰는 기본 허용 오차 (절대·상대)
tolerance: 1.0e-6
# 실행에 필요한 외부 도구 (PATH에서 찾음)
toolchain: [python3]
data: []
#  - path: data/input.csv
#    sha256: <sha256>
outputs: []
#  - path: results/metrics.json
#    reference: reference/metrics.json
#    type: json
# 소형 데이터로 빠르게 돌리는 스모크 모드 (선택)
# smoke:
#   entrypoint: python run.py --sample
#   timeout_sec: 300
"""
