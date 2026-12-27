// 레벨 생성: node tools/gen.js → levels.json, report.json
// 1~5는 손으로 만든 튜토리얼, 6~100은 생성 + 너비 우선 풀이로 최소 이동 확정 + 자동 플레이어 승률로 난이도 맞춤
const fs = require('fs'), path = require('path');
const G = require('../core.js');
const out = f => path.join(__dirname, '..', f);

const hand = [
  { lanes: [['F1'], ['F1'], []], orders: [{ it: 'F2', n: 1 }], slack: 4, peek: 6, tut: 'first', title: '첫 소포' },
  { lanes: [['F1', 'F1'], ['F1', 'F1'], ['F1', 'F1']], bench: ['.', '.', '.', '.', '!1'], orders: [{ it: 'F2', n: 1 }, { it: 'F3', n: 1 }], slack: 4, peek: 6, tut: 'lock', title: '잠긴 서랍' },
  { lanes: [['F1', 'T1', 'F1'], ['T1', 'F1'], ['F1', 'T1']], orders: [{ it: 'F3', n: 1 }, { it: 'T2', n: 1 }], slack: 4, peek: 6, tut: 'two', title: '두 주민의 부탁' },
  { lanes: [['T1', 'F1', 'T1'], ['F1', 'T1', 'F1'], ['T1', 'F1', 'T1']], orders: [{ it: 'T3', n: 1 }, { it: 'F2', n: 1 }], slack: 4, peek: 6, tut: 'junk', title: '남는 소포' },
  { lanes: [['F1', 'T1', 'F1', 'F1'], ['F1', 'F1', 'T1'], ['F2', 'F1', 'T1']], orders: [{ it: 'F4', n: 1 }], slack: 4, peek: 6, tut: 'tier', title: '첫 꽃' },
];

function params(n) {
  const chains = n <= 10 ? ['F', 'T'] : n <= 30 ? ['F', 'T', 'K'] : ['F', 'T', 'K', 'L'];
  const ch = Math.floor((n - 1) / 10); // 0..9
  const challenge = n % 10 === 0, breather = n % 10 === 1 && n > 10;
  return {
    chains,
    orders: n <= 8 ? [1, 2] : n <= 30 ? [2, 2] : [2, 3],
    maxTier: n <= 10 ? 3 : n <= 40 ? 4 : 4,
    allowF5: n >= 55,
    units: [Math.min(4 + ch, 9), Math.min(6 + ch * 1.4, 16)],
    junk: Math.min(0.15 + ch * 0.07, 0.75),
    pieces: n >= 15 ? 0.25 : 0,
    weeds: n >= 6 && n <= 10 ? 1 + (n >= 9) : n > 10 && (n % 3 === 0 || n >= 61 && n % 2 === 0) ? 1 + (n >= 41) : 0,
    locks: n >= 11 && n % 3 !== 0 ? 1 + (n >= 45 && n % 2 === 0) : 0,
    pre: n >= 31 && n % 4 === 1 ? 1 + (n >= 70) : 0,
    slack: n <= 10 ? 5 : breather ? 5 : challenge ? 1 : n <= 30 ? 3 : n <= 60 ? 3 : 2,
    target: n <= 10 ? [0.9, 1] : challenge ? [0.1, 0.55] : breather ? [0.8, 1] : n <= 30 ? [0.55, 0.95] : n <= 60 ? [0.35, 0.85] : [0.2, 0.75],
    peek: n <= 10 ? 6 : 3,
  };
}

function candidate(n, r) {
  const p = params(n);
  const pick = a => a[Math.floor(r() * a.length)];
  const k = p.orders[0] + Math.floor(r() * (p.orders[1] - p.orders[0] + 1));
  const orders = []; let units = 0;
  const umin = p.units[0], umax = Math.floor(p.units[1]);
  for (let i = 0; i < k; i++) {
    let c = pick(p.chains), mt = Math.min(G.CHAINS[c].max, c === 'F' && p.allowF5 ? 5 : p.maxTier);
    let t = 2 + Math.floor(r() * (mt - 1));
    while (units + (1 << (t - 1)) > umax && t > 2) t--;
    const it = c + t;
    if (orders.some(o => o.it[0] === c)) { // 같은 사슬 주문은 한 칸에 몰아 혼동 줄임
      const o = orders.find(o => o.it === it); if (o) { o.n++; units += 1 << (t - 1); } continue;
    }
    orders.push({ it, n: 1 }); units += 1 << (t - 1);
  }
  if (units < umin) { const o = orders[0]; o.n++; units += G.units(o.it); }
  // 필요한 재료: 1단계로 쪼개되 일부는 큰 조각(2단계)으로
  const items = [];
  for (const o of orders) for (let j = 0; j < o.n; j++) {
    let u = G.units(o.it), c = o.it[0];
    while (u > 0) { if (u >= 2 && r() < p.pieces) { items.push(c + 2); u -= 2; } else { items.push(c + 1); u--; } }
  }
  // 섞인 소포(주문과 상관없거나 남는 것)
  const nj = Math.round(items.length * p.junk * (0.7 + r() * 0.6));
  for (let j = 0; j < nj; j++) { const c = pick(p.chains); items.push(c + (r() < 0.75 ? 1 : 2)); }
  // 섞어서 레인 3개에 나누기
  for (let i = items.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [items[i], items[j]] = [items[j], items[i]]; }
  const lanes = [[], [], []];
  for (const it of items) { const w = lanes.map(l => 1 / (1 + l.length)); let x = r() * w.reduce((a, b) => a + b), li = 0; while ((x -= w[li]) > 0) li++; lanes[li].push(it); }
  const bench = Array(5).fill('.');
  const free = () => { const f = bench.map((c, i) => c === '.' ? i : -1).filter(i => i >= 0); return f[Math.floor(r() * f.length)]; };
  let nl = p.locks, nw = p.weeds; while (nl + nw + p.pre > 3) { if (nw > 1) nw--; else nl--; }
  for (let i = 0; i < nl; i++) bench[free()] = '!' + (1 + Math.floor(r() * Math.min(3, items.length / 4)));
  for (let i = 0; i < nw; i++) bench[free()] = '*';
  for (let i = 0; i < p.pre; i++) { const c = pick(p.chains.filter(c => !orders.some(o => o.it[0] === c)).concat(p.chains[0])); bench[free()] = c + (1 + Math.floor(r() * 2)); }
  return { lanes, bench, orders, p };
}

function finalize(n, lv, sol, slack, extra) {
  const opt = sol.moves, limit = opt + slack;
  return Object.assign({ n, lanes: lv.lanes, bench: lv.bench || ['.', '.', '.', '.', '.'], orders: lv.orders, moves: limit, opt,
    stars: [opt + Math.floor(slack / 3), opt + Math.floor(slack * 2 / 3)], peek: lv.peek || 3 }, extra || {});
}

const levels = [], report = [];
const t0 = Date.now();
hand.forEach((h, i) => {
  const sol = G.solve(h);
  if (!sol.ok) throw new Error('hand level ' + (i + 1) + ' unsolvable');
  const lv = finalize(i + 1, h, sol, h.slack, { tut: h.tut, title: h.title, peek: h.peek, path: sol.path });
  levels.push(lv);
  report.push({ n: i + 1, opt: sol.moves, limit: lv.moves, greedy: G.winRate(lv, 'greedy', 100), rand: G.winRate(lv, 'rand', 100), smart: G.winRate(lv, 'smart', 40, 5) });
});
const titles = ['씨앗 배달', '물뿌리개 부탁', '편지 꾸러미', '아침 소포', '이웃의 정원', '비 온 뒤', '바람 부는 날', '저녁 우편', '꽃시장 준비', '도토리 축제'];
for (let n = 6; n <= 100; n++) {
  const p = params(n), r = G.rng(n * 1009 + 17);
  let best = null, bd = Infinity;
  for (let tries = 0; tries < 120; tries++) {
    const c = candidate(n, r);
    const sol = G.solve({ lanes: c.lanes, bench: c.bench, orders: c.orders, moves: 999 }, { cap: 400000 });
    if (!sol.ok) continue;
    if (sol.moves < 4 + Math.min(n / 6, 10)) continue; // 너무 짧은 판은 버림
    const lv = finalize(n, { lanes: c.lanes, bench: c.bench, orders: c.orders, peek: p.peek }, sol, p.slack, { path: sol.path });
    const g = G.winRate(lv, 'greedy', 60, n);
    const [lo, hi] = p.target, d = g < lo ? lo - g : g > hi ? g - hi : 0;
    if (d < bd) { bd = d; best = { lv, g }; }
    if (d === 0) break;
  }
  if (!best) throw new Error('no level ' + n);
  let lv = best.lv;
  // 목표보다 너무 어려우면 이동 여유를 1씩 늘림 (최대 +3)
  for (let add = 1; add <= 3 && G.winRate(lv, 'greedy', 60, n) < p.target[0] - 0.1; add++) {
    const sol = { moves: lv.opt }; lv = finalize(n, lv, sol, p.slack + add, { path: lv.path });
  }
  lv.title = titles[(n - 1) % 10] + ' ' + Math.ceil(n / 10);
  if (n === 6) lv.tut = 'weed';
  if (n === 11) lv.tut = 'peek';
  if (n === 31) lv.tut = 'letter';
  levels.push(lv);
  report.push({ n, opt: lv.opt, limit: lv.moves, items: lv.lanes.flat().length, greedy: G.winRate(lv, 'greedy', 100, 3), rand: G.winRate(lv, 'rand', 100, 3), smart: G.winRate(lv, 'smart', 40, 5) });
  process.stdout.write(n + ' ');
}
fs.writeFileSync(out('levels.json'), JSON.stringify(levels));
fs.writeFileSync(out('report.json'), JSON.stringify(report, null, 0).replace(/},/g, '},\n'));
console.log('\n', levels.length, 'levels', ((Date.now() - t0) / 1000).toFixed(1) + 's');
