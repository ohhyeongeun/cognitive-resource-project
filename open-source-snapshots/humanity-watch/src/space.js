import { AU_KM, planetHelio, geocentric, vlen, eclipticLonOf, moonState, probeHelio, fromSpherical } from './astro.js';

const PLANETS = [
  { id: 'mercury', name: '수성', color: '#b9b2a8', stage: 'mars' },
  { id: 'venus', name: '금성', color: '#f3d9a4', stage: 'mars' },
  { id: 'mars', name: '화성', color: '#e2703a', stage: 'mars' },
  { id: 'jupiter', name: '목성', color: '#d8b98a', stage: 'outer' },
  { id: 'saturn', name: '토성', color: '#e8d6a0', stage: 'outer' },
  { id: 'uranus', name: '천왕성', color: '#9fe3e8', stage: 'outer' },
  { id: 'neptune', name: '해왕성', color: '#6f8cff', stage: 'outer' },
];

const PLANET_NOTES = {
  mercury: '2011~2015년 메신저호가 처음으로 수성 궤도를 돌았다.',
  venus: '1970년 베네라 7호가 처음으로 다른 행성 표면에서 신호를 보냈다.',
  mars: '1976년 바이킹 1호 착륙 이후 여러 로버가 표면을 달렸다. 사람은 아직 가지 않았다.',
  jupiter: '갈릴레오·주노가 궤도를 돌았다.',
  saturn: '카시니가 2004~2017년 궤도를 돌고 토성 대기로 뛰어들었다.',
  uranus: '1986년 보이저 2호 한 번의 근접 비행이 전부다.',
  neptune: '1989년 보이저 2호 한 번의 근접 비행이 전부다.',
};

// 지구 중심, 반지름은 거리의 로그, 각도는 지구에서 본 황경. 모든 위치는 '지금' 기준으로 계산한다.
export function spaceObjects(space, date) {
  const objs = [];
  const moon = moonState(date);
  objs.push({ id: 'moon', name: '달', km: moon.distKm, lon: moon.lon, color: '#e6e6e6', stage: 'moon', kind: 'calc',
    text: '1969~1972년 12명이 걸었다. 거리는 Meeus 공식으로 계산한 지금 값이다.', size: 5 });
  const sunHelio = { x: 0, y: 0, z: 0 };
  const sunGeo = geocentric(sunHelio, date);
  objs.push({ id: 'sun', name: '태양', km: vlen(sunGeo) * AU_KM, lon: eclipticLonOf(sunGeo), color: '#ffd166', stage: 'mars', kind: 'calc', text: '지구에서 약 1 AU. 빛이 오는 데 8분 남짓 걸린다.', size: 7 });
  for (const p of PLANETS) {
    const g = geocentric(planetHelio(p.id, date), date);
    objs.push({ ...p, km: vlen(g) * AU_KM, lon: eclipticLonOf(g), kind: 'calc', text: `${PLANET_NOTES[p.id]} 위치는 JPL 근사 궤도요소로 계산했다.`, size: 4.5 });
  }
  for (const pr of space.probes) {
    const g = geocentric(probeHelio(pr, date), date);
    objs.push({ id: pr.id, name: pr.name, km: vlen(g) * AU_KM, lon: eclipticLonOf(g), color: '#7bdff2', stage: pr.id === 'newhorizons' ? 'outer' : 'interstellar', kind: 'est',
      launch: pr.launch, text: `${pr.note} 위치는 ${pr.refDate} 기준 공개 거리에 평균 속도를 곱한 추정이다.`, source: pr.source, size: 3.5, probe: true });
  }
  for (const l of space.landmarks) {
    const km = l.km ?? l.au * AU_KM;
    objs.push({ id: l.id, name: l.name, km, ring: true, stage: l.stage, kind: l.kind, text: l.text, color: '#8899aa' });
  }
  return objs;
}

// 눈금 글자: 1만 km, 1억 km(0.67 AU)처럼 한국어 단위로
export function distanceLabel(km) {
  const units = [[1e12, '조'], [1e8, '억'], [1e4, '만']];
  let txt = `${km.toLocaleString('ko-KR')} km`;
  for (const [u, n] of units) if (km >= u) { txt = `${(km / u).toLocaleString('ko-KR', { maximumFractionDigits: 1 })}${n} km`; break; }
  if (km >= AU_KM / 2) txt += ` (${(km / AU_KM).toLocaleString('ko-KR', { maximumFractionDigits: km < AU_KM * 10 ? 2 : 0 })} AU)`;
  return txt;
}

export function crewedRecordAt(space, year) {
  let best = null;
  for (const r of space.crewedRecords) if (r.year <= year && (!best || r.km > best.km)) best = r;
  return best;
}

export class SpaceView {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext ? canvas.getContext('2d') : null;
    this.viewMaxKm = 5e5; // 보이는 가장 바깥 거리
    this.minKm = 200;
    this.year = new Date().getUTCFullYear();
    this.objects = [];
    this.selected = null;
    this.unlocked = () => true;
    this.space = null;
  }

  radiusFor(km, R) {
    const a = Math.log10(this.minKm), b = Math.log10(this.viewMaxKm);
    return Math.max(0, ((Math.log10(Math.max(km, this.minKm)) - a) / (b - a)) * R);
  }

  draw(date) {
    const ctx = this.ctx; if (!ctx || !this.space) return;
    const dpr = globalThis.devicePixelRatio || 1;
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    if (this.canvas.width !== Math.round(w * dpr)) { this.canvas.width = Math.round(w * dpr); this.canvas.height = Math.round(h * dpr); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.46;
    this.objects = spaceObjects(this.space, date);
    this.hit = [];

    // 거리 눈금(10배마다)
    ctx.font = '11px system-ui'; ctx.textAlign = 'left';
    for (let e = Math.ceil(Math.log10(this.minKm)); e <= Math.log10(this.viewMaxKm); e++) {
      const r = this.radiusFor(10 ** e, R);
      ctx.strokeStyle = 'rgba(255,255,255,0.06)'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
      const lbl = distanceLabel(10 ** e);
      ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.fillText(lbl, cx + 4, cy - r - 2);
    }

    // 사람이 가 본 가장 먼 거리(선택한 연도까지)
    const rec = crewedRecordAt(this.space, this.year);
    if (rec && rec.km <= this.viewMaxKm) {
      const r = this.radiusFor(rec.km, R);
      ctx.strokeStyle = 'rgba(255,209,102,0.85)'; ctx.setLineDash([6, 5]); ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]); ctx.lineWidth = 1;
      ctx.fillStyle = '#ffd166'; ctx.fillText(`사람이 간 가장 먼 곳 (${rec.year}년까지)`, cx + r * 0.71 + 6, cy - r * 0.71 - 6);
      this.hit.push({ ring: true, r, obj: { type: 'record', ...rec } });
    }

    // 지구
    ctx.fillStyle = '#4a90e2'; ctx.beginPath(); ctx.arc(cx, cy, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#cfe0ff'; ctx.fillText('지구', cx + 9, cy + 4);

    for (const o of this.objects) {
      if (o.km > this.viewMaxKm * 1.0001) continue;
      if (o.launch && Number(o.launch.slice(0, 4)) > this.year) continue;
      const open = this.unlocked(o.stage);
      const r = this.radiusFor(o.km, R);
      if (o.ring) {
        ctx.strokeStyle = open ? 'rgba(136,153,170,0.45)' : 'rgba(136,153,170,0.15)';
        ctx.setLineDash(o.kind === 'est' ? [2, 4] : []);
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = open ? 'rgba(200,210,220,0.7)' : 'rgba(200,210,220,0.25)';
        if (r > 28) {
          // 고리 이름이 겹치지 않게 고리마다 다른 각도에 쓴다
          const ringIdx = this.space.landmarks.findIndex((l) => l.id === o.id);
          const ang = (200 + ((ringIdx * 37) % 140)) * Math.PI / 180;
          ctx.fillText(open ? o.name : '???', cx + r * Math.cos(ang) + 4, cy - r * Math.sin(ang));
        }
        this.hit.push({ ring: true, r, obj: { type: 'space', ...o, locked: !open } });
        continue;
      }
      // 화면 위쪽이 춘분점 방향(황경 0°), 시계 반대 방향으로 증가
      const a = (-o.lon + 90) * Math.PI / 180;
      const x = cx + r * Math.cos(a), y = cy - r * Math.sin(a);
      if (open) {
        ctx.fillStyle = o.color; ctx.beginPath(); ctx.arc(x, y, o.size, 0, Math.PI * 2); ctx.fill();
        if (o.probe) { ctx.strokeStyle = 'rgba(123,223,242,0.35)'; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(x, y); ctx.stroke(); }
        ctx.fillStyle = '#e8eef5'; ctx.fillText(o.name, x + o.size + 3, y + 4);
      } else {
        ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.beginPath(); ctx.arc(x, y, o.size, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillText('?', x + o.size + 3, y + 4);
      }
      if (this.selected?.id === o.id) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, o.size + 4, 0, Math.PI * 2); ctx.stroke(); ctx.lineWidth = 1; }
      this.hit.push({ x, y, r: Math.max(10, o.size + 6), obj: { type: 'space', ...o, locked: !open } });
    }
    this.center = { cx, cy };
  }

  pick(sx, sy) {
    let best = null, bestD = Infinity;
    for (const h of this.hit || []) {
      if (h.ring) continue;
      const d = Math.hypot(h.x - sx, h.y - sy);
      if (d <= h.r && d < bestD) { best = h.obj; bestD = d; }
    }
    if (best) return best;
    const d = Math.hypot(sx - this.center.cx, sy - this.center.cy);
    for (const h of this.hit || []) if (h.ring && Math.abs(h.r - d) < 6) return h.obj;
    return null;
  }
}

export { fromSpherical };
