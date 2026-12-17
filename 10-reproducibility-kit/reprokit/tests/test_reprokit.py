"""reprokit 테스트. `python -m pytest tests` 또는 `python -m unittest discover tests`."""

import io
import json
import math
import os
import shutil
import sys
import tempfile
import tracemalloc
import unittest
from contextlib import redirect_stdout
from unittest import mock

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, ROOT)

from reprokit import cli, runner  # noqa: E402
from reprokit.diff import OutputDiff, compare_runs, compare_values, diff_csv, diff_json  # noqa: E402
from reprokit.report import render_html, score  # noqa: E402
from reprokit.runner import LOG_LIMIT, RunResult, _run, clear_declared_outputs, netns_available  # noqa: E402
from reprokit.spec import OutputSpec, SpecError, _mini_yaml, load_yaml, parse_spec  # noqa: E402
from reprokit.static import check_lockfile, check_paths  # noqa: E402

DEMO = os.path.join(ROOT, "examples", "demo-paper")


def audit(repo, *extra):
    out = tempfile.mkdtemp(prefix="rk-out-")
    buf = io.StringIO()
    with redirect_stdout(buf):
        code = cli.main(["audit", repo, "--out", out, *extra])
    with open(os.path.join(out, "scorecard.json"), encoding="utf-8") as fh:
        card = json.load(fh)
    with open(os.path.join(out, "diff-report.html"), encoding="utf-8") as fh:
        page = fh.read()
    shutil.rmtree(out)
    return code, card, page


def codes(card):
    return {c["code"] for c in card["causes"]}


class Sandbox(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.mkdtemp(prefix="rk-test-")
        self.repo = os.path.join(self.tmp, "paper")
        shutil.copytree(DEMO, self.repo, ignore=shutil.ignore_patterns("results"))

    def tearDown(self):
        shutil.rmtree(self.tmp, ignore_errors=True)

    def write(self, rel, text):
        path = os.path.join(self.repo, rel)
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, "w", encoding="utf-8") as fh:
            fh.write(text)

    def edit_spec(self, **changes):
        with open(os.path.join(self.repo, "repro.yaml"), encoding="utf-8") as fh:
            data = load_yaml(fh.read())
        data.update(changes)
        self.write("repro.yaml", json.dumps(data))  # JSON은 YAML의 부분집합


class SpecTests(unittest.TestCase):
    def test_mini_yaml_matches_pyyaml_on_demo_spec(self):
        with open(os.path.join(DEMO, "repro.yaml"), encoding="utf-8") as fh:
            text = fh.read()
        try:
            import yaml
        except ImportError:
            self.skipTest("PyYAML 없음")
        self.assertEqual(_mini_yaml(text), yaml.safe_load(text))

    def test_mini_yaml_nested_and_flow(self):
        text = "a: 1\nb:\n  c: [x, 'y z', 3.5]\n  d: {k: v}\nlist:\n  - name: one\n    v: 2\n  - two\n"
        self.assertEqual(_mini_yaml(text), {"a": 1, "b": {"c": ["x", "y z", 3.5], "d": {"k": "v"}},
                                            "list": [{"name": "one", "v": 2}, "two"]})

    def test_mini_yaml_parses_json_form_spec(self):
        # JSON은 YAML의 부분집합: PyYAML이 없어도 한 줄·여러 줄 모두 읽어야 한다
        data = _mini_yaml('{"entrypoint":"python3 run.py","seed":42}')
        self.assertEqual(parse_spec(data).entrypoint, ["python3", "run.py"])
        self.assertEqual(parse_spec(data).seed, 42)
        nested = {"entrypoint": "python3 run.py", "seed": 42,
                  "outputs": [{"path": "out.json", "reference": "ref.json"}]}
        for text in (json.dumps(nested), json.dumps(nested, indent=2),
                     "---\n" + json.dumps(nested, indent=2)):
            spec = parse_spec(_mini_yaml(text))
            self.assertEqual(spec.outputs[0].path, "out.json")
            self.assertEqual(spec.outputs[0].reference, "ref.json")

    def test_mini_yaml_top_level_flow_mapping(self):
        data = _mini_yaml("{entrypoint: python3 run.py, seed: 42}")
        self.assertEqual(parse_spec(data).seed, 42)

    def test_load_yaml_without_pyyaml(self):
        # yaml 모듈이 없는 환경을 흉내 낸다: JSON 형식 명세와 일반 명세 모두 읽혀야 한다
        with mock.patch.dict(sys.modules, {"yaml": None}):
            data = load_yaml('{"entrypoint":"python3 run.py","seed":42}')
            self.assertEqual(parse_spec(data).entrypoint, ["python3", "run.py"])
            with open(os.path.join(DEMO, "repro.yaml"), encoding="utf-8") as fh:
                demo = load_yaml(fh.read())
            self.assertEqual(parse_spec(demo).seed, 42)

    def test_rejects_paths_outside_repo(self):
        for bad in ("/etc/passwd", "../secret.json", "."):
            with self.assertRaises(SpecError):
                parse_spec({"entrypoint": "python3 run.py", "outputs": [{"path": bad}]})

    def test_requires_entrypoint_and_smoke_block(self):
        with self.assertRaises(SpecError):
            parse_spec({"seed": 1})
        with self.assertRaises(SpecError):
            parse_spec({"entrypoint": "x"}, smoke=True)

    def test_smoke_block_overrides(self):
        spec = parse_spec({"entrypoint": "python3 full.py", "timeout_sec": 900,
                           "smoke": {"entrypoint": "python3 full.py --sample", "timeout_sec": 60}}, smoke=True)
        self.assertEqual(spec.entrypoint, ["python3", "full.py", "--sample"])
        self.assertEqual(spec.timeout_sec, 60)


class DiffTests(unittest.TestCase):
    def test_tolerance_absolute_or_relative(self):
        self.assertTrue(compare_values("a", 1.0, 1.0 + 5e-5, 1e-4, 0).ok)
        self.assertFalse(compare_values("a", 1.0, 1.0 + 5e-4, 1e-4, 0).ok)
        self.assertTrue(compare_values("a", 1e6, 1e6 + 5, 0, 1e-5).ok)
        self.assertTrue(compare_values("a", "nan", float("nan"), 0, 0).ok)
        self.assertFalse(compare_values("a", "abc", "abd", 1, 1).ok)
        item = compare_values("a", 0, 1e-3, 1e-6, 1e-6)
        self.assertFalse(item.ok)
        self.assertTrue(math.isinf(item.rel_err))

    def test_csv_row_count_mismatch(self):
        tmp = tempfile.mkdtemp()
        try:
            a, b = os.path.join(tmp, "a.csv"), os.path.join(tmp, "b.csv")
            with open(a, "w") as fh:
                fh.write("k,v\nx,1\ny,2\n")
            with open(b, "w") as fh:
                fh.write("k,v\nx,1\n")
            result = diff_csv(a, b, "t.csv", 1e-9, 1e-9)
            self.assertEqual(result.status, "drift")
        finally:
            shutil.rmtree(tmp)

    def _diff_json(self, expected, actual):
        tmp = tempfile.mkdtemp()
        try:
            e, a = os.path.join(tmp, "e.json"), os.path.join(tmp, "a.json")
            with open(e, "w") as fh:
                json.dump(expected, fh)
            with open(a, "w") as fh:
                json.dump(actual, fh)
            return diff_json(e, a, "out.json", 1e-9, 1e-9)
        finally:
            shutil.rmtree(tmp)

    def test_json_keys_with_dots_do_not_collide(self):
        result = self._diff_json({"a": {"b": 1}, "a.b": 2}, {"a": {"b": 999}, "a.b": 2})
        self.assertEqual(result.status, "drift")
        self.assertEqual((result.matched, result.total), (1, 2))
        keys = {i.key for i in result.items}
        self.assertEqual(keys, {"$.a.b", '$["a.b"]'})

    def test_json_bracket_and_length_keys_do_not_collide(self):
        expected = {"a": [1, 2], "a[0]": 9, "b": {"length": 3}, "b.length": 4}
        actual = {"a": [999, 2], "a[0]": 9, "b": {"length": 3}, "b.length": 4}
        result = self._diff_json(expected, actual)
        self.assertEqual(result.status, "drift")
        self.assertEqual((result.matched, result.total), (5, 6))
        keys = [i.key for i in result.items]
        self.assertEqual(len(keys), len(set(keys)))  # 표시 경로도 겹치지 않음
        self.assertIn("$.a[#length]", keys)
        self.assertIn('$["a[0]"]', keys)

    def test_compare_runs_missing_repeat_output(self):
        tmp = tempfile.mkdtemp()
        try:
            first, second = os.path.join(tmp, "a"), os.path.join(tmp, "b")
            os.makedirs(first)
            os.makedirs(second)
            with open(os.path.join(first, "out.json"), "w") as fh:
                fh.write("{}")
            outputs = [OutputSpec("out.json")]
            self.assertEqual(compare_runs(first, second, outputs), ["out.json"])
            self.assertEqual(compare_runs(second, first, outputs), ["out.json"])
            with open(os.path.join(second, "out.json"), "w") as fh:
                fh.write("{}")
            self.assertEqual(compare_runs(first, second, outputs), [])
        finally:
            shutil.rmtree(tmp)


class RunnerTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.mkdtemp(prefix="rk-runner-")
        self.work = os.path.join(self.tmp, "repo")
        os.makedirs(self.work)

    def tearDown(self):
        shutil.rmtree(self.tmp, ignore_errors=True)

    def _write(self, base, rel, text="x"):
        path = os.path.join(base, rel)
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, "w", encoding="utf-8") as fh:
            fh.write(text)
        return path

    def test_clear_declared_outputs_removes_files_and_dirs(self):
        self._write(self.work, "results/metrics.json", "stale")
        self._write(self.work, "outdir/sub/file.txt", "stale")
        self._write(self.work, "keep.txt", "keep")
        errors = clear_declared_outputs(
            self.work, [OutputSpec("results/metrics.json"), OutputSpec("outdir"),
                        OutputSpec("not-there.json")])
        self.assertEqual(errors, [])
        self.assertFalse(os.path.exists(os.path.join(self.work, "results", "metrics.json")))
        self.assertFalse(os.path.exists(os.path.join(self.work, "outdir")))
        self.assertTrue(os.path.exists(os.path.join(self.work, "keep.txt")))

    def test_clear_declared_outputs_does_not_follow_symlinks_outside(self):
        outside = os.path.join(self.tmp, "outside")
        victim = self._write(outside, "victim.txt", "precious")
        try:
            os.symlink(victim, os.path.join(self.work, "link.json"))
            os.symlink(outside, os.path.join(self.work, "linkdir"))
        except OSError:
            self.skipTest("심볼릭 링크를 만들 수 없는 환경")
        errors = clear_declared_outputs(
            self.work, [OutputSpec("link.json"), OutputSpec("linkdir/victim.txt")])
        self.assertEqual(errors, [])
        with open(victim, encoding="utf-8") as fh:
            self.assertEqual(fh.read(), "precious")  # 밖 파일은 그대로
        self.assertFalse(os.path.lexists(os.path.join(self.work, "link.json")))
        self.assertFalse(os.path.lexists(os.path.join(self.work, "linkdir")))

    def test_clear_declared_outputs_through_internal_symlink(self):
        self._write(self.work, "real/metrics.json", "stale")
        try:
            os.symlink(os.path.join(self.work, "real"), os.path.join(self.work, "results"))
        except OSError:
            self.skipTest("심볼릭 링크를 만들 수 없는 환경")
        errors = clear_declared_outputs(self.work, [OutputSpec("results/metrics.json")])
        self.assertEqual(errors, [])
        self.assertFalse(os.path.exists(os.path.join(self.work, "real", "metrics.json")))
        self.assertTrue(os.path.islink(os.path.join(self.work, "results")))

    def test_docker_clears_outputs_before_entrypoint(self):
        # docker 데몬 없이 스크립트 구성만 검증: 호스트에서 먼저 지우고,
        # 컨테이너 안에서도 setup 뒤·엔트리포인트 전에 다시 지워야 한다
        repo = os.path.join(self.tmp, "paper")
        self._write(repo, "out.json", "stale")
        spec = parse_spec({"entrypoint": "/bin/true", "setup": ["make setup"],
                           "container": {"image": "python:3.12"},
                           "outputs": [{"path": "out.json", "reference": "ref.json"}]})
        calls = []

        def fake_run(cmd, cwd, env, timeout, memory_mb):
            calls.append((cmd, cwd))
            return 0, False, 0.1, "", ""

        with mock.patch.object(runner, "_run", fake_run):
            result = runner.run_docker(repo, spec)
        try:
            self.assertEqual(result.exit_code, 0)
            self.assertFalse(os.path.exists(os.path.join(result.workdir, "out.json")))
            script = calls[0][0][-1]
            self.assertLess(script.index("make setup"), script.index("rm -rf -- ./out.json"))
            self.assertLess(script.index("rm -rf -- ./out.json"), script.index("/bin/true"))
        finally:
            shutil.rmtree(os.path.dirname(result.workdir), ignore_errors=True)

    def test_run_bounds_log_buffering(self):
        # 스트림마다 8MiB를 쏟아도 꼬리만 남고 메모리 사용이 상한 안에 있어야 한다
        code = ("import sys\n"
                "for _ in range(128):\n"
                "    sys.stdout.write('x' * 65536); sys.stdout.flush()\n"
                "    sys.stderr.write('y' * 65536); sys.stderr.flush()\n"
                "sys.stdout.write('OUT-END'); sys.stderr.write('ERR-END')\n")
        tracemalloc.start()
        try:
            exit_code, timed_out, _dur, out, err = _run(
                [sys.executable, "-c", code], self.tmp, dict(os.environ), 60, None)
            _current, peak = tracemalloc.get_traced_memory()
        finally:
            tracemalloc.stop()
        self.assertEqual((exit_code, timed_out), (0, False))
        self.assertEqual(len(out), LOG_LIMIT)
        self.assertEqual(len(err), LOG_LIMIT)
        self.assertTrue(out.endswith("OUT-END") and set(out[:-7]) == {"x"})
        self.assertTrue(err.endswith("ERR-END") and set(err[:-7]) == {"y"})
        self.assertLess(peak, 4 * 1024 * 1024)

    def test_run_timeout_preserves_tail(self):
        code = "import time; print('hello', flush=True); time.sleep(30)"
        exit_code, timed_out, dur, out, _err = _run(
            [sys.executable, "-c", code], self.tmp, dict(os.environ), 1, None)
        self.assertIsNone(exit_code)
        self.assertTrue(timed_out)
        self.assertIn("hello", out)
        self.assertLess(dur, 10)


class ReportTests(unittest.TestCase):
    def _card(self, diffs, repeat_results=None):
        spec = parse_spec({"entrypoint": "python3 run.py",
                           "outputs": [{"path": "out.json", "reference": "ref.json"},
                                       {"path": "extra.json"}]})
        run = RunResult("local", 0, False, 0.1, "/tmp/paper", True)
        return score("/tmp/paper", spec, [], run, diffs, [], repeat_results=repeat_results)

    def test_results_matched_requires_complete_reference_coverage(self):
        matched = OutputDiff("out.json", "json", "match", matched=1, total=1)
        no_ref = OutputDiff("extra.json", "json", "no_reference")
        card = self._card([matched, no_ref])
        self.assertEqual(card["acm_level"], "functional_pass")
        self.assertEqual(card["grade"], "Partial")
        self.assertIn("W_NO_REFERENCE", codes(card))
        both = self._card([matched, OutputDiff("extra.json", "json", "match", matched=1, total=1)])
        self.assertEqual(both["acm_level"], "results_matched")
        self.assertEqual(both["grade"], "Pass")

    def test_repeat_failures_fail_the_verdict(self):
        diffs = [OutputDiff("out.json", "json", "match", matched=1, total=1),
                 OutputDiff("extra.json", "json", "match", matched=1, total=1)]
        cases = [
            (RunResult("local", 3, False, 0.1, "/tmp/paper", True), "E_RUN_EXIT"),
            (RunResult("local", None, True, 0.1, "/tmp/paper", True), "E_TIMEOUT"),
            (RunResult("local", 1, False, 0.1, "/tmp/paper", True, setup_ok=False), "E_SETUP_FAILED"),
        ]
        for repeat, expected_code in cases:
            with self.subTest(code=expected_code):
                card = self._card(diffs, repeat_results=[repeat])
                self.assertEqual(card["grade"], "Fail")
                self.assertEqual(card["acm_level"], "fail")
                self.assertIn(expected_code, codes(card))
                self.assertEqual(card["checks"]["repeat_runs"][0]["run"], 2)


class AuditTests(Sandbox):
    def test_demo_passes(self):
        code, card, _ = audit(self.repo)
        self.assertEqual(code, 0)
        self.assertEqual(card["grade"], "Pass")
        self.assertEqual(card["acm_level"], "results_matched")
        self.assertEqual(card["checks"]["numeric_diff"]["matched"], card["checks"]["numeric_diff"]["total"])
        self.assertEqual(card["acm_alignment"]["results_reproduced"], "candidate")

    def _plant_reference_outputs(self):
        for name in ("metrics.json", "table.csv"):
            with open(os.path.join(self.repo, "reference", name), encoding="utf-8") as fh:
                self.write(os.path.join("results", name), fh.read())

    def test_stale_committed_output_does_not_pass(self):
        # 산출물이 커밋돼 있어도 아무것도 만들지 않는 엔트리포인트는 통과하면 안 된다
        self._plant_reference_outputs()
        self.edit_spec(entrypoint="/bin/true", runs=1)
        code, card, _ = audit(self.repo)
        self.assertEqual(card["grade"], "Fail")
        self.assertNotEqual(card["acm_level"], "results_matched")
        self.assertIn("E_OUTPUT_MISSING", codes(card))
        self.assertEqual({o["status"] for o in card["outputs"]}, {"missing"})
        self.assertEqual(code, 2)

    def test_setup_created_output_does_not_pass(self):
        self.write("make_stale.py",
                   "import pathlib, shutil\npathlib.Path('results').mkdir(exist_ok=True)\n"
                   "shutil.copy('reference/metrics.json', 'results/metrics.json')\n"
                   "shutil.copy('reference/table.csv', 'results/table.csv')\n")
        self.edit_spec(setup=["python3 make_stale.py"], entrypoint="/bin/true", runs=1)
        _code, card, _ = audit(self.repo)
        self.assertEqual(card["grade"], "Fail")
        self.assertIn("E_OUTPUT_MISSING", codes(card))

    def _write_flaky_run(self, second_run):
        counter = os.path.join(self.tmp, "count")
        self.write("run.py",
                   "import pathlib, shutil, sys\n"
                   f"counter = pathlib.Path({counter!r})\n"
                   "n = int(counter.read_text()) if counter.exists() else 0\n"
                   "counter.write_text(str(n + 1))\n"
                   f"if n >= 1:\n    {second_run}\n"
                   "pathlib.Path('results').mkdir(exist_ok=True)\n"
                   "shutil.copy('reference/metrics.json', 'results/metrics.json')\n"
                   "shutil.copy('reference/table.csv', 'results/table.csv')\n")
        self.edit_spec(runs=2)

    def test_repeat_run_failure_fails_audit(self):
        self._write_flaky_run("sys.exit(3)")
        code, card, _ = audit(self.repo)
        self.assertEqual(card["grade"], "Fail")
        self.assertEqual(card["acm_level"], "fail")
        self.assertIn("E_RUN_EXIT", codes(card))
        self.assertEqual(card["checks"]["repeat_runs"][0]["exit_code"], 3)
        self.assertEqual(code, 2)

    def test_repeat_run_missing_output_fails_audit(self):
        self._write_flaky_run("sys.exit(0)")
        _code, card, _ = audit(self.repo)
        self.assertEqual(card["grade"], "Fail")
        self.assertIn("E_OUTPUT_MISSING", codes(card))
        self.assertIn("W_NONDETERMINISTIC", codes(card))
        self.assertIn("results/metrics.json",
                      card["checks"]["repeat_runs"][0]["missing_outputs"])

    def test_partial_reference_coverage_is_partial(self):
        # 하나는 참조와 일치하고 하나는 참조가 없으면 results_matched가 아니다
        self.edit_spec(outputs=[{"path": "results/metrics.json",
                                 "reference": "reference/metrics.json"},
                                {"path": "results/table.csv"}], runs=1)
        code, card, _ = audit(self.repo)
        self.assertEqual(card["acm_level"], "functional_pass")
        self.assertEqual(card["grade"], "Partial")
        self.assertIn("W_NO_REFERENCE", codes(card))
        self.assertEqual(code, 1)

    def test_audit_without_pyyaml_reads_json_spec(self):
        # edit_spec은 repro.yaml에 JSON을 쓴다. PyYAML이 없어도 읽혀야 한다
        self.edit_spec(runs=1)
        with mock.patch.dict(sys.modules, {"yaml": None}):
            code, card, _ = audit(self.repo)
        self.assertEqual(card["grade"], "Pass", card["causes"])
        self.assertEqual(code, 0)

    def test_numeric_drift_beyond_tolerance(self):
        path = os.path.join(self.repo, "reference", "metrics.json")
        data = json.load(open(path))
        data["slope"] += 1e-3
        json.dump(data, open(path, "w"))
        code, card, page = audit(self.repo)
        self.assertEqual(card["grade"], "Partial")
        self.assertEqual(card["acm_level"], "functional_pass")
        self.assertIn("E_NUMERIC_DRIFT", codes(card))
        self.assertIn("$.slope", page)
        self.assertEqual(code, 1)

    def test_drift_within_cli_tolerance(self):
        path = os.path.join(self.repo, "reference", "metrics.json")
        data = json.load(open(path))
        data["slope"] += 5e-5
        json.dump(data, open(path, "w"))
        _, strict, _ = audit(self.repo)
        _, loose, _ = audit(self.repo, "--tolerance", "1e-4")
        self.assertIn("E_NUMERIC_DRIFT", codes(strict))
        self.assertEqual(loose["grade"], "Pass")

    def test_data_checksum_mismatch(self):
        with open(os.path.join(self.repo, "data", "input.csv"), "a") as fh:
            fh.write("99,99\n")
        _, card, _ = audit(self.repo)
        self.assertIn("E_DATA_CHECKSUM", codes(card))
        self.assertEqual(card["checks"]["data_checksums"], "fail")

    def test_hardcoded_absolute_path(self):
        self.write("helper.py", 'DATA = "/home/alice/thesis/data.csv"\nWIN = "C:\\\\Users\\\\bob\\\\x.csv"\n')
        finding = check_paths(self.repo)
        self.assertEqual(finding.status, "fail")
        self.assertEqual(len(finding.details), 2)
        _, card, _ = audit(self.repo)
        self.assertIn("E_HARDCODED_PATH", codes(card))
        self.assertEqual(card["grade"], "Partial")  # 결과는 맞아도 정적 실패가 있으면 Pass가 아님

    def test_missing_manifest_is_static_only(self):
        os.remove(os.path.join(self.repo, "repro.yaml"))
        code, card, _ = audit(self.repo)
        self.assertEqual(card["acm_level"], "not_evaluated")
        self.assertEqual(card["grade"], "Fail")
        self.assertIn("E_MANIFEST_MISSING", codes(card))
        self.assertIsNone(card["run"])
        self.assertEqual(code, 2)

    def test_nonzero_exit(self):
        self.write("run.py", "import sys\nsys.exit(3)\n")
        _, card, _ = audit(self.repo)
        self.assertEqual(card["acm_level"], "fail")
        self.assertIn("E_RUN_EXIT", codes(card))
        self.assertIn("E_OUTPUT_MISSING", codes(card))

    def test_timeout(self):
        self.write("run.py", "import time\ntime.sleep(30)\n")
        _, card, _ = audit(self.repo, "--timeout", "1")
        self.assertIn("E_TIMEOUT", codes(card))
        self.assertEqual(card["grade"], "Fail")

    def test_missing_toolchain(self):
        self.edit_spec(entrypoint="lake env lean Main.lean", toolchain=["lake-not-installed-xyz"])
        _, card, _ = audit(self.repo)
        self.assertIn("E_TOOLCHAIN_MISSING", codes(card))
        self.assertEqual(card["grade"], "Fail")

    def test_nondeterministic_outputs_flagged(self):
        self.write("run.py", "import os, pathlib\np = pathlib.Path('results'); p.mkdir(exist_ok=True)\n"
                             "(p / 'metrics.json').write_text('{\"r\": %d}' % int.from_bytes(os.urandom(4), 'big'))\n"
                             "(p / 'table.csv').write_text('quantity,estimate\\n')\n")
        _, card, _ = audit(self.repo, "--runs", "2")
        self.assertIn("W_NONDETERMINISTIC", codes(card))

    def test_clean_env_hides_host_variables(self):
        os.environ["REPROKIT_TEST_SECRET"] = "leak"
        try:
            self.write("run.py", "import os, pathlib, json\np = pathlib.Path('results'); p.mkdir(exist_ok=True)\n"
                                 "(p / 'metrics.json').write_text(json.dumps({'secret': os.environ.get('REPROKIT_TEST_SECRET'),"
                                 " 'hashseed': os.environ.get('PYTHONHASHSEED'), 'tz': os.environ.get('TZ')}))\n")
            self.write("reference/metrics.json", json.dumps({"secret": None, "hashseed": "42", "tz": "UTC"}))
            self.edit_spec(outputs=[{"path": "results/metrics.json", "reference": "reference/metrics.json"}], runs=1)
            _, card, _ = audit(self.repo)
            self.assertEqual(card["acm_level"], "results_matched", card["outputs"])
        finally:
            del os.environ["REPROKIT_TEST_SECRET"]

    @unittest.skipUnless(netns_available(), "네트워크 이름공간을 만들 수 없는 환경")
    def test_network_is_cut(self):
        self.write("run.py", "import socket, pathlib, json\np = pathlib.Path('results'); p.mkdir(exist_ok=True)\n"
                             "s = socket.socket(); s.settimeout(2)\n"
                             "ok = s.connect_ex(('1.1.1.1', 443)) == 0\n"
                             "(p / 'metrics.json').write_text(json.dumps({'online': ok}))\n")
        self.write("reference/metrics.json", json.dumps({"online": False}))
        self.edit_spec(outputs=[{"path": "results/metrics.json", "reference": "reference/metrics.json"}], runs=1)
        _, card, _ = audit(self.repo)
        self.assertTrue(card["checks"]["network_isolated"])
        self.assertEqual(card["acm_level"], "results_matched", card["outputs"])

    def test_report_escapes_html(self):
        card = {"target": "<script>x</script>", "spec": None, "generated_at": "t", "tool": "t", "grade": "Fail",
                "acm_level": "fail", "acm_alignment": {"note": "n"}, "checks": {}, "causes": [],
                "findings": [{"check": "c", "status": "fail", "message": "<img src=x onerror=1>"}],
                "outputs": [], "run": None, "duration_sec": 0}
        page = render_html(card, "<b>out</b>", "")
        self.assertNotIn("<script>x</script>", page)
        self.assertNotIn("<img src=x", page)
        self.assertIn("&lt;script&gt;", page)


class LockfileTests(unittest.TestCase):
    def test_lean_repo_without_toolchain_pin(self):
        tmp = tempfile.mkdtemp()
        try:
            with open(os.path.join(tmp, "Main.lean"), "w") as fh:
                fh.write("theorem t : 1 = 1 := rfl\n")
            finding = check_lockfile(tmp, None)
            self.assertEqual(finding.status, "fail")
            self.assertTrue(any("lean-toolchain" in d for d in finding.details))
            for name, text in (("lean-toolchain", "leanprover/lean4:v4.15.0\n"), ("lake-manifest.json", "{}")):
                with open(os.path.join(tmp, name), "w") as fh:
                    fh.write(text)
            self.assertEqual(check_lockfile(tmp, None).status, "pass")
        finally:
            shutil.rmtree(tmp)

    def test_unpinned_requirements_warn(self):
        tmp = tempfile.mkdtemp()
        try:
            with open(os.path.join(tmp, "requirements.txt"), "w") as fh:
                fh.write("numpy\npandas==2.2.3\n")
            finding = check_lockfile(tmp, None)
            self.assertEqual(finding.status, "fail")  # 고정된 잠금이 하나도 없음
            self.assertTrue(any("numpy" in d for d in finding.details))
        finally:
            shutil.rmtree(tmp)


if __name__ == "__main__":
    unittest.main()
