// 사이트 점검: 외부 의존성 없이 Node로 실행 (node tests/check.mjs)
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const pages = readdirSync(root).filter((f) => f.endsWith(".html"));
const errors = [];
const fail = (file, msg) => errors.push(`${file}: ${msg}`);

if (pages.length === 0) fail("(root)", "HTML 페이지가 없습니다");

for (const file of pages) {
  const html = readFileSync(join(root, file), "utf8");

  if (!/<html lang="ko">/.test(html)) fail(file, '<html lang="ko"> 가 없습니다');
  if (!/<title>[^<]+<\/title>/.test(html)) fail(file, "<title> 이 없습니다");
  if (!/<meta name="description" content="[^"]+">/.test(html)) fail(file, "meta description 이 없습니다");
  if (!html.includes("data-fiction-notice")) fail(file, "가상 사이트 안내 띠가 없습니다");
  if (!html.includes("가상 회사")) fail(file, "'가상 회사' 문구가 없습니다");
  if (!/<a class="skip-link" href="#main">/.test(html)) fail(file, "본문 건너뛰기 링크가 없습니다");
  if (!html.includes('id="main"')) fail(file, 'id="main" 이 없습니다');

  // 폼은 데모만: 전송 주소·방식이 없어야 하고 data-demo 표시가 있어야 함
  for (const m of html.matchAll(/<form\b[^>]*>/g)) {
    const tag = m[0];
    if (/\saction=/.test(tag) || /\smethod=/.test(tag)) fail(file, `폼에 action/method 가 있습니다: ${tag}`);
    if (!/\sdata-demo\b/.test(tag)) fail(file, `data-demo 없는 폼: ${tag}`);
  }
  // 실제 개인정보를 받는 입력 형식 금지
  if (/<input[^>]+type="(password|email|tel)"/.test(html)) fail(file, "개인정보 입력칸(password/email/tel)이 있습니다");

  // 외부 리소스 금지, 내부 링크는 실제 파일이 있어야 함
  for (const m of html.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
    const url = m[1];
    if (/^(https?:)?\/\//.test(url)) { fail(file, `외부 주소를 씁니다: ${url}`); continue; }
    if (url.startsWith("#") || url.startsWith("mailto:")) continue;
    const path = url.split("#")[0].split("?")[0];
    if (path && !existsSync(join(root, path))) fail(file, `없는 파일로 연결됩니다: ${url}`);
  }

  // 같은 페이지 안 # 링크 대상 확인
  for (const m of html.matchAll(/href="#([^"]+)"/g)) {
    if (!html.includes(`id="${m[1]}"`)) fail(file, `#${m[1]} 대상이 없습니다`);
  }

  // 모든 페이지가 메뉴의 모든 페이지로 연결되는지
  for (const other of pages) {
    if (other !== "404.html" && !html.includes(`href="${other}"`)) fail(file, `메뉴에 ${other} 링크가 없습니다`);
  }
}

// 스크립트는 네트워크 요청을 하지 않아야 함
const js = readFileSync(join(root, "assets/main.js"), "utf8");
for (const bad of ["fetch(", "XMLHttpRequest", "sendBeacon", "WebSocket", "localStorage", "document.cookie"]) {
  if (js.includes(bad)) fail("assets/main.js", `금지된 API 사용: ${bad}`);
}

if (errors.length) {
  console.error(`점검 실패 ${errors.length}건\n- ` + errors.join("\n- "));
  process.exit(1);
}
console.log(`점검 통과: ${pages.length}개 페이지`);
