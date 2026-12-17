import {SITES, recentDays} from "./core.mjs";
const $ = id => document.getElementById(id);
let state = null;
let busy = false;
let settlePending = false;
let previousSummary = "";

async function request(command) {
  const result = await chrome.runtime.sendMessage(command);
  if (!result?.ok) throw new Error(result?.error || "확장 프로그램과 연결하지 못했습니다.");
  return result.state;
}

function output(ms) {
  const seconds = Math.floor(ms / 1000);
  return `${Math.floor(seconds / 3600)}시간 ${Math.floor(seconds / 60) % 60}분 ${seconds % 60}초`;
}

function render() {
  if (!state) return;
  const running = !!state.session;
  $("start").disabled = busy || running;
  $("stop").disabled = busy || !running;
  $("minutes").disabled = busy || running;
  $("state").textContent = running ? "집중 세션 진행 중" : "새 세션을 시작할 수 있습니다.";
  const summary = recentDays(Date.now()).map(key => [key, state.days[key] || 0]);
  if (previousSummary !== JSON.stringify(summary)) {
    previousSummary = JSON.stringify(summary);
    const rows = summary.map(([key, time]) => {
      const tr = document.createElement("tr");
      const th = document.createElement("th");
      th.scope = "row";
      th.textContent = key;
      const td = document.createElement("td");
      td.textContent = output(time);
      tr.append(th, td);
      return tr;
    });
    $("days").replaceChildren(...rows);
  }
  tick();
}

function tick() {
  const now = Date.now();
  const remaining = Math.max(0, (state?.session?.end ?? now) - now);
  const secs = Math.ceil(remaining / 1000);
  $("clock").textContent = [Math.floor(secs / 60), secs % 60].map(n => String(n).padStart(2, "0")).join(":");
  if (state?.session && !remaining && !settlePending && !busy) {
    settlePending = true;
    command({type:"read"}, "집중 세션을 기록했습니다.")
      .finally(() => { settlePending = false; });
  }
}

async function command(payload, notice = "") {
  if (busy) return;
  busy = true;
  render();
  try {
    state = await request(payload);
    $("notice").textContent = notice;
  } catch (error) { $("notice").textContent = error.message; }
  finally { busy = false; render(); }
}

$("start").addEventListener("click", () => command({type:"start",minutes:Number($("minutes").value)}));
$("stop").addEventListener("click", () => command({type:"stop"}, "집중 세션을 기록했습니다."));
$("reset").addEventListener("click", () => {
  if (confirm("진행 중인 타이머와 이 브라우저에 저장된 집중 기록을 삭제할까요?")) {
    command({type:"reset"}, "집중 기록을 삭제했습니다. 피드 설정은 유지됩니다.");
  }
});
$("export").addEventListener("click", () => {
  const rows = recentDays(Date.now(), 30).map(d => `${d},${Math.floor((state?.days[d] ?? 0) / 1000)}`);
  const url = URL.createObjectURL(new Blob(["\uFEFFdate,elapsed_seconds\r\n" + rows.join("\r\n")], {type:"text/csv;charset=utf-8"}));
  const a = document.createElement("a");
  a.href = url;
  a.download = "quiet-tab-focus.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});
for (const [id, origin] of Object.entries(SITES)) {
  const toggle = $(id);
  const refresh = async () => { toggle.checked = await chrome.permissions.contains({origins:[origin]}); };
  toggle.addEventListener("change", async () => {
    toggle.disabled = true;
    try {
      const on = toggle.checked;
      const accepted = on
        ? await chrome.permissions.request({origins:[origin]})
        : await chrome.permissions.remove({origins:[origin]});
      await request({type:"syncSites"});
      $("notice").textContent = accepted ? "이 사이트 탭을 새로고침하면 적용됩니다." : "사이트 권한을 바꾸지 않았습니다.";
    } catch (error) { $("notice").textContent = error.message; }
    finally {
      try { await refresh(); } catch { /* no privileged page context */ }
      toggle.disabled = false;
    }
  });
  refresh().then(() => { toggle.disabled = false; }, error => { $("notice").textContent = error.message; });
}
command({type:"read"});
setInterval(tick, 500);
