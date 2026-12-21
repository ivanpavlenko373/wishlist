const test = require('node:test');
const assert = require('node:assert');
const ThemeCore = require('../docs/js/theme-core.js');
const schema = require('../docs/themes/schema.json');
const christmas = require('../docs/themes/christmas.json');

const clone = (o) => JSON.parse(JSON.stringify(o));
const validate = (theme) => ThemeCore.validate(theme, schema);

function rejected(change, description) {
  const theme = clone(christmas);
  change(theme);
  const result = validate(theme);
  assert.strictEqual(result.ok, false, 'має бути відхилено: ' + description);
  assert.ok(result.errors.length > 0);
  for (const err of result.errors) assert.strictEqual(typeof err, 'string');
}

test('різдвяна тема проходить перевірку без помилок і попереджень', () => {
  const result = validate(christmas);
  assert.deepStrictEqual(result.errors, []);
  assert.deepStrictEqual(result.warnings, []);
  assert.strictEqual(result.ok, true);
});

test('відхиляє теми зі скриптами', () => {
  rejected((t) => { t.texts.greeting = '<script>alert(1)</script>'; }, 'тег script');
  rejected((t) => { t.texts.subtitle = 'javascript:alert(1)'; }, 'javascript:');
  rejected((t) => { t.name = 'x" onload="alert(1)" <'; }, 'атрибут-обробник');
  rejected((t) => { t.email.intro = 'Привіт &#60;script&#62;'; }, 'HTML-сутності');
  rejected((t) => { t.script = 'alert(1)'; }, 'поле script');
});

test('відхиляє теми з HTML і CSS', () => {
  rejected((t) => { t.texts.greeting = '<b>Вітаємо</b>'; }, 'HTML у тексті');
  rejected((t) => { t.email.heading = '<img src=x onerror=alert(1)>'; }, 'img');
  rejected((t) => { t.colors.accent = 'red; background: url(x)'; }, 'CSS у кольорі');
  rejected((t) => { t.colors.background = 'url(javascript:alert(1))'; }, 'url() у кольорі');
  rejected((t) => { t.colors.text = 'expression(alert(1))'; }, 'expression');
  rejected((t) => { t.texts.subtitle = 'a { color: red }'; }, 'фігурні дужки');
  rejected((t) => { t.fonts.heading = 'Comic Sans MS'; }, 'довільний шрифт');
  rejected((t) => { t.fonts.body = "x'; @import 'evil"; }, '@import');
});

test('відхиляє теми із зайвими полями', () => {
  rejected((t) => { t.extra = 1; }, 'зайве поле верхнього рівня');
  rejected((t) => { t.colors.link = '#ffffff'; }, 'зайвий колір');
  rejected((t) => { t.decor.items[0].onclick = 'x'; }, 'зайве поле декорації');
  rejected((t) => { t.email.html = 'x'; }, 'зайве поле листа');
  rejected((t) => { t.texts.footer = 'x'; }, 'зайвий текст');
  rejected((t) => { t.css = 'body{}'; }, 'поле css');
  rejected((t) => { t.__proto__ = { polluted: true }; t.constructor = 'x'; }, 'constructor');
});

test('відхиляє теми із зовнішніми посиланнями', () => {
  rejected((t) => { t.texts.greeting = 'Дивись https://example.com'; }, 'https');
  rejected((t) => { t.texts.subtitle = 'зайди на www.example.com'; }, 'www');
  rejected((t) => { t.email.intro = 'Наш сайт example.com чекає'; }, 'домен');
  rejected((t) => { t.email.intro = 'Пишіть на boss@example.com'; }, 'електронна адреса');
  rejected((t) => { t.name = '//evil.example/x'; }, 'посилання без протоколу');
  rejected((t) => { t.background.image = 'https://example.com/a.png'; }, 'зображення тла');
  rejected((t) => { t.fonts.url = 'https://fonts.example/css'; }, 'зовнішній шрифт');
  rejected((t) => { t.texts.greeting = 'data:text/html,hi'; }, 'data:');
});

test('SVG приймається лише як дані path і viewBox', () => {
  rejected((t) => { t.decor.items[2].path = '<svg onload=alert(1)>'; }, 'розмітка в path');
  rejected((t) => { t.decor.items[2].path = 'M0 0"/><script>alert(1)</script>'; }, 'вихід з атрибута');
  rejected((t) => { t.decor.items[2].viewBox = '0 0 24 24" onload="x'; }, 'viewBox');
  rejected((t) => { t.decor.items[2].svg = '<svg></svg>'; }, 'поле svg');
  rejected((t) => { delete t.decor.items[2].path; }, 'фігура без path');
  rejected((t) => { t.decor.items[0].emoji = 'abc'; }, 'літери замість емодзі');
  rejected((t) => { delete t.decor.items[0].emoji; }, 'емодзі без значення');
});

test('перевіряє типи, довжини й значення', () => {
  rejected((t) => { t.schemaVersion = 2; }, 'невідома версія');
  rejected((t) => { t.id = 'Has Spaces'; }, 'id');
  rejected((t) => { t.name = ''; }, 'порожня назва');
  rejected((t) => { t.name = 'я'.repeat(61); }, 'задовга назва');
  rejected((t) => { t.colors.text = '#fff'; }, 'короткий колір');
  rejected((t) => { delete t.colors.accent; }, 'немає кольору');
  rejected((t) => { t.colors = 'red'; }, 'colors не об\'єкт');
  rejected((t) => { t.decor.count = 1000; }, 'забагато декорацій');
  rejected((t) => { t.decor.count = 2.5; }, 'дробова кількість');
  rejected((t) => { t.decor.motion = 'spin'; }, 'невідомий рух');
  rejected((t) => { t.decor.items = new Array(7).fill({ kind: 'emoji', emoji: '⭐' }); }, 'забагато видів декорацій');
  rejected((t) => { t.background.type = 'image'; }, 'тип тла');
  rejected((t) => { t.background = { type: 'gradient', color: '#000000' }; }, 'градієнт без другого кольору');
  rejected((t) => { t.background = { type: 'pattern', color: '#000000' }; }, 'візерунок без назви');
  rejected((t) => { t.shape.radius = '12px'; }, 'довільне заокруглення');
  rejected((t) => { t.texts.greeting = 'я'.repeat(5000); }, 'задовгий текст');
  rejected((t) => { t.texts.subtitle = 'я'.repeat(25000); }, 'завелика тема');
  assert.strictEqual(validate(null).ok, false);
  assert.strictEqual(validate([]).ok, false);
  assert.strictEqual(validate('тема').ok, false);
});

test('низький контраст: попередження та автоматичне виправлення', () => {
  const theme = clone(christmas);
  theme.colors.text = '#eeeeee';
  theme.colors.onAccent = '#c0392b';
  theme.email.buttonText = '#b3261e';
  const result = validate(theme);
  assert.strictEqual(result.ok, true, 'контраст лише попереджає');
  assert.deepStrictEqual(result.warnings.map((w) => w.path).sort(), ['colors.onAccent', 'colors.text', 'email.buttonText']);
  const fixed = ThemeCore.fixContrast(theme);
  const after = validate(fixed);
  assert.strictEqual(after.ok, true);
  assert.deepStrictEqual(after.warnings, []);
  assert.strictEqual(theme.colors.text, '#eeeeee', 'оригінал не змінено');
});

test('контраст рахується за WCAG', () => {
  assert.strictEqual(Math.round(ThemeCore.contrast('#000000', '#ffffff')), 21);
  assert.strictEqual(ThemeCore.contrast('#777777', '#777777'), 1);
  assert.ok(ThemeCore.contrast('#767676', '#ffffff') >= 4.5);
  assert.ok(ThemeCore.contrast('#777777', '#ffffff') < 4.5);
});

test('знаходить JSON серед тексту й позначок блоку коду', () => {
  const json = JSON.stringify(christmas, null, 2);
  const cases = [
    json,
    'Ось ваша тема:\n```json\n' + json + '\n```\nСподіваюся, сподобається!',
    '```\n' + json + '\n```',
    'Звісно! { це не JSON } А ось тема: ' + json + ' Гарного свята {}',
    '\uFEFF  ' + JSON.stringify(christmas) + '   '
  ];
  for (const text of cases) {
    const found = ThemeCore.extractJson(text);
    assert.deepStrictEqual(found.theme, christmas);
  }
  const tricky = clone(christmas);
  tricky.texts.greeting = 'Дужки } та " лапки \\ тут';
  assert.deepStrictEqual(ThemeCore.extractJson('текст ' + JSON.stringify(tricky) + ' текст').theme, tricky);
});

test('пояснює, коли JSON немає або він пошкоджений', () => {
  assert.ok(ThemeCore.extractJson('').error);
  assert.ok(ThemeCore.extractJson('просто текст без теми').error);
  assert.ok(ThemeCore.extractJson('{"schemaVersion": 1, "colors": {').error);
  assert.ok(ThemeCore.extractJson('[1, 2, 3]').error);
  assert.match(ThemeCore.extractJson('', 'en').error, /empty/);
});

test('промт самодостатній і збирається зі схеми та різдвяної теми', () => {
  const prompt = ThemeCore.buildPrompt({
    schema, example: christmas, idea: 'День компанії, космос', mood: 'урочистий', colors: 'синій', wishes: 'більше зірок', eventName: 'Свято 2027'
  });
  assert.ok(prompt.includes('День компанії, космос'));
  assert.ok(prompt.includes('Свято 2027'));
  assert.ok(prompt.includes(JSON.stringify(schema, null, 2)), 'повна схема');
  assert.ok(prompt.includes(JSON.stringify(christmas, null, 2)), 'приклад');
  assert.ok(prompt.includes('4.5:1'));
  assert.ok(prompt.includes('лише JSON'));
  for (const font of schema.definitions.font.enum) assert.ok(prompt.includes(font));
  assert.ok(prompt.includes('fall, rise, twinkle, none'));
  assert.ok(prompt.includes('українською мовою'));
  assert.ok(ThemeCore.buildPrompt({ schema, example: christmas, idea: 'x', textLang: 'en' }).includes('англійською мовою'));
});

test('промт для виправлення містить перелік помилок і тему', () => {
  const prompt = ThemeCore.buildFixPrompt({ schema, example: christmas, errors: ['Помилка один', 'Помилка два'], json: '{"id":"x"}' });
  assert.ok(prompt.includes('1. Помилка один'));
  assert.ok(prompt.includes('2. Помилка два'));
  assert.ok(prompt.includes('{"id":"x"}'));
  assert.ok(prompt.includes(JSON.stringify(schema, null, 2)));
});

test('повідомлення про помилки є українською та англійською', () => {
  const theme = clone(christmas);
  theme.extra = 1;
  assert.match(ThemeCore.validate(theme, schema).errors[0], /Невідоме поле/);
  assert.match(ThemeCore.validate(theme, schema, 'en').errors[0], /Unknown field/);
});

test('лист екранує текст і пропускає лише http(s) посилання', () => {
  const html = ThemeCore.buildEmailHtml(christmas, '<b>Заголовок</b>', [
    { type: 'p', text: '<script>alert(1)</script> & "лапки"' },
    { type: 'list', items: [
      { title: '<img src=x>', link: 'javascript:alert(1)', comment: '<i>коментар</i>' },
      { title: 'Книга', link: 'https://example.com/book?a=1&b=2', comment: '' }
    ] },
    { type: 'button', text: 'Відкрити', url: 'javascript:alert(1)' },
    { type: 'button', text: 'Гаразд', url: 'https://example.github.io/wishlist/wish.html#t=abc' }
  ]);
  assert.ok(!/<script|<img|<i>|<b>/.test(html));
  assert.ok(!html.includes('javascript:'));
  assert.ok(html.includes('&lt;script&gt;'));
  assert.ok(html.includes('href="https://example.com/book?a=1&amp;b=2"'));
  assert.ok(html.includes('wish.html#t=abc'));
  assert.ok(!html.includes('Відкрити'), 'кнопка з небезпечним посиланням не показується');
});

test('safeUrl дозволяє лише http і https', () => {
  assert.strictEqual(ThemeCore.safeUrl('https://example.com/a'), 'https://example.com/a');
  assert.strictEqual(ThemeCore.safeUrl('http://example.com'), 'http://example.com');
  for (const bad of ['javascript:alert(1)', 'data:text/html,x', 'ftp://example.com', '//example.com', 'example.com', 'https://exa mple.com', 'https://example.com/"onclick="x', ' JAVASCRIPT:alert(1)', '']) {
    assert.strictEqual(ThemeCore.safeUrl(bad), '', bad);
  }
});
