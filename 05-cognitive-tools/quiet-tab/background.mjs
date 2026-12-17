import {SITES, transition} from "./core.mjs";

const KEY = "quietTabFocusV1";
let queue = Promise.resolve();
function serial(task) {
  const result = queue.then(task);
  queue = result.catch(() => {});
  return result;
}

async function syncSites() {
  const existing = new Set((await chrome.scripting.getRegisteredContentScripts()).map(x => x.id));
  for (const [site, pattern] of Object.entries(SITES)) {
    const id = "quiet-" + site;
    const allowed = await chrome.permissions.contains({origins: [pattern]});
    if (allowed && !existing.has(id)) {
      await chrome.scripting.registerContentScripts([{
        id, matches: [pattern], js: ["feed.js"], css: ["feed.css"],
        runAt: "document_start", persistAcrossSessions: true
      }]);
    } else if (!allowed && existing.has(id)) {
      await chrome.scripting.unregisterContentScripts({ids: [id]});
    }
  }
}
function syncQuietly() { serial(syncSites).catch(console.warn); }
chrome.runtime.onStartup.addListener(syncQuietly);
chrome.runtime.onInstalled.addListener(syncQuietly);
chrome.permissions.onAdded.addListener(syncQuietly);
chrome.permissions.onRemoved.addListener(syncQuietly);

chrome.runtime.onMessage.addListener((command, sender, reply) => {
  if (sender.url !== chrome.runtime.getURL("popup.html") || !command) return;
  serial(async () => {
    if (command.type === "syncSites") { await syncSites(); return null; }
    const { [KEY]: old } = await chrome.storage.local.get(KEY);
    const now = Date.now();
    const next = transition(old, command, now);
    if (JSON.stringify(old) !== JSON.stringify(next)) await chrome.storage.local.set({[KEY]: next});
    return next;
  }).then(state => reply({ok: true, state}), err => reply({ok:false,error:String(err.message)}));
  return true;
});
