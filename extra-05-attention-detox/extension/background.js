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
// pagehide 뒤 이 시간 안에 같은 탭이 피드로 돌아오면 새로고침으로 보고 통행증을 유지한다.
const LEAVE_GRACE_MS = 15 * 1000;

// ── 기록: 쓰기를 직렬화해 동시에 들어온 이벤트가 서로 덮지 않게 한다 ──
// 기록 삭제도 같은 큐를 지나야 진행 중인 기록의 read-modify-write가
// 지운 기록을 되살리지 않는다.
let queue = Promise.resolve();
function enqueue(work) {
  const run = queue.then(work, work);
  queue = run.catch(() => null);
  return run;
}
function record(ev) {
  const clean = Core.sanitizeEvent(Object.assign({ t: Date.now() }, ev));
  if (!clean) return Promise.resolve(null);
  return enqueue(async () => {
    const { events = [] } = await api.storage.local.get('events');
    events.push(clean);
    await api.storage.local.set({ events: Core.prune(events, Date.now()) });
    return clean;
  }).catch(() => null);
}
function clearEvents() {
  return enqueue(async () => {
    await api.storage.local.set({ events: [] });
    return { ok: true };
  });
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

// ── 새로고침과 실제 이탈 구분 ───────────────────────────────────────
// pagehide는 새로고침·다른 곳으로 이동·탭 닫기에서 모두 온다. 바로 통행증을
// 지우면 새로고침할 때마다 다시 묻는다. 그래서 unload 이탈은 잠시 미뤄 두고,
// 같은 탭이 유예 안에 피드로 돌아오면(새로고침) 취소한다. 돌아오지 않으면
// 그때 통행증을 지우고 이탈을 원래 시각으로 기록한다. 서비스 워커가 먼저
// 종료돼 타이머가 사라져도 통행증은 PASS_MS 뒤 만료되므로 상한이 있다.
const pendingLeaves = new Map(); // tabId -> {site, t, timer}
function cancelPendingLeave(tabId) {
  const pending = pendingLeaves.get(tabId);
  if (!pending) return;
  clearTimeout(pending.timer);
  pendingLeaves.delete(tabId);
}
function deferLeave(tabId, site) {
  cancelPendingLeave(tabId);
  const t = Date.now();
  const timer = setTimeout(async () => {
    pendingLeaves.delete(tabId);
    const pass = await getPass(tabId);
    if (pass && pass.site === site) await setPass(tabId, null);
    await record({ type: 'feed_leave', site, t });
  }, LEAVE_GRACE_MS);
  pendingLeaves.set(tabId, { site, t, timer });
}

// ── 콘텐츠 스크립트 메시지 ─────────────────────────────────────────
async function onMessage(msg, sender) {
  if (!msg || typeof msg.type !== 'string') return null;
  const tabId = sender && sender.tab ? sender.tab.id : undefined;
  const site = Core.SITE_LABELS[msg.site] ? msg.site : null;

  switch (msg.type) {
    case 'clear_events': {
      // 확장 페이지(리포트)에서만 받는다. 콘텐츠 스크립트 경유로는 지울 수 없다.
      const fromExtensionPage = sender && typeof sender.url === 'string' &&
        typeof api.runtime.getURL === 'function' &&
        sender.url.startsWith(api.runtime.getURL(''));
      if (!fromExtensionPage) return null;
      return clearEvents(); // 큐에서 실제로 지운 뒤에야 응답한다
    }
    case 'feed_attempt': {
      cancelPendingLeave(tabId); // 유예 안 복귀 = 새로고침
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
      cancelPendingLeave(tabId);
      await setPass(tabId, { site, t: Date.now() });
      await record({ type: 'feed_continue', site, surface: msg.surface, id: msg.id, waited: msg.waited });
      return { ok: true };
    case 'feed_giveup':
      await record({ type: 'feed_giveup', site, surface: msg.surface, id: msg.id, waited: msg.waited });
      return { ok: true };
    case 'feed_leave': {
      const pass = await getPass(tabId);
      // pagehide(unload)이고 지킬 통행증이 있으면 새로고침일 수 있어 미룬다.
      if (msg.unload && tabId !== undefined && pass && pass.site === site) {
        deferLeave(tabId, site);
        return { ok: true, deferred: true };
      }
      cancelPendingLeave(tabId);
      if (pass && pass.site === site) await setPass(tabId, null);
      await record({ type: 'feed_leave', site });
      return { ok: true };
    }
    case 'pass_touch': {
      cancelPendingLeave(tabId); // 피드 안에 살아 있다(BFCache 복원·피드 내 이동)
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
