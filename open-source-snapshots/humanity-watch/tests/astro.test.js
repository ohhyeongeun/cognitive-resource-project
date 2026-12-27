import test from 'node:test';
import assert from 'node:assert/strict';
import * as A from '../src/astro.js';

const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b}`);

test('화성 근접(2025-01-12) 거리는 약 0.642 AU', () => {
  const d = new Date('2025-01-12T00:00:00Z');
  near(A.vlen(A.geocentric(A.planetHelio('mars', d), d)), 0.642, 0.01, 'mars');
});
test('목성 충(2024-12-07) 거리는 약 4.09 AU', () => {
  const d = new Date('2024-12-07T00:00:00Z');
  near(A.vlen(A.geocentric(A.planetHelio('jupiter', d), d)), 4.09, 0.03, 'jupiter');
});
test('근일점 무렵 지구-태양 거리 0.983 AU, 원일점 무렵 1.017 AU', () => {
  near(A.vlen(A.planetHelio('earth', new Date('2025-01-04T00:00Z'))), 0.9833, 0.001, 'perihelion');
  near(A.vlen(A.planetHelio('earth', new Date('2025-07-03T20:00Z'))), 1.0167, 0.001, 'aphelion');
});
test('하지에 태양 직하점은 북회귀선', () => {
  near(A.subsolarPoint(new Date('2024-06-20T20:51:00Z')).lat, 23.44, 0.05, 'lat');
});
test('춘분 정오 무렵 태양 직하점은 적도·본초자오선 근처', () => {
  const p = A.subsolarPoint(new Date('2025-03-20T12:07:00Z'));
  near(p.lat, 0, 0.3, 'lat'); near(p.lon, 0, 2.5, 'lon (균시차 포함)');
});
test('달 근지점(2025-01-08) 거리 약 370,170 km', () => {
  near(A.moonState(new Date('2025-01-08T00:00Z')).distKm, 370170, 1500, 'moon');
});
test('보이저 1호는 2026-11-18 지구에서 약 173.14 AU(1광일)', () => {
  const v1 = { refDate: '2026-11-18', refAu: 172.6, auPerYear: 3.57, lon: 256, lat: 35 };
  const d = new Date('2026-11-18T00:00Z');
  near(A.vlen(A.geocentric(A.probeHelio(v1, d), d)), 173.14, 0.4, 'voyager1');
});
test('빛 시간과 거리 표기', () => {
  assert.equal(A.formatDuration(A.lightTime(384400)), '1.3초');
  assert.match(A.formatKm(A.AU_KM * 2), /^2 AU/);
  near(A.greatCircleKm(37.5665, 126.978, 35.1796, 129.0756), 325, 5, '서울-부산');
});
test('인구 추정은 기준 연도 값과 성장률로 늘어난다', () => {
  const s = { 2024: 8.0e9, 2025: 8.08e9 };
  const e = A.estimatePopulation(s, new Date(Date.UTC(2026, 6, 1)));
  near(e.value, 8.08e9 * 1.01, 1e6, 'pop');
});
test('인구 추정: 마지막 두 자료가 몇 년 떨어져 있어도 연평균 성장률을 쓴다', () => {
  const s = { 2020: 7.8e9, 2023: 7.8e9 * 1.01 ** 3 };
  const e = A.estimatePopulation(s, new Date(Date.UTC(2024, 6, 1)));
  near(e.growth, 0.01, 1e-9, 'g');
  near(e.value, 7.8e9 * 1.01 ** 4, 1e6, 'pop');
});
