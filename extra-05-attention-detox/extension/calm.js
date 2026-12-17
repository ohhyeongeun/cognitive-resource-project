// SPDX-License-Identifier: Apache-2.0
'use strict';
(async function () {
  const api = globalThis.browser || globalThis.chrome;
  const Core = globalThis.DetoxCore;
  try {
    const { events = [] } = await api.storage.local.get('events');
    const today = Core.weeklyReport(events, Date.now(), 1).days[0];
    if (today.gaveUp > 0) {
      document.getElementById('msg').textContent =
        `오늘 대기 화면에서 ${today.gaveUp}번 돌아왔어요. 이 탭은 닫아도 됩니다.`;
    }
  } catch (_) { /* 기록을 못 읽어도 페이지는 보여 준다 */ }
})();
