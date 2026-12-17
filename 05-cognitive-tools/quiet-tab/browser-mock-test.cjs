const {chromium} = require("playwright");
const {strict:assert} = require("node:assert");
const {readFile} = require("node:fs/promises");
const {join} = require("node:path");
(async () => {
  const {transition} = await import("./core.mjs");
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM || undefined,headless:true});
  try {
    const context = await browser.newContext({acceptDownloads:true,serviceWorkers:"block"});
    const page = await context.newPage();
    let state;
    let fakeNow = new Date(2026,11,17,13,0).getTime();
    await page.exposeFunction("quietTestSend", async command => {
      try {
        if (command.type === "syncSites") return {ok:true,state:null};
        state = transition(state,command,fakeNow);
        return {ok:true,state};
      } catch (err) { return {ok:false,error:err.message}; }
    });
    const grants = new Set();
    await page.exposeFunction("quietTestPermission", ({type,origin}) => {
      if (type === "request") { grants.add(origin); return true; }
      if (type === "remove") return grants.delete(origin);
      return grants.has(origin);
    });
    await page.addInitScript(now => {
      Date.now = () => now;
      window.chrome = {
        runtime:{sendMessage: payload => window.quietTestSend(payload)},
        permissions: Object.fromEntries(["contains","request","remove"].map(type =>
          [type, ({origins:[origin]}) => window.quietTestPermission({type,origin})]))
      };
    }, fakeNow);
    await page.route("**/*", async route => {
      const u = new URL(route.request().url());
      const files = {
        "/popup.html":"text/html;charset=utf-8", "/popup.css":"text/css",
        "/popup.mjs":"text/javascript;charset=utf-8","/core.mjs":"text/javascript;charset=utf-8"
      };
      if (u.hostname === "quiet-tab.test" && Object.hasOwn(files,u.pathname)) {
        return route.fulfill({contentType:files[u.pathname],body:await readFile(join(__dirname,u.pathname.slice(1)))});
      }
      if (u.hostname === "www.youtube.com") {
        return route.fulfill({contentType:"text/html",body:"<!doctype html><title>Fixture</title><ytd-browse page-subtype='home'><ytd-rich-grid-renderer data-test='home'>Home feed</ytd-rich-grid-renderer></ytd-browse><ytd-shorts data-test='shorts'>Shorts</ytd-shorts><div data-test='search'>Search box</div>"});
      }
      return route.abort();
    });
    await page.goto("https://quiet-tab.test/popup.html");
    await page.getByRole("button",{name:"시작",exact:true}).click();
    await page.getByText("집중 세션 진행 중",{exact:true}).waitFor();
    await page.reload();
    await page.getByText("집중 세션 진행 중",{exact:true}).waitFor();
    fakeNow += 65_000;
    await page.getByRole("button",{name:"끝내고 기록"}).click();
    await page.getByText("집중 세션을 기록했습니다.",{exact:true}).waitFor();
    assert.match(await page.locator("#days tr").first().textContent(),/1분 5초/);
    assert.equal(await page.locator("#days tr").count(),7);
    const yt = page.getByRole("checkbox",{name:"YouTube 홈·Shorts"});
    await yt.check();
    await page.getByText("이 사이트 탭을 새로고침하면 적용됩니다.",{exact:true}).waitFor();
    assert.equal(grants.has("https://www.youtube.com/*"),true);
    await yt.uncheck();
    assert.equal(grants.has("https://www.youtube.com/*"),false);
    const dl = page.waitForEvent("download");
    await page.getByRole("button",{name:"30일 CSV"}).click();
    const csv = await readFile(await (await dl).path(),"utf8");
    assert.match(csv,/date,elapsed_seconds/);
    assert.match(csv,/2026-12-17,65/);
    assert.equal(csv.split("\r\n").length,31);
    page.once("dialog", dialog => dialog.accept());
    await page.getByRole("button",{name:"집중 기록 삭제"}).click();
    await page.getByText("집중 기록을 삭제했습니다. 피드 설정은 유지됩니다.",{exact:true}).waitFor();
    assert.deepEqual(state,{session:null,days:{}});
    await page.goto("https://www.youtube.com/");
    assert.equal(await page.locator("[data-test=home]").isVisible(),true);
    await page.addScriptTag({path:join(__dirname,"feed.js")});
    await page.addStyleTag({path:join(__dirname,"feed.css")});
    await page.locator("[data-test=home]").waitFor({state:"hidden"});
    assert.equal(await page.locator("[data-test=search]").isVisible(),true);
    await page.evaluate(()=>history.pushState({}, "", "/shorts/preview"));
    await page.locator("[data-test=shorts]").waitFor({state:"hidden"});
    await page.evaluate(()=>history.pushState({}, "", "/watch?v=preview"));
    await page.locator("[data-test=shorts]").waitFor({state:"visible"});
    console.log("PASS: Chromium popup UI; Chromium API stubs; start/reload/stop, time totals, grants, CSV download, history reset, fixture CSS + navigation");
  } finally { await browser.close(); }
})().catch(err=>{console.error(err);process.exitCode=1});
