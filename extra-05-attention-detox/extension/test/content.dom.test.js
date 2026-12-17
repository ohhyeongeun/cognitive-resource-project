// SPDX-License-Identifier: Apache-2.0
// 콘텐츠 스크립트를 jsdom 위에서 돌려 대기 화면의 흐름을 확인한다.
// jsdom이 없으면 건너뛴다: npm install --no-save jsdom 후 실행.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

let JSDOM = null;
try { ({ JSDOM } = require('jsdom')); } catch (_) { /* 선택 의존성 */ }
const dir = path.join(__dirname, '..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const open = [];
test.afterEach(() => { while (open.length) open.pop().window.close(); });

function boot(url, { settings = {}, reply = {} } = {}) {
  const dom = new JSDOM('<!doctype html><html><head></head><body><video></video><p>page</p></body></html>', {
    url, runScripts: 'outside-only', pretendToBeVisual: true,
  });
  const w = dom.window;
  const sent = [];
  // 테스트에서 닫힌 섀도 루트 안을 보려고 open으로 바꾼다.
  const orig = w.Element.prototype.attachShadow;
  w.Element.prototype.attachShadow = function () { return orig.call(this, { mode: 'open' }); };
  let paused = 0;
  Object.defineProperty(w.HTMLMediaElement.prototype, 'paused', { get: () => false });
  w.HTMLMediaElement.prototype.pause = () => { paused++; };
  w.chrome = {
    runtime: {
      sendMessage: async (msg) => {
        sent.push(msg);
        if (msg.type === 'feed_attempt') return Object.assign({ id: 'a1', delay: 1, prior: 0 }, reply);
        return { ok: true };
      },
      getURL: (p) => 'chrome-extension://test/' + p,
    },
    storage: { local: { get: async () => ({ settings }) }, onChanged: { addListener() {} } },
  };
  w.eval(fs.readFileSync(path.join(dir, 'core.js'), 'utf8'));
  w.eval(fs.readFileSync(path.join(dir, 'content.js'), 'utf8'));
  const root = w.document.documentElement;
  open.push(dom);
  const overlay = () => {
    const host = w.document.querySelector('[data-attention-friction]');
    return host ? host.shadowRoot : null;
  };
  return { dom, w, sent, root, overlay, paused: () => paused };
}

test('YouTube 홈: 대기 화면 → 계속 보기 → 흑백 → 검색으로 나가면 해제', { skip: !JSDOM && 'jsdom 없음' }, async () => {
  const b = boot('https://www.youtube.com/');
  await sleep(50);
  const ov = b.overlay();
  assert.ok(ov, '대기 화면이 떠야 함');
  assert.ok(b.root.hasAttribute('data-af-lock'), '페이지가 가려져야 함');
  assert.equal(ov.querySelector('.back').textContent, '닫고 돌아가기');
  const go = ov.querySelector('.go');
  assert.equal(go.disabled, true, '대기 중에는 계속 보기를 못 누름');
  assert.ok(b.paused() > 0, '영상이 멈춰야 함');
  assert.deepEqual({ ...b.sent[0] }, { type: 'feed_attempt', site: 'youtube', surface: 'home' });
  await sleep(1300);
  assert.equal(go.disabled, false);
  go.click();
  await sleep(20);
  assert.equal(b.overlay(), null);
  assert.ok(!b.root.hasAttribute('data-af-lock'));
  assert.ok(b.root.hasAttribute('data-af-gray'), '계속 보면 흑백');
  assert.equal(b.sent.at(-1).type, 'feed_continue');
  assert.equal(b.sent.at(-1).id, 'a1');
  assert.ok(b.sent.at(-1).waited >= 1000);

  // 같은 피드 안에서 Shorts로 넘어가도 다시 묻지 않음
  b.w.history.pushState({}, '', '/shorts/abc');
  await sleep(500);
  assert.equal(b.overlay(), null);
  assert.equal(b.sent.at(-1).type, 'pass_touch');

  b.w.history.pushState({}, '', '/results?search_query=lean');
  await sleep(500);
  assert.equal(b.sent.at(-1).type, 'feed_leave');
  assert.ok(!b.root.hasAttribute('data-af-gray'));
  assert.ok(b.root.hasAttribute('data-af-shorts'), '검색에서는 Shorts 선반만 숨김');
  b.dom.window.close();
});

test('닫고 돌아가기: 포기 기록을 남기고 대기 화면을 거둠', { skip: !JSDOM && 'jsdom 없음' }, async () => {
  const b = boot('https://www.instagram.com/reels/');
  await sleep(50);
  const ov = b.overlay();
  assert.ok(ov);
  assert.equal(b.sent[0].surface, 'reels');
  ov.querySelector('.back').click();
  await sleep(20);
  assert.equal(b.overlay(), null);
  const last = b.sent.at(-1);
  assert.equal(last.type, 'feed_giveup');
  assert.ok(!b.root.hasAttribute('data-af-gray'));
  b.dom.window.close();
});

test('목적형 화면(DM·검색)에서는 아무것도 띄우지 않음', { skip: !JSDOM && 'jsdom 없음' }, async () => {
  for (const url of ['https://www.instagram.com/direct/inbox/', 'https://x.com/search?q=a', 'https://www.youtube.com/feed/subscriptions']) {
    const b = boot(url);
    await sleep(50);
    assert.equal(b.overlay(), null, url);
    assert.equal(b.sent.length, 0, url);
    b.dom.window.close();
  }
});

test('사이트를 끄면 피드에서도 띄우지 않음', { skip: !JSDOM && 'jsdom 없음' }, async () => {
  const b = boot('https://x.com/home', { settings: { sites: { x: false } } });
  await sleep(50);
  assert.equal(b.overlay(), null);
  assert.equal(b.sent.length, 0);
  b.dom.window.close();
});

test('통행증이 있으면 바로 계속 보기 상태', { skip: !JSDOM && 'jsdom 없음' }, async () => {
  const b = boot('https://x.com/home', { reply: { pass: true } });
  await sleep(50);
  assert.equal(b.overlay(), null);
  assert.ok(b.root.hasAttribute('data-af-gray'));
  b.dom.window.close();
});

test('pagehide는 unload 표시로 보내고 BFCache 진입·복원은 이탈로 보내지 않음', { skip: !JSDOM && 'jsdom 없음' }, async () => {
  const b = boot('https://x.com/home', { reply: { pass: true } });
  await sleep(50);
  assert.equal(b.overlay(), null, '통행증으로 피드 안에 있음');
  const persisted = new b.w.Event('pagehide');
  Object.defineProperty(persisted, 'persisted', { value: true });
  b.w.dispatchEvent(persisted);
  await sleep(20);
  assert.ok(!b.sent.some((m) => m.type === 'feed_leave'), 'BFCache 진입은 이탈이 아님');
  const restored = new b.w.Event('pageshow');
  Object.defineProperty(restored, 'persisted', { value: true });
  b.w.dispatchEvent(restored);
  await sleep(20);
  assert.equal(b.sent.at(-1).type, 'pass_touch');
  b.w.dispatchEvent(new b.w.Event('pagehide')); // 새로고침·이동·닫기
  await sleep(20);
  assert.deepEqual({ ...b.sent.at(-1) }, { type: 'feed_leave', site: 'x', unload: true },
    '백그라운드가 새로고침인지 가릴 수 있게 unload 표시');
  b.dom.window.close();
});

test('대기가 늘어난 이유를 알려 줌', { skip: !JSDOM && 'jsdom 없음' }, async () => {
  const b = boot('https://www.youtube.com/', { reply: { delay: 7, prior: 2 } });
  await sleep(50);
  assert.match(b.overlay().querySelector('.note').textContent, /3번째 진입/);
  assert.equal(b.overlay().querySelector('.count').textContent, '7');
  b.dom.window.close();
});
