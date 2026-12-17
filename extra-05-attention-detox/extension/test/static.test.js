// SPDX-License-Identifier: Apache-2.0
// 매니페스트와 소스가 '로컬 전용' 약속을 지키는지 정적으로 확인한다.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const dir = path.join(__dirname, '..');
const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
const sources = fs.readdirSync(dir).filter((f) => /\.(js|html)$/.test(f));

test('Manifest V3, 최소 권한', () => {
  assert.equal(manifest.manifest_version, 3);
  assert.deepEqual([...manifest.permissions].sort(), ['alarms', 'idle', 'storage']);
  for (const p of ['tabs', 'history', 'webRequest', 'webNavigation', 'cookies', '<all_urls>', 'downloads']) {
    assert.ok(!manifest.permissions.includes(p), p);
  }
  assert.ok(!manifest.optional_permissions, 'optional_permissions 없음');
  assert.ok(manifest.host_permissions.every((h) => /^https:\/\/(www\.|m\.)?(youtube|instagram|x|twitter)\.com\/\*$/.test(h)));
});

test('콘텐츠 스크립트는 호스트 권한과 같은 사이트에서만 돈다', () => {
  const matches = manifest.content_scripts.flatMap((c) => c.matches).sort();
  assert.deepEqual(matches, [...manifest.host_permissions].sort());
  assert.deepEqual(manifest.content_scripts[0].js, ['core.js', 'content.js']);
});

test('Chrome·Firefox 겸용 백그라운드 선언', () => {
  assert.equal(manifest.background.service_worker, 'background.js');
  assert.deepEqual(manifest.background.scripts, ['core.js', 'background.js']);
  assert.ok(manifest.browser_specific_settings.gecko.id);
  assert.deepEqual(manifest.browser_specific_settings.gecko.data_collection_permissions, { required: ['none'] });
});

test('매니페스트와 HTML이 가리키는 파일이 모두 있다', () => {
  const refs = new Set([
    manifest.background.service_worker, ...manifest.background.scripts,
    ...manifest.content_scripts.flatMap((c) => c.js), manifest.action.default_popup,
    ...manifest.web_accessible_resources.flatMap((w) => w.resources),
  ]);
  for (const f of sources.filter((f) => f.endsWith('.html'))) {
    const html = fs.readFileSync(path.join(dir, f), 'utf8');
    for (const m of html.matchAll(/(?:src|href)="([^"]+)"/g)) refs.add(m[1]);
  }
  for (const r of refs) assert.ok(fs.existsSync(path.join(dir, r)), r);
});

test('네트워크 API를 쓰지 않는다', () => {
  for (const f of sources) {
    const code = fs.readFileSync(path.join(dir, f), 'utf8');
    for (const re of [/\bfetch\s*\(/, /XMLHttpRequest/, /WebSocket/, /sendBeacon/, /EventSource/, /importScripts\(\s*['"]https?:/]) {
      assert.doesNotMatch(code, re, `${f}: ${re}`);
    }
    // 외부 주소를 불러오는 태그·속성이 없다
    assert.doesNotMatch(code, /(?:src|href)\s*=\s*["']https?:/i, f);
  }
});

test('기록 삭제는 리포트가 직접 지우지 않고 백그라운드 큐를 거친다', () => {
  const report = fs.readFileSync(path.join(dir, 'report.js'), 'utf8');
  assert.match(report, /sendMessage\(\{ type: 'clear_events' \}\)/);
  assert.doesNotMatch(report, /storage\.local\.set\(\{ events:/,
    '직접 지우면 진행 중인 기록 쓰기가 지운 기록을 되살릴 수 있다');
  const background = fs.readFileSync(path.join(dir, 'background.js'), 'utf8');
  assert.match(background, /case 'clear_events':/);
});

test('확장 페이지에 인라인 스크립트가 없다 (MV3 CSP)', () => {
  for (const f of sources.filter((f) => f.endsWith('.html'))) {
    const html = fs.readFileSync(path.join(dir, f), 'utf8');
    for (const m of html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)) {
      assert.match(m[1], /src=/, `${f}: 인라인 스크립트`);
      assert.equal(m[2].trim(), '', f);
    }
    assert.doesNotMatch(html, /\son[a-z]+=/i, `${f}: 인라인 이벤트 핸들러`);
  }
});
