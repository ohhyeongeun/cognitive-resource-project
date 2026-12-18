'use strict';
const assert=require('node:assert/strict');
const { chromium }=require('playwright');
const {readFileSync}=require('node:fs');
const {createServer}=require('node:http');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const map={'/kit/':'index.html','/kit/index.html':'index.html','/kit/sw.js':'sw.js','/kit/manifest.webmanifest':'manifest.webmanifest','/kit/icon-192.png':'icon-192.png','/kit/icon-512.png':'icon-512.png'};
const types={html:'text/html; charset=utf-8',js:'text/javascript',webmanifest:'application/manifest+json',png:'image/png'};
let breakInstall=false;
const server=createServer((req,res)=>{
  const fname=map[req.url];
  if(!fname||breakInstall&&fname==='icon-512.png'){res.writeHead(404).end();return;}
  const ext=fname.split('.').pop();
  res.setHeader('Content-Type',types[ext]);res.setHeader('Cache-Control','no-store');
  res.end(readFileSync(join(__dirname,fname)));
});
async function main(){
  await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
  const root='http://127.0.0.1:'+server.address().port+'/kit/';
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM||undefined});
  try {
    const ctx=await browser.newContext({viewport:{width:360,height:740}});
    const page=await ctx.newPage();
    await page.goto(root);
    await page.locator('#status').getByText('오프라인 준비 완료', {exact:false}).waitFor();
    await page.getByRole('link',{name:'수돗물 안내'}).click();
    assert.equal(new URL(page.url()).hash,'#water');
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    assert.equal(await page.getByRole('link',{name:'119',exact:true}).getAttribute('href'),'tel:119');
    await page.locator('#meeting').fill('테스트 약속 장소, 오늘 확인');
    await page.locator('#save').click();
    assert.match(await page.locator('#note-status').textContent(),/저장했습니다/);
    await ctx.setOffline(true);
    await page.goto(root);
    assert.equal(await page.locator('#meeting').inputValue(),'테스트 약속 장소, 오늘 확인');
    assert.match(await page.locator('#status').textContent(),/오프라인 준비 완료/);
    await page.locator('#clear').click();
    await page.reload();
    assert.equal(await page.locator('#meeting').inputValue(),'');
    const file=await ctx.newPage();
    await file.goto(pathToFileURL(join(__dirname,'index.html')).href);
    assert.match(await file.locator('#status').textContent(),/HTML 파일/);
    assert.equal(await file.locator('#save').isDisabled(),true);
    assert.equal(await file.locator('#water h2').textContent(),'수돗물 오염 공지');
    await ctx.close();
    const broken=await browser.newContext();
    breakInstall=true;
    const p=await broken.newPage();
    await p.goto(root);
    await p.locator('#status').getByText('오프라인 준비에 실패', {exact:false}).waitFor();
    assert.equal(await p.evaluate(()=>navigator.serviceWorker.controller===null),true);
    await broken.close();
    console.log('PASS: install, cache-miss failure, 360px navigation, 119 link, local save & deletion, offline reload, and standalone HTML.');
  } finally {await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;}).finally(()=>server.close());
