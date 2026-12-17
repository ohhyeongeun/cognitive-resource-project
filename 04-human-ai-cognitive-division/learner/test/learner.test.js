// node test/learner.test.js
const assert = require('assert');
const L = require('../learner.js');
const P = require('../problems.js');
const p = P.find(x => x.id === 'fiscal-pb');

// 1. 시도 전에는 힌트·정답이 모두 잠김
let s = L.newSession();
assert.deepStrictEqual(L.openHint(s, p), { ok: false, reason: 'attempt_first' });
assert.deepStrictEqual(L.openAnswer(s, p), { ok: false, reason: 'attempt_first' });

// 2. 너무 짧은 시도는 받지 않음
assert.strictEqual(L.submitAttempt(s, p, '몰라요').ok, false);

// 3. 시도 1회 → 힌트 1개만, 정답은 아직
assert.strictEqual(L.submitAttempt(s, p, '대략 0.5% 정도 흑자가 필요할 것 같아요').correct, false);
assert.strictEqual(L.openHint(s, p).ok, true);
assert.deepStrictEqual(L.openHint(s, p), { ok: false, reason: 'attempt_again' });
assert.strictEqual(L.openAnswer(s, p).ok, false);

// 4. 두 번째 시도 → 정답 열림
assert.strictEqual(L.submitAttempt(s, p, '0.01/1.02*50 = 0.49% 흑자입니다').correct, true);
const a = L.openAnswer(s, p);
assert.strictEqual(a.ok, true);
assert.ok(a.answer.includes('0.49'));

// 5. 힌트 없이 맞히면 스스로 맞힘으로 셈
const d = P.find(x => x.id === 'dice-7');
assert.strictEqual(L.submitAttempt(s, d, '36가지 중 6가지라서 1/6 입니다').correct, true);

// 6. 힌트를 다 연 뒤 시도 1회면 정답 열림
const q = P.find(x => x.id === 'py-sum');
L.submitAttempt(s, q, '반복 범위가 이상한 것 같아요 아마도');
for (let i = 0; i < q.hints.length; i++) {
  if (i > 0) L.submitAttempt(s, q, '다시 생각해 보니 시작 번호가 문제 같아요 ' + i);
  assert.strictEqual(L.openHint(s, q).ok, true);
}
assert.strictEqual(L.openHint(s, q).reason, 'no_more_hints');
// 마지막 힌트 뒤 시도가 없으니 (시도≥2 + 힌트≥1) 규칙으로 이미 열림
assert.strictEqual(L.openAnswer(s, q).ok, true);

// 7. 개념 질문은 별도 기록
assert.strictEqual(L.askConcept(s, 'py-await', '코루틴이 뭔가요?').ok, true);
assert.strictEqual(L.askConcept(s, null, '').ok, false);

const m = L.metrics(s);
assert.strictEqual(m.problemsTouched, 3);
assert.strictEqual(m.humanFirstRatio, 1);
assert.strictEqual(m.unaidedCorrect, 1);
assert.strictEqual(m.answersOpened, 2);
assert.strictEqual(m.conceptQueries, 1);
assert.strictEqual(m.conceptQueriesBeforeAttempt, 1);
assert.ok(m.blockedRequests >= 3);

// 8. 모든 문제 형식 점검
for (const x of P) {
  assert.ok(x.id && x.title && x.prompt && x.answer, x.id);
  assert.ok(Array.isArray(x.hints) && x.hints.length >= 1, x.id);
}
console.log('all learner tests passed', m);
