import unittest
from research import load, check, run, metrics


class Tests(unittest.TestCase):
    def setUp(self):
        self.d = load("demo")

    def test_cutoff(self):
        def spy(h, day, samples):
            self.assertLess(h.index.max(), day)
            return [h.close.iloc[-1]] * samples

        self.assertEqual(metrics(run(self.d, adapter=spy))["trades"], 0)

    def test_cost(self):
        d = self.d
        d.loc[d.index[-1], ["open", "high", "low", "close"]] = [100, 101, 88, 90]
        a = run(d, days=1, bps=10, adapter=lambda *_: [1000])
        self.assertAlmostEqual(metrics(a)["MDD"], 0.9 * 0.999**2 - 1)
        self.assertAlmostEqual(a.gross.iloc[0], -0.1)

    def test_duplicate(self):
        with self.assertRaises(ValueError):
            check(self.d.iloc[[0, 0]])

    def test_nan(self):
        self.d.iloc[0, 0] = float("nan")
        with self.assertRaises(ValueError):
            check(self.d)

    def test_halt(self):
        self.d.loc[self.d.index[-1], "volume"] = 0
        self.assertEqual(run(self.d, days=1, adapter=lambda *_: [999]).net.iloc[0], 0)

    def test_missing_column(self):
        with self.assertRaisesRegex(ValueError, "필수 열 누락: close"):
            check(self.d.drop(columns="close"))

    def test_duplicate_normalized_columns(self):
        d = self.d.assign(**{" Close ": self.d.close})
        with self.assertRaisesRegex(ValueError, "중복된 열 이름"):
            check(d)

    def test_forecast_shape_and_values(self):
        for paths in ([], [[10, 11]], [float("inf")], [0], [-1]):
            with self.subTest(paths=paths), self.assertRaisesRegex(ValueError, "1차원"):
                run(self.d, days=1, adapter=lambda *_: paths)

    def test_portfolio(self):
        from portfolio import combine

        a = run(self.d, "drift")
        self.assertTrue(combine([a, a], [0.4, 0.6]).net.round(9).equals(a.net.round(9)))
