// 포켓 정원 우체국: 규칙 엔진 (브라우저·node 공용)
// 칸 표기: '.' 빈칸, '*' 잡초, '!n' 잠금(배달 n번 뒤 열림), 'F1' 같은 아이템(사슬 글자 + 단계)
(function (root) {
  const CHAINS = {
    F: { name: '꽃', shape: 'circle', max: 5, names: ['씨앗', '새싹', '봉오리', '꽃', '꽃다발'] },
    T: { name: '나무', shape: 'leaf', max: 4, names: ['도토리', '묘목', '어린나무', '열매나무'] },
    K: { name: '도구', shape: 'square', max: 4, names: ['나사', '모종삽', '물뿌리개', '손수레'] },
    L: { name: '편지', shape: 'diamond', max: 4, names: ['엽서', '편지', '꾸러미', '선물상자'] },
  };
  const BENCH = 5;
  const isItem = c => typeof c === 'string' && c.length >= 2 && CHAINS[c[0]] && c[1] >= '1' && c[1] <= '9';
  const tier = it => +it.slice(1);
  const up = it => (tier(it) >= CHAINS[it[0]].max ? null : it[0] + (tier(it) + 1));
  const nameOf = it => CHAINS[it[0]].names[tier(it) - 1];
  const units = it => 1 << (tier(it) - 1); // 1단계 몇 개 분량인가

  function init(lv) {
    const st = {
      lanes: lv.lanes.map(l => l.slice()), pos: [0, 0, 0].slice(0, lv.lanes.length),
      bench: lv.bench ? lv.bench.slice() : Array(BENCH).fill('.'),
      need: {}, delivered: 0, moves: 0, limit: lv.moves, merges: 0, bonus: 0,
      status: 'play', reason: '', weeds: (lv.bench || []).includes('*'), log: [],
    };
    for (const o of lv.orders) st.need[o.it] = (st.need[o.it] || 0) + o.n;
    for (let i = 0; i < st.bench.length; i++) if (isItem(st.bench[i])) resolve(st, i);
    unlock(st);
    return st;
  }
  function clone(st) {
    return { lanes: st.lanes, pos: st.pos.slice(), bench: st.bench.slice(), need: Object.assign({}, st.need),
      delivered: st.delivered, moves: st.moves, limit: st.limit, merges: st.merges, bonus: st.bonus,
      status: st.status, reason: st.reason, weeds: st.weeds, log: [] };
  }
  const front = (st, l) => st.lanes[l][st.pos[l]] || null;
  const needed = (st, it) => (st.need[it] || 0) > 0;
  const remaining = st => Object.values(st.need).reduce((a, b) => a + b, 0);
  function unlock(st) {
    for (let i = 0; i < st.bench.length; i++) {
      const c = st.bench[i];
      if (c[0] === '!' && st.delivered >= +c.slice(1)) { st.bench[i] = '.'; st.log.push({ t: 'unlock', s: i }); }
    }
  }
  function clearWeeds(st, s) {
    for (const j of [s - 1, s + 1]) if (st.bench[j] === '*') { st.bench[j] = '.'; st.log.push({ t: 'weed', s: j }); }
  }
  function deliver(st, it) { st.need[it]--; st.delivered++; st.log.push({ t: 'deliver', it }); unlock(st); }
  // s 칸의 아이템을 정리: 주문에 맞으면 배달, 같은 아이템이 있으면 s 자리에서 합치기(연쇄)
  function resolve(st, s) {
    for (;;) {
      const it = st.bench[s];
      if (!isItem(it)) return;
      if (needed(st, it)) { st.bench[s] = '.'; deliver(st, it); return; }
      const t = st.bench.findIndex((c, i) => i !== s && c === it);
      if (t < 0) return;
      st.bench[t] = '.'; mergeAt(st, s, it);
    }
  }
  function mergeAt(st, s, it) {
    st.merges++; clearWeeds(st, s);
    const nx = up(it);
    if (nx) { st.bench[s] = nx; st.log.push({ t: 'merge', s, it: nx }); }
    else { st.bench[s] = '.'; st.bonus++; st.log.push({ t: 'bonus', s, it }); }
  }
  // 레인 l의 맨 앞 소포를 놓을 수 있는 자리. 'd' = 바로 배달
  function targets(st, l) {
    const it = front(st, l);
    if (!it || st.status !== 'play') return [];
    if (needed(st, it)) return ['d'];
    const same = st.bench.indexOf(it), empty = st.bench.indexOf('.');
    if (!st.weeds) return same >= 0 ? [same] : empty >= 0 ? [empty] : [];
    const out = [];
    st.bench.forEach((c, i) => { if (c === '.' || c === it) out.push(i); });
    return out;
  }
  function moves(st) {
    const out = [];
    for (let l = 0; l < st.lanes.length; l++) for (const s of targets(st, l)) out.push([l, s]);
    return out;
  }
  // 한 수 두기: 새 상태를 돌려준다 (원래 상태는 그대로)
  function step(st0, l, s) {
    const st = clone(st0);
    const it = front(st, l);
    st.pos[l]++; st.moves++;
    st.log.push({ t: 'take', l, it, s });
    if (s === 'd') deliver(st, it);
    else if (st.bench[s] === it) { mergeAt(st, s, it); resolve(st, s); }
    else { st.bench[s] = it; resolve(st, s); }
    judge(st);
    return st;
  }
  function judge(st) {
    if (remaining(st) === 0) { st.status = 'win'; return; }
    if (st.moves >= st.limit) { st.status = 'lose'; st.reason = 'moves'; return; }
    if (!moves(st).length) {
      st.status = 'lose';
      st.reason = st.lanes.every((ln, i) => st.pos[i] >= ln.length) ? 'empty' : 'full';
    } else { st.status = 'play'; st.reason = ''; }
  }
  // 도구: 삽(작업대 아이템 하나 치우기), 시계(이동 +n)
  function useShovel(st0, s) {
    if (!isItem(st0.bench[s])) return null;
    const st = clone(st0); st.bench[s] = '.'; st.status = 'play'; judge(st); return st;
  }
  function addMoves(st0, n) { const st = clone(st0); st.limit += n; st.status = 'play'; judge(st); return st; }
  function stars(lv, used) { return used <= lv.stars[0] ? 3 : used <= lv.stars[1] ? 2 : 1; }

  function key(st) {
    const b = st.weeds ? st.bench.join(',') : st.bench.slice().sort().join(',');
    return st.pos.join(',') + '|' + b + '|' + Object.values(st.need).join(',') + '|' + st.delivered;
  }
  // 너비 우선 탐색: 가장 적은 이동으로 이기는 길
  function solve(lv, opts = {}) {
    const cap = opts.cap || 3e6, maxD = opts.maxDepth || 999;
    let st0 = init(Object.assign({}, lv, { moves: 999 }));
    if (st0.status === 'win' || remaining(st0) === 0) return { ok: true, moves: 0, path: [] };
    let layer = [{ st: st0, path: [] }]; const seen = new Set([key(st0)]); let count = 0;
    for (let d = 1; d <= maxD && layer.length; d++) {
      const next = [];
      for (const { st, path } of layer) {
        for (const [l, s] of moves(st)) {
          const ns = step(st, l, s);
          if (remaining(ns) === 0) return { ok: true, moves: d, path: path.concat([[l, s]]), states: count };
          if (ns.status !== 'play') continue;
          const k = key(ns); if (seen.has(k)) continue; seen.add(k);
          if (++count > cap) return { ok: false, capped: true, states: count };
          next.push({ st: ns, path: path.concat([[l, s]]) });
        }
      }
      layer = next;
    }
    return { ok: false, states: count };
  }

  // 자동 플레이어 (난이도 측정용)
  function rng(seed) { let a = seed >>> 0 || 1; return () => { a ^= a << 13; a >>>= 0; a ^= a >> 17; a ^= a << 5; a >>>= 0; return a / 4294967296; }; }
  function usefulness(st, it) { // 이 아이템이 남은 주문에 얼마나 쓸모 있나
    let best = 0;
    for (const [n, c] of Object.entries(st.need)) if (c > 0 && n[0] === it[0] && tier(n) >= tier(it)) best = Math.max(best, 1 + tier(it));
    return best;
  }
  function score(st, ns) {
    let v = (ns.delivered - st.delivered) * 100 + (ns.merges - st.merges) * 6 + ns.bonus * 4;
    let free = 0, junk = 0;
    for (const c of ns.bench) { if (c === '.') free++; else if (isItem(c)) { const u = usefulness(ns, c); v += u * 3; if (!u) junk++; } }
    v += free * 5 - junk * 6;
    if (ns.status === 'win') v += 1e4; if (ns.status === 'lose') v -= 1e4;
    return v;
  }
  function play(lv, kind, seed) {
    const r = rng(seed); let st = init(lv);
    while (st.status === 'play') {
      const ms = moves(st);
      if (kind === 'rand') { const m = ms[Math.floor(r() * ms.length)]; st = step(st, m[0], m[1]); continue; }
      let best = null, bv = -Infinity;
      for (const [l, s] of ms) {
        const ns = step(st, l, s); let v = score(st, ns) + r() * (kind === 'greedy' ? 8 : 2);
        if (kind === 'smart' && ns.status === 'play') { // 한 수 더 내다보기
          let b2 = -Infinity; for (const [l2, s2] of moves(ns)) b2 = Math.max(b2, score(ns, step(ns, l2, s2)));
          if (b2 > -Infinity) v = v * 0.5 + b2 * 0.5;
        }
        if (v > bv) { bv = v; best = ns; }
      }
      st = best;
    }
    return st;
  }
  function winRate(lv, kind, n = 100, seed = 1) {
    let w = 0; for (let i = 0; i < n; i++) if (play(lv, kind, seed * 7919 + i).status === 'win') w++;
    return w / n;
  }
  const api = { CHAINS, BENCH, isItem, tier, up, nameOf, units, init, clone, front, needed, remaining, targets, moves, step,
    useShovel, addMoves, stars, solve, play, winRate, rng, key };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.GP = api;
})(typeof window !== 'undefined' ? window : globalThis);
