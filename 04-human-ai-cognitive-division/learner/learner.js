/*
 * 소크라테스형 검증 우선 학습기 — 핵심 로직
 * 화면과 분리해 둔 순수 함수 모음. 브라우저에서는 window.Learner, Node에서는 require 로 씀.
 *
 * 규칙
 *  1. 학습자가 자기 풀이·가설을 제출하기 전에는 힌트와 정답이 모두 잠겨 있다.
 *  2. 힌트는 한 번에 하나씩 열린다. 다음 힌트를 열려면 새 시도를 한 번 더 내야 한다.
 *  3. 정답·해설은 (시도 2회 이상 + 힌트 1개 이상) 또는 (힌트를 모두 연 뒤 시도 1회) 일 때 열린다.
 *  4. 개념 질문은 언제든 남길 수 있지만, 정답 요청과 다른 기록에 쌓인다.
 * 모든 기록은 이 기기 안에만 남고 어디로도 보내지 않는다.
 */
(function (root) {
  'use strict';

  var MIN_ATTEMPT_CHARS = 15;

  function newProblemState() {
    return { attempts: [], hintsOpened: 0, answerOpened: false, attemptsSinceHint: 0, solvedUnaided: null };
  }

  function newSession() {
    return { version: 1, startedAt: new Date().toISOString(), problems: {}, events: [], conceptQueries: [] };
  }

  function state(session, id) {
    if (!session.problems[id]) session.problems[id] = newProblemState();
    return session.problems[id];
  }

  function log(session, type, problemId, detail) {
    session.events.push({ t: new Date().toISOString(), type: type, problem: problemId, detail: detail || null });
  }

  function normalizeAnswer(s) {
    return String(s).toLowerCase().replace(/\s+/g, '').replace(/[,，]/g, '');
  }

  /** 시도 제출. 반환: {ok, reason?, correct?} */
  function submitAttempt(session, problem, text) {
    var s = state(session, problem.id);
    var trimmed = String(text || '').trim();
    if (trimmed.length < MIN_ATTEMPT_CHARS) {
      log(session, 'attempt_rejected_short', problem.id, { length: trimmed.length });
      return { ok: false, reason: 'too_short', min: MIN_ATTEMPT_CHARS };
    }
    var correct = null;
    if (problem.check && problem.check.length) {
      var n = normalizeAnswer(trimmed);
      correct = problem.check.some(function (k) { return n.indexOf(normalizeAnswer(k)) !== -1; });
    }
    s.attempts.push({ t: new Date().toISOString(), length: trimmed.length, hintsBefore: s.hintsOpened, correct: correct });
    s.attemptsSinceHint += 1;
    if (s.solvedUnaided === null && s.hintsOpened === 0 && correct === true) s.solvedUnaided = true;
    log(session, 'attempt', problem.id, { length: trimmed.length, hintsBefore: s.hintsOpened, correct: correct });
    return { ok: true, correct: correct };
  }

  function canOpenHint(session, problem) {
    var s = state(session, problem.id);
    if (s.hintsOpened >= problem.hints.length) return { ok: false, reason: 'no_more_hints' };
    if (s.attempts.length === 0) return { ok: false, reason: 'attempt_first' };
    if (s.attemptsSinceHint < 1) return { ok: false, reason: 'attempt_again' };
    return { ok: true };
  }

  /** 힌트 요청(설명 요청 로그). 막히면 막힌 이유도 기록한다. */
  function openHint(session, problem) {
    var s = state(session, problem.id);
    var c = canOpenHint(session, problem);
    log(session, c.ok ? 'hint_opened' : 'hint_blocked', problem.id, c.ok ? { index: s.hintsOpened } : { reason: c.reason });
    if (!c.ok) return c;
    var hint = problem.hints[s.hintsOpened];
    s.hintsOpened += 1;
    s.attemptsSinceHint = 0;
    if (s.solvedUnaided === null) s.solvedUnaided = false;
    return { ok: true, hint: hint, index: s.hintsOpened };
  }

  function canOpenAnswer(session, problem) {
    var s = state(session, problem.id);
    if (s.attempts.length === 0) return { ok: false, reason: 'attempt_first' };
    if (s.attempts.length >= 2 && s.hintsOpened >= 1) return { ok: true };
    if (s.hintsOpened >= problem.hints.length && s.attemptsSinceHint >= 1) return { ok: true };
    return { ok: false, reason: 'keep_trying' };
  }

  function openAnswer(session, problem) {
    var s = state(session, problem.id);
    var c = canOpenAnswer(session, problem);
    log(session, c.ok ? 'answer_opened' : 'answer_blocked', problem.id, c.ok ? null : { reason: c.reason });
    if (!c.ok) return c;
    s.answerOpened = true;
    return { ok: true, answer: problem.answer };
  }

  /** 개념 질문은 정답 요청과 다른 곳에 쌓는다. */
  function askConcept(session, problemId, text) {
    var q = String(text || '').trim();
    if (!q) return { ok: false, reason: 'empty' };
    var s = problemId ? state(session, problemId) : null;
    session.conceptQueries.push({
      t: new Date().toISOString(), problem: problemId || null, text: q,
      beforeFirstAttempt: s ? s.attempts.length === 0 : null
    });
    return { ok: true };
  }

  /** 리포트의 KPI 를 이 기기 기록으로 계산 */
  function metrics(session) {
    var ids = Object.keys(session.problems);
    var touched = ids.filter(function (id) {
      var s = session.problems[id];
      return s.attempts.length > 0 || s.hintsOpened > 0 || s.answerOpened;
    });
    var humanFirst = 0, unaided = 0, hints = 0, answers = 0, attempts = 0;
    touched.forEach(function (id) {
      var s = session.problems[id];
      if (s.attempts.length > 0 && s.attempts[0].hintsBefore === 0) humanFirst += 1;
      if (s.solvedUnaided === true) unaided += 1;
      hints += s.hintsOpened;
      answers += s.answerOpened ? 1 : 0;
      attempts += s.attempts.length;
    });
    var blocked = session.events.filter(function (e) { return /_blocked$/.test(e.type); }).length;
    return {
      problemsTouched: touched.length,
      humanFirstRatio: touched.length ? humanFirst / touched.length : null,
      unaidedCorrect: unaided,
      attemptsTotal: attempts,
      hintsOpened: hints,
      answersOpened: answers,
      blockedRequests: blocked,
      conceptQueries: session.conceptQueries.length,
      conceptQueriesBeforeAttempt: session.conceptQueries.filter(function (q) { return q.beforeFirstAttempt === true; }).length
    };
  }

  var api = {
    MIN_ATTEMPT_CHARS: MIN_ATTEMPT_CHARS,
    newSession: newSession, submitAttempt: submitAttempt,
    canOpenHint: canOpenHint, openHint: openHint,
    canOpenAnswer: canOpenAnswer, openAnswer: openAnswer,
    askConcept: askConcept, metrics: metrics
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Learner = api;
})(typeof window !== 'undefined' ? window : this);
