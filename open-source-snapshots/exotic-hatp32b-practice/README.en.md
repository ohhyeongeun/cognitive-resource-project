[한국어](README.md) | [English](README.en.md) | [简体中文](README.zh.md)

# EXOTIC Practice Analysis: HAT-P-32 b Transit Light Curve

A record of analyzing public practice data (HAT-P-32 b, MicroObservatory 6-inch telescope, 2017-12-20 UT, 142 FITS frames) with EXOTIC 4.3.1, the official analysis program of NASA Exoplanet Watch. The practice data can be downloaded from [rzellem/EXOTIC_sampledata](https://github.com/rzellem/EXOTIC_sampledata) and is not included in this repository.

## Summary of Results
| Value | This analysis | Comparison reference |
|---|---|---|
| Mid-transit time Tmid (BJD_TDB) | 2458107.71028 ± 0.00095 | 2458107.71129 ± 0.00014, predicted from the published orbital period |
| Difference from prediction (O−C) | −1.5 ± 1.4 minutes | About 1.1 combined standard errors |
| Radius ratio Rp/R* | 0.1591 ± 0.0039 | Prior value 0.1489 ± 0.0006 (about 2.5σ larger) |
| Transit depth | 2.53 ± 0.13 % | |
| Orbital inclination | 89.59 ± 0.85° | |
| Transit duration | 0.1316 ± 0.0006 days (about 3.2 hours) | |
| Residual scatter | 0.57 % | 0.54 % in the EXOTIC documentation example |


### Interpretation
- The transit time matches the prediction from the published orbital period to about 1.1 combined standard errors. This comparison alone does not validate the full analysis.
- The radius ratio being slightly larger than the prior value may reflect the fact that EXOTIC did not use a comparison star ("Best Comparison Star: None") and fit with only an airmass correction.
- The example output in the EXOTIC documentation (older version, using comparison star #2) was Tmid 2458107.714007 ± 0.000856 and Rp/R* 0.1503 ± 0.0009.

## Changes Made for the Offline Environment
Because the analysis environment could not connect to some external servers, three things were changed in `setup/run_exotic_offline.py`. They are not needed on a regular PC with internet access.
1. IERS Earth rotation data: used the file installed together with astropy.
2. Solar System barycenter time conversion: used astropy's built-in ephemeris instead of JPL DE430 (difference under 1 second).
3. Limb-darkening coefficients: used the V-band values from the example output in the official EXOTIC documentation (LD0 1.878, LD1 −3.315, LD2 3.916, LD3 −1.479) as-is.

`setup/inits.json` settings: plate solution turned off (if turned on, one image is uploaded publicly to nova.astrometry.net), automatic AAVSO comparison star addition turned off, observer code left blank. The observation date field remained "17-December-2017" from the EXOTIC example settings, so that date is attached to the output file names, but the calculation uses the FITS header times, so it has no effect on the results.

## Reproduction
```bash
pip install exotic==4.3.1
git clone https://github.com/rzellem/EXOTIC_sampledata sampledata   # contains the HatP32Dec202017 folder
cd setup
python -I run_exotic_offline.py -red inits.json -ov
```
Change the FITS folder (`../sampledata/HatP32Dec202017`) and output folder (`./out`) in `inits.json` to match your own environment.

## These Results Are Not for Submission

This is a reproduction exercise using the public HAT-P-32 b example, not a new observation or an AAVSO submission. The public snapshot contains `setup/inits.json`, `setup/run_exotic_offline.py`, and `results/final_params.json`. It does not redistribute the source observations, field of view or light-curve images, run logs, or the AAVSO-format export.

## License

Original scripts and documentation are MIT. The settings are adapted from the EXOTIC 4.3.1 example; the upstream copyright notice is retained in `THIRD-PARTY-EXOTIC-LICENSE.txt`. The MIT license does not cover the observation data.
