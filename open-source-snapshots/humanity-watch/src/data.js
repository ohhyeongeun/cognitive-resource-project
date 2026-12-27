// 데이터 불러오기. 각 출처마다 '실시간/스냅샷/계산/추정/계획' 중 무엇인지와 받은 시각을 기록한다.
export const SOURCES = {
  quakes: {
    url: 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_day.geojson',
    label: '최근 24시간 규모 2.5 이상 지진', org: 'USGS', license: '미국 공공 저작물', kind: 'live', ttlMin: 5,
    home: 'https://earthquake.usgs.gov/earthquakes/feed/',
  },
  crew: {
    url: 'https://corquaid.github.io/international-space-station-APIs/JSON/people-in-space.json',
    label: '지금 우주에 있는 사람', org: 'corquaid/international-space-station-APIs (공개 데이터)', license: 'MIT', kind: 'live', ttlMin: 60,
    home: 'https://github.com/corquaid/international-space-station-APIs',
  },
  issNow: {
    url: 'https://api.wheretheiss.at/v1/satellites/25544',
    label: 'ISS 현재 위치(보조)', org: 'Where the ISS at?', license: '공개 API', kind: 'live', ttlMin: 0.1,
    home: 'https://wheretheiss.at/',
  },
};

export const SAT_GROUPS = {
  stations: { label: '우주정거장', color: '#ffd166' },
  'gps-ops': { label: 'GPS', color: '#7bdff2' },
  geo: { label: '정지궤도', color: '#c3a6ff' },
  starlink: { label: '스타링크', color: '#9aa5b1' },
  active: { label: '모든 활동 위성', color: '#b8f2c9' },
};
export const celestrakUrl = (group) => `https://celestrak.org/NORAD/elements/gp.php?GROUP=${encodeURIComponent(group)}&FORMAT=json`;
export const CELESTRAK = { org: 'CelesTrak', license: 'CelesTrak 이용 안내에 따른 공개 궤도요소', home: 'https://celestrak.org/', ttlMin: 120 };

const storage = (() => {
  try { const s = globalThis.localStorage; s.setItem('__t', '1'); s.removeItem('__t'); return s; } catch { return null; }
})();

function cacheGet(key) {
  if (!storage) return null;
  try { return JSON.parse(storage.getItem(`hw:${key}`)); } catch { return null; }
}
function cacheSet(key, value) {
  if (!storage) return;
  try { storage.setItem(`hw:${key}`, JSON.stringify(value)); } catch { /* 저장 공간 부족: 캐시 없이 진행 */ }
}

// 캐시가 ttl 안이면 캐시를, 아니면 새로 받는다. 실패하면 오래된 캐시라도 돌려준다.
export async function fetchCached(key, url, ttlMin, fetchImpl = globalThis.fetch) {
  const cached = cacheGet(key);
  const now = Date.now();
  if (cached && now - cached.t < ttlMin * 60000) return { data: cached.d, fetchedAt: cached.t, fromCache: true };
  try {
    const res = await fetchImpl(url, { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    cacheSet(key, { t: now, d: data });
    return { data, fetchedAt: now, fromCache: false };
  } catch (err) {
    if (cached) return { data: cached.d, fetchedAt: cached.t, fromCache: true, stale: true, error: String(err) };
    throw err;
  }
}

export async function loadLocal(path, fetchImpl = globalThis.fetch) {
  const res = await fetchImpl(path);
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
  return res.json();
}

export function parseQuakes(geojson) {
  return (geojson.features || []).map((f) => ({
    id: f.id,
    mag: f.properties.mag,
    place: f.properties.place,
    time: f.properties.time,
    url: f.properties.url,
    tsunami: f.properties.tsunami,
    lon: f.geometry.coordinates[0],
    lat: f.geometry.coordinates[1],
    depth: f.geometry.coordinates[2],
  })).filter((q) => Number.isFinite(q.lat) && Number.isFinite(q.lon));
}

export function parseCrew(json) {
  const people = Array.isArray(json.people) ? json.people : [];
  return {
    count: Number.isFinite(json.number) ? json.number : people.length,
    people: people.map((p) => ({ name: p.name, country: p.country, craft: p.spacecraft || p.craft || '', role: p.position || '', iss: p.iss === true || /ISS/i.test(p.spacecraft || '') })),
  };
}
