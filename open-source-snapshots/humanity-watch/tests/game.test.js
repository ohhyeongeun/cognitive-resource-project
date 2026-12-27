import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../src/game.js';
import { readFileSync } from 'node:fs';

test('같은 나라를 두 번 눌러도 점수는 한 번', () => {
  const s = G.newState();
  assert.equal(G.award(s, 'country', 'KOR').gained, 2);
  assert.equal(G.award(s, 'country', 'KOR').gained, 0);
  assert.equal(s.points, 2);
});
test('점수가 쌓이면 단계가 열린다', () => {
  const s = G.newState();
  assert.equal(G.isUnlocked(s, 'leo'), false);
  const r = G.award(s, 'iss', 25544);
  assert.equal(r.newStage, null);
  const r2 = G.award(s, 'quake', 'a'); // 18
  const r3 = G.award(s, 'quake', 'b'); // 21
  assert.equal(r2.newStage, null);
  assert.equal(r3.newStage.id, 'leo');
  assert.ok(G.isUnlocked(s, 'leo'));
  assert.ok(s.achievements.includes('iss'));
});
test('퀴즈 연속 정답과 오답', () => {
  const s = G.newState();
  const q = { id: 'x', answer: 1 };
  assert.equal(G.answerQuiz(s, q, 1).right, true);
  assert.equal(G.answerQuiz(s, q, 1).right, true);
  assert.equal(G.answerQuiz(s, q, 1).right, true);
  assert.ok(s.achievements.includes('quiz3'));
  assert.equal(G.answerQuiz(s, q, 0).right, false);
  assert.equal(s.streak, 0); assert.equal(s.points, 30);
});
test('합성 지표로 만든 퀴즈는 정답이 자료와 맞다', () => {
  const owid = { countries: { KOR: { population: [8000000, 2020] }, JPN: { population: [20000000, 2020] } } };
  const feats = JSON.parse(readFileSync(new URL('../data/countries.json', import.meta.url)));
  const names = Object.fromEntries(feats.map((f) => [f.iso, f.ko]));
  const byName = Object.fromEntries(feats.map((f) => [f.ko, f.iso]));
  for (let seed = 1; seed < 60; seed++) {
    const q = G.makeCountryQuiz(owid, names, G.rng(seed));
    assert.ok(q, `seed ${seed}`);
    const ind = q.id.split(':')[0];
    const [a, b] = q.choices.map((n) => owid.countries[byName[n]][ind][0]);
    assert.equal(q.answer, a > b ? 0 : 1);
  }
});
test('빛 퀴즈 정답은 실제 빛 시간', () => {
  const q = G.makeLightQuiz([{ id: 'moon', name: '달', km: 384400 }], G.rng(7));
  assert.equal(q.choices[q.answer], '1.3초');
});
test('저장·복원과 망가진 저장값 처리', () => {
  const s = G.newState(); G.award(s, 'country', 'JPN');
  const back = G.deserialize(G.serialize(s));
  assert.equal(back.points, 2); assert.deepEqual(back.seen.country, ['JPN']);
  assert.equal(G.deserialize('{bad').points, 0);
  assert.equal(G.deserialize('{"points":"x"}').points, 0);
});
test('임무는 안 끝난 것부터', () => {
  const s = G.newState(); G.award(s, 'iss', 1);
  const m = G.missions(s);
  assert.equal(m[m.length - 1].id, 'i'); assert.equal(m[m.length - 1].done, true);
});
test('난수: xorshift32와 같고, 0이 아닌 상태가 0으로 빠지지 않는다', () => {
  const r = G.rng(1);
  assert.equal(r() * 4294967296, 270369);
  const s = 0xfc001fff; // 부호 있는 >>를 쓰면 이 상태 다음이 0이었다
  const r2 = G.rng(s);
  for (let i = 0; i < 1000; i++) assert.notEqual(r2(), 0);
});
test('섞기: 세 개짜리 순서 여섯 가지가 고르게 나온다', () => {
  const r = G.rng(12345);
  const count = {};
  const N = 60000;
  for (let i = 0; i < N; i++) { const k = G.shuffle([0, 1, 2], r).join(''); count[k] = (count[k] || 0) + 1; }
  assert.equal(Object.keys(count).length, 6);
  for (const k of Object.keys(count)) assert.ok(Math.abs(count[k] / N - 1 / 6) < 0.01, k + ' ' + count[k]);
});
