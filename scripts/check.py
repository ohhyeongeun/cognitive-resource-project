#!/usr/bin/env python3
"""Run selected local test suites without installing project dependencies."""

import argparse
from pathlib import Path
import shutil
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
PYTHON = (sys.executable, "-B")
UNITTEST = (*PYTHON, "-m", "unittest")
NODE = ("node", "--test")
TOOLS = "05-cognitive-tools"

# Each suite runs from the same directory as its documented local command.
SUITES = {
    "quiet-tab": (f"{TOOLS}/quiet-tab", (*NODE, "test.mjs")),
    "claim-notes": (f"{TOOLS}/claim-db", UNITTEST),
    "research-bridge": (f"{TOOLS}/research-bridge", UNITTEST),
    "deliberation-notes": (f"{TOOLS}/deliberation", (*NODE, "model.test.cjs")),
    "claim-db": (
        "06-verifiable-claim-db",
        (*UNITTEST, "discover", "-s", "claimdb/tests", "-t", "."),
    ),
    "deliberation-protocol": (
        "08-deliberation-protocol/mvp",
        (*UNITTEST, "discover", "-s", "tests", "-t", "."),
    ),
    "calibration": ("09-calibration", (*NODE, "core.test.cjs")),
    "reprokit": ("10-reproducibility-kit/reprokit", (*UNITTEST, "discover", "-s", "tests")),
    "market12": ("14-market12", (*NODE, "market-test.cjs")),
    "attention-detox": (
        "extra-05-attention-detox/extension",
        (*NODE, "test/background.test.js", "test/core.test.js", "test/static.test.js"),
    ),
}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("suite", nargs="*", help="Suite names; no names runs all suites.")
    parser.add_argument("--list", action="store_true", help="Print suites and exit.")
    args = parser.parse_args()
    unknown = [name for name in args.suite if name not in SUITES]
    if unknown:
        parser.error(f"unknown suite: {', '.join(unknown)} (see --list)")
    if args.list:
        for name, (folder, command) in SUITES.items():
            runtime = "Node.js" if command[0] == "node" else "Python"
            print(f"{name:<23} {runtime:<8} {folder}")
        return 0

    selected = list(dict.fromkeys(args.suite)) if args.suite else SUITES
    failed = []
    blocked = []
    for name in selected:
        folder, command = SUITES[name]
        print(f"\n== {name} ({folder}) ==", flush=True)
        if command[0] == "node" and not shutil.which("node"):
            print("BLOCKED: Install Node.js or choose a Python suite using --list.", file=sys.stderr)
            blocked.append(name)
            continue
        try:
            result = subprocess.run(command, cwd=ROOT / folder, check=False)
        except OSError as error:
            print(f"BLOCKED: {error}", file=sys.stderr)
            blocked.append(name)
            continue
        if result.returncode:
            failed.append(name)

    print(f"\n{len(selected) - len(failed) - len(blocked)}/{len(selected)} suites passed.")
    if failed:
        print("Failed: " + ", ".join(failed))
    if blocked:
        print("Blocked: " + ", ".join(blocked))
    return int(bool(failed or blocked))


if __name__ == "__main__":
    sys.exit(main())
