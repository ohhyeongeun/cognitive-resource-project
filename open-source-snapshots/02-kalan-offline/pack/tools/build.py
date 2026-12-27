#!/usr/bin/env python3
"""Build the offline practice pack.

Reads pack/src/*.json, generates math items deterministically, validates
everything, and writes pack/app/items.js (loaded by pack/app/index.html with a
plain <script> tag so the app works from file:// with no server and no network).

Usage: python3 pack/tools/build.py [--check]
  --check  validate and compare with the committed items.js without writing.
"""
import json
import random
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "src"
OUT = ROOT / "app" / "items.js"
SEED = 20261217
MATH_PER_LEVEL = 40


def options_for(answer, rng, lo, hi, n=4):
    """Return n distinct options including the answer, within [lo, hi]."""
    opts = {answer}
    span = max(3, (hi - lo) // 10)
    while len(opts) < n:
        cand = answer + rng.randint(-span, span)
        if lo <= cand <= hi:
            opts.add(cand)
    out = sorted(opts)
    rng.shuffle(out)
    return out


def math_items(rng):
    levels = []
    # M1: count dots 1-9 (ASER "number recognition 1-9", language-free)
    items = []
    for i in range(MATH_PER_LEVEL):
        n = rng.randint(1, 9)
        items.append({"id": f"m1-{i:03d}", "kind": "dots", "n": n,
                      "answer": n, "options": options_for(n, rng, 1, 9)})
    levels.append({"id": "M1", "title": "1-9", "mode": "choice", "items": items})

    # M2: compare two-digit numbers 10-99 (tap the bigger one)
    items = []
    for i in range(MATH_PER_LEVEL):
        a, b = rng.sample(range(10, 100), 2)
        items.append({"id": f"m2-{i:03d}", "kind": "bigger", "a": a, "b": b,
                      "answer": max(a, b), "options": [a, b]})
    levels.append({"id": "M2", "title": "10-99", "mode": "choice", "items": items})

    # M3: two-digit addition with carrying
    items = []
    while len(items) < MATH_PER_LEVEL:
        a, b = rng.randint(11, 89), rng.randint(11, 89)
        if (a % 10) + (b % 10) < 10 or a + b > 99:
            continue
        s = a + b
        items.append({"id": f"m3-{len(items):03d}", "kind": "op", "op": "+",
                      "a": a, "b": b, "answer": s,
                      "options": options_for(s, rng, 10, 99)})
    levels.append({"id": "M3", "title": "+", "mode": "choice", "items": items})

    # M4: two-digit subtraction with borrowing (ASER subtraction level)
    items = []
    while len(items) < MATH_PER_LEVEL:
        a, b = rng.randint(21, 99), rng.randint(11, 89)
        if a <= b or (a % 10) >= (b % 10):
            continue
        d = a - b
        items.append({"id": f"m4-{len(items):03d}", "kind": "op", "op": "−",
                      "a": a, "b": b, "answer": d,
                      "options": options_for(d, rng, 1, 98)})
    levels.append({"id": "M4", "title": "−", "mode": "choice", "items": items})

    # M5: division, one-digit divisor, no remainder (ASER division level)
    items = []
    while len(items) < MATH_PER_LEVEL:
        b, q = rng.randint(2, 9), rng.randint(2, 11)
        a = b * q
        if a < 10 or a > 99:
            continue
        items.append({"id": f"m5-{len(items):03d}", "kind": "op", "op": "÷",
                      "a": a, "b": b, "answer": q,
                      "options": options_for(q, rng, 1, 20)})
    levels.append({"id": "M5", "title": "÷", "mode": "choice", "items": items})
    return levels


def reading_levels(src):
    levels = []
    letters = [{"id": f"r1-{i:03d}", "text": ch} for i, ch in enumerate(src["alphabet"])]
    levels.append({"id": "R1", "title": "letters", "mode": "read_aloud", "items": letters})

    syll = []
    for c in src["consonants"]:
        for v in src["vowels"]:
            syll.append({"id": f"r2-{len(syll):03d}", "text": c + v})
    levels.append({"id": "R2", "title": "syllables", "mode": "read_aloud", "items": syll})

    words = [{"id": f"r3-{i:03d}", "text": w["text"], "review": w.get("review", "")}
             for i, w in enumerate(src["words"])]
    levels.append({"id": "R3", "title": "words", "mode": "read_aloud", "items": words})

    paras = [{"id": f"r4-{i:03d}", "text": p["text"], "review": p.get("review", "")}
             for i, p in enumerate(src.get("paragraphs", []))]
    levels.append({"id": "R4", "title": "paragraph", "mode": "read_aloud", "items": paras})

    stories = [{"id": f"r5-{i:03d}", "text": s["text"], "review": s.get("review", "")}
               for i, s in enumerate(src.get("stories", []))]
    levels.append({"id": "R5", "title": "story", "mode": "read_aloud", "items": stories})
    return levels


def validate(pack):
    errors = []
    seen = set()
    for track in ("math", "reading"):
        for lvl in pack[track]["levels"]:
            for it in lvl["items"]:
                if it["id"] in seen:
                    errors.append(f"duplicate id {it['id']}")
                seen.add(it["id"])
                if lvl["mode"] == "choice":
                    if it["answer"] not in it["options"]:
                        errors.append(f"{it['id']}: answer not in options")
                    if len(set(it["options"])) != len(it["options"]):
                        errors.append(f"{it['id']}: duplicate options")
                else:
                    if not it.get("text", "").strip():
                        errors.append(f"{it['id']}: empty text")
    src = pack["reading"]["source"]
    if len(src["alphabet"]) != len(src["vowels"]) + len(src["consonants"]):
        errors.append("alphabet size != vowels + consonants")
    if sorted(src["alphabet"]) != sorted(src["vowels"] + src["consonants"]):
        errors.append("alphabet does not match vowels + consonants")
    return errors


def build():
    rng = random.Random(SEED)
    src = json.loads((SRC / "reading-bm.json").read_text(encoding="utf-8"))
    pack = {
        "version": "0.1.0-draft",
        "seed": SEED,
        "mastery": {"window": 10, "threshold": 8},
        "review_intervals_days": [0, 1, 3, 7, 14],
        "math": {"levels": math_items(rng)},
        "reading": {
            "language": src["language"],
            "language_name": src["language_name"],
            "review_status": src["review_status"],
            "source": {k: src[k] for k in ("alphabet", "vowels", "consonants")},
            "levels": reading_levels(src),
        },
    }
    return pack


def render(pack):
    body = json.dumps(pack, ensure_ascii=False, indent=1)
    return ("// Generated by pack/tools/build.py. Do not edit by hand.\n"
            f"window.PACK = {body};\n")


def main():
    pack = build()
    errors = validate(pack)
    if errors:
        print("\n".join(errors))
        sys.exit(1)
    text = render(pack)
    counts = {lvl["id"]: len(lvl["items"])
              for t in ("math", "reading") for lvl in pack[t]["levels"]}
    if "--check" in sys.argv:
        if not OUT.exists() or OUT.read_text(encoding="utf-8") != text:
            print("items.js is out of date; run python3 pack/tools/build.py")
            sys.exit(1)
        print("ok", counts)
        return
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(text, encoding="utf-8")
    print("wrote", OUT.relative_to(ROOT.parent), counts, f"{len(text.encode())} bytes")


if __name__ == "__main__":
    main()
