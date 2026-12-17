/*
 * 주의 마찰 — 콘텐츠 스크립트
 * 피드 표면에 들어가는 순간 대기 화면을 띄우고, 목적형 화면은 건드리지 않는다.
 * 페이지 내용·URL·제목은 저장하지 않는다. 사이트 키와 표면 라벨만 백그라운드로 보낸다.
 * SPDX-License-Identifier: Apache-2.0
 */
(function () {
  'use strict';
  const Core = globalThis.DetoxCore;
  const api = globalThis.browser || globalThis.chrome;
  if (!Core || !api || !api.runtime) return;

  const site = Core.siteForHost(location.hostname);
  if (!site) return;

  const SURFACE_LABELS = { home: '홈 추천 피드', shorts: 'Shorts', reels: '릴스', explore: '탐색·인기 피드' };
  const ROOT = document.documentElement;
  let settings = Object.assign({}, Core.DEFAULT_SETTINGS);
  let enabled = true;
  let ready = false;          // 저장된 설정을 읽기 전에는 아무것도 띄우지 않는다
  let lastHref = '';
  let inFeed = false;         // 이 탭이 지금 '계속 보기'로 들어간 피드 위에 있는지
  let overlay = null;         // 떠 있는 대기 화면

  // ── 스타일: 페이지 잠금, 흑백, YouTube 선반 숨김 ─────────────────
  const style = document.createElement('style');
  style.textContent = `
html[data-af-lock] body { visibility: hidden !important; }
html[data-af-lock] { overflow: hidden !important; }
html[data-af-gray] { filter: grayscale(1) !important; }
html[data-af-shorts] ytd-reel-shelf-renderer,
html[data-af-shorts] ytd-rich-shelf-renderer[is-shorts],
html[data-af-shorts] ytd-guide-entry-renderer:has(a[href="/shorts"]),
html[data-af-shorts] ytd-mini-guide-entry-renderer:has(a[href="/shorts"]),
html[data-af-shorts] ytd-video-renderer:has(a[href^="/shorts/"]),
html[data-af-shorts] grid-shelf-view-model:has(a[href^="/shorts/"]),
html[data-af-shorts] ytm-shorts-lockup-view-model,
html[data-af-related] ytd-watch-flexy #related,
html[data-af-related] .ytp-endscreen-content { display: none !important; }
`;
  (document.head || ROOT).appendChild(style);

  function setFlag(name, on) {
    if (on) ROOT.setAttribute(name, '');
    else ROOT.removeAttribute(name);
  }

  function applyCosmetics() {
    const yt = enabled && site === 'youtube';
    setFlag('data-af-shorts', yt && settings.hideShortsShelves);
    setFlag('data-af-related', yt && settings.hideWatchSidebar);
    setFlag('data-af-gray', enabled && inFeed && settings.grayscaleAfterContinue);
  }

  function send(msg) {
    try {
      const p = api.runtime.sendMessage(msg);
      return p && typeof p.then === 'function' ? p.catch(() => null) : Promise.resolve(null);
    } catch (_) {
      return Promise.resolve(null);
    }
  }

  // ── 미디어 일시정지(대기 화면이 떠 있는 동안) ─────────────────────
  function pauseMedia() {
    for (const m of document.querySelectorAll('video, audio')) {
      try { if (!m.paused) m.pause(); } catch (_) { /* 무시 */ }
    }
  }

  // ── 대기 화면 ───────────────────────────────────────────────────
  function showOverlay(surface) {
    removeOverlay();
    setFlag('data-af-lock', true);
    const host = document.createElement('div');
    host.setAttribute('data-attention-friction', '');
    host.style.cssText = 'all:initial;position:fixed;inset:0;z-index:2147483647;';
    const shadow = host.attachShadow({ mode: 'closed' });
    shadow.innerHTML = `
<style>
:host { all: initial; }
.wrap { position: fixed; inset: 0; display: grid; place-items: center; background: #f4f1ea;
  font: 16px/1.5 system-ui, -apple-system, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif; color: #1f1f1f; }
.card { width: min(440px, calc(100vw - 32px)); text-align: center; padding: 28px 24px; }
h1 { font-size: 22px; margin: 0 0 6px; font-weight: 700; }
p { margin: 0 0 18px; color: #555; }
.count { font-size: 48px; font-weight: 700; margin: 6px 0 2px; font-variant-numeric: tabular-nums; }
button { display: block; width: 100%; border-radius: 14px; font: inherit; cursor: pointer; }
.back { background: #1f6f4a; color: #fff; border: 0; font-size: 20px; font-weight: 700; padding: 18px; margin-bottom: 12px; }
.back:focus-visible { outline: 3px solid #0b3d27; outline-offset: 3px; }
.go { background: transparent; color: #666; border: 1px solid #ccc; padding: 10px; font-size: 14px; }
.go:disabled { opacity: .45; cursor: default; }
.note { font-size: 13px; color: #777; margin-top: 14px; }
</style>
<div class="wrap" role="dialog" aria-modal="true" aria-labelledby="t">
  <div class="card">
    <h1 id="t">잠깐, 추천 피드로 들어가려고 해요</h1>
    <p></p>
    <div class="count" aria-live="polite">…</div>
    <p class="sub">초 뒤에 계속할 수 있어요</p>
    <button class="back" type="button">닫고 돌아가기</button>
    <button class="go" type="button" disabled>계속 보기</button>
    <div class="note"></div>
  </div>
</div>`;
    const q = (s) => shadow.querySelector(s);
    q('p').textContent = `${Core.SITE_LABELS[site]} · ${SURFACE_LABELS[surface] || surface}`;
    const count = q('.count');
    const sub = q('.sub');
    const back = q('.back');
    const go = q('.go');
    const note = q('.note');

    const state = { id: null, delay: null, shownAt: Date.now(), timer: null, pauser: null, done: false, surface };
    overlay = { host, state };
    state.pauser = setInterval(pauseMedia, 300);
    pauseMedia();

    back.addEventListener('click', () => resolve('giveup'));
    go.addEventListener('click', () => { if (!go.disabled) resolve('continue'); });
    host.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') resolve('giveup'); });

    ROOT.appendChild(host);
    try { back.focus({ preventScroll: true }); } catch (_) { /* 무시 */ }

    send({ type: 'feed_attempt', site, surface }).then((res) => {
      if (state.done) return;
      if (res && res.pass) { resolve('pass'); return; }
      state.id = res && res.id ? res.id : null;
      state.delay = res && Number.isFinite(res.delay) ? res.delay : settings.minDelaySec;
      if (res && res.prior > 0) note.textContent = `최근 한 시간 안의 ${res.prior + 1}번째 진입이라 대기가 길어졌어요.`;
      const endAt = state.shownAt + state.delay * 1000;
      const tick = () => {
        const left = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
        count.textContent = String(left);
        if (left === 0) {
          clearInterval(state.timer);
          go.disabled = false;
          sub.textContent = '이제 계속할 수 있어요';
        }
      };
      tick();
      state.timer = setInterval(tick, 250);
    });

    function resolve(action) {
      if (state.done) return;
      state.done = true;
      const waited = Date.now() - state.shownAt;
      if (action === 'continue' || action === 'giveup') {
        send({ type: action === 'continue' ? 'feed_continue' : 'feed_giveup', site, surface, id: state.id, waited });
      }
      removeOverlay();
      if (action === 'giveup') {
        goBack();
      } else {
        inFeed = true;
        applyCosmetics();
      }
    }
  }

  function removeOverlay() {
    if (!overlay) return;
    clearInterval(overlay.state.timer);
    clearInterval(overlay.state.pauser);
    overlay.state.done = true;
    overlay.host.remove();
    overlay = null;
    setFlag('data-af-lock', false);
  }

  function goBack() {
    const before = location.href;
    if (history.length > 1) history.back();
    // 뒤로 갈 곳이 없거나 그대로면 확장의 쉼 페이지로 간다.
    setTimeout(() => {
      if (location.href === before) location.replace(api.runtime.getURL('calm.html'));
    }, 600);
  }

  // ── 경로 감시 ───────────────────────────────────────────────────
  function onRoute() {
    if (location.href === lastHref) return;
    if (!ready) return;
    lastHref = location.href;
    if (!enabled) return;
    const { kind, surface } = Core.classify(site, location.pathname);
    if (kind === 'feed') {
      if (inFeed) { send({ type: 'pass_touch', site }); return; }
      if (!overlay) showOverlay(surface);
      return;
    }
    // 목적형 화면으로 나옴
    if (overlay) removeOverlay();
    if (inFeed) {
      inFeed = false;
      send({ type: 'feed_leave', site });
      applyCosmetics();
    }
  }

  window.addEventListener('popstate', onRoute);
  window.addEventListener('yt-navigate-finish', onRoute);
  setInterval(onRoute, 400);
  // pagehide는 새로고침에서도 온다. unload 표시를 붙여 보내면 백그라운드가
  // 통행증 무효화를 잠시 미루고, 새로고침으로 돌아오면 취소한다.
  // BFCache로 들어가는 경우(persisted)는 복원될 수 있어 이탈로 보내지 않는다.
  window.addEventListener('pagehide', (ev) => {
    if (inFeed && !ev.persisted) send({ type: 'feed_leave', site, unload: true });
  });
  window.addEventListener('pageshow', (ev) => {
    if (inFeed && ev.persisted) send({ type: 'pass_touch', site });
  });

  // ── 설정 ────────────────────────────────────────────────────────
  function loadSettings(stored) {
    settings = Object.assign({}, Core.DEFAULT_SETTINGS, stored || {});
    settings.sites = Object.assign({}, Core.DEFAULT_SETTINGS.sites, (stored && stored.sites) || {});
    const wasEnabled = enabled && ready;
    ready = true;
    enabled = settings.sites[site] !== false;
    if (!enabled) {
      removeOverlay();
      inFeed = false;
    } else if (!wasEnabled) {
      lastHref = '';
    }
    applyCosmetics();
    onRoute();
  }

  api.storage.local.get('settings').then((r) => loadSettings(r && r.settings), () => loadSettings(null));
  api.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes.settings) loadSettings(changes.settings.newValue);
  });
})();
