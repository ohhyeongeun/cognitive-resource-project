# SPDX-License-Identifier: MIT
import subprocess
import sys
import unittest

from bridge import WITNESSES, adjacent, check_word


class BridgeTest(unittest.TestCase):
    def test_source_witnesses(self):
        for grid, count in [((3, 3), 36), ((3, 4), 66)]:
            self.assertEqual(check_word(*grid, 3, WITNESSES[grid]), (True, count, None))

    def test_invalid_multiplicity(self):
        self.assertEqual(check_word(3, 3, 3, WITNESSES[3, 3][1:])[:2], (False, 0))

    def test_wrong_pairs_despite_correct_multiplicity(self):
        self.assertFalse(check_word(3, 3, 3, list(range(9)) * 3)[0])

    def test_wrapping_and_rectangular_axes(self):
        self.assertTrue(adjacent(3, 4, 0, 2))
        self.assertTrue(adjacent(3, 4, 0, 9))
        self.assertFalse(adjacent(3, 4, 0, 6))
        self.assertFalse(adjacent(3, 4, 0, 4))
        self.assertFalse(adjacent(3, 4, 0, 0))

    def test_invalid_dimensions_and_multiplicity(self):
        for args in [(2, 3, 3), (3, 2, 3), (3, 3, 0)]:
            with self.assertRaises(ValueError):
                check_word(*args, ())

    def test_cli_both_languages(self):
        for lang, marker in [("ko", "일반 추측의 증명"), ("en", "prove the general conjecture")]:
            result = subprocess.run([sys.executable, "bridge.py", "--lang", lang, "--check"],
                                    capture_output=True, encoding="utf-8", check=True)
            self.assertIn(marker, result.stdout)
            self.assertIn("3×3 k=3: PASS (36 vertex pairs)", result.stdout)
            self.assertIn("3×4 k=3: PASS (66 vertex pairs)", result.stdout)


if __name__ == "__main__":
    unittest.main()
