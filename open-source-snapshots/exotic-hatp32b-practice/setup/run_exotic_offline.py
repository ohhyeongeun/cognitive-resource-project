"""Run EXOTIC with three offline substitutions for hosts this sandbox can't reach.
1. astropy IERS auto-download off (uses bundled IERS tables).
2. Barycentric time conversion uses astropy's 'builtin' solar-system ephemeris instead of
   downloading JPL DE430 (timing difference well under 1 s, far below the ~1 min fit error).
3. Limb darkening: ldtk's PHOENIX server is unreachable, so the nonlinear coefficients that
   EXOTIC itself computed for this star (HAT-P-32, Teff 6001 K, [Fe/H] -0.16, logg 4.22, V band)
   are taken from EXOTIC's documented example output (docs/regions/English/example_output.txt).
"""
import sys, functools
from astropy.utils import iers
iers.conf.auto_download = False
iers.conf.auto_max_age = None
import exotic.exotic as ex
from exotic.api.ld import LimbDarkening

LD = [(1.8779385948693894, 0.045686017261012846),
      (-3.3152368129374588, 0.18456833471672593),
      (3.9158336921277983, 0.2404195381839506),
      (-1.4785354740597287, 0.10152927491721858)]


def _fixed_ld(self):
    self.set_ld(*LD)
    print(">-- Limb darkening fixed to EXOTIC documented V-band values:", LD)


LimbDarkening.calculate_ld = _fixed_ld
ex.JDUTC_to_BJDTDB = functools.partial(ex.JDUTC_to_BJDTDB, ephemeris='builtin', leap_update=False)

if __name__ == '__main__':
    sys.exit(ex.main())
