// 천문 계산: 모두 공개된 근사식이며 외부 서버 없이 계산한다.
// - 태양 위치: 미국 해군천문대(USNO) 저정밀 태양 공식
// - 행성 위치: JPL "Approximate Positions of the Planets" 표 1 (1800–2050년 유효)
// - 달 거리·경도: Meeus 「Astronomical Algorithms」 저정밀 항

export const AU_KM = 149597870.7;
export const LIGHT_KM_S = 299792.458;
export const EARTH_RADIUS_KM = 6371;
const D2R = Math.PI / 180;
const R2D = 180 / Math.PI;

export const norm360 = (d) => ((d % 360) + 360) % 360;
export const norm180 = (d) => { const x = norm360(d); return x > 180 ? x - 360 : x; };

export function julianDate(date) {
  return date.getTime() / 86400000 + 2440587.5;
}

// 그리니치 평균 항성시(도)
export function gmstDeg(date) {
  const n = julianDate(date) - 2451545.0;
  return norm360(280.46061837 + 360.98564736629 * n);
}

// 태양의 겉보기 적경·적위와 황경(도)
export function sunEquatorial(date) {
  const n = julianDate(date) - 2451545.0;
  const L = norm360(280.460 + 0.9856474 * n);
  const g = norm360(357.528 + 0.9856003 * n) * D2R;
  const lambda = (L + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) * D2R;
  const eps = (23.439 - 0.0000004 * n) * D2R;
  const ra = Math.atan2(Math.cos(eps) * Math.sin(lambda), Math.cos(lambda)) * R2D;
  const dec = Math.asin(Math.sin(eps) * Math.sin(lambda)) * R2D;
  return { ra: norm360(ra), dec, lambda: norm360(lambda * R2D) };
}

// 지금 태양이 머리 위에 있는 지점(태양 직하점)
export function subsolarPoint(date) {
  const { ra, dec } = sunEquatorial(date);
  return { lat: dec, lon: norm180(ra - gmstDeg(date)) };
}

// 달: 지구 중심 거리(km)와 황경(도)
export function moonState(date) {
  const d = julianDate(date) - 2451545.0;
  const Lp = norm360(218.3165 + 13.17639648 * d);
  const D = norm360(297.8502 + 12.19074912 * d) * D2R;
  const M = norm360(357.5291 + 0.98560028 * d) * D2R;
  const Mp = norm360(134.9634 + 13.06499295 * d) * D2R;
  const lon = Lp + 6.289 * Math.sin(Mp) + 1.274 * Math.sin(2 * D - Mp) + 0.658 * Math.sin(2 * D)
    + 0.214 * Math.sin(2 * Mp) - 0.186 * Math.sin(M);
  const distKm = 385000.56 - 20905.355 * Math.cos(Mp) - 3699.111 * Math.cos(2 * D - Mp)
    - 2955.968 * Math.cos(2 * D) - 569.925 * Math.cos(2 * Mp);
  return { distKm, lon: norm360(lon) };
}

// JPL 근사 궤도요소: [a, e, I, L, 근일점경도, 승교점경도] 과 세기당 변화율
export const PLANET_ELEMENTS = {
  mercury: [[0.38709927, 0.20563593, 7.00497902, 252.25032350, 77.45779628, 48.33076593],
    [0.00000037, 0.00001906, -0.00594749, 149472.67411175, 0.16047689, -0.12534081]],
  venus: [[0.72333566, 0.00677672, 3.39467605, 181.97909950, 131.60246718, 76.67984255],
    [0.00000390, -0.00004107, -0.00078890, 58517.81538729, 0.00268329, -0.27769418]],
  earth: [[1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0.0],
    [0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0.0]],
  mars: [[1.52371034, 0.09339410, 1.84969142, -4.55343205, -23.94362959, 49.55953891],
    [0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343]],
  jupiter: [[5.20288700, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909],
    [-0.00011607, -0.00013253, -0.00183714, 3034.74612775, 0.21252668, 0.20469106]],
  saturn: [[9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448],
    [-0.00125060, -0.00050991, 0.00193609, 1222.49362201, -0.41897216, -0.28867794]],
  uranus: [[19.18916464, 0.04725744, 0.77263783, 313.23810451, 170.95427630, 74.01692503],
    [-0.00196176, -0.00004397, -0.00242939, 428.48202785, 0.40805281, 0.04240589]],
  neptune: [[30.06992276, 0.00859048, 1.77004347, -55.12002969, 44.96476227, 131.78422574],
    [0.00026291, 0.00005105, 0.00035372, 218.45945325, -0.32241464, -0.00508664]],
};

function solveKepler(M, e) {
  let E = M + e * Math.sin(M);
  for (let i = 0; i < 12; i++) {
    const dE = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
    E -= dE;
    if (Math.abs(dE) < 1e-10) break;
  }
  return E;
}

// 태양 중심 황도 좌표(AU)
export function planetHelio(name, date) {
  const [el, rate] = PLANET_ELEMENTS[name];
  const T = (julianDate(date) - 2451545.0) / 36525;
  const [a, e, I, L, w, O] = el.map((v, i) => v + rate[i] * T);
  const M = norm180(L - w) * D2R;
  const E = solveKepler(M, e);
  const xp = a * (Math.cos(E) - e);
  const yp = a * Math.sqrt(1 - e * e) * Math.sin(E);
  const om = (w - O) * D2R, Om = O * D2R, inc = I * D2R;
  const co = Math.cos(om), so = Math.sin(om), cO = Math.cos(Om), sO = Math.sin(Om), ci = Math.cos(inc), si = Math.sin(inc);
  return {
    x: (co * cO - so * sO * ci) * xp + (-so * cO - co * sO * ci) * yp,
    y: (co * sO + so * cO * ci) * xp + (-so * sO + co * cO * ci) * yp,
    z: (so * si) * xp + (co * si) * yp,
  };
}

export const vlen = (v) => Math.hypot(v.x, v.y, v.z);
export const vsub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });

// 방향(황경·황위, 도)과 거리(AU) → 직교 좌표
export function fromSpherical(lonDeg, latDeg, r) {
  const lo = lonDeg * D2R, la = latDeg * D2R;
  return { x: r * Math.cos(la) * Math.cos(lo), y: r * Math.cos(la) * Math.sin(lo), z: r * Math.sin(la) };
}

export function eclipticLonOf(v) { return norm360(Math.atan2(v.y, v.x) * R2D); }

// 먼 탐사선: 기준 시각의 태양 거리에 평균 속도를 곱해 선형 외삽한다(추정값).
export function probeHelio(probe, date) {
  const years = (date.getTime() - Date.parse(probe.refDate)) / (365.25 * 86400000);
  const r = probe.refAu + probe.auPerYear * years;
  return fromSpherical(probe.lon, probe.lat, Math.max(r, 0));
}

export function geocentric(helio, date) {
  return vsub(helio, planetHelio('earth', date));
}

export function lightTime(km) { return km / LIGHT_KM_S; } // 초

export function formatDuration(sec) {
  if (sec < 1) return `${(sec * 1000).toFixed(0)}밀리초`;
  if (sec < 60) return `${sec.toFixed(1)}초`;
  if (sec < 3600) return `${(sec / 60).toFixed(1)}분`;
  if (sec < 86400 * 2) return `${(sec / 3600).toFixed(1)}시간`;
  if (sec < 86400 * 365.25 * 2) return `${(sec / 86400).toFixed(1)}일`;
  return `${(sec / (86400 * 365.25)).toFixed(2)}년`;
}

export function formatKm(km) {
  if (km >= AU_KM * 0.1) return `${(km / AU_KM).toLocaleString('ko-KR', { maximumFractionDigits: 2 })} AU (${(km / 1e8).toLocaleString('ko-KR', { maximumFractionDigits: 1 })}억 km)`;
  if (km >= 1e4) return `${Math.round(km).toLocaleString('ko-KR')} km`;
  return `${km.toLocaleString('ko-KR', { maximumFractionDigits: 0 })} km`;
}

// 대원 거리(km)
export function greatCircleKm(lat1, lon1, lat2, lon2) {
  const p1 = lat1 * D2R, p2 = lat2 * D2R, dp = (lat2 - lat1) * D2R, dl = (lon2 - lon1) * D2R;
  const h = Math.sin(dp / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

// 세계 인구 지금 추정: 최근 두 해의 성장률로 연중(7월 1일) 기준 외삽
export function estimatePopulation(series, date) {
  const years = Object.keys(series).map(Number).sort((a, b) => a - b);
  const y1 = years[years.length - 1], y0 = years[years.length - 2];
  const p1 = series[y1], p0 = series[y0];
  // 마지막 두 자료 사이가 1년이 아닐 수 있으니 연평균 성장률로 바꾼다.
  const g = Math.pow(p1 / p0, 1 / (y1 - y0)) - 1;
  const t = (date.getTime() - Date.UTC(y1, 6, 1)) / (365.25 * 86400000);
  return { value: p1 * Math.pow(1 + g, t), baseYear: y1, growth: g };
}
