/*
 * 주의 마찰(Attention Friction) — 순수 로직 모듈
 * 브라우저 API를 쓰지 않으므로 Node 테스트에서 그대로 불러온다.
 * 콘텐츠 스크립트·백그라운드·리포트 페이지가 같은 파일을 공유한다.
 * SPDX-License-Identifier: Apache-2.0
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.DetoxCore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const MINUTE = 60 * 1000;
  const HOUR = 60 * MINUTE;
  const DAY = 24 * HOUR;

  const DEFAULT_SETTINGS = Object.freeze({
    sites: Object.freeze({ youtube: true, instagram: true, x: true }),
    minDelaySec: 3,
    maxDelaySec: 10,
    stepSec: 2,
    escalationWindowMin: 60,
    grayscaleAfterContinue: true,
    hideShortsShelves: true,
    hideWatchSidebar: true,
  });

  // 기록 보관 기간과 최대 개수. 넘치면 오래된 것부터 지운다.
  const RETENTION_DAYS = 35;
  const MAX_EVENTS = 20000;

  // 활동 이벤트 사이 간격이 이보다 길면 집중 블록이 끊긴 것으로 본다.
  // 백그라운드는 브라우저가 활성일 때 5분마다 hb 이벤트를 남긴다.
  const MAX_GAP_MS = 6 * MINUTE;

  // ── 사이트·표면 분류 ────────────────────────────────────────────
  // 'feed'      : 알고리즘 추천 피드. 진입 시 마찰 화면을 띄운다.
  // 'intent'    : 검색·구독·DM·개별 게시물 등 목적형 이용. 건드리지 않는다.

  const HOSTS = {
    'www.youtube.com': 'youtube',
    'youtube.com': 'youtube',
    'm.youtube.com': 'youtube',
    'www.instagram.com': 'instagram',
    'instagram.com': 'instagram',
    'x.com': 'x',
    'twitter.com': 'x',
    'mobile.twitter.com': 'x',
    'mobile.x.com': 'x',
  };

  const SITE_LABELS = { youtube: 'YouTube', instagram: 'Instagram', x: 'X' };

  function siteForHost(host) {
    return HOSTS[String(host || '').toLowerCase()] || null;
  }

  function normPath(path) {
    let p = String(path || '/').split(/[?#]/)[0];
    if (!p.startsWith('/')) p = '/' + p;
    p = p.replace(/\/{2,}/g, '/');
    if (p.length > 1 && p.endsWith('/')) p = p.slice(0, -1);
    return p.toLowerCase();
  }

  /** 경로를 보고 {kind, surface}를 돌려준다. surface는 저장용 짧은 라벨이다(URL은 저장하지 않는다). */
  function classify(site, path) {
    const p = normPath(path);
    const seg = p.split('/').filter(Boolean);
    const feed = (surface) => ({ kind: 'feed', surface });
    const intent = (surface) => ({ kind: 'intent', surface });

    if (site === 'youtube') {
      if (p === '/') return feed('home');
      if (seg[0] === 'shorts') return feed('shorts');
      if (p === '/feed/trending' || p === '/feed/explore') return feed('explore');
      if (p === '/results') return intent('search');
      if (p === '/feed/subscriptions') return intent('subscriptions');
      if (p === '/watch') return intent('watch');
      return intent('other');
    }
    if (site === 'instagram') {
      if (p === '/') return feed('home');
      if (seg[0] === 'reels') return feed('reels');
      if (seg[0] === 'explore') {
        if (seg[1] === 'search' || seg[1] === 'tags' || seg[1] === 'locations') return intent('search');
        return feed('explore');
      }
      if (seg[0] === 'direct') return intent('dm');
      return intent('other');
    }
    if (site === 'x') {
      if (p === '/home') return feed('home');
      if (seg[0] === 'explore') return feed('explore');
      if (p === '/i/trending' || (seg[0] === 'i' && seg[1] === 'trending')) return feed('explore');
      if (seg[0] === 'search') return intent('search');
      if (seg[0] === 'messages' || (seg[0] === 'i' && seg[1] === 'chat')) return intent('dm');
      return intent('other');
    }
    return intent('other');
  }

  // ── 점진적 지연 ──────────────────────────────────────────────────
  /**
   * 최근 escalationWindowMin 분 안의 피드 진입 시도 수로 이번 대기 시간을 정한다.
   * 첫 시도는 minDelaySec, 이후 시도마다 stepSec씩 늘고 maxDelaySec에서 멈춘다.
   */
  function delayForAttempt(events, now, settings) {
    const s = Object.assign({}, DEFAULT_SETTINGS, settings || {});
    const min = clamp(Math.round(s.minDelaySec), 1, 60);
    const max = clamp(Math.round(s.maxDelaySec), min, 120);
    const step = clamp(Math.round(s.stepSec), 0, 60);
    const since = now - s.escalationWindowMin * MINUTE;
    let prior = 0;
    for (const e of events || []) {
      if (e && e.type === 'feed_attempt' && e.t >= since && e.t <= now) prior++;
    }
    return clamp(min + step * prior, min, max);
  }

  function clamp(v, lo, hi) {
    if (!Number.isFinite(v)) return lo;
    return Math.min(hi, Math.max(lo, v));
  }

  // ── 이벤트 정리 ──────────────────────────────────────────────────
  const EVENT_TYPES = new Set([
    'feed_attempt', 'feed_giveup', 'feed_continue', 'feed_leave',
    'switch', 'hb', 'idle', 'active', 'blur',
  ]);
  const ALLOWED_KEYS = ['t', 'type', 'site', 'surface', 'id', 'delay', 'waited'];

  /** 저장 전에 허용된 필드만 남긴다. URL·제목 같은 값이 섞여 들어와도 버린다. */
  function sanitizeEvent(e) {
    if (!e || !EVENT_TYPES.has(e.type) || !Number.isFinite(e.t)) return null;
    const out = {};
    for (const k of ALLOWED_KEYS) {
      if (e[k] === undefined) continue;
      if (k === 'site') { if (SITE_LABELS[e.site]) out.site = e.site; continue; }
      if (k === 'surface') { if (/^[a-z]{1,16}$/.test(e.surface)) out.surface = e.surface; continue; }
      if (k === 'id') { if (/^[a-z0-9]{1,24}$/i.test(e.id)) out.id = e.id; continue; }
      if (k === 'delay' || k === 'waited') { if (Number.isFinite(e[k])) out[k] = Math.round(e[k]); continue; }
      out[k] = e[k];
    }
    return out;
  }

  function prune(events, now) {
    const cutoff = now - RETENTION_DAYS * DAY;
    const kept = (events || []).filter((e) => e && e.t >= cutoff && e.t <= now + DAY);
    kept.sort((a, b) => a.t - b.t);
    return kept.length > MAX_EVENTS ? kept.slice(kept.length - MAX_EVENTS) : kept;
  }

  // ── 지표 계산 ────────────────────────────────────────────────────
  const BREAK_TYPES = new Set(['feed_attempt', 'idle', 'blur']);
  // 피드를 계속 보는 동안의 활동은 몰입 블록으로 세지 않는다.
  // 피드 점유는 아래 이벤트에서만 끝난다. 유휴·잠금·포커스 이탈(idle/blur)과
  // 그 뒤의 복귀(active, 중단 직후 첫 switch)는 중단일 뿐 이탈이 아니므로,
  // 같은 피드 페이지로 돌아온 뒤의 활동도 여전히 피드 시간으로 본다.
  const FEED_EXIT_TYPES = new Set(['feed_leave', 'feed_giveup', 'switch']);

  /**
   * 몰입 구간(segment) 목록을 만든다.
   * 구간은 활동 이벤트가 MAX_GAP_MS 이하 간격으로 이어지는 동안 계속되고,
   * 피드 진입 시도(방어에 성공했어도)·유휴/잠금·브라우저 이탈에서 끊긴다.
   * '계속 보기' 뒤 피드를 보는 시간은 어떤 구간에도 넣지 않는다.
   */
  function focusSegments(events, now) {
    const sorted = (events || []).slice().sort((a, b) => a.t - b.t);
    const segs = [];
    let start = null;
    let last = null;
    let inFeed = false;
    let interrupted = false; // idle/blur로 끊긴 상태. 복귀 신호 하나는 이탈로 세지 않는다.
    const close = (end) => {
      if (start !== null && end > start) segs.push({ start, end });
      start = null;
      last = null;
    };
    for (const e of sorted) {
      if (e.t > now) break;
      if (BREAK_TYPES.has(e.type)) {
        if (start !== null) close(e.t - last > MAX_GAP_MS ? last : e.t);
        // 피드 점유는 중단과 별개로 유지한다(같은 페이지로 복귀할 수 있다).
        interrupted = e.type !== 'feed_attempt';
        continue;
      }
      if (e.type === 'feed_continue') { inFeed = true; interrupted = false; continue; }
      if (inFeed) {
        if (e.type === 'active') { interrupted = false; continue; }
        if (e.type === 'switch' && interrupted) { interrupted = false; continue; }
        if (!FEED_EXIT_TYPES.has(e.type)) continue;
        inFeed = false;
      }
      interrupted = false;
      if (start === null) { start = e.t; last = e.t; continue; }
      if (e.t - last > MAX_GAP_MS) { close(last); start = e.t; last = e.t; continue; }
      last = e.t;
    }
    if (start !== null) close(last);
    return segs;
  }

  function startOfLocalDay(t) {
    const d = new Date(t);
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  }

  // 달력 날짜 기준 덧셈. 24시간을 더하면 DST 전환일에 같은 날짜로 돌아올 수 있다
  // (가을 되돌림 날은 25시간이라 자정+24h가 같은 날 23시다).
  function addLocalDays(t, n) {
    const d = new Date(t);
    return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n).getTime();
  }

  function dayKey(t) {
    const d = new Date(t);
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${m}-${day}`;
  }

  /** 구간을 자정 기준으로 잘라 날짜별로 나눈다. */
  function splitByDay(segs) {
    const out = [];
    for (const s of segs) {
      let a = s.start;
      while (a < s.end) {
        const dayEnd = addLocalDays(a, 1); // 다음 날 자정(DST 전환일에도 전진한다)
        const b = Math.min(s.end, dayEnd);
        if (b <= a) break; // 자정이 없는 시간대 등 비정상 입력에서 무한 루프 방지
        out.push({ day: dayKey(a), start: a, end: b });
        a = b;
      }
    }
    return out;
  }

  function median(xs) {
    if (!xs.length) return null;
    const s = xs.slice().sort((a, b) => a - b);
    const m = Math.floor(s.length / 2);
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  }

  /**
   * 최근 days일(오늘 포함)의 날짜별 지표와 합계를 계산한다.
   * - attempts: 피드 진입 시도
   * - continued: 대기 후 '계속 보기'
   * - gaveUp: '닫고 돌아가기'
   * - defended: attempts − continued (닫기 + 창을 닫거나 다른 곳으로 간 경우)
   * - defenseRate: defended / attempts
   * - longestFocusMin: 피드 진입 없이 이어진 가장 긴 활동 구간(분)
   * - switchesPerHour: 탭·창 전환 수 / 활동 시간
   */
  function weeklyReport(events, now, days) {
    const n = days || 7;
    const from = addLocalDays(now, -(n - 1));
    const inRange = (events || []).filter((e) => e && e.t >= from && e.t <= now);

    const keys = [];
    for (let i = 0; i < n; i++) keys.push(dayKey(addLocalDays(from, i)));
    const rows = new Map(keys.map((k) => [k, {
      day: k, attempts: 0, continued: 0, gaveUp: 0, defended: 0, defenseRate: null,
      longestFocusMin: 0, activeMin: 0, switches: 0, switchesPerHour: null, bySite: {},
    }]));

    // 결과(계속 보기·포기)는 id로 원래 시도와 맞춰 시도한 날짜에 귀속한다.
    // 23:59:59에 시도해 자정 뒤에 계속 보기를 눌러도 같은 날의 결과다.
    // 범위 밖 시도에 대한 결과나 범위 안 시도에 대한 늦은 결과도 이 규칙을 따른다.
    const all = (events || []).filter((e) => e && Number.isFinite(e.t) && e.t <= now);
    const attemptById = new Map();
    for (const e of all) {
      if (e.type === 'feed_attempt' && e.id && !attemptById.has(e.id)) attemptById.set(e.id, e);
    }
    const settled = new Set(); // 시도 하나에 결과 하나만 센다
    for (const e of all.slice().sort((a, b) => a.t - b.t)) {
      if (e.type === 'feed_continue' || e.type === 'feed_giveup') {
        const attempt = e.id ? attemptById.get(e.id) : null;
        if (attempt) {
          if (settled.has(e.id)) continue;
          settled.add(e.id);
        }
        const row = rows.get(dayKey(attempt ? attempt.t : e.t));
        if (!row) continue;
        if (e.type === 'feed_continue') row.continued++;
        else row.gaveUp++;
        continue;
      }
      const row = rows.get(dayKey(e.t));
      if (!row) continue;
      if (e.type === 'feed_attempt') {
        row.attempts++;
        if (e.site) row.bySite[e.site] = (row.bySite[e.site] || 0) + 1;
      } else if (e.type === 'switch') row.switches++;
    }

    for (const piece of splitByDay(focusSegments(inRange, now))) {
      const row = rows.get(piece.day);
      if (!row) continue;
      const mins = (piece.end - piece.start) / MINUTE;
      row.activeMin += mins;
      row.longestFocusMin = Math.max(row.longestFocusMin, mins);
    }

    const total = { attempts: 0, continued: 0, gaveUp: 0, defended: 0, switches: 0, activeMin: 0, bySite: {} };
    for (const row of rows.values()) {
      row.continued = Math.min(row.continued, row.attempts);
      row.defended = row.attempts - row.continued;
      row.defenseRate = row.attempts ? row.defended / row.attempts : null;
      row.switchesPerHour = row.activeMin >= 1 ? row.switches / (row.activeMin / 60) : null;
      row.longestFocusMin = Math.round(row.longestFocusMin);
      row.activeMin = Math.round(row.activeMin);
      for (const k of ['attempts', 'continued', 'gaveUp', 'defended', 'switches', 'activeMin']) total[k] += row[k];
      for (const [s, c] of Object.entries(row.bySite)) total.bySite[s] = (total.bySite[s] || 0) + c;
    }
    const daysWithActivity = [...rows.values()].filter((r) => r.activeMin > 0);
    total.defenseRate = total.attempts ? total.defended / total.attempts : null;
    total.switchesPerHour = total.activeMin >= 1 ? total.switches / (total.activeMin / 60) : null;
    total.medianLongestFocusMin = median(daysWithActivity.map((r) => r.longestFocusMin));
    total.longestFocusMin = Math.max(0, ...[...rows.values()].map((r) => r.longestFocusMin));

    return { from, to: now, days: [...rows.values()], total };
  }

  // ── 독립 HTML 리포트 ─────────────────────────────────────────────
  function esc(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function pct(x) { return x === null || x === undefined ? '–' : Math.round(x * 100) + '%'; }
  function num(x, d) { return x === null || x === undefined ? '–' : (d ? x.toFixed(d) : String(Math.round(x))); }

  /** 외부 자원 없이 열리는 한 장짜리 HTML 문자열. 저장하거나 그대로 보여 준다. */
  function reportHtml(report, generatedAt) {
    const t = report.total;
    const rows = report.days.map((r) => `<tr><td>${esc(r.day)}</td><td>${r.attempts}</td><td>${r.defended}</td>` +
      `<td>${pct(r.defenseRate)}</td><td>${r.longestFocusMin}</td><td>${num(r.switchesPerHour, 1)}</td><td>${r.activeMin}</td></tr>`).join('');
    const sites = Object.entries(t.bySite).map(([s, c]) => `${esc(SITE_LABELS[s] || s)} ${c}회`).join(' · ') || '없음';
    return `<!doctype html><html lang="ko"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>주간 집중 감사 리포트</title>
<style>body{font:15px/1.6 system-ui,sans-serif;max-width:760px;margin:2rem auto;padding:0 1rem;color:#1d1d1f}
h1{font-size:1.4rem}.kpi{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:.75rem;margin:1rem 0}
.kpi div{border:1px solid #ddd;border-radius:10px;padding:.75rem}.kpi b{display:block;font-size:1.6rem}
table{border-collapse:collapse;width:100%}th,td{border-bottom:1px solid #eee;padding:.35rem;text-align:right}
th:first-child,td:first-child{text-align:left}small{color:#666}</style></head><body>
<h1>주간 집중 감사 리포트</h1>
<p><small>${esc(dayKey(report.from))} ~ ${esc(dayKey(report.to))} · 생성 ${esc(new Date(generatedAt).toLocaleString('ko-KR'))} · 이 브라우저 프로필에 저장된 기록만 사용</small></p>
<div class="kpi">
<div><b>${pct(t.defenseRate)}</b>마찰 방어율<br><small>피드 진입 시도 ${t.attempts}회 중 계속 보지 않은 ${t.defended}회</small></div>
<div><b>${num(t.medianLongestFocusMin)}분</b>최장 몰입 블록 (일별 중앙값)<br><small>주간 최장 ${t.longestFocusMin}분</small></div>
<div><b>${num(t.switchesPerHour, 1)}</b>시간당 탭·창 전환<br><small>활동 ${t.activeMin}분 기준</small></div>
</div>
<p>사이트별 피드 진입 시도: ${sites}</p>
<table><thead><tr><th>날짜</th><th>시도</th><th>방어</th><th>방어율</th><th>최장 블록(분)</th><th>전환/시간</th><th>활동(분)</th></tr></thead>
<tbody>${rows}</tbody></table>
<p><small>측정 범위: 브라우저 안의 활동만 봅니다. 몰입 블록은 브라우저가 포커스를 가진 채 활동이 이어지고 피드 진입 시도가 없던 구간이며, 실제 집중 상태를 뜻하지 않습니다. 탭·창 전환은 횟수만 세고 어느 페이지였는지는 저장하지 않습니다.</small></p>
</body></html>`;
  }

  function newId(rand) {
    const r = rand || Math.random;
    return Math.floor(r() * 2 ** 32).toString(36) + Date.now().toString(36);
  }

  return {
    DEFAULT_SETTINGS, RETENTION_DAYS, MAX_EVENTS, MAX_GAP_MS, SITE_LABELS,
    siteForHost, normPath, classify, delayForAttempt, sanitizeEvent, prune,
    focusSegments, splitByDay, weeklyReport, reportHtml, dayKey, median, newId, esc,
  };
});
