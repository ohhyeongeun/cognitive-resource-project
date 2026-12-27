const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { build } = require('./build.js');
const engine = require('./core.js');
const readJson = file => JSON.parse(fs.readFileSync(path.join(__dirname, file), 'utf8'));

test('valid bundled levels and playable first level', () => {
  const {main, daily} = readJson('levels.json');
  assert.ok(main.length >= 50 && daily.length >= 30);
  const solved = engine.solve(main[0]);
  assert.equal(solved.ok, true);
  const state = engine.start(main[0]);
  for (const move of solved.path) engine.tap(state, move);
  assert.equal(state.status, 'win');
});

test('reproducible offline build with monetization off', () => {
  const html = build();
  assert.equal(html, build());
  assert.ok(html.includes('"monetization":"off"'));
  assert.doesNotMatch(html, /\/\*(CORE|GENLIB|LEVELS|BUILD)\*\//);
  assert.doesNotMatch(html, /<(script|link|iframe|img|audio|video)\b[^>]*(src|href)\s*=\s*["']https?:/i);
  assert.doesNotMatch(html, /ca-app-pub-[0-9]+/);
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.ok(scripts.length > 0);
  for (const [, script] of scripts) new vm.Script(script);
});
