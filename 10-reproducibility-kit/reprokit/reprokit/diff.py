"""산출물과 참조 결과 비교.

수치는 |a-b| <= atol 또는 |a-b| <= rtol*|b| 이면 일치로 본다.
"""

from __future__ import annotations

import csv
import hashlib
import io
import json
import math
import os
import re
from dataclasses import dataclass, field
from typing import Any

IMAGE_EXT = {".png", ".jpg", ".jpeg", ".gif", ".bmp", ".tif", ".tiff", ".webp"}
TEXT_EXT = {".txt", ".md", ".log", ".tex", ".out", ".html"}
NUM_RE = re.compile(r"[-+]?(?:\d+\.\d*|\.\d+|\d+)(?:[eE][-+]?\d+)?")
MAX_ITEMS = 50


@dataclass
class Item:
    key: str
    expected: Any
    actual: Any
    abs_err: float | None = None
    rel_err: float | None = None
    ok: bool = True

    def as_dict(self) -> dict:
        return {"key": self.key, "expected": _short(self.expected), "actual": _short(self.actual),
                "abs_err": self.abs_err, "rel_err": self.rel_err, "ok": self.ok}


@dataclass
class OutputDiff:
    path: str
    kind: str
    status: str  # match | drift | missing | no_reference | error
    matched: int = 0
    total: int = 0
    max_abs_err: float = 0.0
    max_rel_err: float = 0.0
    message: str = ""
    items: list[Item] = field(default_factory=list)
    ssim: float | None = None

    def as_dict(self) -> dict:
        out = {"path": self.path, "type": self.kind, "status": self.status, "matched": self.matched,
               "total": self.total, "max_abs_err": _round(self.max_abs_err),
               "max_rel_err": _round(self.max_rel_err), "message": self.message}
        if self.ssim is not None:
            out["ssim"] = round(self.ssim, 6)
        bad = [i.as_dict() for i in self.items if not i.ok][:MAX_ITEMS]
        if bad:
            out["mismatches"] = bad
        return out


def _round(x: float) -> float:
    return float(f"{x:.3g}") if x else 0.0


def _short(value: Any) -> Any:
    if isinstance(value, str) and len(value) > 120:
        return value[:117] + "..."
    return value


def guess_kind(path: str) -> str:
    ext = os.path.splitext(path)[1].lower()
    if ext == ".json":
        return "json"
    if ext in (".csv", ".tsv"):
        return "csv"
    if ext in IMAGE_EXT:
        return "image"
    if ext in TEXT_EXT:
        return "text"
    return "binary"


def _num(value: Any) -> float | None:
    if isinstance(value, bool):
        return None
    if isinstance(value, (int, float)):
        return float(value)
    if isinstance(value, str):
        text = value.strip()
        if NUM_RE.fullmatch(text) or text.lower() in ("nan", "inf", "-inf"):
            try:
                return float(text)
            except ValueError:
                return None
    return None


def compare_values(key: str, expected: Any, actual: Any, atol: float, rtol: float) -> Item:
    e, a = _num(expected), _num(actual)
    if e is not None and a is not None:
        if math.isnan(e) and math.isnan(a):
            return Item(key, expected, actual, 0.0, 0.0, True)
        if math.isinf(e) or math.isinf(a):
            return Item(key, expected, actual, None, None, e == a)
        abs_err = abs(a - e)
        rel_err = abs_err / abs(e) if e != 0 else (0.0 if abs_err == 0 else math.inf)
        ok = abs_err <= atol or rel_err <= rtol
        return Item(key, expected, actual, abs_err, rel_err, ok)
    return Item(key, expected, actual, None, None, expected == actual)


# JSON 경로 조각: ("k", 키) | ("i", 인덱스) | ("len",) — 문자열로 이으면
# {"a": {"b": 1}, "a.b": 2}처럼 점·대괄호가 든 키와 중첩 경로가 충돌하므로
# 내부에서는 튜플 경로를 쓰고, 표시할 때만 겹치지 않는 표기로 바꾼다.
_Path = tuple  # tuple[tuple[str, Any], ...]
_IDENT_RE = re.compile(r"[^\W\d]\w*\Z", re.UNICODE)


def _display_path(path: _Path) -> str:
    parts = ["$"]
    for seg in path:
        if seg[0] == "k":
            key = seg[1]
            if _IDENT_RE.match(key):
                parts.append(f".{key}")
            else:
                parts.append(f"[{json.dumps(key, ensure_ascii=False)}]")
        elif seg[0] == "i":
            parts.append(f"[{seg[1]}]")
        else:  # 목록 길이: 같은 이름의 키($.a.length)와 겹치지 않게 표시
            parts.append("[#length]")
    return "".join(parts)


def _flatten(obj: Any, prefix: _Path = ()) -> dict[_Path, Any]:
    out: dict[_Path, Any] = {}
    if isinstance(obj, dict):
        for k in sorted(obj):
            out.update(_flatten(obj[k], prefix + (("k", k),)))
        if not obj:
            out[prefix] = {}
    elif isinstance(obj, list):
        for i, v in enumerate(obj):
            out.update(_flatten(v, prefix + (("i", i),)))
        out[prefix + (("len",),)] = len(obj)
    else:
        out[prefix] = obj
    return out


def _collect(diff: OutputDiff, items: list[Item]) -> OutputDiff:
    diff.items = items
    diff.total = len(items)
    diff.matched = sum(1 for i in items if i.ok)
    for i in items:
        if i.abs_err is not None and not math.isinf(i.abs_err):
            diff.max_abs_err = max(diff.max_abs_err, i.abs_err)
        if i.rel_err is not None and not math.isinf(i.rel_err):
            diff.max_rel_err = max(diff.max_rel_err, i.rel_err)
    diff.status = "match" if diff.matched == diff.total else "drift"
    return diff


def diff_json(exp_path: str, act_path: str, rel: str, atol: float, rtol: float) -> OutputDiff:
    with open(exp_path, encoding="utf-8") as fh:
        expected = _flatten(json.load(fh))
    with open(act_path, encoding="utf-8") as fh:
        actual = _flatten(json.load(fh))
    items = []
    for path in sorted(set(expected) | set(actual), key=_display_path):
        key = _display_path(path)
        if path not in actual:
            items.append(Item(key, expected[path], "<없음>", ok=False))
        elif path not in expected:
            items.append(Item(key, "<없음>", actual[path], ok=False))
        else:
            items.append(compare_values(key, expected[path], actual[path], atol, rtol))
    return _collect(OutputDiff(rel, "json", "match"), items)


def _read_table(path: str) -> list[list[str]]:
    with open(path, encoding="utf-8", newline="") as fh:
        text = fh.read()
    delim = "\t" if path.lower().endswith(".tsv") else ","
    return [row for row in csv.reader(io.StringIO(text), delimiter=delim)]


def diff_csv(exp_path: str, act_path: str, rel: str, atol: float, rtol: float) -> OutputDiff:
    expected, actual = _read_table(exp_path), _read_table(act_path)
    items = [Item("행 수", len(expected), len(actual), ok=len(expected) == len(actual))]
    header = expected[0] if expected else []
    if expected and actual:
        items.append(Item("열 이름", "|".join(expected[0]), "|".join(actual[0]),
                          ok=expected[0] == actual[0]))
    for r in range(1, min(len(expected), len(actual))):
        erow, arow = expected[r], actual[r]
        for c in range(max(len(erow), len(arow))):
            name = header[c] if c < len(header) else f"col{c}"
            ev = erow[c] if c < len(erow) else "<없음>"
            av = arow[c] if c < len(arow) else "<없음>"
            items.append(compare_values(f"행{r}.{name}", ev, av, atol, rtol))
    return _collect(OutputDiff(rel, "csv", "match"), items)


def diff_text(exp_path: str, act_path: str, rel: str, atol: float, rtol: float) -> OutputDiff:
    with open(exp_path, encoding="utf-8", errors="replace") as fh:
        expected = fh.read().replace("\r\n", "\n")
    with open(act_path, encoding="utf-8", errors="replace") as fh:
        actual = fh.read().replace("\r\n", "\n")
    e_words = NUM_RE.sub("<n>", expected).split()
    a_words = NUM_RE.sub("<n>", actual).split()
    items = [Item("숫자 밖 본문", "동일", "동일" if e_words == a_words else "다름", ok=e_words == a_words)]
    e_nums, a_nums = NUM_RE.findall(expected), NUM_RE.findall(actual)
    items.append(Item("숫자 개수", len(e_nums), len(a_nums), ok=len(e_nums) == len(a_nums)))
    for i, (e, a) in enumerate(zip(e_nums, a_nums)):
        items.append(compare_values(f"숫자{i + 1}", e, a, atol, rtol))
    return _collect(OutputDiff(rel, "text", "match"), items)


def _sha(path: str) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as fh:
        for chunk in iter(lambda: fh.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def ssim(exp_path: str, act_path: str) -> float | None:
    """전역 SSIM (회색조). Pillow·NumPy가 없으면 None."""
    try:
        import numpy as np
        from PIL import Image
    except ImportError:
        return None
    a = np.asarray(Image.open(exp_path).convert("L"), dtype=np.float64)
    b = np.asarray(Image.open(act_path).convert("L"), dtype=np.float64)
    if a.shape != b.shape:
        return 0.0
    c1, c2 = (0.01 * 255) ** 2, (0.03 * 255) ** 2
    mu_a, mu_b = a.mean(), b.mean()
    var_a, var_b = a.var(), b.var()
    cov = ((a - mu_a) * (b - mu_b)).mean()
    return float(((2 * mu_a * mu_b + c1) * (2 * cov + c2)) /
                 ((mu_a ** 2 + mu_b ** 2 + c1) * (var_a + var_b + c2)))


def diff_image(exp_path: str, act_path: str, rel: str, min_ssim: float) -> OutputDiff:
    same = _sha(exp_path) == _sha(act_path)
    out = OutputDiff(rel, "image", "match", total=1)
    if same:
        out.matched, out.ssim, out.message = 1, 1.0, "해시 일치"
        return out
    score = ssim(exp_path, act_path)
    out.ssim = score
    if score is None:
        out.status, out.message = "drift", "해시가 다르고 SSIM을 계산할 수 없습니다 (Pillow·NumPy 필요)"
    elif score >= min_ssim:
        out.matched, out.message = 1, f"해시는 다르지만 SSIM {score:.4f} ≥ {min_ssim}"
    else:
        out.status, out.message = "drift", f"SSIM {score:.4f} < {min_ssim}"
    return out


def diff_binary(exp_path: str, act_path: str, rel: str) -> OutputDiff:
    same = _sha(exp_path) == _sha(act_path)
    return OutputDiff(rel, "binary", "match" if same else "drift", matched=int(same), total=1,
                      message="SHA-256 일치" if same else "SHA-256 다름")


def compare_output(workdir: str, repo: str, out_spec, atol: float, rtol: float,
                   min_ssim: float = 0.99) -> OutputDiff:
    act = os.path.join(workdir, out_spec.path)
    kind = out_spec.type if out_spec.type != "auto" else guess_kind(out_spec.path)
    if not os.path.exists(act):
        return OutputDiff(out_spec.path, kind, "missing", message="실행 후 산출물이 만들어지지 않았습니다")
    if not out_spec.reference:
        return OutputDiff(out_spec.path, kind, "no_reference", message="참조 결과가 없어 비교하지 않았습니다")
    exp = os.path.join(repo, out_spec.reference)
    if not os.path.exists(exp):
        return OutputDiff(out_spec.path, kind, "error", message=f"참조 파일 없음: {out_spec.reference}")
    atol = out_spec.tolerance if out_spec.tolerance is not None else atol
    rtol = out_spec.rel_tolerance if out_spec.rel_tolerance is not None else rtol
    try:
        if kind == "json":
            return diff_json(exp, act, out_spec.path, atol, rtol)
        if kind == "csv":
            return diff_csv(exp, act, out_spec.path, atol, rtol)
        if kind == "text":
            return diff_text(exp, act, out_spec.path, atol, rtol)
        if kind == "image":
            return diff_image(exp, act, out_spec.path, min_ssim)
        return diff_binary(exp, act, out_spec.path)
    except (ValueError, OSError, UnicodeDecodeError) as exc:
        return OutputDiff(out_spec.path, kind, "error", message=f"비교 중 오류: {exc}")


def _signature(path: str):
    """파일·폴더·링크의 비교용 지문. 없으면 None."""
    if os.path.islink(path):
        return ("link", os.readlink(path))
    if os.path.isdir(path):
        entries = []
        for dirpath, dirnames, filenames in os.walk(path):
            dirnames.sort()
            for name in dirnames:
                full = os.path.join(dirpath, name)
                if os.path.islink(full):
                    entries.append((os.path.relpath(full, path), ("link", os.readlink(full))))
                else:
                    entries.append((os.path.relpath(full, path), ("dir",)))
            # 링크인 폴더는 따라가지 않는다 (위 entries에 링크 자체가 기록됨)
            dirnames[:] = [d for d in dirnames if not os.path.islink(os.path.join(dirpath, d))]
            for name in sorted(filenames):
                full = os.path.join(dirpath, name)
                entries.append((os.path.relpath(full, path), _signature(full)))
        return ("dir", tuple(entries))
    if os.path.isfile(path):
        return ("file", _sha(path))
    if os.path.lexists(path):
        return ("other",)
    return None


def compare_runs(first_dir: str, second_dir: str, outputs) -> list[str]:
    """같은 명세로 두 번 돌린 산출물이 바이트 단위로 같은지 본다 (반복 가능성).

    한쪽에만 있는 산출물(반복 실행에서 만들어지지 않은 경우 포함)도 다른 것으로 본다.
    """
    differing = []
    for out in outputs:
        a, b = os.path.join(first_dir, out.path), os.path.join(second_dir, out.path)
        try:
            sig_a, sig_b = _signature(a), _signature(b)
        except OSError:
            differing.append(out.path)
            continue
        if sig_a != sig_b:
            differing.append(out.path)
    return differing
