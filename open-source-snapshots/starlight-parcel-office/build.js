const fs = require('node:fs');
const path = require('node:path');
const file = name => path.join(__dirname, name);
const read = name => fs.readFileSync(file(name), 'utf8');

function replaceOnce(source, token, value) {
  if (source.split(token).length !== 2) throw new Error('Missing or duplicate marker: ' + token);
  return source.replace(token, () => value);
}

function build() {
  let html = replaceOnce(read('index.src.html'), '/*CORE*/', read('core.js'));
  const levels = JSON.parse(read('levels.json'));
  const buildMarker = '/*BUILD*/';
  const settings = { version: '1.0.0', monetization: 'off' };
  html = replaceOnce(html, '/*LEVELS*/', JSON.stringify(levels));
  return replaceOnce(html, buildMarker, JSON.stringify(settings));
}

if (require.main === module) fs.writeFileSync(file('index.html'), build());
module.exports = { build };
