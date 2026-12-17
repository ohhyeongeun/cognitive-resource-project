// Optional end-to-end smoke test: Python 3, Node.js, Playwright and Chromium.
const assert = require("node:assert/strict");
const {spawn} = require("node:child_process");
const {once} = require("node:events");
const {chromium} = require("playwright");

(async function main() {
  const server = spawn(process.env.PYTHON || "python3", ["app.py", "--port", "0"], {cwd: __dirname});
  let browser;
  const fail = [];
  let launchTimeout;
  try {
    const [chunk] = await Promise.race([once(server.stdout, "data"),
      new Promise((_, reject) => {launchTimeout=setTimeout(() => reject(new Error("Server launch timed out")), 5000);})]);
    clearTimeout(launchTimeout);
    const address = chunk.toString().match(/http:\/\/127\.0\.0\.1:\d+/)[0];
    browser = await chromium.launch({executablePath: process.env.CHROMIUM || undefined, headless:true});
    const page = await browser.newPage({viewport:{width:360,height:780}});
    page.on("pageerror", e => fail.push(e.message));
    await page.route("**/*", route => {
      if (new URL(route.request().url()).origin !== address) {
        fail.push("External request: " + route.request().url());
        return route.abort();
      }
      return route.continue();
    });
    await page.goto(address);
    assert.equal(await page.getByRole("heading",{name:"주장 검증 노트"}).count(),1);
    await page.waitForFunction(() => document.querySelectorAll("article").length === 3);
    await page.getByLabel("주장·출처·반론 검색").fill("실험");
    assert.equal(await page.locator("article").count(),1);
    await page.getByText("전제·계산·반론 펼치기").press("Enter");
    assert.equal(await page.getByText("제시값 10%p · 허용 오차 0%p", {exact:true}).isVisible(),true);
    assert.equal(await page.getByText("100 × 32 / 50 − 100 × 30 / 50 = 4%p (정확값: 4)", {exact:true}).isVisible(),true);
    await page.getByLabel("주장·출처·반론 검색").fill("");
    await page.getByLabel("산술 검증 상태").selectOption("not_applicable");
    assert.equal(await page.locator("article").count(),1);
    assert.equal(await page.getByRole("status").innerText(),"주장 1건 / 전체 3건");
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),true);
    assert.deepEqual(fail,[]);
    console.log("Chromium "+browser.version()+": 360px viewport, search, filter, keyboard details and verification output passed. No external request.");
  } finally {
    clearTimeout(launchTimeout);
    if(browser) await browser.close();
    server.kill();
  }
})().catch(err=>{console.error(err); process.exitCode=1});
