import test from 'node:test';
import assert from 'node:assert/strict';
import { makeProjection, smallCircle, capPath, featureAt } from '../src/geo.js';
import { readFileSync } from 'node:fs';

test('투영의 중심은 화면 중앙, 역투영이 되돌아온다', () => {
  const p = makeProjection(127, 37, 100, 200, 200);
  const [x, y, v] = p.project(127, 37);
  assert.ok(v); assert.ok(Math.abs(x - 200) < 1e-9 && Math.abs(y - 200) < 1e-9);
  const [x2, y2] = p.project(140, 20);
  const back = p.invert(x2, y2);
  assert.ok(Math.abs(back.lon - 140) < 1e-6 && Math.abs(back.lat - 20) < 1e-6);
  assert.equal(p.project(-53, -37)[2], false, '반대편은 보이지 않음');
});
test('90° 원 위의 점은 중심에서 정확히 90° 떨어져 있다', () => {
  for (const [lon, lat] of smallCircle(30, 10, 90, 12)) {
    const D = Math.PI / 180;
    const c = Math.sin(10 * D) * Math.sin(lat * D) + Math.cos(10 * D) * Math.cos(lat * D) * Math.cos((lon - 30) * D);
    assert.ok(Math.abs(c) < 1e-9);
  }
});
test('보이지 않는 점은 지구본 가장자리로 밀려난다', () => {
  const p = makeProjection(0, 0, 100, 0, 0);
  for (const [x, y] of capPath(p, smallCircle(180, 0, 60, 36))) assert.ok(Math.hypot(x, y) <= 100 + 1e-6);
});
test('나라 찾기: 서울은 한국, 파리는 프랑스, 태평양 한가운데는 없음', () => {
  const f = JSON.parse(readFileSync(new URL('../data/countries.json', import.meta.url)));
  assert.equal(featureAt(f, 126.98, 37.57).iso, 'KOR');
  assert.equal(featureAt(f, 2.35, 48.86).iso, 'FRA');
  assert.equal(featureAt(f, -150, 0), null);
});
