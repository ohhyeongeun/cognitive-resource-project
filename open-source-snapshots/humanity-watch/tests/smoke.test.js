// 브라우저 없이 jsdom으로 전체 화면을 띄워 보는 통합 시험
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { QUAKES, CREW, ISS_OMM } from './fixtures.js';

function fakeCtx() {
  const calls = { fill: 0, arc: 0, fillText: [] };
  const grad = { addColorStop() {} };
  return new Proxy({ calls }, {
    get(t, k) {
      if (k === 'calls') return calls;
      if (k === 'createRadialGradient') return () => grad;
      if (k === 'fillText') return (s) => calls.fillText.push(String(s));
      if (k in calls && typeof calls[k] === 'number') return () => { calls[k]++; };
      return t[k] ?? (() => {});
    },
    set(t, k, v) { t[k] = v; return true; },
  });
}

const hw0 = () => globalThis.__hw;
test('전체 화면이 뜨고, 실시간 자료·게임·연표가 동작한다', async () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const dom = new JSDOM(html, { url: 'https://example.test/', pretendToBeVisual: true });
  const { window } = dom;
  const ctxs = new Map();
  window.HTMLCanvasElement.prototype.getContext = function () { if (!ctxs.has(this.id)) ctxs.set(this.id, fakeCtx()); return ctxs.get(this.id); };
  for (const id of ['earth-canvas', 'space-canvas']) {
    Object.defineProperty(window.document.getElementById(id), 'clientWidth', { value: 900 });
    Object.defineProperty(window.document.getElementById(id), 'clientHeight', { value: 700 });
  }
  const requested = [];
  const fetchStub = async (url) => {
    requested.push(String(url));
    const u = String(url);
    const json = (d) => ({ ok: true, status: 200, json: async () => d });
    if (u.startsWith('data/')) return json(JSON.parse(readFileSync(new URL(`../${u}`, import.meta.url))));
    if (u.includes('earthquake.usgs.gov')) return json(QUAKES);
    if (u.includes('people-in-space')) return json(CREW);
    if (u.includes('celestrak.org') && u.includes('stations')) return json([{ ...ISS_OMM, EPOCH: new Date().toISOString().slice(0, 19) }]);
    throw new TypeError('network blocked in test');
  };
  let rafCb = null;
  Object.assign(globalThis, {
    window, document: window.document, localStorage: window.localStorage, fetch: fetchStub,
    requestAnimationFrame: (cb) => { rafCb = cb; return 1; }, confirm: () => true, devicePixelRatio: 1,
  });
  await import('../src/main.js');
  for (let i = 0; i < 40 && !rafCb; i++) await new Promise((r) => setTimeout(r, 25));
  assert.ok(rafCb, '그리기 루프가 시작됨');
  await new Promise((r) => setTimeout(r, 200));
  rafCb(performance.now() + 5000);
  const $ = (id) => window.document.getElementById(id);

  assert.equal($('stat-pop').textContent, '자료 미포함');
  assert.equal($('indicator').disabled, true);
  assert.equal($('indicator').value, 'none');
  assert.equal($('stat-crew').textContent, '3명');
  assert.equal($('stat-quakes').textContent, '2건');
  assert.match($('stat-record').textContent, /406,771 km/);
  assert.match($('stat-farthest').textContent, /보이저 1호 17\d\.\d\d AU/);
  assert.ok(ctxs.get('earth-canvas').calls.fill > 30, `지구본에 나라를 그림 (${ctxs.get('earth-canvas').calls.fill})`);
  assert.ok(ctxs.get('earth-canvas').calls.fillText.includes('ISS') || hw0().earth.sats.some((s) => s.norad === 25544), 'ISS 위치 계산');
  assert.ok(requested.some((u) => u.includes('GROUP=stations')));
  assert.match($('sources').textContent, /CelesTrak/);
  assert.match($('sources').textContent, /연결 실패|받음/);

  // 지진을 고르면 정보가 뜨고 점수가 오른다. 장소 문자열의 HTML은 글자로만 보인다.
  const hw = globalThis.__hw;
  const quakeHit = hw.earth.hit.find((h) => h.obj.type === 'quake');
  if (quakeHit) {
    const c = $('earth-canvas');
    c.getBoundingClientRect = () => ({ left: 0, top: 0 });
    c.setPointerCapture = () => {};
    c.dispatchEvent(new window.MouseEvent('pointerdown', { clientX: quakeHit.x, clientY: quakeHit.y }));
    c.dispatchEvent(new window.MouseEvent('pointerup', { clientX: quakeHit.x, clientY: quakeHit.y }));
    assert.match($('info').textContent, /규모/);
    assert.equal($('info').querySelector('b'), null, '외부 문자열이 HTML로 해석되지 않음');
    assert.ok(Number($('points').textContent) >= 3);
  }

  // 연표 누르기
  const first = $('timeline').querySelector('button');
  first.click();
  assert.match($('info').textContent, /스푸트니크/);

  // 퀴즈
  $('quiz-btn').click();
  const choices = $('quiz').querySelectorAll('.quiz-choices button');
  assert.ok(choices.length >= 2);
  choices[0].click();
  assert.match($('quiz-explain').textContent, /정답|아쉬워요/);

  // 우주 탭
  $('tab-space').click();
  // 지구 궤도 단계(4만 km까지)에서 1966년을 고르면 제미니 11호 기록 원이 보인다
  $('year').value = '1966';
  $('year').dispatchEvent(new window.Event('input'));
  rafCb(performance.now() + 7000);
  assert.equal($('space-canvas').hidden, false);
  const texts = ctxs.get('space-canvas').calls.fillText;
  assert.ok(texts.includes('지구'));
  assert.ok(texts.some((t) => t.startsWith('사람이 간 가장 먼 곳')));
  // 잠긴 단계 버튼은 자물쇠 표시
  assert.match($('stage-buttons').textContent, /🔒/);
  // 저장
  assert.ok(JSON.parse(window.localStorage.getItem('hw:game')).points > 0);
});
