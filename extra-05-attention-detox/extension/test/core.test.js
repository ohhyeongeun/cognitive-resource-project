// SPDX-License-Identifier: Apache-2.0
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../core.js');

const MIN = 60 * 1000;
const at = (h, m = 0, day = 15) => new Date(2026, 11, day, h, m, 0, 0).getTime();

test('사이트 판별', () => {
  assert.equal(C.siteForHost('www.youtube.com'), 'youtube');
  assert.equal(C.siteForHost('M.YOUTUBE.COM'), 'youtube');
  assert.equal(C.siteForHost('twitter.com'), 'x');
  assert.equal(C.siteForHost('www.instagram.com'), 'instagram');
  assert.equal(C.siteForHost('evil-youtube.com'), null);
  assert.equal(C.siteForHost('www.youtube.com.evil.io'), null);
});

test('YouTube: 홈·Shorts·인기만 피드, 검색·구독·시청은 목적형', () => {
  const k = (p) => C.classify('youtube', p).kind;
  assert.equal(k('/'), 'feed');
  assert.equal(k('/?bp=abc'), 'feed');
  assert.equal(k('/shorts/AbC123'), 'feed');
  assert.equal(k('/feed/trending'), 'feed');
  assert.equal(k('/results'), 'intent');
  assert.equal(k('/feed/subscriptions'), 'intent');
  assert.equal(k('/watch'), 'intent');
  assert.equal(k('/@someone/videos'), 'intent');
  assert.equal(k('/playlist'), 'intent');
  assert.equal(C.classify('youtube', '/shorts/x').surface, 'shorts');
});

test('Instagram: 홈·릴스 탭·탐색은 피드, DM·검색·게시물은 목적형', () => {
  const k = (p) => C.classify('instagram', p).kind;
  assert.equal(k('/'), 'feed');
  assert.equal(k('/reels/'), 'feed');
  assert.equal(k('/reels/C0de/'), 'feed');
  assert.equal(k('/explore/'), 'feed');
  assert.equal(k('/explore/search/'), 'intent');
  assert.equal(k('/explore/tags/cats/'), 'intent');
  assert.equal(k('/direct/inbox/'), 'intent');
  assert.equal(k('/p/abc/'), 'intent');
  assert.equal(k('/reel/abc/'), 'intent');
  assert.equal(k('/someone/'), 'intent');
});

test('X: /home·탐색은 피드, 검색·메시지·개별 글은 목적형', () => {
  const k = (p) => C.classify('x', p).kind;
  assert.equal(k('/home'), 'feed');
  assert.equal(k('/explore'), 'feed');
  assert.equal(k('/explore/tabs/for-you'), 'feed');
  assert.equal(k('/search'), 'intent');
  assert.equal(k('/messages'), 'intent');
  assert.equal(k('/i/chat'), 'intent');
  assert.equal(k('/someone/status/1'), 'intent');
});

test('경로 정규화: 슬래시·대소문자·쿼리', () => {
  assert.equal(C.normPath('//Shorts//X/?a=1#b'), '/shorts/x');
  assert.equal(C.normPath(''), '/');
});

test('점진적 지연: 3초에서 시작해 2초씩 늘고 10초에서 멈춤', () => {
  const now = at(12);
  const ev = [];
  const seq = [];
  for (let i = 0; i < 6; i++) {
    seq.push(C.delayForAttempt(ev, now, {}));
    ev.push({ type: 'feed_attempt', t: now - (i + 1) * MIN });
  }
  assert.deepEqual(seq, [3, 5, 7, 9, 10, 10]);
});

test('점진적 지연: 한 시간이 지난 시도는 세지 않음', () => {
  const now = at(12);
  const ev = [{ type: 'feed_attempt', t: now - 61 * MIN }, { type: 'feed_attempt', t: now - 59 * MIN }];
  assert.equal(C.delayForAttempt(ev, now, {}), 5);
});

test('점진적 지연: 설정이 엉뚱해도 범위 안', () => {
  const now = at(12);
  assert.equal(C.delayForAttempt([], now, { minDelaySec: -5, maxDelaySec: 2 }), 1);
  assert.equal(C.delayForAttempt([], now, { minDelaySec: NaN }), 1);
});

test('이벤트 정리: 허용 필드만 남기고 URL 같은 값은 버림', () => {
  const e = C.sanitizeEvent({ t: 1, type: 'feed_attempt', site: 'youtube', surface: 'home', url: 'https://x', title: 'y', id: 'ab12', delay: 3.4 });
  assert.deepEqual(e, { t: 1, type: 'feed_attempt', site: 'youtube', surface: 'home', id: 'ab12', delay: 3 });
  assert.equal(C.sanitizeEvent({ t: 1, type: 'visit' }), null);
  assert.equal(C.sanitizeEvent({ type: 'hb' }), null);
  assert.deepEqual(C.sanitizeEvent({ t: 1, type: 'hb', site: 'evil', surface: '<b>' }), { t: 1, type: 'hb' });
});

test('보관: 35일 넘은 기록과 미래 기록 삭제, 시간순 정렬, 개수 제한', () => {
  const now = at(12);
  const ev = [
    { t: now - 36 * 24 * 60 * MIN, type: 'hb' },
    { t: now - 2 * MIN, type: 'hb' },
    { t: now - 5 * MIN, type: 'switch' },
    { t: now + 3 * 24 * 60 * MIN, type: 'hb' },
  ];
  const out = C.prune(ev, now);
  assert.deepEqual(out.map((e) => e.type), ['switch', 'hb']);
  const many = Array.from({ length: C.MAX_EVENTS + 10 }, (_, i) => ({ t: now - i, type: 'hb' }));
  assert.equal(C.prune(many, now).length, C.MAX_EVENTS);
});

test('몰입 구간: 피드 진입 시도와 6분 넘는 공백에서 끊김', () => {
  const ev = [
    { type: 'active', t: at(9, 0) },
    { type: 'hb', t: at(9, 5) },
    { type: 'switch', t: at(9, 8) },
    { type: 'hb', t: at(9, 13) },
    { type: 'feed_attempt', t: at(9, 15) },   // 9:00~9:15 (15분)
    { type: 'feed_giveup', t: at(9, 15) },
    { type: 'hb', t: at(9, 20) },
    { type: 'hb', t: at(9, 25) },             // 9:15~9:25 (10분)
    { type: 'hb', t: at(9, 45) },             // 공백 20분 → 새 구간 시작
    { type: 'hb', t: at(9, 50) },             // 9:45~9:50 (5분)
  ];
  const segs = C.focusSegments(ev, at(10));
  assert.deepEqual(segs.map((s) => (s.end - s.start) / MIN), [15, 10, 5]);
});

test('몰입 구간: 계속 보기 뒤 피드 시청 시간은 빠지고 피드를 나오면 다시 셈', () => {
  const ev = [
    { type: 'active', t: at(9, 0) },
    { type: 'hb', t: at(9, 5) },
    { type: 'feed_attempt', t: at(9, 10) },
    { type: 'feed_continue', t: at(9, 10) },
    { type: 'hb', t: at(9, 15) },
    { type: 'hb', t: at(9, 20) },
    { type: 'feed_leave', t: at(9, 22) },
    { type: 'hb', t: at(9, 27) },
    { type: 'idle', t: at(9, 30) },
  ];
  const segs = C.focusSegments(ev, at(10));
  assert.deepEqual(segs.map((s) => [new Date(s.start).getMinutes(), new Date(s.end).getMinutes()]), [[0, 10], [22, 30]]);
});

test('몰입 구간: 유휴·브라우저 이탈 뒤 공백이 길면 마지막 활동에서 끝냄', () => {
  const ev = [
    { type: 'active', t: at(9, 0) },
    { type: 'hb', t: at(9, 5) },
    { type: 'blur', t: at(9, 40) },
  ];
  const segs = C.focusSegments(ev, at(10));
  assert.deepEqual(segs.map((s) => (s.end - s.start) / MIN), [5]);
});

test('자정에 걸친 구간은 날짜별로 나뉨', () => {
  const start = at(23, 50, 14);
  const segs = [{ start, end: start + 20 * MIN }];
  const parts = C.splitByDay(segs);
  assert.deepEqual(parts.map((p) => [p.day, (p.end - p.start) / MIN]), [['2026-12-14', 10], ['2026-12-15', 10]]);
});

test('주간 리포트: 방어율·최장 블록·전환/시간', () => {
  const now = at(18, 0, 15);
  const ev = [
    { type: 'active', t: at(9, 0) },
    { type: 'hb', t: at(9, 5) },
    { type: 'switch', t: at(9, 10) },
    { type: 'hb', t: at(9, 15) },
    { type: 'switch', t: at(9, 20) },
    { type: 'hb', t: at(9, 25) },
    { type: 'hb', t: at(9, 30) },
    { type: 'feed_attempt', site: 'youtube', t: at(9, 30) },
    { type: 'feed_giveup', site: 'youtube', t: at(9, 30) },
    { type: 'hb', t: at(9, 35) },
    { type: 'feed_attempt', site: 'x', t: at(9, 40) },
    { type: 'feed_continue', site: 'x', t: at(9, 40) },
    { type: 'feed_attempt', site: 'youtube', t: at(11, 0) },   // 응답 없음(탭 닫음) → 방어로 셈
    // 지난 주 기록(범위 밖)
    { type: 'feed_attempt', site: 'youtube', t: at(9, 0, 5) },
  ];
  const r = C.weeklyReport(ev, now, 7);
  assert.equal(r.days.length, 7);
  assert.equal(r.days[6].day, '2026-12-15');
  const today = r.days[6];
  assert.equal(today.attempts, 3);
  assert.equal(today.continued, 1);
  assert.equal(today.gaveUp, 1);
  assert.equal(today.defended, 2);
  assert.equal(Math.round(today.defenseRate * 100), 67);
  assert.equal(today.longestFocusMin, 30);
  assert.equal(today.activeMin, 30 + 10); // 9:30 닫기 뒤 9:40 다음 시도까지 10분
  assert.equal(today.switches, 2);
  assert.equal(today.switchesPerHour.toFixed(2), (2 / (40 / 60)).toFixed(2));
  assert.deepEqual(r.total.bySite, { youtube: 2, x: 1 });
  assert.equal(r.total.medianLongestFocusMin, 30);
  assert.equal(r.days[0].attempts, 0);
  assert.equal(r.days[0].defenseRate, null);
});

test('주간 리포트: 기록이 없으면 빈 값', () => {
  const r = C.weeklyReport([], at(12), 7);
  assert.equal(r.total.attempts, 0);
  assert.equal(r.total.defenseRate, null);
  assert.equal(r.total.medianLongestFocusMin, null);
  assert.equal(r.total.switchesPerHour, null);
});

test('HTML 리포트: 외부 자원 없음, CSP 포함, 이스케이프', () => {
  const r = C.weeklyReport([{ type: 'feed_attempt', site: 'youtube', t: at(9) }], at(12), 7);
  r.total.bySite['<script>'] = 1;
  const html = C.reportHtml(r, at(12));
  assert.match(html, /Content-Security-Policy/);
  assert.match(html, /default-src 'none'/);
  assert.doesNotMatch(html, /<script/i);
  assert.match(html, /&lt;script&gt;/);
  assert.doesNotMatch(html, /\b(src|href)=["']?https?:/i);
  assert.match(html, /마찰 방어율/);
});

test('DST 가을 되돌림 날(25시간) 구간 분할이 끝나고 날짜가 맞음', () => {
  // 자정+24h 방식은 이 날 같은 날짜로 돌아와 무한 루프가 된다. 자식 프로세스에
  // 시간대를 고정하고 timeout을 걸어, 회귀하면 멈추지 않고 실패하게 한다.
  const { execFileSync } = require('node:child_process');
  const script = `
    const C = require(${JSON.stringify(require('node:path').join(__dirname, '..', 'core.js'))});
    const start = new Date(2026, 10, 1, 0, 30).getTime(); // America/New_York 되돌림 날
    const end = new Date(2026, 10, 2, 0, 30).getTime();
    const parts = C.splitByDay([{ start, end }]);
    console.log(JSON.stringify(parts.map((p) => [p.day, (p.end - p.start) / 60000])));
    const r = C.weeklyReport([], new Date(2026, 10, 2, 12).getTime(), 3);
    console.log(JSON.stringify(r.days.map((d) => d.day)));
    const spring = C.splitByDay([{ start: new Date(2026, 2, 8, 0, 30).getTime(), end: new Date(2026, 2, 9, 0, 30).getTime() }]);
    console.log(JSON.stringify(spring.map((p) => [p.day, (p.end - p.start) / 60000])));
  `;
  const out = execFileSync(process.execPath, ['-e', script], {
    env: Object.assign({}, process.env, { TZ: 'America/New_York' }),
    timeout: 5000, encoding: 'utf8',
  }).trim().split('\n').map((l) => JSON.parse(l));
  assert.deepEqual(out[0], [['2026-11-01', 1470], ['2026-11-02', 30]]);
  assert.deepEqual(out[1], ['2026-10-31', '2026-11-01', '2026-11-02']);
  assert.deepEqual(out[2], [['2026-03-08', 1350], ['2026-03-09', 30]]); // 봄 앞당김(23시간)
});

test('몰입 구간: 피드에서 유휴·포커스 이탈 뒤 같은 페이지로 복귀해도 피드 시간으로 봄', () => {
  const base = [
    { type: 'active', t: at(9, 0) },
    { type: 'hb', t: at(9, 5) },
    { type: 'feed_attempt', t: at(9, 10), id: 'a1' },
    { type: 'feed_continue', t: at(9, 10), id: 'a1' },
    { type: 'hb', t: at(9, 15) },
  ];
  const tail = [
    { type: 'hb', t: at(9, 45) },
    { type: 'hb', t: at(9, 50) },
    { type: 'feed_leave', t: at(9, 52) },
    { type: 'hb', t: at(9, 57) },
    { type: 'idle', t: at(10, 0) },
  ];
  const mins = (ev) => C.focusSegments(ev, at(11)).map((s) => [s.start, s.end].map((t) => new Date(t).toTimeString().slice(0, 5)));
  // 유휴 뒤 복귀(active): 9:40~9:52 피드 시간은 세지 않는다
  assert.deepEqual(mins([...base, { type: 'idle', t: at(9, 17) }, { type: 'active', t: at(9, 40) }, ...tail]),  [['09:00', '09:10'], ['09:52', '10:00']]);
  // 포커스 이탈(blur) 뒤 같은 창으로 복귀(switch): 마찬가지
  assert.deepEqual(mins([...base, { type: 'blur', t: at(9, 17) }, { type: 'switch', t: at(9, 40) }, ...tail]),  [['09:00', '09:10'], ['09:52', '10:00']]);
  // 복귀한 뒤 다른 탭으로 전환하면 그때부터는 몰입으로 센다
  const switched = [...base, { type: 'idle', t: at(9, 17) }, { type: 'active', t: at(9, 40) },
    { type: 'switch', t: at(9, 42) }, { type: 'hb', t: at(9, 47) }, { type: 'idle', t: at(9, 50) }];
  assert.deepEqual(mins(switched), [['09:00', '09:10'], ['09:42', '09:50']]);
});

test('주간 리포트: 자정을 넘긴 결과는 시도한 날짜에 귀속', () => {
  const attempt = new Date(2026, 11, 14, 23, 59, 59).getTime();
  const now = at(12, 0, 15);
  const ev = [
    { type: 'feed_attempt', site: 'youtube', t: attempt, id: 'a1' },
    { type: 'feed_continue', site: 'youtube', t: attempt + 3000, id: 'a1' },
    { type: 'feed_attempt', site: 'x', t: attempt, id: 'b1' },
    { type: 'feed_giveup', site: 'x', t: attempt + 3000, id: 'b1' },
    // 같은 시도에 대한 중복 결과는 한 번만 센다
    { type: 'feed_continue', site: 'youtube', t: attempt + 4000, id: 'a1' },
  ];
  const r = C.weeklyReport(ev, now, 7);
  const prev = r.days[5];
  assert.equal(prev.day, '2026-12-14');
  assert.deepEqual([prev.attempts, prev.continued, prev.gaveUp, prev.defended, prev.defenseRate], [2, 1, 1, 1, 0.5]);
  assert.deepEqual([r.days[6].attempts, r.days[6].continued, r.days[6].gaveUp], [0, 0, 0]);
  assert.equal(r.total.defenseRate, 0.5);
  // 오늘만 보면 어제 시도의 결과는 오늘에 섞이지 않는다
  const today = C.weeklyReport(ev, now, 1).days[0];
  assert.deepEqual([today.attempts, today.continued, today.defenseRate], [0, 0, null]);
  // id가 없거나 맞는 시도가 없는 결과는 자기 날짜에 센다(기존 기록 호환)
  const orphan = C.weeklyReport([{ type: 'feed_giveup', t: at(9, 0, 15) }], now, 7);
  assert.equal(orphan.days[6].gaveUp, 1);
});

test('중앙값', () => {
  assert.equal(C.median([]), null);
  assert.equal(C.median([5, 1, 3]), 3);
  assert.equal(C.median([4, 1, 3, 2]), 2.5);
});
