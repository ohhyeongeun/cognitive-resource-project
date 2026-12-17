export const MINUTES = Object.freeze([10, 25, 50]);
const KEEP_DAYS = 30;
export const SITES = Object.freeze({
  youtube: "https://www.youtube.com/*",
  reddit: "https://www.reddit.com/*"
});

export function dayKey(ms) {
  const d = new Date(ms);
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-");
}

export function recentDays(ms, count = 7) {
  const d = new Date(ms);
  return Array.from({length: count}, (_, i) =>
    dayKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() - i).getTime()));
}

export function initial() { return {session: null, days: {}}; }

function close(state, now) {
  if (!state.session) return;
  const {start, end} = state.session;
  const stop = Math.min(now, end);
  for (let cursor = start; cursor < stop;) {
    const d = new Date(cursor);
    const boundary = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime();
    const next = Math.min(boundary, stop);
    if (next <= cursor) break;
    const key = dayKey(cursor);
    state.days[key] = (state.days[key] || 0) + next - cursor;
    cursor = next;
  }
  state.session = null;
}

export function transition(current, command, now) {
  if (!Number.isSafeInteger(now) || now < 0 || now > 8.63e15) throw new Error("올바르지 않은 시스템 시각");
  const state = {session: current?.session ?? null, days: {...(current?.days ?? {})}};
  if (state.session && now >= state.session.end) close(state, state.session.end);
  switch (command.type) {
    case "read": break;
    case "start":
      if (!MINUTES.includes(command.minutes)) throw new Error("허용되지 않은 시간");
      if (state.session) throw new Error("먼저 진행 중인 세션을 끝내세요.");
      state.session = {start: now, end: now + command.minutes * 60_000};
      break;
    case "stop": close(state, now); break;
    case "reset": return initial();
    default: throw new Error("알 수 없는 명령");
  }
  const dates = new Set(recentDays(now, KEEP_DAYS));
  for (const key of Object.keys(state.days)) {
    if (!dates.has(key)) delete state.days[key];
  }
  return state;
}
