// SPDX-License-Identifier: Apache-2.0
'use strict';
(async function () {
  const api = globalThis.browser || globalThis.chrome;
  const Core = globalThis.DetoxCore;
  const $ = (id) => document.getElementById(id);
  const { settings: stored, events = [] } = await api.storage.local.get(['settings', 'events']);
  const settings = Object.assign({}, Core.DEFAULT_SETTINGS, stored || {});
  settings.sites = Object.assign({}, Core.DEFAULT_SETTINGS.sites, (stored && stored.sites) || {});

  const today = Core.weeklyReport(events, Date.now(), 1).days[0];
  $('attempts').textContent = String(today.attempts);
  $('defense').textContent = today.defenseRate === null ? '–' : Math.round(today.defenseRate * 100) + '%';
  $('focus').textContent = String(today.longestFocusMin);

  const save = () => api.storage.local.set({ settings });
  for (const [key, label] of Object.entries(Core.SITE_LABELS)) {
    const row = document.createElement('label');
    row.className = 'row';
    const span = document.createElement('span');
    span.textContent = `${label} 피드에 대기 화면`;
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.checked = settings.sites[key] !== false;
    box.addEventListener('change', () => { settings.sites[key] = box.checked; save(); });
    row.append(span, box);
    $('sites').append(row);
  }
  const bind = (id, key) => {
    $(id).checked = !!settings[key];
    $(id).addEventListener('change', () => { settings[key] = $(id).checked; save(); });
  };
  bind('gray', 'grayscaleAfterContinue');
  bind('shorts', 'hideShortsShelves');
  bind('related', 'hideWatchSidebar');
  $('report').addEventListener('click', () => {
    api.tabs.create({ url: api.runtime.getURL('report.html') });
    window.close();
  });
})();
