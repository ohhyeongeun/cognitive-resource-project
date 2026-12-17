// SPDX-License-Identifier: Apache-2.0
// 백그라운드를 가짜 확장 API 위에서 돌려 기록·점진 지연·통행증을 확인한다.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const dir = path.join(__dirname, '..');

function makeApi() {
  const local = {};
  const session = {};
  const area = (store) => ({
    get: async (keys) => {
      const ks = typeof keys === 'string' ? [keys] : keys;
      const out = {};
      for (const k of ks) if (k in store) out[k] = JSON.parse(JSON.stringify(store[k]));
      return out;
    },
    set: async (obj) => { Object.assign(store, JSON.parse(JSON.stringify(obj))); },
    remove: async (k) => { delete store[k]; },
  });
  const listeners = {};
  const ev = (name) => ({ addListener: (fn) => { listeners[name] = fn; } });
  const api = {
    runtime: { id: 'self', onMessage: ev('message'), onInstalled: ev('installed'), onStartup: ev('startup') },
    storage: { local: area(local), session: area(session) },
    tabs: { onActivated: ev('tabActivated') },
    windows: { WINDOW_ID_NONE: -1, onFocusChanged: ev('focus'), getLastFocused: async () => ({ focused: true }) },
    idle: { setDetectionInterval() {}, onStateChanged: ev('idle'), queryState: async () => 'active' },
    alarms: { get: async () => null, create() {}, onAlarm: ev('alarm') },
  };
  return { api, local, session, listeners };
}

function load() {
  const env = makeApi();
  const ctx = { chrome: env.api, console, Date, Math, Promise, JSON, Object, Number, String, Set, Map, Array, setTimeout };
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(dir, 'core.js'), 'utf8'), ctx);
  vm.runInContext(fs.readFileSync(path.join(dir, 'background.js'), 'utf8'), ctx);
  const send = (msg, tabId = 7, id = 'self') => new Promise((resolve) => {
    const async = env.listeners.message(msg, { id, tab: { id: tabId } }, resolve);
    if (!async) resolve(undefined);
  });
  return Object.assign(env, { send });
}

const settle = () => new Promise((r) => setTimeout(r, 20));

test('진입 시도마다 지연이 늘고 기록에는 허용 필드만 남는다', async () => {
  const b = load();
  const r1 = await b.send({ type: 'feed_attempt', site: 'youtube', surface: 'home', url: 'https://www.youtube.com/' });
  const r2 = await b.send({ type: 'feed_attempt', site: 'youtube', surface: 'shorts' }, 8);
  const r3 = await b.send({ type: 'feed_attempt', site: 'x', surface: 'home' }, 9);
  assert.deepEqual([r1.delay, r2.delay, r3.delay], [3, 5, 7]);
  assert.equal(r3.prior, 2);
  const events = b.local.events;
  assert.equal(events.length, 3);
  for (const e of events) {
    assert.deepEqual(Object.keys(e).sort(), ['delay', 'id', 'site', 'surface', 't', 'type']);
  }
});

test('계속 보기 후 같은 탭 새로고침은 5분 동안 다시 묻지 않고, 피드를 나오면 통행증이 사라진다', async () => {
  const b = load();
  const a = await b.send({ type: 'feed_attempt', site: 'youtube', surface: 'home' });
  await b.send({ type: 'feed_continue', site: 'youtube', surface: 'home', id: a.id, waited: 3200 });
  const again = await b.send({ type: 'feed_attempt', site: 'youtube', surface: 'shorts' });
  assert.equal(again.pass, true);
  const otherTab = await b.send({ type: 'feed_attempt', site: 'youtube', surface: 'home' }, 99);
  assert.ok(otherTab.delay > 0);
  const otherSite = await b.send({ type: 'feed_attempt', site: 'x', surface: 'home' });
  assert.ok(otherSite.delay > 0, '다른 사이트에는 통행증이 통하지 않음');
  await b.send({ type: 'feed_leave', site: 'x' });
  const stillPass = await b.send({ type: 'feed_attempt', site: 'youtube', surface: 'home' });
  assert.equal(stillPass.pass, true, '다른 사이트를 나온 것은 통행증을 지우지 않음');
  await b.send({ type: 'feed_leave', site: 'youtube' });
  const after = await b.send({ type: 'feed_attempt', site: 'youtube', surface: 'home' });
  assert.ok(after.delay > 0);
  const types = b.local.events.map((e) => e.type);
  assert.deepEqual(types, ['feed_attempt', 'feed_continue', 'feed_attempt', 'feed_attempt', 'feed_leave', 'feed_leave', 'feed_attempt']);
});

test('탭·창 전환과 유휴 상태는 URL 없이 종류만 기록된다', async () => {
  const b = load();
  b.listeners.tabActivated({ tabId: 3, windowId: 1 });
  b.listeners.focus(-1);
  b.listeners.focus(2);
  b.listeners.idle('locked');
  b.listeners.idle('active');
  await b.listeners.alarm({ name: 'af-heartbeat' });
  await settle();
  assert.deepEqual(b.local.events.map((e) => e.type), ['switch', 'blur', 'switch', 'idle', 'active', 'hb']);
  for (const e of b.local.events) assert.deepEqual(Object.keys(e).sort(), ['t', 'type']);
});

test('다른 확장에서 온 메시지와 모르는 종류는 무시한다', async () => {
  const b = load();
  const foreign = await b.send({ type: 'feed_attempt', site: 'youtube', surface: 'home' }, 7, 'other-extension');
  assert.equal(foreign, undefined);
  const unknown = await b.send({ type: 'wipe' });
  assert.equal(unknown, null);
  assert.equal(b.local.events, undefined);
});
