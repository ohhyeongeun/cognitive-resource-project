import { EarthView, INDICATOR_LABELS } from './earth.js';
import { SpaceView, spaceObjects, crewedRecordAt } from './space.js';
import { SOURCES, SAT_GROUPS, CELESTRAK, celestrakUrl, fetchCached, loadLocal, parseQuakes, parseCrew } from './data.js';
import { estimatePopulation, formatKm, lightTime, formatDuration, AU_KM, greatCircleKm } from './astro.js';
import * as G from './game.js';
import { json2satrec, propagate, gstime, eciToGeodetic, degreesLat, degreesLong } from '../vendor/satellite/index.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtInt = (n) => Math.round(n).toLocaleString('ko-KR');
const fmtTime = (t) => new Date(t).toLocaleString('ko-KR', { dateStyle: 'medium', timeStyle: 'short' });
const BADGE = { live: ['live', '실시간'], snap: ['snap', '스냅샷'], calc: ['calc', '계산'], est: ['est', '추정'], plan: ['plan', '계획'], fact: ['fact', '기록'] };
const badge = (k) => `<span class="badge ${BADGE[k][0]}">${BADGE[k][1]}</span>`;

const state = {
  view: 'earth',
  game: G.deserialize(localStorage.getItem('hw:game') || ''),
  owid: null, features: [], space: null, names: {},
  quakes: [], crew: null, satRecs: {}, sats: [], satGroupsOn: new Set(['stations', 'gps-ops']),
  sourceStatus: {},
  quiz: null,
};

const earth = new EarthView($('earth-canvas'));
const space = new SpaceView($('space-canvas'));
space.unlocked = (stageId) => G.isUnlocked(state.game, stageId);

function save() { localStorage.setItem('hw:game', G.serialize(state.game)); }

function toast(msg) {
  const t = $('toast'); t.textContent = msg; t.hidden = false;
  clearTimeout(toast.timer); toast.timer = setTimeout(() => { t.hidden = true; }, 2600);
}

function gain(action, key) {
  const res = G.award(state.game, action, key);
  report(res, G.ACTIONS[action].label);
}
function report(res, label) {
  if (res.gained) toast(`+${res.gained} ${label}`);
  if (res.newStage) setTimeout(() => toast(`새 단계 열림: ${res.newStage.name}`), 1200);
  for (const a of res.newAchievements) setTimeout(() => toast(`업적: ${a.name}`), 2400);
  if (res.gained || res.newAchievements.length) { save(); renderGame(); }
}

function setStatus(key, status) { state.sourceStatus[key] = status; renderSources(); }

// ---------- 데이터 ----------
async function loadAll() {
  const [input, features, spaceData] = await Promise.all([loadLocal('data/indicators.json'), loadLocal('data/countries.json'), loadLocal('data/space.json')]);
  const allowed = new Set(['population', 'co2', 'co2_per_capita', 'renewables_share_elec', 'low_carbon_share_elec', 'energy_per_capita', 'gdp']);
  const pair = (v) => Array.isArray(v) && Number.isFinite(v[0]) && v[0] >= 0 && Number.isInteger(v[1]);
  const countries = Object.fromEntries(Object.entries(input?.countries || {})
    .filter(([iso, row]) => /^[A-Z]{3}$/.test(iso) && row && typeof row === 'object')
    .map(([iso, row]) => [iso, Object.fromEntries(Object.entries(row).filter(([k, v]) => allowed.has(k) && pair(v)))]));
  const owid = { countries, world: {} };
  const series = Object.fromEntries(Object.entries(input?.world?.population || {})
    .filter(([year, value]) => /^\d{4}$/.test(year) && Number.isFinite(value) && value > 0));
  if (Object.keys(series).length >= 2) owid.world.population = series;
  state.owid = owid; state.features = features; state.space = spaceData;
  for (const f of features) if (f.iso) state.names[f.iso] = f.ko;
  earth.setData(features, owid);
  space.space = spaceData;
  const sel = $('indicator');
  for (const opt of sel.options) {
    if (opt.value !== 'none') opt.disabled = !Object.values(countries).some((row) => row[opt.value]?.[0] > 0);
  }
  if (sel.selectedOptions[0]?.disabled) sel.value = earth.indicator = 'none';
  sel.disabled = ![...sel.options].some((opt) => opt.value !== 'none' && !opt.disabled);
  sel.title = sel.disabled ? '공개판에는 국가별 지표 자료가 포함되지 않았습니다.' : '로컬로 제공한 지표; 자료 연도는 나라마다 표시';
  renderSources();
  renderTimeline(); renderGame(); renderLegend();
  loadQuakes(); loadCrew(); loadSatGroups();
  setInterval(loadQuakes, 5 * 60000);
  setInterval(loadCrew, 60 * 60000);
}

async function loadQuakes() {
  try {
    const r = await fetchCached('quakes', SOURCES.quakes.url, SOURCES.quakes.ttlMin);
    state.quakes = parseQuakes(r.data); earth.quakes = state.quakes;
    setStatus('quakes', { ok: true, when: r.fetchedAt, stale: r.stale });
  } catch (e) { setStatus('quakes', { ok: false, error: String(e) }); }
}

async function loadCrew() {
  try {
    const r = await fetchCached('crew', SOURCES.crew.url, SOURCES.crew.ttlMin);
    state.crew = parseCrew(r.data);
    setStatus('crew', { ok: true, when: r.fetchedAt, stale: r.stale });
  } catch (e) { setStatus('crew', { ok: false, error: String(e) }); }
}

async function loadSatGroups() {
  for (const g of state.satGroupsOn) {
    if (state.satRecs[g]) continue;
    try {
      // CelesTrak 요청은 2시간에 한 번이면 충분하다(이용 안내). 큰 묶음은 캐시가 안 될 수 있다.
      const r = await fetchCached(`sat:${g}`, celestrakUrl(g), CELESTRAK.ttlMin);
      const list = Array.isArray(r.data) ? r.data : [];
      state.satRecs[g] = list.map((omm) => {
        try { return { name: omm.OBJECT_NAME, norad: Number(omm.NORAD_CAT_ID), epoch: omm.EPOCH, rec: json2satrec(omm), group: g, color: SAT_GROUPS[g].color }; } catch { return null; }
      }).filter(Boolean);
      setStatus(`sat:${g}`, { ok: true, when: r.fetchedAt, stale: r.stale, count: state.satRecs[g].length });
    } catch (e) {
      setStatus(`sat:${g}`, { ok: false, error: String(e) });
      if (g === 'stations') startIssFallback();
    }
  }
  propagateSats();
}

function propagateSats() {
  const now = new Date();
  const gmst = gstime(now);
  const out = [];
  const seen = new Set();
  for (const g of state.satGroupsOn) {
    for (const s of state.satRecs[g] || []) {
      if (seen.has(s.norad)) continue; seen.add(s.norad);
      const pv = propagate(s.rec, now);
      if (!pv || !pv.position || typeof pv.position === 'boolean') continue;
      const geo = eciToGeodetic(pv.position, gmst);
      const v = pv.velocity ? Math.hypot(pv.velocity.x, pv.velocity.y, pv.velocity.z) : null;
      out.push({ ...s, lat: degreesLat(geo.latitude), lon: degreesLong(geo.longitude), alt: geo.height, speed: v });
    }
  }
  if (state.issFallback) out.push(state.issFallback);
  state.sats = out; earth.sats = out;
}

let issTimer = null;
function startIssFallback() {
  if (issTimer) return;
  const tick = async () => {
    try {
      const r = await fetchCached('iss', SOURCES.issNow.url, SOURCES.issNow.ttlMin);
      const d = r.data;
      state.issFallback = { name: 'ISS (ZARYA)', norad: 25544, lat: d.latitude, lon: d.longitude, alt: d.altitude, speed: d.velocity / 3600, group: 'stations', color: '#fff', fallback: true };
      setStatus('issNow', { ok: true, when: r.fetchedAt });
    } catch (e) { setStatus('issNow', { ok: false, error: String(e) }); }
  };
  tick(); issTimer = setInterval(tick, 10000);
}

// ---------- 화면 ----------
function renderSources() {
  const rows = [];
  const st = state.sourceStatus;
  const line = (key, kind, label, org, home, license, extra = '') => {
    const s = st[key];
    let status = '불러오는 중';
    if (s?.ok) status = typeof s.when === 'number' ? `${fmtTime(s.when)} 받음${s.stale ? ' (연결 실패, 이전 값)' : ''}` : s.when;
    if (s && !s.ok) status = `연결 실패 — 이 브라우저에서 ${esc(org)}에 닿지 못했어요`;
    rows.push(`<li>${badge(kind)} <strong>${esc(label)}</strong>${extra}<br><span class="muted">${esc(status)} · <a href="${home}" target="_blank" rel="noopener">${esc(org)}</a> · ${esc(license)}</span></li>`);
  };
  line('quakes', 'live', SOURCES.quakes.label, SOURCES.quakes.org, SOURCES.quakes.home, SOURCES.quakes.license);
  line('crew', 'live', SOURCES.crew.label, SOURCES.crew.org, SOURCES.crew.home, SOURCES.crew.license);
  for (const g of state.satGroupsOn) {
    const s = st[`sat:${g}`];
    line(`sat:${g}`, 'live', `위성 궤도요소: ${SAT_GROUPS[g].label}${s?.count ? ` ${fmtInt(s.count)}기` : ''}`, CELESTRAK.org, CELESTRAK.home, CELESTRAK.license, ' (SGP4로 지금 위치 계산)');
  }
  if (st.issNow) line('issNow', 'live', SOURCES.issNow.label, SOURCES.issNow.org, SOURCES.issNow.home, SOURCES.issNow.license);
  rows.push(`<li><strong>국가별 지표</strong><br><span class="muted">${Object.values(state.owid?.countries || {}).some((row) => Object.keys(row).length) ? '로컬 제공 자료 · 출처와 이용 조건은 자료 제공자에게 확인' : '재배포 권리를 확인하지 않은 자료는 공개판에 포함하지 않음'}</span></li>`);
  rows.push(`<li>${badge('snap')} <strong>나라 경계</strong><br><span class="muted"><a href="https://www.naturalearthdata.com/" target="_blank" rel="noopener">Natural Earth</a> 1:110m · 퍼블릭 도메인</span></li>`);
  rows.push(`<li>${badge('calc')} <strong>밤낮·태양·달·행성 위치</strong><br><span class="muted">USNO 태양 공식, Meeus 달 공식, JPL 근사 궤도요소로 지금 시각 계산</span></li>`);
  rows.push(`<li>${badge('est')} <strong>먼 탐사선 위치</strong><br><span class="muted">NASA 등 공개 거리·속도로 선형 외삽. 정확한 값은 <a href="https://science.nasa.gov/mission/voyager/where-are-voyager-1-and-voyager-2-now/" target="_blank" rel="noopener">NASA 보이저 위치 페이지</a></span></li>`);
  $('sources').innerHTML = rows.join('');
}

function renderLegend() {
  const items = earth.legend();
  const fmt = (v) => (v == null ? '' : v >= 1e6 ? `${(v / 1e6).toFixed(0)}백만` : v >= 1000 ? fmtInt(v) : (+v.toPrecision(2)).toString());
  $('legend').innerHTML = items.length ? items.map((it) => `<span class="sw" style="background:${it.color}" title="${fmt(it.from)}~${fmt(it.to)}"></span>`).join('') + `<span>&nbsp;낮음 → 높음 (나라 수 기준 6등분)</span>` : '';
}

function renderGame() {
  const g = state.game;
  const i = G.stageIndex(g.points);
  $('points').textContent = g.points;
  $('stage-name').textContent = G.STAGES[i].name;
  const next = G.nextGoal(g);
  const cur = G.STAGES[i];
  $('stage-bar').style.width = next ? `${((g.points - cur.need) / (next.stage.need - cur.need)) * 100}%` : '100%';
  $('next-goal').textContent = next ? `${next.remaining}점 더 모으면 「${next.stage.name}」이 열려요.` : '모든 단계를 열었어요. 성간 공간까지 관측할 수 있어요.';
  $('stage-track').innerHTML = G.STAGES.map((s, k) => `<li class="${k <= i ? 'open' : ''} ${k === i ? 'current' : ''}">${esc(s.name)}</li>`).join('');
  $('missions').innerHTML = G.missions(g).slice(0, 4).map((m) => `<li class="${m.done ? 'done' : ''}"><span>${esc(m.text)}</span><span>${m.progress}</span></li>`).join('');
  $('achievements').innerHTML = G.ACHIEVEMENTS.map((a) => `<li class="${g.achievements.includes(a.id) ? 'got' : ''}">${g.achievements.includes(a.id) ? '★' : '☆'} ${esc(a.name)}</li>`).join('');
  renderStageButtons();
  document.querySelectorAll('.timeline button').forEach((b) => b.classList.toggle('seen', g.seen.milestone.includes(b.dataset.key)));
}

function renderStageButtons() {
  const box = $('stage-buttons');
  box.innerHTML = '';
  for (const s of G.STAGES.slice(1)) {
    const b = document.createElement('button');
    const open = G.isUnlocked(state.game, s.id);
    b.textContent = open ? s.name : `🔒 ${s.name} (${s.need}점)`;
    b.className = `${open ? '' : 'locked'} ${space.stageId === s.id ? 'on' : ''}`;
    b.addEventListener('click', () => {
      if (!open) { toast(`${s.need - state.game.points}점 더 필요해요`); return; }
      space.stageId = s.id;
      space.viewMaxKm = s.maxKm === Infinity ? 5e13 : s.maxKm;
      gain('stageVisit', s.id);
      renderStageButtons();
    });
    box.appendChild(b);
  }
}

function renderTimeline() {
  const tl = $('timeline');
  tl.innerHTML = '';
  for (const m of state.space.milestones) {
    const b = document.createElement('button');
    b.setAttribute('role', 'listitem');
    b.dataset.key = m.date;
    b.className = m.kind === 'plan' ? 'plan' : '';
    b.innerHTML = `<small>${esc(m.date)}${m.kind === 'plan' ? ' · 계획' : ''}</small>${esc(m.title)}`;
    b.addEventListener('click', () => {
      showInfo(`<div class="title">${esc(m.title)} ${badge(m.kind === 'plan' ? 'plan' : 'fact')}</div><div class="muted">${esc(m.date)}</div><p>${esc(m.text)}</p>`);
      if (m.kind !== 'plan') gain('milestone', m.date);
      const y = Number(m.date.slice(0, 4));
      if (m.kind !== 'plan') { space.year = y; $('year').value = y; $('year-out').textContent = `${y}년`; }
    });
    tl.appendChild(b);
  }
}

function showInfo(html) { $('info').innerHTML = html; }

function describe(obj) {
  if (obj.type === 'country') {
    const d = state.owid?.countries?.[obj.iso];
    const rows = [];
    const add = (k, label, f) => { if (d?.[k]) rows.push(`<tr><td>${label}</td><td>${f(d[k][0])} <span class="muted">(${d[k][1]})</span></td></tr>`); };
    add('population', '인구', (v) => `${fmtInt(v)}명`);
    add('co2', 'CO₂ 배출', (v) => `${v.toLocaleString('ko-KR')}백만 톤`);
    add('co2_per_capita', '1인당 CO₂', (v) => `${v}톤`);
    add('renewables_share_elec', '전기 중 재생에너지', (v) => `${v}%`);
    add('low_carbon_share_elec', '전기 중 저탄소(원자력 포함)', (v) => `${v}%`);
    add('energy_per_capita', '1인당 에너지', (v) => `${fmtInt(v)} kWh`);
    add('gdp', 'GDP(2011년 국제달러, PPP)', (v) => `${(v / 1e9).toLocaleString('ko-KR', { maximumFractionDigits: 0 })}십억`);
    return `<div class="title">${esc(obj.name)} <span class="muted">${esc(obj.en)}</span></div>${rows.length ? `<table>${rows.join('')}</table>` : '<p class="muted">이 나라의 지표 자료는 제공되지 않았어요.</p>'}${rows.length ? `<p class="small muted">${badge('snap')} 로컬 제공 자료, 괄호는 자료 연도</p>` : ''}`;
  }
  if (obj.type === 'ocean') return `<div class="title">바다</div><p>위도 ${obj.lat.toFixed(1)}°, 경도 ${obj.lon.toFixed(1)}°. 지구 표면의 약 71%가 바다예요.</p>`;
  if (obj.type === 'quake') {
    const ago = (Date.now() - obj.time) / 3.6e6;
    return `<div class="title">규모 ${obj.mag?.toFixed(1)} 지진 ${badge('live')}</div><p>${esc(obj.place)}</p><table><tr><td>발생</td><td>${fmtTime(obj.time)} (${ago.toFixed(1)}시간 전)</td></tr><tr><td>깊이</td><td>${obj.depth?.toFixed(0)} km</td></tr>${obj.tsunami ? '<tr><td>쓰나미</td><td>USGS 표시 있음</td></tr>' : ''}</table><p class="small"><a href="${esc(obj.url)}" target="_blank" rel="noopener">USGS 상세 페이지</a></p>`;
  }
  if (obj.type === 'sat') {
    const isIss = obj.norad === 25544;
    const extra = isIss && state.crew ? `<p>지금 우주에 있는 ${state.crew.count}명 중 ISS 탑승: ${state.crew.people.filter((p) => p.iss).map((p) => esc(p.name)).join(', ') || '정보 없음'}</p>` : '';
    return `<div class="title">${esc(obj.name)} ${badge('live')}</div><table><tr><td>NORAD 번호</td><td>${obj.norad}</td></tr><tr><td>고도</td><td>${fmtInt(obj.alt)} km</td></tr><tr><td>속도</td><td>${obj.speed ? `초속 ${obj.speed.toFixed(2)} km` : '—'}</td></tr><tr><td>바로 아래</td><td>${obj.lat.toFixed(1)}°, ${obj.lon.toFixed(1)}°</td></tr>${obj.epoch ? `<tr><td>궤도요소 기준</td><td>${esc(obj.epoch.replace('T', ' ').slice(0, 16))} UTC</td></tr>` : ''}</table>${extra}<p class="small muted">${obj.fallback ? 'wheretheiss.at 위치' : 'CelesTrak 궤도요소를 SGP4로 계산한 지금 위치'}</p>`;
  }
  if (obj.type === 'record') return `<div class="title">사람이 간 가장 먼 곳 ${badge('fact')}</div><p>${esc(obj.name)}: 지구에서 ${obj.approx ? '약 ' : ''}${fmtInt(obj.km)} km (${esc(obj.date)})</p>`;
  if (obj.type === 'space') {
    if (obj.locked) return `<div class="title">아직 열리지 않은 관측 대상</div><p>「${esc(G.STAGES.find((s) => s.id === obj.stage).name)}」 단계가 열리면 볼 수 있어요. 관측 점수 ${G.STAGES.find((s) => s.id === obj.stage).need}점이 필요해요.</p>`;
    const sec = lightTime(obj.km);
    return `<div class="title">${esc(obj.name)} ${badge(obj.kind === 'est' ? 'est' : obj.kind === 'calc' ? 'calc' : obj.kind === 'plan' ? 'plan' : 'fact')}</div><table><tr><td>지구에서 지금 거리</td><td>${formatKm(obj.km)}</td></tr><tr><td>빛으로</td><td>${formatDuration(sec)}</td></tr>${obj.launch ? `<tr><td>발사</td><td>${esc(obj.launch)}</td></tr>` : ''}</table><p>${esc(obj.text)}</p>`;
  }
  return '';
}

function select(obj, view) {
  if (!obj) return;
  view.selected = obj;
  showInfo(describe(obj));
  if (obj.type === 'country') gain('country', obj.iso);
  else if (obj.type === 'quake') gain('quake', obj.id);
  else if (obj.type === 'sat') gain(obj.norad === 25544 ? 'iss' : 'satellite', obj.norad);
  else if (obj.type === 'space' && !obj.locked) gain('spaceObject', obj.id);
}

function renderNow() {
  const now = new Date();
  $('clock-local').textContent = now.toLocaleString('ko-KR', { dateStyle: 'medium', timeStyle: 'medium' });
  $('clock-utc').textContent = `UTC ${now.toISOString().slice(0, 19).replace('T', ' ')}`;
  if (state.owid?.world?.population) {
    const p = estimatePopulation(state.owid.world.population, now);
    $('stat-pop').textContent = `${fmtInt(p.value)}명`;
    $('stat-pop').title = `로컬 자료의 ${p.baseYear}년 기준값에 연 ${(p.growth * 100).toFixed(2)}% 증가율을 이어 붙인 추정`;
  } else {
    $('stat-pop').textContent = '자료 미포함';
  }
  $('stat-crew').textContent = state.crew ? `${state.crew.count}명` : statusText('crew');
  $('stat-quakes').textContent = state.sourceStatus.quakes?.ok ? `${state.quakes.length}건` : statusText('quakes');
  const satCount = state.sats.length;
  $('stat-sats').textContent = satCount ? `${fmtInt(satCount)}기 표시 중` : statusText('sat:stations');
  if (state.space) {
    const rec = crewedRecordAt(state.space, 9999);
    $('stat-record').textContent = `${fmtInt(rec.km)} km`;
    $('stat-record').title = rec.name;
    const far = spaceObjects(state.space, now).filter((o) => o.probe).sort((a, b) => b.km - a.km)[0];
    $('stat-farthest').textContent = `${far.name} ${(far.km / AU_KM).toFixed(2)} AU`;
    $('stat-farthest').title = `빛으로 ${formatDuration(lightTime(far.km))}`;
  }
}
function statusText(key) { const s = state.sourceStatus[key]; return !s ? '불러오는 중' : s.ok ? '—' : '연결 실패'; }

// ---------- 퀴즈 ----------
let quizSeed = Date.now() % 100000;
function newQuiz() {
  const random = G.rng(quizSeed++);
  let quiz = null;
  if (random() < 0.35 && state.space) {
    const targets = spaceObjects(state.space, new Date()).filter((o) => !o.ring && G.isUnlocked(state.game, o.stage) && o.id !== 'sun');
    if (targets.length) quiz = G.makeLightQuiz(targets, random);
  }
  if (!quiz && state.owid) quiz = G.makeCountryQuiz(state.owid, state.names, random);
  if (!quiz) {
    const target = { id: 'mean-moon', name: '달', km: 384400 };
    quiz = G.makeLightQuiz([target], random);
    quiz.question = '지구에서 달까지 평균 거리 384,400 km를 빛이 가는 데 얼마나 걸릴까요?';
    quiz.explain = '평균 거리 384,400 km 기준으로 약 1.3초입니다. 실제 거리는 달의 궤도에 따라 달라집니다.';
  }
  state.quiz = quiz;
  const box = $('quiz');
  box.innerHTML = `<p>${esc(quiz.question)}</p><div class="quiz-choices">${quiz.choices.map((c, i) => `<button data-i="${i}">${esc(c)}</button>`).join('')}</div><p class="small muted" id="quiz-explain"></p><button id="quiz-btn">다음 퀴즈</button>`;
  box.querySelectorAll('.quiz-choices button').forEach((b) => b.addEventListener('click', () => {
    if (state.quiz !== quiz || box.dataset.answered === '1') return;
    box.dataset.answered = '1';
    const i = Number(b.dataset.i);
    const res = G.answerQuiz(state.game, quiz, i);
    box.querySelectorAll('.quiz-choices button').forEach((x, k) => { if (k === quiz.answer) x.classList.add('right'); else if (k === i) x.classList.add('wrong'); });
    $('quiz-explain').textContent = `${res.right ? '정답!' : '아쉬워요.'} ${quiz.explain}`;
    report(res, G.ACTIONS.quizRight.label);
    save();
  }));
  box.dataset.answered = '0';
  $('quiz-btn').addEventListener('click', newQuiz);
}

// ---------- 입력 ----------
function bindCanvas(canvas, view, onDrag, onWheel) {
  let down = null, moved = false;
  canvas.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; moved = false; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => {
    if (!down) return;
    const dx = e.clientX - down.x, dy = e.clientY - down.y;
    if (Math.abs(dx) + Math.abs(dy) > 3) moved = true;
    if (moved && onDrag) onDrag(dx, dy);
    down = { x: e.clientX, y: e.clientY };
  });
  canvas.addEventListener('pointerup', (e) => {
    if (!moved) { const r = canvas.getBoundingClientRect(); select(view.pick(e.clientX - r.left, e.clientY - r.top), view); }
    down = null;
  });
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); onWheel(e.deltaY); }, { passive: false });
}

function setup() {
  const sel = $('indicator');
  sel.innerHTML = Object.entries(INDICATOR_LABELS).map(([k, v]) => `<option value="${k}" ${k === earth.indicator ? 'selected' : ''}>${v}</option>`).join('');
  sel.addEventListener('change', () => { earth.indicator = sel.value; renderLegend(); });
  document.querySelectorAll('[data-layer]').forEach((c) => c.addEventListener('change', () => { earth.layers[c.dataset.layer] = c.checked; }));
  $('autorotate').addEventListener('change', (e) => { earth.autoRotate = e.target.checked; });
  const satBox = $('sat-chips');
  satBox.innerHTML = Object.entries(SAT_GROUPS).map(([g, v]) => `<label><input type="checkbox" data-group="${g}" ${state.satGroupsOn.has(g) ? 'checked' : ''}> <span style="color:${v.color}">●</span> ${v.label}</label>`).join('');
  satBox.querySelectorAll('input').forEach((c) => c.addEventListener('change', () => {
    if (c.checked) state.satGroupsOn.add(c.dataset.group); else state.satGroupsOn.delete(c.dataset.group);
    loadSatGroups(); renderSources();
  }));

  document.querySelectorAll('.tabs button').forEach((b) => b.addEventListener('click', () => {
    state.view = b.dataset.view;
    document.querySelectorAll('.tabs button').forEach((x) => x.setAttribute('aria-selected', String(x === b)));
    $('earth-canvas').hidden = state.view !== 'earth'; $('earth-controls').hidden = state.view !== 'earth';
    $('space-canvas').hidden = state.view !== 'space'; $('space-controls').hidden = state.view !== 'space';
    if (state.view === 'space') {
      const i = G.stageIndex(state.game.points);
      const s = G.STAGES[Math.max(1, i)];
      if (!space.stageId) { space.stageId = s.id; space.viewMaxKm = s.maxKm === Infinity ? 5e13 : s.maxKm; }
      renderStageButtons();
    }
  }));

  const year = $('year');
  const thisYear = new Date().getUTCFullYear();
  year.max = String(thisYear); year.value = String(thisYear); $('year-out').textContent = `${thisYear}년`;
  year.addEventListener('input', () => { space.year = Number(year.value); $('year-out').textContent = `${year.value}년`; });

  bindCanvas($('earth-canvas'), earth, (dx, dy) => {
    const k = 0.35 / earth.zoom;
    earth.lon -= dx * k; earth.lat = Math.max(-85, Math.min(85, earth.lat + dy * k)); earth.autoRotate = false; $('autorotate').checked = false;
  }, (d) => { earth.zoom = Math.max(0.6, Math.min(6, earth.zoom * (d > 0 ? 0.9 : 1.1))); });
  bindCanvas($('space-canvas'), space, null, (d) => {
    const cap = G.STAGES[G.stageIndex(state.game.points)].maxKm;
    const limit = cap === Infinity ? 5e13 : Math.max(cap, 4e4);
    space.viewMaxKm = Math.max(2000, Math.min(limit, space.viewMaxKm * (d > 0 ? 1.6 : 1 / 1.6)));
  });

  $('reset').addEventListener('click', () => {
    if (!confirm('관측 점수와 업적을 모두 지울까요?')) return;
    state.game = G.newState(); save(); renderGame(); toast('처음부터 다시 시작해요');
  });
  $('quiz-btn').addEventListener('click', newQuiz);
}

let last = performance.now();
let lastProp = 0, lastNow = 0;
function frame(t) {
  const dt = (t - last) / 1000; last = t;
  const now = new Date();
  if (earth.autoRotate) earth.lon += dt * 4;
  if (t - lastProp > 2000) { propagateSats(); lastProp = t; }
  if (t - lastNow > 1000) { renderNow(); lastNow = t; }
  if (state.view === 'earth') earth.draw(now); else space.draw(now);
  requestAnimationFrame(frame);
}

setup();
renderSources();
loadAll().then(() => requestAnimationFrame(frame)).catch((e) => showInfo(`<p>자료를 불러오지 못했어요: ${esc(e)}</p>`));

// 시험용 노출
globalThis.__hw = { state, earth, space, greatCircleKm };
