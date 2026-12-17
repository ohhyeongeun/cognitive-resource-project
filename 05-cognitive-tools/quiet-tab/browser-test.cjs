const {chromium} = require("playwright");
const {strict:assert} = require("node:assert");
const {mkdtemp, rm, readFile} = require("node:fs/promises");
const {tmpdir} = require("node:os");
const {join} = require("node:path");
(async () => {
  const profile = await mkdtemp(join(tmpdir(),"quiet-tab-browser-test-"));
  let browser;
  try {
    browser = await chromium.launchPersistentContext(profile,{
      executablePath:process.env.CHROME || undefined,
      channel:process.env.CHROME ? undefined : "chromium", headless:true,
      args:["--disable-extensions-except="+__dirname,"--load-extension="+__dirname]
    });
    const worker = browser.serviceWorkers()[0] ?? await browser.waitForEvent("serviceworker",{timeout:15000});
    const id = new URL(worker.url()).hostname;
    const popup = await browser.newPage();
    await popup.goto("chrome-extension://"+id+"/popup.html");
    await popup.getByRole("button",{name:"시작",exact:true}).click();
    await popup.getByText("집중 세션 진행 중",{exact:true}).waitFor();
    await popup.reload();
    await popup.getByText("집중 세션 진행 중",{exact:true}).waitFor();
    await popup.getByRole("button",{name:"끝내고 기록"}).click();
    await popup.getByText("집중 세션을 기록했습니다.",{exact:true}).waitFor();
    await popup.locator("#days tr").first().waitFor();
    assert.equal(await popup.locator("#days tr").count(),7);
    const dl = popup.waitForEvent("download");
    await popup.getByRole("button",{name:"30일 CSV"}).click();
    const download = await dl;
    const csv = await readFile(await download.path(),"utf8");
    assert.match(csv,/date,elapsed_seconds/);
    assert.equal(csv.split("\r\n").length,31);
    popup.once("dialog", dialog => dialog.accept());
    await popup.getByRole("button",{name:"집중 기록 삭제"}).click();
    await popup.getByText("집중 기록을 삭제했습니다. 피드 설정은 유지됩니다.",{exact:true}).waitFor();
    const data = await worker.evaluate(()=>chrome.storage.local.get("quietTabFocusV1"));
    assert.deepEqual(data.quietTabFocusV1,{session:null,days:{}});
    assert.deepEqual(await worker.evaluate(()=>chrome.scripting.getRegisteredContentScripts()),[]);
    const target = await browser.newPage();
    await target.route("https://www.youtube.com/**", route => route.fulfill({
      contentType:"text/html",body:"<!doctype html><title>Fixture</title><ytd-browse page-subtype='home'><ytd-rich-grid-renderer data-test='home'>Home feed</ytd-rich-grid-renderer></ytd-browse><ytd-shorts data-test='shorts'>Shorts</ytd-shorts><div data-test='search'>Search box</div>"
    }));
    await target.goto("https://www.youtube.com/");
    assert.equal(await target.locator("[data-test=home]").isVisible(),true);
    await target.addScriptTag({path:join(__dirname,"feed.js")});
    await target.addStyleTag({path:join(__dirname,"feed.css")});
    await target.locator("[data-test=home]").waitFor({state:"hidden"});
    assert.equal(await target.locator("[data-test=search]").isVisible(),true);
    await target.evaluate(()=>history.pushState({}, "", "/shorts/preview"));
    await target.locator("[data-test=shorts]").waitFor({state:"hidden"});
    await target.evaluate(()=>history.pushState({}, "", "/watch?v=preview"));
    await target.locator("[data-test=shorts]").waitFor({state:"visible"});
    console.log("PASS: Chrome extension popup, persisted timer, stop, 7-day table, 30-day CSV, reset, no scripts without permission, isolated DOM path navigation");
  } finally {
    await browser?.close();
    await rm(profile,{recursive:true,force:true});
  }
})().catch(err=>{console.error(err);process.exitCode=1});
