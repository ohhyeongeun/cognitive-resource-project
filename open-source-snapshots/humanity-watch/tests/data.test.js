import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseQuakes, parseCrew, fetchCached } from '../src/data.js';
import { json2satrec, twoline2satrec, propagate, gstime, eciToGeodetic } from '../vendor/satellite/index.js';
import { QUAKES, CREW, ISS_OMM, ISS_TLE } from './fixtures.js';

test('USGS 지진 자료 해석', () => {
  const q = parseQuakes(QUAKES);
  assert.equal(q.length, 2); assert.equal(q[0].mag, 5.1); assert.equal(q[0].lat, 38.1); assert.equal(q[0].depth, 30);
});
test('우주인 자료 해석', () => {
  const c = parseCrew(CREW);
  assert.equal(c.count, 3); assert.equal(c.people.filter((p) => p.iss).length, 2);
  assert.equal(parseCrew({ people: [{ name: 'x' }] }).count, 1);
});
test('CelesTrak JSON(OMM)과 TLE가 같은 ISS 위치를 준다', () => {
  const t = new Date('2008-09-20T13:00:00Z');
  const a = propagate(json2satrec(ISS_OMM), t).position;
  const b = propagate(twoline2satrec(...ISS_TLE), t).position;
  assert.ok(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < 1, '1 km 이내');
  const h = eciToGeodetic(a, gstime(t)).height;
  assert.ok(h > 300 && h < 450, `고도 ${h}`);
});
test('fetchCached: 실패하면 예외, 성공하면 값', async () => {
  const ok = async () => ({ ok: true, json: async () => ({ a: 1 }) });
  assert.deepEqual((await fetchCached('t1', 'x', 1, ok)).data, { a: 1 });
  const bad = async () => ({ ok: false, status: 503 });
  await assert.rejects(fetchCached('t2', 'x', 1, bad));
});
test('묶어 둔 자료 파일이 온전하다', () => {
  const indicators = JSON.parse(readFileSync(new URL('../data/indicators.json', import.meta.url)));
  assert.deepEqual(indicators, { countries: {}, world: {} });
  const space = JSON.parse(readFileSync(new URL('../data/space.json', import.meta.url)));
  for (const m of space.milestones) assert.ok(!Number.isNaN(Date.parse(m.date)) && ['fact', 'plan'].includes(m.kind));
  const rec = space.crewedRecords.at(-1);
  assert.equal(rec.km, 406771);
});
