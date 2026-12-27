// 별빛 소포국: 규칙 엔진 (브라우저와 Node 공용, 화면 코드 없음)
(function (root) {
  'use strict';
  const CAP = 3; // 트럭 한 대에 싣는 소포 수

  // ---- 난수 (시드 고정) ----
  function rng(seed) {
    let s = (seed >>> 0) || 1;
    return function () {
      s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0;
      return s / 4294967296;
    };
  }
  function shuffle(a, r) {
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  // ---- 게임 상태 ----
  // level: {piles:[[색,...(아래→위)]], hidden:[[bool]], trucks:[색...], slots, shelf}
  function start(level, opt) {
    opt = opt || {};
    const st = {
      piles: level.piles.map(p => p.slice()),
      hidden: (level.hidden || level.piles.map(p => p.map(() => false))).map(h => h.slice()),
      trucks: level.trucks.slice(),
      next: 0,
      active: [],
      shelf: [],
      shelfCap: level.shelf,
      moves: 0,
      status: 'play',
      used: 0, // 쓴 도구 수
      hist: []
    };
    for (let i = 0; i < level.slots; i++) st.active.push(nextTruck(st));
    revealTops(st);
    return st;
  }
  function nextTruck(st) {
    if (st.next >= st.trucks.length) return null;
    return { c: st.trucks[st.next++], n: 0, id: st.next };
  }
  function revealTops(st) {
    st.piles.forEach((p, i) => { if (p.length) st.hidden[i][p.length - 1] = false; });
  }
  function snapshot(st) {
    return JSON.stringify({ piles: st.piles, hidden: st.hidden, next: st.next, active: st.active, shelf: st.shelf, shelfCap: st.shelfCap, moves: st.moves, status: st.status });
  }
  function restore(st, snap) { Object.assign(st, JSON.parse(snap)); }

  // 실은 결과를 이벤트 목록으로 돌려준다 (화면 애니메이션용)
  function place(st, c, ev) {
    const k = st.active.findIndex(t => t && t.c === c && t.n < CAP);
    if (k >= 0) { st.active[k].n++; ev.push({ t: 'load', slot: k, c }); }
    else { st.shelf.push(c); ev.push({ t: 'shelf', i: st.shelf.length - 1, c }); }
  }
  function resolve(st, ev) {
    let changed = true;
    while (changed) {
      changed = false;
      for (let k = 0; k < st.active.length; k++) {
        const t = st.active[k];
        if (t && t.n >= CAP) {
          ev.push({ t: 'depart', slot: k, c: t.c });
          st.active[k] = nextTruck(st);
          if (st.active[k]) ev.push({ t: 'arrive', slot: k, c: st.active[k].c });
          changed = true;
        }
      }
      for (let k = 0; k < st.active.length; k++) {
        const t = st.active[k];
        if (!t) continue;
        for (let i = 0; i < st.shelf.length && t.n < CAP; i++) {
          if (st.shelf[i] === t.c) {
            st.shelf.splice(i, 1); i--; t.n++;
            ev.push({ t: 'pull', slot: k, c: t.c });
            changed = true;
          }
        }
      }
    }
    const left = st.piles.reduce((a, p) => a + p.length, 0) + st.shelf.length;
    if (left === 0) st.status = 'win';
    else if (st.shelf.length >= st.shelfCap) st.status = 'lose';
  }

  function canTap(st, i) { return st.status === 'play' && st.piles[i] && st.piles[i].length > 0; }

  function tap(st, i) {
    if (!canTap(st, i)) return null;
    st.hist.push(snapshot(st));
    if (st.hist.length > 30) st.hist.shift();
    const ev = [];
    const c = st.piles[i].pop();
    st.hidden[i].pop();
    ev.push({ t: 'take', pile: i, c });
    place(st, c, ev);
    revealTops(st);
    st.moves++;
    resolve(st, ev);
    return ev;
  }

  // ---- 도구 ----
  function undo(st) {
    if (!st.hist.length) return false;
    restore(st, st.hist.pop());
    st.used++;
    return true;
  }
  function addSlot(st, n) {
    st.shelfCap += n || 1;
    if (st.status === 'lose' && st.shelf.length < st.shelfCap) st.status = 'play';
    st.used++;
    return true;
  }
  // 자석: 첫 번째로 덜 찬 트럭의 색을 선반과 더미 어디서든 끌어와 채운다
  function magnet(st) {
    if (st.status !== 'play') return null;
    const k = st.active.findIndex(t => t);
    if (k < 0) return null;
    st.hist.push(snapshot(st));
    const t = st.active[k];
    const ev = [];
    for (let i = 0; i < st.shelf.length && t.n < CAP; i++) {
      if (st.shelf[i] === t.c) { st.shelf.splice(i, 1); i--; t.n++; ev.push({ t: 'pull', slot: k, c: t.c }); }
    }
    // 더미에서는 위쪽(꺼내기 쉬운 쪽)부터 찾는다
    while (t.n < CAP) {
      let best = null;
      st.piles.forEach((pile, p) => {
        for (let j = pile.length - 1; j >= 0; j--) if (pile[j] === t.c) {
          const d = pile.length - 1 - j;
          if (!best || d < best.d) best = { p, j, d };
          break;
        }
      });
      if (!best) break;
      st.piles[best.p].splice(best.j, 1); st.hidden[best.p].splice(best.j, 1); t.n++;
      ev.push({ t: 'magnet', pile: best.p, slot: k, c: t.c });
    }
    revealTops(st);
    st.used++;
    resolve(st, ev);
    return ev;
  }

  // ---- 풀이기 (생성 검증용) ----
  function key(st) {
    const counts = {};
    st.shelf.forEach(c => counts[c] = (counts[c] || 0) + 1);
    const sh = Object.keys(counts).sort().map(c => c + counts[c]).join('');
    return st.piles.map(p => p.length).join(',') + '|' + st.next + '|' + st.active.map(t => t ? t.n : '-').join('') + '|' + sh + '|' + st.shelfCap;
  }
  function clone(st) {
    return {
      piles: st.piles.map(p => p.slice()), hidden: st.hidden.map(h => h.slice()), trucks: st.trucks,
      next: st.next, active: st.active.map(t => t && { c: t.c, n: t.n, id: t.id }), shelf: st.shelf.slice(),
      shelfCap: st.shelfCap, moves: st.moves, status: st.status, used: 0, hist: []
    };
  }
  function lightTap(st, i) { // 기록 없이 빠르게 두기
    const c = st.piles[i].pop(); st.hidden[i].pop();
    place(st, c, []); st.moves++; resolve(st, []);
  }
  // 몇 수 앞에 이 색 트럭이 오는지 (작을수록 곧)
  function urgency(st, c) {
    if (st.active.some(t => t && t.c === c && t.n < CAP)) return 0;
    for (let i = st.next; i < st.trucks.length; i++) if (st.trucks[i] === c) return 1 + i - st.next;
    return 99;
  }
  function orderedMoves(st) {
    const seen = new Set(); const mv = [];
    st.piles.forEach((p, i) => {
      if (!p.length) return;
      const sig = p.join('');
      if (seen.has(sig)) return; seen.add(sig);
      mv.push({ i, u: urgency(st, p[p.length - 1]), h: -p.length });
    });
    mv.sort((a, b) => a.u - b.u || a.h - b.h);
    return mv.map(m => m.i);
  }
  function solve(level, limit) {
    limit = limit || 200000;
    const seen = new Set();
    let nodes = 0;
    const path = [];
    function dfs(st) {
      if (st.status === 'win') return true;
      if (st.status === 'lose') return false;
      if (++nodes > limit) throw new Error('limit');
      const k = key(st);
      if (seen.has(k)) return false;
      seen.add(k);
      for (const i of orderedMoves(st)) {
        const s2 = clone(st); lightTap(s2, i); path.push(i);
        if (dfs(s2)) return true;
        path.pop();
      }
      return false;
    }
    const st0 = level.active ? clone(level) : start(level);
    try { const ok = dfs(st0); return { ok, nodes, path: ok ? path.slice() : null }; }
    catch (e) { return { ok: null, nodes, path: null }; }
  }

  // ---- 자동 플레이어 (난이도 측정용) ----
  // skill 0: 아무 데나 누름. skill 1: 바로 실리는 소포 우선, 아니면 곧 올 트럭 색 우선 (사람처럼 가끔 실수)
  function botPlay(level, skill, r) {
    const st = start(level);
    let guard = 0;
    while (st.status === 'play' && guard++ < 2000) {
      const cand = st.piles.map((p, i) => i).filter(i => st.piles[i].length);
      let pick;
      if (skill === 0) pick = cand[Math.floor(r() * cand.length)];
      else {
        const scored = cand.map(i => {
          const p = st.piles[i]; const c = p[p.length - 1];
          let s = urgency(st, c) * 10;
          if (skill >= 2) { // 밑에 깔린 것도 본다
            const below = p[p.length - 2];
            if (below !== undefined && !st.hidden[i][p.length - 2]) s -= Math.max(0, 6 - urgency(st, below));
          }
          return { i, s: s + r() * (skill >= 2 ? 3 : 8) };
        });
        scored.sort((a, b) => a.s - b.s);
        pick = (r() < (skill >= 2 ? 0.03 : 0.12)) ? scored[Math.floor(r() * scored.length)].i : scored[0].i;
      }
      lightTap(st, pick);
    }
    return st.status === 'win';
  }
  function measure(level, runs, seed) {
    const r = rng(seed || 7);
    const out = {};
    [0, 1, 2].forEach(sk => {
      let w = 0; for (let i = 0; i < runs; i++) if (botPlay(level, sk, r)) w++;
      out['s' + sk] = w / runs;
    });
    return out;
  }

  // ---- 스테이지 만들기 ----
  // p: {colors, perColor:[min,max], piles, slots, shelf, hidden(비율), seed}
  function generate(p) {
    const r = rng(p.seed);
    const trucks = [];
    for (let c = 0; c < p.colors; c++) {
      const n = p.perColor[0] + Math.floor(r() * (p.perColor[1] - p.perColor[0] + 1));
      for (let j = 0; j < n; j++) trucks.push(c);
    }
    shuffle(trucks, r);
    // 같은 색 트럭이 연달아 오지 않게 한 번 다듬는다
    for (let i = 1; i < trucks.length; i++) if (trucks[i] === trucks[i - 1]) {
      const j = i + 1 + Math.floor(r() * Math.max(1, trucks.length - i - 1));
      if (j < trucks.length) [trucks[i], trucks[j]] = [trucks[j], trucks[i]];
    }
    // 소포는 트럭 순서를 따라 뒤섞되, 앞 트럭 소포가 조금 더 위쪽에 오도록 가중
    const parcels = [];
    trucks.forEach((c, ti) => { for (let k = 0; k < CAP; k++) parcels.push({ c, w: ti + r() * p.mix * trucks.length }); });
    parcels.sort((a, b) => b.w - a.w); // 늦게 올 것부터 아래에 쌓는다
    const piles = Array.from({ length: p.piles }, () => []);
    parcels.forEach(x => {
      // 가장 낮은 더미 몇 개 중에서 고른다 → 높이가 고르게
      const ord = piles.map((pl, i) => ({ i, h: pl.length + r() * p.jag })).sort((a, b) => a.h - b.h);
      piles[ord[0].i].push(x.c);
    });
    const hidden = piles.map(pl => pl.map((c, j) => j < pl.length - 1 && r() < (p.hidden || 0)));
    return { piles, hidden, trucks, slots: p.slots, shelf: p.shelf, colors: p.colors };
  }

  const api = { CAP, rng, shuffle, start, tap, canTap, undo, addSlot, magnet, solve, measure, botPlay, generate, urgency, clone, snapshot };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Parcel = api;
})(this);
