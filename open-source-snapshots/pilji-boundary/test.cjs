const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { build } = require('./build.js');
const engine = require('./core.js');
const readJson = file => JSON.parse(fs.readFileSync(path.join(__dirname, file), 'utf8'));

test('valid bundled levels and playable first level', () => {
  const data = ['levels.json', 'levels_hw.json', 'levels_x.json'].flatMap(readJson);
  assert.equal(data.length, 100);
  const d = data[0];
  const level = { n: d.n, tiles: [...d.t].map(Number), markers: d.m.map(([cell, area, rect]) => ({cell, area, rect})), hasRoad: !!d.road };
  assert.equal(engine.check(level, d.sol.split(',').map(Number)).done, true);
});

test('reproducible offline build with monetization off', () => {
  const html = build();
  assert.equal(html, build());
  assert.ok(html.includes('"mon":"off"'));
  assert.doesNotMatch(html, /\/\*(CORE|GENLIB|LEVELS|BUILD)\*\//);
  assert.doesNotMatch(html, /<(script|link|iframe|img|audio|video)\b[^>]*(src|href)\s*=\s*["']https?:/i);
  assert.doesNotMatch(html, /ca-app-pub-[0-9]+/);
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.ok(scripts.length > 0);
  for (const [, script] of scripts) new vm.Script(script);
});
