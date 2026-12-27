// 스테이지 만들기: node tools/gen.js → levels.json, report.json
const fs = require('fs'), path = require('path');
const P = require('../core.js');
// 장별 기본값과 목표 승률(조심스러운 자동 플레이어 기준)
function spec(n) { // n: 1..50
  const ch = Math.ceil(n / 10), k = (n - 1) % 10; // 장 안에서 0..9
  const hard = k === 9 || k === 4 && n > 10;        // 장 마지막과 중간은 어려운 배달
  const relief = k === 0 || k === 5;
  const base = [
    null,
    { colors: k < 2 ? 2 + k : k < 6 ? 3 : 4, perColor: k < 2 ? [1, 1] : [2, 2], piles: k < 2 ? 3 : k < 6 ? 4 : 5, slots: 2, shelf: 7, hidden: 0, mix: 0.4, jag: 1.2 },
    { colors: k < 5 ? 4 : 5, perColor: [2, 3], piles: 6, slots: 2, shelf: 6, hidden: 0, mix: 0.6, jag: 1.4 },
    { colors: 5, perColor: [2, 3], piles: 7, slots: 2, shelf: 6, hidden: 0.3, mix: 0.7, jag: 1.4 },
    { colors: 6, perColor: [2, 3], piles: 8, slots: 3, shelf: 5, hidden: 0.3, mix: 0.8, jag: 1.5 },
    { colors: 7, perColor: [2, 3], piles: 8, slots: 3, shelf: 5, hidden: 0.4, mix: 0.9, jag: 1.5 }
  ][ch];
  let target = [null, 0.97, 0.82, 0.7, 0.62, 0.52][ch] - k * 0.01;
  if (ch === 1 && k < 3) target = 1;
  if (hard) target = ch === 1 ? 0.6 : 0.33;
  if (relief && n > 1) target = Math.min(0.95, target + 0.15);
  return { ...base, target, hard, ch };
}
function pick(sp, seedBase, tries) {
  let best = null;
  for (let t = 0; t < tries; t++) {
    const L = P.generate({ ...sp, seed: seedBase * 1009 + t * 7 + 1 });
    const s = P.solve(L, 150000);
    if (!s.ok) continue;
    const m = P.measure(L, 80, seedBase + t);
    const d = Math.abs(m.s1 - sp.target);
    if (!best || d < best.d) best = { L, m, d, sol: s.path.length };
    if (d < 0.03) break;
  }
  return best;
}
const main = [], daily = [], report = [];
for (let n = 1; n <= 50; n++) {
  const sp = spec(n), b = pick(sp, n, 120);
  main.push({ id: n, hard: sp.hard, ...b.L });
  report.push({ n, ch: sp.ch, hard: sp.hard, target: +sp.target.toFixed(2), rand: b.m.s0, greedy: b.m.s1, smart: b.m.s2, parcels: b.L.trucks.length * 3, solution: b.sol });
}
for (let d = 0; d < 120; d++) { // 매일 배달: 2~4장 수준을 돌아가며
  const sp = spec(12 + (d * 7) % 33); sp.target = 0.6;
  const b = pick(sp, 5000 + d, 40);
  daily.push({ id: 'd' + d, ...b.L });
}
const strip = L => ({ id: L.id, hard: L.hard || undefined, piles: L.piles, hidden: L.hidden.map(h => h.map(x => x ? 1 : 0)), trucks: L.trucks, slots: L.slots, shelf: L.shelf });
fs.writeFileSync(path.join(__dirname, '../levels.json'), JSON.stringify({ main: main.map(strip), daily: daily.map(strip) }));
fs.writeFileSync(path.join(__dirname, '../report.json'), JSON.stringify(report, null, 1));
console.table(report);
