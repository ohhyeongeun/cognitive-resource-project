// 정사영(orthographic) 지구본 투영. 회전은 화면 중앙의 경도·위도로 표현한다.
const D2R = Math.PI / 180;

export function makeProjection(centerLon, centerLat, radius, cx, cy) {
  const l0 = centerLon * D2R, p0 = centerLat * D2R;
  const sp0 = Math.sin(p0), cp0 = Math.cos(p0);
  // 반환: [x, y, visible]
  function project(lon, lat) {
    const l = lon * D2R - l0, p = lat * D2R;
    const cp = Math.cos(p), sp = Math.sin(p), cl = Math.cos(l);
    const cosc = sp0 * sp + cp0 * cp * cl;
    const x = cp * Math.sin(l);
    const y = cp0 * sp - sp0 * cp * cl;
    return [cx + radius * x, cy - radius * y, cosc >= 0, cosc];
  }
  // 화면 좌표 → 경위도(지구본 밖이면 null)
  function invert(sx, sy) {
    const x = (sx - cx) / radius, y = -(sy - cy) / radius;
    const rho = Math.hypot(x, y);
    if (rho > 1) return null;
    const c = Math.asin(rho);
    const sc = Math.sin(c), cc = Math.cos(c);
    const lat = rho === 0 ? p0 : Math.asin(cc * sp0 + (y * sc * cp0) / rho);
    const lon = l0 + Math.atan2(x * sc, rho * cp0 * cc - y * sp0 * sc);
    return { lon: (((lon / D2R) + 540) % 360) - 180, lat: lat / D2R };
  }
  return { project, invert, radius, cx, cy };
}

// 구면 위에서 중심(lon, lat)으로부터 각거리 angDeg 인 원 위의 점들
export function smallCircle(lon, lat, angDeg, steps = 180) {
  const pts = [];
  const la = lat * D2R, lo = lon * D2R, d = angDeg * D2R;
  for (let i = 0; i <= steps; i++) {
    const b = (i / steps) * 2 * Math.PI;
    const plat = Math.asin(Math.sin(la) * Math.cos(d) + Math.cos(la) * Math.sin(d) * Math.cos(b));
    const plon = lo + Math.atan2(Math.sin(b) * Math.sin(d) * Math.cos(la), Math.cos(d) - Math.sin(la) * Math.sin(plat));
    pts.push([plon / D2R, plat / D2R]);
  }
  return pts;
}

// 원(반구 이하)을 정사영으로 그릴 때 보이지 않는 점은 지구본 가장자리로 밀어낸다.
export function capPath(proj, ring) {
  return ring.map(([lon, lat]) => {
    const [x, y, vis] = proj.project(lon, lat);
    if (vis) return [x, y];
    const dx = x - proj.cx, dy = y - proj.cy, r = Math.hypot(dx, dy) || 1;
    return [proj.cx + (dx / r) * proj.radius, proj.cy + (dy / r) * proj.radius];
  });
}

// 점이 다각형 고리(경위도) 안에 있는지 — 클릭한 나라 찾기용
export function pointInRing(lon, lat, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if ((yi > lat) !== (yj > lat) && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

export function featureAt(features, lon, lat) {
  for (const f of features) {
    for (const poly of f.p) {
      if (pointInRing(lon, lat, poly[0]) && !poly.slice(1).some((h) => pointInRing(lon, lat, h))) return f;
    }
  }
  return null;
}
