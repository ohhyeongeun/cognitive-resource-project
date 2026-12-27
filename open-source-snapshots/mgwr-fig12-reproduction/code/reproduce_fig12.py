"""Independent reproduction of Figure 12 (GWR vs MGWR parameter surfaces, Georgia)
from Oshan, Li, Kang, Wolf & Fotheringham (2019), ISPRS IJGI 8(6):269,
doi:10.3390/ijgi8060269. Code follows the authors' notebook
pysal/mgwr notebooks/MGWR_Georgia_example.ipynb; data ship with libpysal.
Usage: python reproduce_fig12.py OUTDIR
"""
import sys, os, json, io, contextlib, platform
import numpy as np, pandas as pd, geopandas as gp, libpysal as ps
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from mgwr.gwr import GWR, MGWR
from mgwr.sel_bw import Sel_BW
from mgwr.utils import shift_colormap, truncate_colormap
import mgwr, spglm, scipy

# WORKAROUND (documented in the report): mgwr.utils.shift_colormap calls
# plt.register_cmap, which matplotlib removed in 3.9. Map it to the current API.
# This only registers the colormap by name; it does not change any colour.
if not hasattr(plt, "register_cmap"):
    def _register_cmap(name=None, cmap=None):
        matplotlib.colormaps.register(cmap, name=name, force=True)
    plt.register_cmap = _register_cmap

out = sys.argv[1]; os.makedirs(out, exist_ok=True)
data = pd.read_csv(ps.examples.get_path("GData_utm.csv"))
shp = gp.read_file(ps.examples.get_path("G_utm.shp"))
assert (shp["AreaKey"].values == data["AreaKey"].values).all(), "row order differs"

y_raw = data["PctBach"].values.reshape((-1, 1))
X_raw = data[["PctFB", "PctBlack", "PctRural"]].values
coords = list(zip(data["X"], data["Y"]))
res = {}

# --- Check A: Section 3 GWR on raw (unstandardized) data, numbers printed in the paper
bw_raw = Sel_BW(coords, y_raw, X_raw).search()
g_raw = GWR(coords, y_raw, X_raw, bw_raw).fit()
res["sec3_gwr_raw"] = dict(bw=float(bw_raw), resid_ss=float(g_raw.resid_ss), aic=float(g_raw.aic),
                           aicc=float(g_raw.aicc), R2=float(g_raw.R2))

# --- Figure 12 inputs: standardized data
X = (X_raw - X_raw.mean(axis=0)) / X_raw.std(axis=0)
y = (y_raw - y_raw.mean(axis=0)) / y_raw.std(axis=0)
gwr_bw = Sel_BW(coords, y, X).search(bw_min=2)
gwr = GWR(coords, y, X, gwr_bw).fit()
msel = Sel_BW(coords, y, X, multi=True)
mgwr_bw = msel.search(multi_bw_min=[2])
mg = MGWR(coords, y, X, msel).fit()
buf = io.StringIO()
with contextlib.redirect_stdout(buf):
    mg.summary()
open(f"{out}/mgwr_summary.txt", "w").write(buf.getvalue())
res["fig12"] = dict(gwr_bw=float(gwr_bw), mgwr_bw=[float(b) for b in mgwr_bw],
                    gwr_aicc=float(gwr.aicc), gwr_R2=float(gwr.R2),
                    mgwr_rss=float(mg.resid_ss), mgwr_aicc=float(mg.aicc), mgwr_R2=float(mg.R2),
                    mgwr_adjR2=float(mg.adj_R2), mgwr_ENP=float(mg.tr_S))
names = ["intercept", "fb", "aa", "rural"]
titles = ["Intercept", "Percent Foreign Born", "Percent African American", "Percent Rural"]
gft, mft = gwr.filter_tvals(), mg.filter_tvals()
tab = pd.DataFrame({"AreaKey": data["AreaKey"]})
for j, n in enumerate(names):
    shp["gwr_" + n] = gwr.params[:, j]; shp["mgwr_" + n] = mg.params[:, j]
    tab["gwr_" + n] = gwr.params[:, j]; tab["mgwr_" + n] = mg.params[:, j]
    tab["gwr_" + n + "_sig"] = (gft[:, j] != 0); tab["mgwr_" + n + "_sig"] = (mft[:, j] != 0)
tab.to_csv(f"{out}/parameter_estimates.csv", index=False)
res["n_insignificant"] = {n: dict(gwr=int((gft[:, j] == 0).sum()), mgwr=int((mft[:, j] == 0).sum()))
                          for j, n in enumerate(names)}

def panel(ax0, ax1, j, n, faithful_fb_quirk=True):
    """Same logic as the authors' notebook cells (seismic colormap, shared vmin/vmax,
    alpha 0.65, light grey = not significant after multiple-testing correction)."""
    vmin = min(shp["gwr_" + n].min(), shp["mgwr_" + n].min())
    vmax = max(shp["gwr_" + n].max(), shp["mgwr_" + n].max())
    cmap = plt.cm.seismic
    if vmin < 0 and vmax < 0:
        cmap = truncate_colormap(cmap, 0.0, 0.5)
    elif vmin > 0 and vmax > 0:
        cmap = truncate_colormap(cmap, 0.5, 1.0)
        if n == "fb" and faithful_fb_quirk:   # notebook's FB cell has no `else:`
            cmap = shift_colormap(cmap, start=0.0, midpoint=1 - vmax / (vmax + abs(vmin)), stop=1.0)
    else:
        cmap = shift_colormap(cmap, start=0.0, midpoint=1 - vmax / (vmax + abs(vmin)), stop=1.0)
    sm = plt.cm.ScalarMappable(cmap=cmap, norm=plt.Normalize(vmin=vmin, vmax=vmax))
    for ax, pre, ft in ((ax0, "gwr_", gft), (ax1, "mgwr_", mft)):
        shp.plot(pre + n, cmap=sm.cmap, ax=ax, vmin=vmin, vmax=vmax, edgecolor="black", alpha=0.65)
        if (ft[:, j] == 0).any():
            shp[ft[:, j] == 0].plot(color="lightgrey", ax=ax, edgecolor="black")
        ax.set_axis_off()
    return sm

# Per-variable panels, same layout as notebook (scaled to 45x20 -> 18x8 in)
for j, n in enumerate(names):
    fig, (a0, a1) = plt.subplots(1, 2, figsize=(18, 8))
    a0.set_title(f"GWR {titles[j]} Surface (BW: {gwr_bw})", fontsize=16)
    a1.set_title(f"MGWR {titles[j]} Surface (BW: {mgwr_bw[j]})", fontsize=16)
    sm = panel(a0, a1, j, n)
    fig.tight_layout(); fig.subplots_adjust(right=0.9)
    cax = fig.add_axes([0.92, 0.14, 0.03, 0.75]); sm._A = []; fig.colorbar(sm, cax=cax)
    fig.savefig(f"{out}/fig12_{j+1}_{n}.png", dpi=100); plt.close(fig)

# Composite in the paper's arrangement: rows = variables, left GWR, right MGWR
fig, axes = plt.subplots(4, 2, figsize=(12, 22))
for j, n in enumerate(names):
    axes[j, 0].set_title(f"GWR {titles[j]} (BW: {gwr_bw:g})", fontsize=11)
    axes[j, 1].set_title(f"MGWR {titles[j]} (BW: {mgwr_bw[j]:g})", fontsize=11)
    sm = panel(axes[j, 0], axes[j, 1], j, n); sm._A = []
    fig.colorbar(sm, ax=list(axes[j]), shrink=0.8)
fig.suptitle("Reproduction of Oshan et al. (2019) Figure 12 - grey: not significant (corrected)", fontsize=12)
fig.savefig(f"{out}/fig12_reproduced_composite.png", dpi=110); plt.close(fig)

res["environment"] = dict(python=platform.python_version(), platform=platform.platform(),
                          mgwr=mgwr.__version__, spglm=spglm.__version__, libpysal=ps.__version__,
                          numpy=np.__version__, scipy=scipy.__version__, pandas=pd.__version__,
                          geopandas=gp.__version__, matplotlib=matplotlib.__version__)
json.dump(res, open(f"{out}/results.json", "w"), indent=2)
print(json.dumps(res, indent=2))
