import { makeProjection, smallCircle, capPath, featureAt } from './geo.js';
import { subsolarPoint } from './astro.js';

const PALETTES = {
  co2_per_capita: ['#2b3a55', '#3f5d7d', '#6c8ea0', '#d9a441', '#e2703a', '#c0392b'],
  renewables_share_elec: ['#3b2f2f', '#5b4b3a', '#6f7d3c', '#4c9a5c', '#33b27b', '#5be3a5'],
  population: ['#26324a', '#33496e', '#4a6a9b', '#6b8fc7', '#97b7ea', '#cfe0ff'],
  energy_per_capita: ['#2f2640', '#4b3766', '#6c4c94', '#9566bf', '#c08ae0', '#f0c6ff'],
};

export const INDICATOR_LABELS = {
  none: '색칠 안 함',
  co2_per_capita: '1인당 CO₂ 배출(톤)',
  renewables_share_elec: '전기 중 재생에너지(%)',
  population: '인구',
  energy_per_capita: '1인당 에너지 소비(kWh)',
};

export function quantileBreaks(values, n) {
  const v = [...values].sort((a, b) => a - b);
  const out = [];
  for (let i = 1; i < n; i++) out.push(v[Math.floor((i / n) * (v.length - 1))]);
  return out;
}

export class EarthView {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext ? canvas.getContext('2d') : null;
    this.lon = 127; this.lat = 25; // 한반도 쪽에서 시작
    this.zoom = 1;
    this.autoRotate = true;
    this.features = [];
    this.owid = null;
    this.indicator = 'co2_per_capita';
    this.quakes = [];
    this.sats = [];
    this.layers = { night: true, quakes: true, sats: true, borders: true };
    this.selected = null;
    this.breaks = {};
  }

  setData(features, owid) {
    this.features = features;
    this.owid = owid;
    for (const ind of Object.keys(PALETTES)) {
      const vals = Object.values(owid.countries).map((d) => d[ind]?.[0]).filter((x) => x > 0);
      this.breaks[ind] = quantileBreaks(vals, PALETTES[ind].length);
    }
  }

  colorFor(iso) {
    if (this.indicator === 'none' || !this.owid) return '#3a4a5e';
    const v = this.owid.countries[iso]?.[this.indicator]?.[0];
    if (v == null) return '#2d3440';
    const br = this.breaks[this.indicator];
    let i = 0; while (i < br.length && v > br[i]) i++;
    return PALETTES[this.indicator][i];
  }

  legend() {
    if (this.indicator === 'none') return [];
    const br = this.breaks[this.indicator] || [];
    return PALETTES[this.indicator].map((c, i) => ({ color: c, from: i === 0 ? null : br[i - 1], to: br[i] ?? null }));
  }

  projection() {
    const w = this.canvas.clientWidth || this.canvas.width, h = this.canvas.clientHeight || this.canvas.height;
    const r = Math.min(w, h) * 0.44 * this.zoom;
    return makeProjection(this.lon, this.lat, r, w / 2, h / 2);
  }

  drawRing(ctx, proj, ring) {
    const pts = capPath(proj, ring);
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
  }

  draw(date) {
    const ctx = this.ctx; if (!ctx) return;
    const dpr = globalThis.devicePixelRatio || 1;
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    if (this.canvas.width !== Math.round(w * dpr)) { this.canvas.width = Math.round(w * dpr); this.canvas.height = Math.round(h * dpr); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const proj = this.projection();
    const { cx, cy, radius } = proj;

    // 대기 빛
    const glow = ctx.createRadialGradient(cx, cy, radius * 0.95, cx, cy, radius * 1.12);
    glow.addColorStop(0, 'rgba(110,170,255,0.35)'); glow.addColorStop(1, 'rgba(110,170,255,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(cx, cy, radius * 1.12, 0, Math.PI * 2); ctx.fill();
    // 바다
    ctx.fillStyle = '#0d2238'; ctx.beginPath(); ctx.arc(cx, cy, radius, 0, Math.PI * 2); ctx.fill();

    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, radius, 0, Math.PI * 2); ctx.clip();

    // 경위선
    ctx.strokeStyle = 'rgba(255,255,255,0.06)'; ctx.lineWidth = 1;
    for (let lon = -180; lon < 180; lon += 30) {
      ctx.beginPath(); let pen = false;
      for (let lat = -90; lat <= 90; lat += 3) { const [x, y, v] = proj.project(lon, lat); if (v) { pen ? ctx.lineTo(x, y) : ctx.moveTo(x, y); pen = true; } else pen = false; }
      ctx.stroke();
    }
    for (let lat = -60; lat <= 60; lat += 30) {
      ctx.beginPath(); let pen = false;
      for (let lon = -180; lon <= 180; lon += 3) { const [x, y, v] = proj.project(lon, lat); if (v) { pen ? ctx.lineTo(x, y) : ctx.moveTo(x, y); pen = true; } else pen = false; }
      ctx.stroke();
    }

    // 나라
    for (const f of this.features) {
      // 보이는 점이 하나도 없으면 건너뛴다
      let anyVisible = false;
      for (const poly of f.p) { for (const [lo, la] of poly[0]) { if (proj.project(lo, la)[2]) { anyVisible = true; break; } } if (anyVisible) break; }
      if (!anyVisible) continue;
      ctx.beginPath();
      for (const poly of f.p) for (const ring of poly) this.drawRing(ctx, proj, ring);
      ctx.fillStyle = this.colorFor(f.iso);
      ctx.fill('evenodd');
      if (this.layers.borders) { ctx.strokeStyle = this.selected?.iso === f.iso ? '#ffffff' : 'rgba(10,20,30,0.7)'; ctx.lineWidth = this.selected?.iso === f.iso ? 2 : 0.6; ctx.stroke(); }
    }

    // 밤과 박명: 태양 반대편 점을 중심으로 한 원
    if (this.layers.night) {
      const sun = subsolarPoint(date);
      const anti = { lon: sun.lon + 180, lat: -sun.lat };
      for (const [ang, alpha] of [[90, 0.45], [84, 0.14], [78, 0.14]]) {
        ctx.beginPath();
        const pts = capPath(proj, smallCircle(anti.lon, anti.lat, ang, 240));
        pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.closePath();
        ctx.fillStyle = `rgba(2,6,16,${alpha})`; ctx.fill();
      }
      const [sx, sy, sv] = proj.project(sun.lon, sun.lat);
      if (sv) { ctx.fillStyle = '#ffe28a'; ctx.beginPath(); ctx.arc(sx, sy, 5, 0, Math.PI * 2); ctx.fill(); }
    }
    ctx.restore();

    // 지진
    this.hit = [];
    if (this.layers.quakes) {
      for (const q of this.quakes) {
        const [x, y, v] = proj.project(q.lon, q.lat); if (!v) continue;
        const r = Math.max(2, (q.mag - 2) * 2.6);
        const ageH = (date.getTime() - q.time) / 3.6e6;
        ctx.fillStyle = `rgba(255,90,70,${Math.max(0.25, 0.85 - ageH / 30)})`;
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
        if (this.selected?.type === 'quake' && this.selected.id === q.id) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke(); }
        this.hit.push({ x, y, r: r + 3, obj: { type: 'quake', ...q } });
      }
    }
    // 위성: 고도를 반영해 지구본 바깥으로 띄운다
    if (this.layers.sats) {
      for (const s of this.sats) {
        if (!Number.isFinite(s.lat)) continue;
        const k = 1 + s.alt / 6371;
        const [x0, y0, , cosc] = proj.project(s.lon, s.lat);
        const x = cx + (x0 - cx) * k, y = cy + (y0 - cy) * k;
        // 지구 뒤에 가려지면 그리지 않는다
        const behind = cosc < 0 && Math.hypot(x - cx, y - cy) < radius;
        if (behind) continue;
        const isIss = s.norad === 25544;
        ctx.fillStyle = isIss ? '#ffffff' : s.color;
        const r = isIss ? 4.5 : 1.6;
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
        if (isIss) { ctx.font = '12px system-ui'; ctx.fillText('ISS', x + 7, y + 4); }
        this.hit.push({ x, y, r: isIss ? 10 : 4, obj: { type: 'sat', ...s } });
      }
    }
  }

  pick(sx, sy) {
    // 작은 대상(위성·지진)부터
    let best = null, bestD = Infinity;
    for (const h of this.hit || []) {
      const d = Math.hypot(h.x - sx, h.y - sy);
      if (d <= h.r && d < bestD) { best = h.obj; bestD = d; }
    }
    if (best) return best;
    const ll = this.projection().invert(sx, sy);
    if (!ll) return null;
    const f = featureAt(this.features, ll.lon, ll.lat);
    return f ? { type: 'country', iso: f.iso, name: f.ko, en: f.en, ...ll } : { type: 'ocean', ...ll };
  }
}
