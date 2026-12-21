/*
 * Збирає backend/Code.gs: один файл, який організатор вставляє в редактор Apps Script.
 * Запуск: node tools/build.js
 * Схема тем, різдвяна тема й перевірка беруться з docs/, щоб сайт і бекенд не розходилися.
 */
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8').replace(/\r\n/g, '\n');

function build() {
  const schema = JSON.parse(read('docs/themes/schema.json'));
  const christmas = JSON.parse(read('docs/themes/christmas.json'));
  return [
    '/*',
    ' * Wishlist: бекенд для Google Apps Script.',
    ' * ЦЕЙ ФАЙЛ ЗІБРАНО АВТОМАТИЧНО (node tools/build.js). Не редагуйте його вручну:',
    ' * змінюйте backend/src/*.js, docs/js/theme-core.js і docs/themes/*.json.',
    ' */',
    '',
    '// ===== Схема тем (docs/themes/schema.json) =====',
    'var THEME_SCHEMA = ' + JSON.stringify(schema, null, 2) + ';',
    '',
    '// ===== Різдвяна тема (docs/themes/christmas.json) =====',
    'var CHRISTMAS_THEME = ' + JSON.stringify(christmas, null, 2) + ';',
    '',
    '// ===== docs/js/theme-core.js =====',
    read('docs/js/theme-core.js'),
    '// ===== backend/src/draw.js =====',
    read('backend/src/draw.js'),
    '// ===== backend/src/main.js =====',
    read('backend/src/main.js')
  ].join('\n');
}

if (require.main === module) {
  const out = path.join(root, 'backend', 'Code.gs');
  fs.writeFileSync(out, build());
  console.log('Зібрано backend/Code.gs');
}

module.exports = { build };
