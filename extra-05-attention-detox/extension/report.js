// SPDX-License-Identifier: Apache-2.0
'use strict';
(async function () {
  const api = globalThis.browser || globalThis.chrome;
  const Core = globalThis.DetoxCore;
  const $ = (id) => document.getElementById(id);

  async function render() {
    const { events = [] } = await api.storage.local.get('events');
    const now = Date.now();
    const html = Core.reportHtml(Core.weeklyReport(events, now, 7), now);
    $('view').srcdoc = html;
    return { events, html, now };
  }

  function download(name, text, type) {
    const url = URL.createObjectURL(new Blob([text], { type }));
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  let current = await render();
  $('save').addEventListener('click', async () => {
    current = await render();
    download(`focus-report-${Core.dayKey(current.now)}.html`, current.html, 'text/html');
  });
  $('csv').addEventListener('click', async () => {
    current = await render();
    const cols = ['t', 'type', 'site', 'surface', 'delay', 'waited'];
    const lines = [cols.join(',')].concat(current.events.map((e) =>
      cols.map((c) => (c === 't' ? new Date(e.t).toISOString() : (e[c] ?? ''))).join(',')));
    download(`focus-events-${Core.dayKey(current.now)}.csv`, lines.join('\n'), 'text/csv');
  });
  $('clear').addEventListener('click', async () => {
    if (!window.confirm('이 브라우저에 저장된 집중 기록을 모두 지울까요? 되돌릴 수 없습니다.')) return;
    // 직접 지우면 백그라운드에서 진행 중인 기록 쓰기가 지운 기록을 되살릴 수 있다.
    // 백그라운드의 기록 큐를 거쳐 지우고, 확인 응답을 받은 뒤에만 성공으로 표시한다.
    $('clear').disabled = true;
    let res = null;
    try {
      res = await api.runtime.sendMessage({ type: 'clear_events' });
    } catch (_) { /* 아래에서 실패로 표시 */ }
    $('clear').disabled = false;
    if (!res || !res.ok) {
      $('status').textContent = '기록을 지우지 못했어요. 잠시 뒤 다시 시도해 주세요.';
      return;
    }
    current = await render();
    $('status').textContent = '기록을 지웠어요.';
  });
})();
