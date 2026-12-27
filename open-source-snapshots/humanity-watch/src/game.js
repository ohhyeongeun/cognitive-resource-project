// 게임 규칙: 관측 점수로 단계를 열고, 업적과 임무를 쌓는다. DOM에 의존하지 않는 순수 로직.

export const STAGES = [
  { id: 'earth', name: '지구', need: 0, maxKm: 0, desc: '지구 위 80억 명의 오늘' },
  { id: 'leo', name: '지구 궤도', need: 20, maxKm: 40000, desc: '인공위성과 우주정거장' },
  { id: 'moon', name: '달', need: 60, maxKm: 2e6, desc: '사람이 가 본 가장 먼 곳' },
  { id: 'mars', name: '화성과 안쪽 행성', need: 120, maxKm: 4e8, desc: '로봇이 대신 걷는 땅' },
  { id: 'outer', name: '바깥 행성', need: 200, maxKm: 1e10, desc: '목성에서 명왕성까지' },
  { id: 'interstellar', name: '성간 공간', need: 300, maxKm: Infinity, desc: '보이저가 가는 길' },
];

export const ACTIONS = {
  country: { pts: 2, label: '나라 관측' },
  quake: { pts: 3, label: '지진 확인' },
  iss: { pts: 15, label: 'ISS 포착' },
  satellite: { pts: 2, label: '위성 관측' },
  crew: { pts: 5, label: '지금 우주에 있는 사람 확인' },
  quizRight: { pts: 10, label: '퀴즈 정답' },
  milestone: { pts: 3, label: '역사 기록 열람' },
  spaceObject: { pts: 4, label: '우주 천체 관측' },
  stageVisit: { pts: 5, label: '새 단계 방문' },
};

export const ACHIEVEMENTS = [
  { id: 'first', name: '첫 관측', test: (s) => s.log.length >= 1 },
  { id: 'globe20', name: '지구 스무 나라', test: (s) => s.seen.country.length >= 20 },
  { id: 'quake5', name: '지진 감시자', test: (s) => s.seen.quake.length >= 5 },
  { id: 'iss', name: 'ISS를 찾았다', test: (s) => s.seen.iss.length >= 1 },
  { id: 'quiz3', name: '퀴즈 3연속 정답', test: (s) => s.bestStreak >= 3 },
  { id: 'history', name: '역사 기록 10개', test: (s) => s.seen.milestone.length >= 10 },
  { id: 'voyager', name: '1광일 너머를 보다', test: (s) => s.seen.spaceObject.includes('voyager1') },
  { id: 'all', name: '성간 관측자', test: (s) => stageIndex(s.points) === STAGES.length - 1 },
];

export function newState() {
  const seen = {};
  for (const k of Object.keys(ACTIONS)) seen[k] = [];
  return { points: 0, seen, log: [], streak: 0, bestStreak: 0, achievements: [] };
}

export function stageIndex(points) {
  let idx = 0;
  STAGES.forEach((s, i) => { if (points >= s.need) idx = i; });
  return idx;
}

export function isUnlocked(state, stageId) {
  const i = STAGES.findIndex((s) => s.id === stageId);
  return i >= 0 && i <= stageIndex(state.points);
}

// 같은 대상은 한 번만 점수를 준다(퀴즈 제외). 반환: { gained, newStage, newAchievements }
export function award(state, action, key, now = Date.now()) {
  const a = ACTIONS[action];
  if (!a) throw new Error(`unknown action ${action}`);
  const before = stageIndex(state.points);
  let gained = 0;
  if (action === 'quizRight') {
    gained = a.pts;
    state.seen.quizRight.push(String(key));
  } else if (!state.seen[action].includes(String(key))) {
    state.seen[action].push(String(key));
    gained = a.pts;
  }
  if (gained) {
    state.points += gained;
    state.log.unshift({ t: now, action, key: String(key), pts: gained });
    state.log.length = Math.min(state.log.length, 50);
  }
  const after = stageIndex(state.points);
  const newAchievements = [];
  for (const ach of ACHIEVEMENTS) {
    if (!state.achievements.includes(ach.id) && ach.test(state)) {
      state.achievements.push(ach.id);
      newAchievements.push(ach);
    }
  }
  return { gained, newStage: after > before ? STAGES[after] : null, newAchievements };
}

export function answerQuiz(state, quiz, choiceIndex, now = Date.now()) {
  const right = choiceIndex === quiz.answer;
  let res = { gained: 0, newStage: null, newAchievements: [] };
  if (right) {
    state.streak += 1;
    state.bestStreak = Math.max(state.bestStreak, state.streak);
    res = award(state, 'quizRight', quiz.id, now);
  } else {
    state.streak = 0;
  }
  return { right, ...res };
}

export function nextGoal(state) {
  const i = stageIndex(state.points);
  if (i >= STAGES.length - 1) return null;
  const next = STAGES[i + 1];
  return { stage: next, remaining: next.need - state.points };
}

// 임무: 지금 할 만한 일 세 가지
export function missions(state) {
  const list = [
    { id: 'c', text: '지구본에서 나라 5곳을 눌러 보기', done: state.seen.country.length >= 5, progress: `${Math.min(5, state.seen.country.length)}/5` },
    { id: 'q', text: '최근 하루 지진 3건 확인하기', done: state.seen.quake.length >= 3, progress: `${Math.min(3, state.seen.quake.length)}/3` },
    { id: 'i', text: '궤도 위의 ISS 찾아 누르기', done: state.seen.iss.length >= 1, progress: state.seen.iss.length ? '1/1' : '0/1' },
    { id: 'z', text: '데이터 퀴즈 2개 맞히기', done: state.seen.quizRight.length >= 2, progress: `${Math.min(2, state.seen.quizRight.length)}/2` },
    { id: 'h', text: '역사 연표에서 기록 5개 읽기', done: state.seen.milestone.length >= 5, progress: `${Math.min(5, state.seen.milestone.length)}/5` },
    { id: 'v', text: '우주 화면에서 보이저 1호 찾기', done: state.seen.spaceObject.includes('voyager1'), progress: state.seen.spaceObject.includes('voyager1') ? '1/1' : '0/1' },
  ];
  return [...list.filter((m) => !m.done), ...list.filter((m) => m.done)];
}

// 재현 가능한 난수 (xorshift32). 오른쪽 이동은 부호 없는 >>> 여야 한다.
// 부호 있는 >>를 쓰면 0이 아닌 상태 0xFC001FFF가 0으로 가서 그 뒤로 영원히 0만 나온다.
export function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}

const INDICATORS = {
  co2_per_capita: { label: '1인당 이산화탄소 배출량', unit: '톤' },
  renewables_share_elec: { label: '전기 중 재생에너지 비율', unit: '%' },
  population: { label: '인구', unit: '명' },
  energy_per_capita: { label: '1인당 에너지 소비', unit: 'kWh' },
};

// 실제 데이터로 퀴즈를 만든다: 두 나라 중 지표가 더 큰 쪽 고르기
export function makeCountryQuiz(owid, names, random) {
  const keys = Object.keys(INDICATORS);
  for (let tries = 0; tries < 50; tries++) {
    const ind = keys[Math.floor(random() * keys.length)];
    const pool = Object.entries(owid.countries).filter(([iso, d]) => d[ind] && names[iso] && (ind !== 'population' ? (d.population?.[0] || 0) > 5e6 : true));
    if (pool.length < 2) continue;
    const a = pool[Math.floor(random() * pool.length)];
    const b = pool[Math.floor(random() * pool.length)];
    if (a[0] === b[0]) continue;
    const va = a[1][ind][0], vb = b[1][ind][0];
    if (Math.abs(va - vb) / Math.max(va, vb) < 0.15) continue; // 너무 비슷하면 다시
    const info = INDICATORS[ind];
    return {
      id: `${ind}:${a[0]}:${b[0]}`,
      question: `${info.label}이(가) 더 많은 나라는?`,
      choices: [names[a[0]], names[b[0]]],
      answer: va > vb ? 0 : 1,
      explain: `${names[a[0]]} ${fmt(va)}${info.unit} (${a[1][ind][1]}년), ${names[b[0]]} ${fmt(vb)}${info.unit} (${b[1][ind][1]}년). 출처: 로컬 제공 자료`,
    };
  }
  return null;
}

function fmt(v) {
  if (v >= 1e8) return `${(v / 1e8).toFixed(1)}억 `;
  if (v >= 1e4) return `${Math.round(v / 1e4).toLocaleString('ko-KR')}만 `;
  return v.toLocaleString('ko-KR', { maximumFractionDigits: 1 });
}

// 피셔-예이츠 섞기: 모든 순서가 같은 확률. sort(() => random() - 0.5)는 순서마다 확률이 다르다.
export function shuffle(xs, random) {
  const a = xs.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// 거리 퀴즈: 빛이 그곳까지 가는 시간
export function makeLightQuiz(targets, random) {
  const t = targets[Math.floor(random() * targets.length)];
  const sec = t.km / 299792.458;
  const opts = [sec, sec * 8, sec / 6].map((x) => x);
  const order = shuffle([0, 1, 2], random);
  const fmtT = (s) => (s < 60 ? `${s.toFixed(1)}초` : s < 3600 ? `${(s / 60).toFixed(1)}분` : s < 172800 ? `${(s / 3600).toFixed(1)}시간` : `${(s / 86400).toFixed(1)}일`);
  return {
    id: `light:${t.id}`,
    question: `지금 지구에서 쏜 빛이 ${t.name}에 닿는 데 걸리는 시간은?`,
    choices: order.map((i) => fmtT(opts[i])),
    answer: order.indexOf(0),
    explain: `${t.name}까지 지금 약 ${Math.round(t.km).toLocaleString('ko-KR')} km, 빛으로 ${fmtT(sec)}.`,
  };
}

export function serialize(state) { return JSON.stringify(state); }
export function deserialize(text) {
  try {
    const s = JSON.parse(text);
    const base = newState();
    if (typeof s.points !== 'number') return base;
    for (const k of Object.keys(base.seen)) base.seen[k] = Array.isArray(s.seen?.[k]) ? s.seen[k].map(String) : [];
    return { ...base, points: s.points, log: Array.isArray(s.log) ? s.log : [], streak: s.streak | 0, bestStreak: s.bestStreak | 0, achievements: Array.isArray(s.achievements) ? s.achievements : [], seen: base.seen };
  } catch { return newState(); }
}
