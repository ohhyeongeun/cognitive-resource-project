import {test} from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import vm from "node:vm";
import {initial, transition, dayKey, recentDays, SITES} from "./core.mjs";
const d = new Date(2026, 11, 3, 9).getTime();
test("allows only the declared timer presets", () => {
  assert.throws(() => transition(initial(), {type:"start",minutes:0},d), /허용/);
  assert.throws(() => transition(initial(), {type:"start",minutes:"25"},d), /허용/);
  const running = transition(initial(), {type:"start",minutes:25},d);
  assert.equal(running.session.end, d + 25 * 60000);
  assert.throws(() => transition(running,{type:"start",minutes:10},d+1000), /진행 중/);
});
test("re-opening after the deadline settles exactly once, capped at the requested duration", () => {
  const running = transition(initial(),{type:"start",minutes:10},d);
  const after = transition(JSON.parse(JSON.stringify(running)),{type:"read"},d+3600_000);
  assert.equal(after.session,null);
  assert.equal(after.days[dayKey(d)],600_000);
  assert.deepEqual(transition(after,{type:"read"},d+3600_001),after);
});
test("ending early credits only elapsed milliseconds", () => {
  const state = transition(transition(initial(),{type:"start",minutes:10},d),{type:"stop"},d+69_130);
  assert.deepEqual(state,{session:null,days:{[dayKey(d)]:69_130}});
});
test("time crossing midnight is assigned to the right dates", () => {
  const start = new Date(2026, 11, 3, 23, 57).getTime();
  const run = transition(initial(),{type:"start",minutes:10},start);
  const end = start+7*60_000;
  const stopped = transition(run,{type:"stop"},end);
  assert.equal(stopped.days[dayKey(start)],3*60_000);
  assert.equal(stopped.days[dayKey(end)],4*60_000);
});
test("old data is pruned to the most recent 30 local dates", () => {
  const dates = recentDays(d, 31);
  const result = transition({session:null,days:{[dates[0]]:5000,[dates[29]]:900,[dates[30]]:700}},{type:"read"},d);
  assert.deepEqual(result.days,{[dates[0]]:5000,[dates[29]]:900});
});
test("clock moving backwards cannot create a negative duration", () => {
  const active = transition(initial(),{type:"start",minutes:10},d);
  assert.deepEqual(transition(active,{type:"stop"},d-1000),initial());
});
test("reset removes active timer and timestamps", () => {
  const running = transition({session:null,days:{[dayKey(d)]:60000}},{type:"start",minutes:10},d);
  assert.deepEqual(transition(running,{type:"reset"},d+1000),initial());
});
test("manifest has no required site access or static injection", async () => {
  const manifest = JSON.parse(await readFile(new URL("./manifest.json", import.meta.url),"utf8"));
  assert.deepEqual(manifest.permissions, ["storage", "scripting"]);
  assert.deepEqual(manifest.optional_host_permissions, Object.values(SITES));
  for (const field of ["content_scripts","host_permissions","externally_connectable","web_accessible_resources"]) {
    assert.equal(Object.hasOwn(manifest,field),false);
  }
});
async function routeTest(host) {
  const values = new Map();
  const events = {};
  const loc = {hostname:host,pathname:"/"};
  const root = {setAttribute(k,v){values.set(k,v)},removeAttribute(k){values.delete(k)}};
  const environment = {
    location:loc,
    document: {documentElement:root,addEventListener(k,fn){events[k]=fn}},
    addEventListener(k,fn){events[k]=fn},
    navigation:{addEventListener(k,fn){events[k]=fn}}
  };
  vm.runInNewContext(await readFile(new URL("./feed.js",import.meta.url),"utf8"),environment);
  return {current:()=>values.get("data-quiet-tab-route"),navigate(p){loc.pathname=p;events.currententrychange()}};
}
test("YouTube CSS is scoped to home and Shorts; watch, search, subscriptions remain untouched", async () => {
  const route = await routeTest("www.youtube.com");
  assert.equal(route.current(),"youtube-home");
  route.navigate("/shorts/k"); assert.equal(route.current(),"youtube-shorts");
  for (const p of ["/watch","/results","/feed/subscriptions","/shortstory","/@abc"]) {
    route.navigate(p); assert.equal(route.current(),undefined);
  }
});
test("Reddit only touches home; other sites never receive CSS markers", async () => {
  const route = await routeTest("www.reddit.com");
  assert.equal(route.current(),"reddit-home");
  for (const p of ["/r/test","/search","/user/test","/r/test/comments/123"]) {
    route.navigate(p); assert.equal(route.current(),undefined);
  }
  assert.equal((await routeTest("example.test")).current(),undefined);
});
test("optional origins alone govern registered content scripts", async () => {
  const registered = new Map();
  const permissions = new Set();
  let handler;
  const ev = {addListener(){}}; 
  globalThis.chrome = {
    runtime: {onInstalled:ev,onStartup:ev,onMessage:{addListener(fn){handler=fn}},getURL:p=>"chrome-extension://test/"+p},
    scripting: {async getRegisteredContentScripts(){return [...registered.values()]},async registerContentScripts(arr){for(const script of arr) registered.set(script.id,script)},async unregisterContentScripts({ids}){for(const id of ids) registered.delete(id)}},
    permissions: {onAdded:ev,onRemoved:ev,async contains({origins}){return permissions.has(origins[0])}}
  };
  try {
    await import("./background.mjs");
    const sync = () => new Promise(resolve => handler({type:"syncSites"},{url:"chrome-extension://test/popup.html"},resolve));
    assert.equal(handler({type:"syncSites"},{url:"https://unrelated.test/"},()=>{}),undefined);
    assert.equal((await sync()).ok,true);
    assert.equal(registered.size,0);
    permissions.add(SITES.youtube);
    assert.equal((await sync()).ok,true);
    assert.deepEqual(registered.get("quiet-youtube").matches,[SITES.youtube]);
    assert.equal(registered.size,1);
    permissions.delete(SITES.youtube);
    assert.equal((await sync()).ok,true);
    assert.equal(registered.size,0);
  } finally { delete globalThis.chrome; }
});
