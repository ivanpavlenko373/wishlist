const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const I18N = require('../docs/js/i18n.js');
const christmas = require('../docs/themes/christmas.json');
const { createGas } = require('./gas-mock.js');

const docs = path.join(__dirname, '..', 'docs');

test('український та англійський словники мають однакові ключі', () => {
  assert.deepStrictEqual(Object.keys(I18N.en).sort(), Object.keys(I18N.uk).sort());
  for (const lang of ['uk', 'en']) {
    for (const [key, value] of Object.entries(I18N[lang])) assert.ok(value && typeof value === 'string', lang + ':' + key);
  }
});

test('однакові параметри в обох мовах', () => {
  const params = (s) => (s.match(/\{\w+\}/g) || []).sort().join();
  for (const key of Object.keys(I18N.uk)) assert.strictEqual(params(I18N.en[key]), params(I18N.uk[key]), key);
});

test('усі ключі, які використовує сайт, є у словнику', () => {
  const used = new Set();
  for (const file of fs.readdirSync(path.join(docs, 'js'))) {
    const text = fs.readFileSync(path.join(docs, 'js', file), 'utf8');
    for (const m of text.matchAll(/\bt\('([a-zA-Z]+\.[a-zA-Z0-9]+)'/g)) used.add(m[1]);
    for (const m of text.matchAll(/'((?:admin|wish|home|common|err|xmas|lang)\.[a-zA-Z0-9]+)'/g)) used.add(m[1]);
  }
  for (const file of fs.readdirSync(docs).filter((f) => f.endsWith('.html'))) {
    const text = fs.readFileSync(path.join(docs, file), 'utf8');
    for (const m of text.matchAll(/data-i18n(?:-title)?="([^"]+)"/g)) used.add(m[1]);
  }
  assert.ok(used.size > 100);
  for (const key of used) assert.ok(key in I18N.uk, 'немає ключа ' + key);
  for (const key of Object.keys(I18N.uk)) assert.ok(used.has(key), 'зайвий ключ ' + key);
});

test('тексти різдвяної теми збігаються у файлі теми, словнику та бекенді', () => {
  assert.strictEqual(I18N.uk['xmas.name'], christmas.name);
  assert.strictEqual(I18N.uk['xmas.greeting'], christmas.texts.greeting);
  assert.strictEqual(I18N.uk['xmas.subtitle'], christmas.texts.subtitle);
  assert.strictEqual(I18N.uk['xmas.submitButton'], christmas.texts.submitButton);
  assert.strictEqual(I18N.uk['xmas.successMessage'], christmas.texts.successMessage);
  assert.strictEqual(I18N.uk['xmas.emailHeading'], christmas.email.heading);
  assert.strictEqual(I18N.uk['xmas.emailIntro'], christmas.email.intro);
  const backend = createGas().context.CHRISTMAS_EMAIL_EN;
  assert.strictEqual(I18N.en['xmas.emailHeading'], backend.heading);
  assert.strictEqual(I18N.en['xmas.emailIntro'], backend.intro);
});

test('у файлах сайту немає вбудованих скриптів, обробників і зовнішніх ресурсів', () => {
  for (const file of fs.readdirSync(docs).filter((f) => f.endsWith('.html'))) {
    const html = fs.readFileSync(path.join(docs, file), 'utf8');
    assert.ok(!/<script(?![^>]*\bsrc=)[^>]*>/.test(html), file + ': вбудований скрипт');
    assert.ok(!/\son[a-z]+\s*=/.test(html), file + ': вбудований обробник');
    assert.ok(!/(src|href)="(https?:)?\/\//.test(html), file + ': зовнішній ресурс');
    assert.ok(html.includes('Content-Security-Policy'), file + ': немає CSP');
  }
  for (const file of fs.readdirSync(path.join(docs, 'js'))) {
    const js = fs.readFileSync(path.join(docs, 'js', file), 'utf8');
    assert.ok(!/\.innerHTML\s*=|insertAdjacentHTML|document\.write|\beval\(/.test(js), file + ': небезпечна вставка HTML');
    if (file !== 'i18n.js') assert.ok(!/localStorage\.setItem\((?!LANG_KEY)/.test(js), file + ': запис у localStorage');
  }
});
