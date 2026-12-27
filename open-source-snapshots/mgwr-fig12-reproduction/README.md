# CODECHECK-style independent reproduction: Oshan et al. (2019), Figure 12

## 한국어 요약

- **대상 논문:** Oshan, Li, Kang, Wolf, Fotheringham (2019). "mgwr: A Python Implementation of Multiscale Geographically Weighted Regression for Investigating Process Spatial Heterogeneity and Scale." *ISPRS International Journal of Geo-Information* 8(6):269. doi:10.3390/ijgi8060269
- **재현한 그림:** 그림 12, 조지아주 159개 카운티의 GWR과 MGWR(다중척도 지리가중회귀) 계수 지도 4쌍(절편, 외국 태생 비율, 아프리카계 비율, 농촌 비율).
- **결과: 재현 성공.** 논문에 인쇄된 수치(대역폭 117, MGWR 대역폭 [92, 101, 136, 158], 잔차제곱합·AIC·AICc·R²)가 소수점 끝자리까지 같고, 지도 8장도 저자 노트북의 원본 출력과 모양·색·회색(유의하지 않음) 영역이 같습니다.
- **발견한 문제 2가지:**
  1. 현재 배포판 mgwr 2.2.1(그리고 2026-12-01 기준 main 브랜치)의 `mgwr.utils.shift_colormap`은 matplotlib 3.9에서 없어진 `plt.register_cmap`을 불러서, 최신 matplotlib에서는 그림 코드가 그대로는 멈춥니다. 색을 바꾸지 않는 4줄짜리 호환 코드로 우회했습니다.
  2. 논문이 쓴 mgwr 2.0.1은 최신 libpysal과 함께 설치하면 MGWR 대역폭 탐색에서 멈춥니다(`'tuple' object has no attribute 'shape'`). 그래서 수치는 최신 mgwr 2.2.1로 재현했습니다.
- **소요 시간:** 계산 약 30초(일반 클라우드 리눅스, Python 3.13).
- **CODECHECK 제출이나 저자 연락은 하지 않았습니다.**

---

## 1. Paper and materials

| Item | Value |
|---|---|
| Paper | Oshan TM, Li Z, Kang W, Wolf LJ, Fotheringham AS (2019). mgwr: A Python Implementation of Multiscale Geographically Weighted Regression for Investigating Process Spatial Heterogeneity and Scale. ISPRS Int. J. Geo-Inf. 8(6):269. https://doi.org/10.3390/ijgi8060269 |
| Figure checked | Figure 12: GWR (left) vs MGWR (right) parameter surfaces for Intercept, % Foreign Born, % African American, % Rural, Georgia counties |
| Code | `pysal/mgwr` repository, `notebooks/MGWR_Georgia_example.ipynb` at commit `1f18921f2f2e872646d07fe17cc4eba1499f0287` (2026-12-01). See `code/source_commit.txt`. |
| Data | Georgia 1990 census county data shipped inside the `libpysal` package (`examples/georgia/GData_utm.csv`, `G_utm.shp`), 159 counties. No download needed. |
| Paper's stated software | mgwr 2.0.1 (Python 3.5.4 per the notebook metadata) |

The paper itself prints the code for Figure 12 (Section 4.5.1) and calls a helper `compare_surfaces`. The notebook contains the same analysis with the plotting written out per variable. This check follows the notebook code.

## 2. What was reproduced

`code/reproduce_fig12.py` does, in order:

1. Section 3 check: GWR on the raw (unstandardized) variables, AICc golden-section bandwidth search. Compared with the numbers printed in the paper's text.
2. Standardize y (`PctBach`) and X (`PctFB`, `PctBlack`, `PctRural`) to mean 0, SD 1 (Section 4.1).
3. GWR bandwidth search (`bw_min=2`), GWR fit.
4. MGWR bandwidth search (`multi_bw_min=[2]`), MGWR fit, `summary()` saved.
5. Significance filtering with the corrected alpha (`filter_tvals()`), insignificant units drawn light grey.
6. Plots: one file per variable in the notebook's two-panel layout, plus a 4x2 composite in the paper's arrangement.

## 3. Results

### 3.1 Numbers printed in the paper / authors' notebook vs this reproduction

| Quantity | Paper or notebook | Reproduced | Match |
|---|---|---|---|
| GWR bandwidth, raw data (paper Sec. 3.2) | 117.0 | 117.0 | yes |
| GWR residual SS, raw data (paper Sec. 3.3) | 1650.85969828 | 1650.85969827703 | yes |
| GWR AIC, raw data (paper Sec. 3.5.1) | 848.915407053 | 848.9154070534354 | yes |
| GWR AICc, raw data | 851.350292784 | 851.350292784466 | yes |
| GWR R², raw data | 0.678074266959 | 0.6780742669593459 | yes |
| GWR bandwidth, standardized (Fig. 12) | 117.0 | 117.0 | yes |
| MGWR bandwidths [Int, FB, AA, Rural] (Fig. 12) | [92, 101, 136, 158] | [92, 101, 136, 158] | yes |
| MGWR residual SS (notebook) | 50.899 | 50.899 | yes |
| MGWR effective no. of parameters (notebook) | 11.368 | 11.368 | yes |
| MGWR AICc (notebook) | 297.120 | 297.120 | yes |
| MGWR R² / adj. R² (notebook) | 0.680 / 0.655 | 0.680 / 0.655 | yes |

A previous run compared the generated MGWR summary against the notebook's stored summary, ignoring trailing spaces. This source snapshot does not bundle either summary.

### 3.2 Figure

- The upstream notebook includes reference images (`pysal/mgwr`, `notebooks/MGWR_Georgia_example.ipynb`, BSD-3-Clause). They are not copied into this repository; open the notebook to compare side by side.
- `outputs_rerun/fig12_reproduced_composite.png`: all eight maps in the paper's layout.
- `outputs_rerun/parameter_estimates.csv`: the 159 x 8 local estimates behind the maps, with significance flags, so later checkers can compare numbers rather than pictures.

Visual comparison: the spatial pattern, colour scale limits, and the grey (not significant) units are the same in all eight maps. Counts of insignificant counties (corrected alpha): Intercept GWR 83 / MGWR 107; Foreign Born 43 / 29; African American 159 / 159 (all grey in both, as in the original); Rural 0 / 0. Remaining differences are cosmetic only (figure size, font size, colorbar tick size), because this script scales the notebook's 45x20 inch canvas down to 18x8 inches.

Not compared: the published PDF version of Figure 12 at pixel level. The comparison is against the authors' own notebook outputs plus the numbers printed in the paper.

## 4. Problems found

1. **Plot helper breaks on current matplotlib.** `mgwr.utils.shift_colormap` calls `matplotlib.pyplot.register_cmap`, which matplotlib removed in 3.9. With matplotlib 3.11.2 the figure code stops with `AttributeError: module 'matplotlib.pyplot' has no attribute 'register_cmap'`. This is still present on the repository's main branch (commit above). A search of the repository's issues and pull requests for `register_cmap` and `colormap` found no existing report (2026-12-11). Workaround used here (does not change any colour, only how the colormap is registered by name):
   ```python
   if not hasattr(plt, "register_cmap"):
       def _register_cmap(name=None, cmap=None):
           matplotlib.colormaps.register(cmap, name=name, force=True)
       plt.register_cmap = _register_cmap
   ```
   A one-line upstream fix would be to replace `plt.register_cmap(cmap=new_cmap)` with `mpl.colormaps.register(new_cmap, force=True)` (or drop the registration, since the function returns the colormap).
2. **The paper's mgwr version does not run on today's stack.** mgwr 2.0.1 installed with libpysal 4.15.1 fails in `Sel_BW._mbw` (`n, k = X.shape` gets a tuple because `check_constant` now returns a tuple). The analysis was therefore reproduced with mgwr 2.2.1, which gives identical numbers. Pinning an old libpysal (and an older Python and numpy) would likely be needed to run 2.0.1 exactly; not attempted.
3. **Small inconsistency in the notebook's Foreign Born cell.** That cell calls `shift_colormap` without the `else:` used in the other three cells, so the colormap is shifted a second time after being truncated. Because all Foreign Born estimates are positive, this changes the shading of that one pair of maps compared with the other three variables' rule; it does not change any estimate. The reproduction copies this behaviour on purpose (`faithful_fb_quirk=True`) so the images can be compared like for like.

## 5. How to rerun

Tested on Linux x86_64, Python 3.13.18. Exact package versions are in `code/requirements-frozen.txt`; the key ones are mgwr 2.2.1, spglm 1.1.0, libpysal 4.15.1, numpy 2.5.5, scipy 1.18.1, pandas 3.1.2, geopandas 1.2.1, matplotlib 3.11.2.

```bash
python3 -m venv venv && . venv/bin/activate
pip install -r code/requirements-frozen.txt   # or: pip install mgwr libpysal geopandas matplotlib
python code/reproduce_fig12.py outputs_rerun
```

Runtime is about 30 seconds. `outputs_rerun/results.json` holds every number in section 3.1, plus the software versions used.

## 6. Checker's note

This is an independent, unofficial reproduction done in the CODECHECK spirit. It has not been submitted to CODECHECK and the authors have not been contacted. Reproduced 2026-12-11.

## License

The script and the report in this repository are released under the MIT License (see `LICENSE`). The analysis code follows the authors' notebook in `pysal/mgwr` (BSD-3-Clause). The Georgia county data are the example data shipped with `libpysal` and are not included here. The adapted notebook logic is attributed under `THIRD-PARTY-PySAL-mgwr-LICENSE.txt`. This source snapshot includes only the previously recorded numeric reference (`outputs/results.json`), not the notebook, data, maps, or per-county generated estimates.
