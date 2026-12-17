/*
 * 주의 마찰 — 백그라운드
 * 이벤트 기록을 한 줄로 직렬화해 storage.local에만 쓴다. 네트워크 요청은 하지 않는다.
 * Chrome은 service_worker로, Firefox는 background.scripts로 같은 파일을 실행한다.
 * SPDX-License-Identifier: Apache-2.0
 */
'use strict';
if (typeof DetoxCore === 'undefined' && typeof importScripts === 'function') {
  importScripts('core.js');
}
const api = globalThis.browser || globalThis.chrome;
const Core = globalThis.DetoxCore;

const HB_ALARM = 'af-heartbeat';
const HB_MINUTES = 5;
const IDLE_SECONDS = 120;
const PASS_MS = 5 * 60 * 1000;

// ── 기록: 쓰기를 직렬화해 동시에 들어온 이벤트가 서로 덮지 않게 한다 ──
let queue = Promise.resolve();
function record(ev) {
  const clean = Core.sanitizeEvent(Object.assign({ t: Date.now() }, ev));
  if (!clean) return Promise.resolve(null);
  queue = queue.then(async () => {
    const { events = [] } = await api.storage.local.get('events');
    events.push(clean);
    await api.storage.local.set({ events: Core.prune(events, Date.now()) });
    return clean;
  }).catch(() => null);
  return queue;
}

async function getEvents() {
  await queue;
  const { events = [] } = await api.storage.local.get('events');
  return events;
}

async function getSettings() {
  const { settings } = await api.storage.local.get('settings');
  return Object.assign({}, Core.DEFAULT_SETTINGS, settings || {});
}

// ── 탭별 '계속 보기' 통행증: 새로고침 때 다시 묻지 않기 위함. 세션 저장소에만 둔다 ──
const sessionArea = api.storage.session || null;
const memPasses = {};
async function getPass(tabId) {
  if (tabId === undefined) return null;
  if (sessionArea) {
    const r = await sessionArea.get('pass_' + tabId);
    return r['pass_' + tabId] || null;
  }
  return memPasses[tabId] || null;
}
async function setPass(tabId, value) {
  if (tabId === undefined) return;
  if (sessionArea) {
    if (value) await sessionArea.set({ ['pass_' + tabId]: value });
    else await sessionArea.remove('pass_' + tabId);
  } else if (value) memPasses[tabId] = value;
  else delete memPasses[tabId];
}

// ── 콘텐츠 스크립트 메시지 ─────────────────────────────────────────
async function onMessage(msg, sender) {
  if (!msg || typeof msg.type !== 'string') return null;
  const tabId = sender && sender.tab ? sender.tab.id : undefined;
  const site = Core.SITE_LABELS[msg.site] ? msg.site : null;

  switch (msg.type) {
    case 'feed_attempt': {
      const pass = await getPass(tabId);
      if (pass && pass.site === site && Date.now() - pass.t < PASS_MS) {
        await setPass(tabId, { site, t: Date.now() });
        return { pass: true };
      }
      const now = Date.now();
      const [events, settings] = await Promise.all([getEvents(), getSettings()]);
      const windowStart = now - settings.escalationWindowMin * 60 * 1000;
      const prior = events.filter((e) => e.type === 'feed_attempt' && e.t >= windowStart).length;
      const delay = Core.delayForAttempt(events, now, settings);
      const id = Core.newId();
      await record({ type: 'feed_attempt', site, surface: msg.surface, id, delay, t: now });
      return { id, delay, prior };
    }
    case 'feed_continue':
      await setPass(tabId, { site, t: Date.now() });
      await record({ type: 'feed_continue', site, surface: msg.surface, id: msg.id, waited: msg.waited });
      return { ok: true };
    case 'feed_giveup':
      await record({ type: 'feed_giveup', site, surface: msg.surface, id: msg.id, waited: msg.waited });
      return { ok: true };
    case 'feed_leave': {
      const pass = await getPass(tabId);
      if (pass && pass.site === site) await setPass(tabId, null);
      await record({ type: 'feed_leave', site });
      return { ok: true };
    }
    case 'pass_touch': {
      const pass = await getPass(tabId);
      if (pass) await setPass(tabId, { site: pass.site, t: Date.now() });
      return { ok: true };
    }
    default:
      return null;
  }
}

api.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  // 확장 자신이 보낸 메시지만 받는다(외부 웹페이지 메시지는 onMessageExternal로 오므로 여기 오지 않는다).
  if (sender && sender.id && sender.id !== api.runtime.id) return false;
  onMessage(msg, sender).then(sendResponse, () => sendResponse(null));
  return true; // 비동기 응답
});

// ── 전환·활동 신호: 어느 탭인지(URL·제목)는 읽지도 저장하지도 않는다 ──
api.tabs.onActivated.addListener(() => record({ type: 'switch' }));
api.windows.onFocusChanged.addListener((windowId) => {
  if (windowId === api.windows.WINDOW_ID_NONE) record({ type: 'blur' });
  else record({ type: 'switch' });
});

if (api.idle) {
  api.idle.setDetectionInterval(IDLE_SECONDS);
  api.idle.onStateChanged.addListener((state) => record({ type: state === 'active' ? 'active' : 'idle' }));
}

async function heartbeat() {
  try {
    const state = api.idle ? await api.idle.queryState(IDLE_SECONDS) : 'active';
    if (state !== 'active') return;
    const win = await api.windows.getLastFocused();
    if (win && win.focused) await record({ type: 'hb' });
  } catch (_) { /* 창이 없으면 건너뜀 */ }
}

function ensureAlarm() {
  api.alarms.get(HB_ALARM).then((a) => {
    if (!a) api.alarms.create(HB_ALARM, { periodInMinutes: HB_MINUTES });
  }, () => api.alarms.create(HB_ALARM, { periodInMinutes: HB_MINUTES }));
}
api.alarms.onAlarm.addListener((a) => { if (a.name === HB_ALARM) heartbeat(); });
api.runtime.onInstalled.addListener(ensureAlarm);
api.runtime.onStartup.addListener(() => { ensureAlarm(); record({ type: 'active' }); });
ensureAlarm();
