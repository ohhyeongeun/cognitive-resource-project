/* 화면 연결. 기록은 localStorage 에만 저장한다. */
(function () {
  'use strict';
  var KEY = 'verification-first-learner.v1';
  var L = window.Learner, PROBLEMS = window.LEARNER_PROBLEMS;
  var session = load();
  var current = PROBLEMS[0];
  var $ = function (id) { return document.getElementById(id); };

  function load() {
    try { var raw = localStorage.getItem(KEY); if (raw) return JSON.parse(raw); } catch (e) {}
    return L.newSession();
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(session)); } catch (e) {} }

  var REASONS = {
    attempt_first: '먼저 내 풀이나 가설을 제출해 주세요.',
    attempt_again: '다음 힌트를 보려면 지금까지 힌트를 반영해 한 번 더 시도해 주세요.',
    no_more_hints: '힌트를 모두 열었어요.',
    keep_trying: '정답은 시도 2번과 힌트 1개 이후에 열려요. 아니면 힌트를 모두 본 뒤 한 번 더 시도해 주세요.',
    too_short: '조금 더 자세히 적어 주세요. 15자 이상이면 돼요.'
  };

  function say(text, kind) { var m = $('msg'); m.textContent = text; m.className = 'msg' + (kind ? ' ' + kind : ''); }

  function renderTabs() {
    var nav = $('tabs'); nav.innerHTML = '';
    PROBLEMS.forEach(function (p) {
      var b = document.createElement('button');
      b.textContent = p.title;
      b.setAttribute('aria-current', p.id === current.id ? 'true' : 'false');
      b.addEventListener('click', function () { current = p; $('attempt').value = ''; say(''); render(); });
      nav.appendChild(b);
    });
  }

  function render() {
    renderTabs();
    var s = session.problems[current.id] || { attempts: [], hintsOpened: 0, answerOpened: false };
    $('p-title').textContent = current.title;
    $('p-area').textContent = '영역: ' + current.area + ' · 시도 ' + s.attempts.length + '번 · 힌트 ' + s.hintsOpened + '/' + current.hints.length;
    $('p-prompt').textContent = current.prompt;
    var ol = $('hints'); ol.innerHTML = '';
    for (var i = 0; i < s.hintsOpened; i++) { var li = document.createElement('li'); li.textContent = current.hints[i]; ol.appendChild(li); }
    // 버튼은 잠그지 않고, 누르면 왜 아직 안 열리는지 알려 주며 '막힌 요청'으로 기록한다.
    $('btn-hint').setAttribute('aria-disabled', L.canOpenHint(session, current).ok ? 'false' : 'true');
    $('btn-answer').setAttribute('aria-disabled', (L.canOpenAnswer(session, current).ok || s.answerOpened) ? 'false' : 'true');
    var ans = $('answer');
    if (s.answerOpened) { ans.hidden = false; ans.textContent = current.answer; } else { ans.hidden = true; ans.textContent = ''; }
    renderKpi();
  }

  function pct(x) { return x === null ? '–' : Math.round(x * 100) + '%'; }
  function renderKpi() {
    var m = L.metrics(session);
    var rows = [
      ['인간 선행 비율 (힌트 전에 첫 시도)', pct(m.humanFirstRatio)],
      ['힌트 없이 스스로 맞힌 문제', m.unaidedCorrect],
      ['시도 / 힌트 / 정답 열람', m.attemptsTotal + ' / ' + m.hintsOpened + ' / ' + m.answersOpened],
      ['막힌 요청 (잠긴 상태에서 힌트·정답 요청)', m.blockedRequests],
      ['개념 질문 (그중 시도 전)', m.conceptQueries + ' (' + m.conceptQueriesBeforeAttempt + ')']
    ];
    var dl = $('kpi'); dl.innerHTML = '';
    rows.forEach(function (r) { var dt = document.createElement('dt'); dt.textContent = r[0]; var dd = document.createElement('dd'); dd.textContent = r[1]; dl.appendChild(dt); dl.appendChild(dd); });
  }

  $('btn-attempt').addEventListener('click', function () {
    var r = L.submitAttempt(session, current, $('attempt').value);
    save();
    if (!r.ok) { say(REASONS[r.reason], 'warn'); render(); return; }
    if (r.correct === true) say('핵심을 짚었어요. 해설과 비교해 보려면 한 번 더 다듬거나 힌트를 열어 보세요.', 'ok');
    else if (r.correct === false) say('제출했어요. 이제 힌트를 하나 열 수 있어요.');
    else say('제출했어요. 이 문제는 자동 채점이 없어요. 힌트와 비교해 보세요.');
    render();
  });
  $('btn-hint').addEventListener('click', function () {
    var r = L.openHint(session, current); save();
    say(r.ok ? '힌트를 열었어요. 힌트를 반영해 다시 시도해 보세요.' : REASONS[r.reason], r.ok ? '' : 'warn');
    render();
  });
  $('btn-answer').addEventListener('click', function () {
    var r = L.openAnswer(session, current); save();
    say(r.ok ? '해설과 내 시도를 비교해 어디서 갈렸는지 한 줄로 적어 보세요.' : REASONS[r.reason], r.ok ? 'ok' : 'warn');
    render();
  });
  $('btn-concept').addEventListener('click', function () {
    var r = L.askConcept(session, current.id, $('concept').value); save();
    var m = $('concept-msg');
    if (r.ok) { m.textContent = '질문을 남겼어요. 답을 찾기 전에 지금 내가 아는 만큼 먼저 설명해 보세요.'; $('concept').value = ''; }
    else m.textContent = '질문을 적어 주세요.';
    renderKpi();
  });
  $('btn-export').addEventListener('click', function () {
    var blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), metrics: L.metrics(session), session: session }, null, 2)], { type: 'application/json' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'learner-log.json'; a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  });
  $('btn-reset').addEventListener('click', function () {
    if (!window.confirm('이 기기에 남은 학습 기록을 모두 지울까요?')) return;
    session = L.newSession(); save(); say('기록을 지웠어요.'); render();
  });

  render();
})();
