const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { createGas } = require('./gas-mock.js');
const { build } = require('../tools/build.js');
const christmas = require('../docs/themes/christmas.json');

const SITE = 'https://example.github.io/wishlist/';
const clone = (o) => JSON.parse(JSON.stringify(o));
const emails = (n) => Array.from({ length: n }, (_, i) => 'person' + i + '@example.com');

/** Створює захід з n учасниками й надсилає запрошення. */
function setupEvent(gas, n, extra) {
  const created = gas.admin('createEvent', Object.assign({ name: 'Різдво 2026', siteUrl: SITE, budget: '500 грн', date: '2026-12-25' }, extra));
  assert.strictEqual(created.ok, true, created.error);
  const eventId = created.event.id;
  const added = gas.admin('addParticipants', { eventId, emails: emails(n) });
  assert.strictEqual(added.added, n);
  const invited = gas.admin('sendInvites', { eventId });
  assert.strictEqual(invited.sent, n);
  return eventId;
}

function fill(gas, email, name) {
  return gas.call('saveWish', {
    token: gas.tokenFor(email),
    name: name || 'Учасник ' + email,
    items: [{ title: 'Книга', link: 'https://example.com/book', comment: 'будь-яка' }],
    dontGift: 'шкарпетки'
  });
}

function checkPairs(participants, pairsByGiver) {
  const ids = participants.map((p) => p.id);
  const receivers = new Set();
  for (const p of participants) {
    assert.ok(p.givesTo && p.givesTo !== p.id, 'ніхто не дарує сам собі');
    assert.ok(ids.includes(p.givesTo));
    receivers.add(p.givesTo);
  }
  assert.strictEqual(receivers.size, ids.length);
}

function rowsOf(gas, sheet) {
  const [header, ...rows] = gas.state.sheets[sheet].rows;
  return rows.map((r) => Object.fromEntries(header.map((h, i) => [h, r[i]])));
}

test('backend/Code.gs зібрано з актуальних джерел', () => {
  const file = fs.readFileSync(path.join(__dirname, '..', 'backend', 'Code.gs'), 'utf8').replace(/\r\n/g, '\n');
  assert.strictEqual(file, build(), 'запустіть node tools/build.js');
});

test('вхід: неправильний ключ відхиляється, після 5 спроб вхід блокується', () => {
  const gas = createGas();
  assert.strictEqual(gas.admin('login').ok, true);
  for (let i = 0; i < 5; i++) {
    const res = gas.call('login', { key: 'wrong-key-' + i });
    assert.strictEqual(res.ok, false);
    assert.strictEqual(res.code, 'auth');
  }
  const blocked = gas.admin('login');
  assert.strictEqual(blocked.ok, false, 'навіть правильний ключ не діє під час блокування');
  assert.strictEqual(blocked.code, 'blocked');
  gas.state.cache = {};
  assert.strictEqual(gas.admin('login').ok, true);
});

test('без ключа дії організатора недоступні', () => {
  const gas = createGas();
  const eventId = setupEvent(gas, 3);
  for (const action of ['login', 'getEvent', 'getPairs', 'draw', 'deleteEvent', 'setTheme', 'addParticipants', 'sendInvites', 'remind']) {
    gas.state.cache = {};
    const res = gas.call(action, { eventId });
    assert.strictEqual(res.ok, false, action);
    assert.strictEqual(res.participants, undefined);
  }
  assert.strictEqual(gas.call('unknownAction', {}).ok, false);
  assert.strictEqual(gas.rawPost('не json').ok, false);
});

test('учасники: дублікати прибираються, некоректні адреси показуються', () => {
  const gas = createGas();
  const eventId = gas.admin('createEvent', { name: 'Тест', siteUrl: SITE }).event.id;
  const res = gas.admin('addParticipants', {
    eventId,
    emails: ['a@example.com', 'A@Example.com', ' b@example.com ', 'не-адреса', 'c@', '=cmd@example.com', 'd@example.com']
  });
  assert.strictEqual(res.added, 4);
  assert.strictEqual(res.duplicates, 1);
  assert.deepStrictEqual(res.invalid, ['не-адреса', 'c@']);
  const again = gas.admin('addParticipants', { eventId, emails: ['a@example.com'] });
  assert.strictEqual(again.added, 0);
  assert.strictEqual(again.duplicates, 1);
});

test('новий захід одразу має різдвяну тему', () => {
  const gas = createGas();
  const eventId = setupEvent(gas, 3);
  assert.deepStrictEqual(gas.admin('getEvent', { eventId }).theme, christmas);
  assert.deepStrictEqual(gas.call('getWish', { token: gas.tokenFor('person0@example.com') }).theme, christmas);
});

test('повний сценарій: запрошення, вішлісти, автоматичне жеребкування, листи', () => {
  const gas = createGas();
  const n = 6;
  const eventId = setupEvent(gas, n);
  assert.strictEqual(gas.state.mail.length, n);
  assert.match(gas.state.mail[0].subject, /Запрошення: Різдво 2026/);
  assert.ok(gas.state.mail[0].htmlBody.includes(SITE + 'wish.html#t='));

  const first = gas.call('getWish', { token: gas.tokenFor('person0@example.com') });
  assert.strictEqual(first.ok, true);
  assert.strictEqual(first.event.name, 'Різдво 2026');
  assert.strictEqual(first.me.submitted, false);
  assert.strictEqual(first.recipient, null);
  assert.strictEqual(JSON.stringify(first).includes('@example.com'), false, 'учасник не бачить адрес');

  for (let i = 0; i < n - 1; i++) {
    const res = fill(gas, 'person' + i + '@example.com', 'Учасник ' + i);
    assert.strictEqual(res.ok, true, res.error);
    assert.strictEqual(res.event.status, 'collecting');
  }
  // Вішліст можна змінити до жеребкування.
  const edited = gas.call('saveWish', { token: gas.tokenFor('person0@example.com'), name: 'Учасник 0', items: [{ title: 'Чай' }], dontGift: '' });
  assert.strictEqual(edited.me.items[0].title, 'Чай');
  assert.strictEqual(gas.state.mail.length, n, 'ще жодних листів з результатами');

  const last = fill(gas, 'person' + (n - 1) + '@example.com', 'Учасник ' + (n - 1));
  assert.strictEqual(last.event.status, 'drawn', 'жеребкування запустилося автоматично');
  assert.ok(last.recipient && last.recipient.name);
  assert.strictEqual(gas.state.mail.length, n * 2, 'кожен отримав лист з результатом');

  const participants = rowsOf(gas, 'Participants');
  checkPairs(participants);
  for (const p of participants) {
    assert.ok(p.resultSentAt);
    const receiver = participants.find((x) => x.id === p.givesTo);
    const letter = gas.state.mail.filter((m) => m.to === p.email).pop();
    assert.ok(letter.htmlBody.includes(receiver.name), 'у листі ім\'я отримувача');
    const view = gas.call('getWish', { token: gas.tokenFor(p.email) });
    assert.strictEqual(view.recipient.name, receiver.name, 'учасник бачить лише свого отримувача');
    const others = participants.filter((x) => x.id !== p.id && x.id !== receiver.id);
    for (const o of others) assert.ok(!JSON.stringify(view).includes(o.name));
  }

  // Після жеребкування вішліст не змінюється.
  const late = fill(gas, 'person0@example.com');
  assert.strictEqual(late.ok, false);
  assert.strictEqual(late.code, 'drawn');

  // Організатор бачить усі вішлісти, а пари лише окремим запитом.
  const view = gas.admin('getEvent', { eventId });
  assert.strictEqual(view.participants.length, n);
  assert.ok(view.participants.every((p) => p.items.length === 1 && p.submitted && p.resultSent));
  assert.strictEqual(JSON.stringify(view).includes('givesTo'), false);
  const pairs = gas.admin('getPairs', { eventId });
  assert.strictEqual(pairs.pairs.length, n);

  // Повторне жеребкування лише з явним підтвердженням.
  const again = gas.admin('draw', { eventId });
  assert.strictEqual(again.ok, false);
  assert.strictEqual(again.code, 'drawn');
  const redo = gas.admin('draw', { eventId, redo: true });
  assert.strictEqual(redo.ok, true);
  assert.strictEqual(redo.sent, n);
  checkPairs(rowsOf(gas, 'Participants'));
});

test('жеребкування кнопкою, коли не всі заповнили форму', () => {
  const gas = createGas();
  const eventId = setupEvent(gas, 5, { autoDraw: false });
  for (let i = 0; i < 5; i++) if (i !== 2) fill(gas, 'person' + i + '@example.com');
  assert.strictEqual(gas.admin('getEvent', { eventId }).event.status, 'collecting');
  const needConfirm = gas.admin('draw', { eventId });
  assert.strictEqual(needConfirm.code, 'incomplete');
  const done = gas.admin('draw', { eventId, confirmIncomplete: true });
  assert.strictEqual(done.ok, true);
  assert.strictEqual(done.sent, 5);
  checkPairs(rowsOf(gas, 'Participants'));
});

test('вимкнене автоматичне жеребкування не запускається саме', () => {
  const gas = createGas();
  const eventId = setupEvent(gas, 3, { autoDraw: false });
  for (let i = 0; i < 3; i++) fill(gas, 'person' + i + '@example.com');
  assert.strictEqual(gas.admin('getEvent', { eventId }).event.status, 'collecting');
});

test('менше трьох учасників: жеребкування неможливе', () => {
  const gas = createGas();
  const eventId = setupEvent(gas, 2);
  fill(gas, 'person0@example.com');
  const res = fill(gas, 'person1@example.com');
  assert.strictEqual(res.event.status, 'collecting');
  assert.strictEqual(gas.admin('draw', { eventId, confirmIncomplete: true }).ok, false);
});

test('перерване надсилання: повтор надсилає лише ті листи, що не дійшли, і не змінює пар', () => {
  const gas = createGas({ quota: 14 });
  const eventId = setupEvent(gas, 10, { autoDraw: false }); // 10 запрошень, лишається 4 листи
  for (let i = 0; i < 10; i++) fill(gas, 'person' + i + '@example.com');
  const res = gas.admin('draw', { eventId });
  assert.strictEqual(res.sent, 4);
  assert.strictEqual(res.notSent, 6);
  const before = rowsOf(gas, 'Participants').map((p) => [p.id, p.givesTo]);
  const mailBefore = gas.state.mail.length;

  gas.state.quota = 100;
  gas.state.failFor.add('person9@example.com');
  const retry = gas.admin('resendResults', { eventId });
  assert.strictEqual(retry.sent + retry.notSent, 6);
  assert.strictEqual(retry.notSent, rowsOf(gas, 'Participants').filter((p) => !p.resultSentAt).length);
  gas.state.failFor.clear();
  gas.admin('resendResults', { eventId });
  assert.deepStrictEqual(rowsOf(gas, 'Participants').map((p) => [p.id, p.givesTo]), before, 'пари не змінилися');
  assert.strictEqual(gas.state.mail.length, mailBefore + 6, 'ніхто не отримав листа двічі');
  const recipients = gas.state.mail.slice(10).map((m) => m.to).sort();
  assert.deepStrictEqual(recipients, emails(10).sort());
  assert.strictEqual(gas.admin('resendResults', { eventId }).sent, 0);
});

test('запрошення зважають на добовий ліміт листів', () => {
  const gas = createGas({ quota: 2 });
  const eventId = gas.admin('createEvent', { name: 'Ліміт', siteUrl: SITE }).event.id;
  gas.admin('addParticipants', { eventId, emails: emails(5) });
  const res = gas.admin('sendInvites', { eventId });
  assert.strictEqual(res.sent, 2);
  assert.strictEqual(res.notSent, 3);
  gas.state.quota = 50;
  const rest = gas.admin('sendInvites', { eventId });
  assert.strictEqual(rest.sent, 3, 'повтор надсилає лише тим, хто ще не отримав');
});

test('токени зберігаються як SHA-256 хеш, нагадування створює новий токен', () => {
  const gas = createGas();
  const eventId = setupEvent(gas, 3);
  const oldToken = gas.tokenFor('person0@example.com');
  assert.strictEqual(JSON.stringify(gas.state.sheets).includes(oldToken), false, 'токена немає в таблиці');
  assert.match(rowsOf(gas, 'Participants')[0].tokenHash, /^[0-9a-f]{64}$/);

  fill(gas, 'person1@example.com');
  const reminded = gas.admin('remind', { eventId });
  assert.strictEqual(reminded.sent, 2, 'нагадування лише тим, хто не заповнив');
  const newToken = gas.tokenFor('person0@example.com');
  assert.notStrictEqual(newToken, oldToken);
  assert.strictEqual(gas.call('getWish', { token: oldToken }).ok, false, 'старе посилання не діє');
  assert.strictEqual(gas.call('getWish', { token: newToken }).ok, true);
  assert.strictEqual(gas.call('getWish', { token: 'f'.repeat(64) }).code, 'token');
  assert.strictEqual(gas.call('getWish', { token: '' }).code, 'token');
  assert.strictEqual(gas.call('getWish', {}).code, 'token');
});

test('текст користувача не стає формулою в таблиці й не потрапляє в лист як HTML', () => {
  const gas = createGas();
  setupEvent(gas, 3, { name: '=IMPORTXML("x")' });
  const res = gas.call('saveWish', {
    token: gas.tokenFor('person0@example.com'),
    name: '=HYPERLINK("https://evil.example","x")',
    items: [{ title: '+SUM(1;2)', link: 'https://example.com/x', comment: '<script>alert(1)</script>' }, { title: '@cmd', comment: '-1+1' }],
    dontGift: '=1+1'
  });
  assert.strictEqual(res.ok, true, res.error);
  assert.strictEqual(res.me.name, '=HYPERLINK("https://evil.example","x")', 'текст повертається без змін');
  const row = rowsOf(gas, 'Participants')[0];
  assert.strictEqual(row.dontGift, '=1+1');
  fill(gas, 'person1@example.com');
  fill(gas, 'person2@example.com');
  const html = gas.state.mail.map((m) => m.htmlBody).join('');
  assert.ok(!html.includes('<script>'));
  assert.ok(html.includes('&lt;script&gt;'));
});

test('у посиланнях бажань дозволені лише http і https', () => {
  const gas = createGas();
  setupEvent(gas, 3);
  const token = gas.tokenFor('person0@example.com');
  for (const link of ['javascript:alert(1)', 'data:text/html,x', 'ftp://example.com/a', 'example.com']) {
    const res = gas.call('saveWish', { token, name: 'Я', items: [{ title: 'Річ', link }] });
    assert.strictEqual(res.ok, false, link);
  }
  assert.strictEqual(gas.call('saveWish', { token, name: 'Я', items: [] }).ok, false);
  assert.strictEqual(gas.call('saveWish', { token, name: '', items: [{ title: 'Річ' }] }).ok, false);
  assert.strictEqual(gas.call('saveWish', { token, name: 'Я', items: new Array(16).fill({ title: 'Річ' }) }).ok, false);
  assert.strictEqual(gas.call('saveWish', { token, name: 'Я', items: [{ title: 'Річ', link: 'http://example.com/a' }] }).ok, true);
});

test('теми: шкідлива тема відхиляється й не замінює робочу', () => {
  const gas = createGas();
  const eventId = setupEvent(gas, 3);
  const good = clone(christmas);
  good.id = 'easter';
  good.name = 'Великдень';
  good.colors.accent = '#6a1b9a';
  const applied = gas.admin('setTheme', { eventId, theme: good });
  assert.strictEqual(applied.ok, true, applied.error);
  assert.strictEqual(applied.theme.id, 'easter');
  assert.strictEqual(applied.themes.length, 1, 'тему збережено для повторного використання');

  const attacks = [
    (t) => { t.texts.greeting = '<script>alert(1)</script>'; },
    (t) => { t.extra = true; },
    (t) => { t.email.intro = 'Перейдіть на https://evil.example'; },
    (t) => { t.colors.accent = 'red'; },
    (t) => { t.decor.items[2].path = '<svg onload=alert(1)>'; }
  ];
  for (const attack of attacks) {
    const bad = clone(good);
    attack(bad);
    const res = gas.admin('setTheme', { eventId, theme: bad });
    assert.strictEqual(res.ok, false);
    assert.strictEqual(gas.admin('getEvent', { eventId }).theme.colors.accent, '#6a1b9a', 'робоча тема лишилася');
    assert.strictEqual(gas.admin('saveTheme', { theme: bad }).ok, false);
  }
  assert.strictEqual(gas.admin('setTheme', { eventId, theme: 'рядок' }).ok, false);

  // Листи використовують тему заходу.
  gas.admin('sendInvites', { eventId, participantId: gas.admin('getEvent', { eventId }).participants[0].id });
  assert.ok(gas.state.mail[gas.state.mail.length - 1].htmlBody.includes(good.email.headerBackground));

  // Перейменування, повернення Різдва, видалення.
  const renamed = gas.admin('renameTheme', { themeId: 'easter', name: 'Великдень 2027' });
  assert.strictEqual(renamed.themes[0].name, 'Великдень 2027');
  assert.strictEqual(renamed.themes[0].theme.name, 'Великдень 2027');
  assert.strictEqual(gas.admin('renameTheme', { themeId: 'easter', name: '<b>x</b>' }).ok, false);
  assert.strictEqual(gas.admin('setTheme', { eventId, theme: null }).theme.id, 'christmas');
  assert.strictEqual(gas.admin('deleteTheme', { themeId: 'easter' }).themes.length, 0);
});

test('пошкоджена тема в таблиці замінюється Різдвом', () => {
  const gas = createGas();
  const eventId = setupEvent(gas, 3);
  const header = gas.state.sheets.Events.rows[0];
  gas.state.sheets.Events.rows[1][header.indexOf('themeJson')] = '{"зламано": ';
  assert.deepStrictEqual(gas.admin('getEvent', { eventId }).theme, christmas);
  gas.state.sheets.Events.rows[1][header.indexOf('themeJson')] = JSON.stringify({ schemaVersion: 1, texts: { greeting: '<script>' } });
  assert.deepStrictEqual(gas.call('getWish', { token: gas.tokenFor('person0@example.com') }).theme, christmas);
});

test('видалення заходу прибирає всі його дані', () => {
  const gas = createGas();
  const keepId = setupEvent(gas, 3, { name: 'Лишається' });
  const eventId = setupEvent(gas, 4, { name: 'Видалити' });
  const token = gas.tokenFor('person0@example.com');
  assert.strictEqual(gas.admin('deleteEvent', { eventId, confirmName: 'не та назва' }).ok, false);
  assert.strictEqual(gas.admin('deleteEvent', { eventId, confirmName: 'Видалити' }).ok, true);
  assert.strictEqual(rowsOf(gas, 'Participants').length, 3);
  assert.ok(rowsOf(gas, 'Participants').every((p) => p.eventId === keepId));
  assert.strictEqual(rowsOf(gas, 'Events').length, 1);
  assert.strictEqual(gas.call('getWish', { token }).ok, false);
  assert.strictEqual(gas.admin('login').events.length, 1);
});

test('після жеребкування склад учасників не змінюється', () => {
  const gas = createGas();
  const eventId = setupEvent(gas, 3);
  for (let i = 0; i < 3; i++) fill(gas, 'person' + i + '@example.com');
  const view = gas.admin('getEvent', { eventId });
  assert.strictEqual(view.event.status, 'drawn');
  assert.strictEqual(gas.admin('addParticipants', { eventId, emails: ['new@example.com'] }).ok, false);
  assert.strictEqual(gas.admin('removeParticipant', { eventId, participantId: view.participants[0].id }).ok, false);
  assert.strictEqual(gas.admin('remind', { eventId }).ok, false);
});

test('англомовний захід: листи та помилки англійською', () => {
  const gas = createGas();
  const eventId = gas.admin('createEvent', { name: 'Xmas party', siteUrl: SITE, lang: 'en' }).event.id;
  gas.admin('addParticipants', { eventId, emails: emails(3), lang: 'en' });
  gas.admin('sendInvites', { eventId, lang: 'en' });
  assert.match(gas.state.mail[0].subject, /^Invitation: Xmas party/);
  assert.ok(gas.state.mail[0].htmlBody.includes('You are invited'));
  assert.ok(!/[а-яіїєґ]/i.test(gas.state.mail[0].htmlBody), 'у листі немає українського тексту');
  assert.match(gas.call('getWish', { token: 'x', lang: 'en' }).error, /not valid/);
  assert.match(gas.call('getWish', { token: 'x' }).error, /недійсне/);
  for (let i = 0; i < 3; i++) fill(gas, 'person' + i + '@example.com', 'Person ' + i);
  assert.match(gas.state.mail[gas.state.mail.length - 1].subject, /^Who you are giving a gift to/);
});

test('у журнал не потрапляють адреси й токени', () => {
  const gas = createGas();
  const eventId = gas.admin('createEvent', { name: 'Журнал', siteUrl: SITE }).event.id;
  gas.admin('addParticipants', { eventId, emails: emails(3) });
  gas.state.failFor.add('person1@example.com');
  const res = gas.admin('sendInvites', { eventId });
  assert.strictEqual(res.notSent, 1);
  assert.ok(gas.state.logs.length > 0);
  assert.ok(!gas.state.logs.join('\n').includes('@example.com'));
});

test('адреса сайту для посилань: лише https або localhost', () => {
  const gas = createGas();
  for (const siteUrl of ['http://evil.example/', 'javascript:alert(1)', 'https://example.com/?x=<script>', '']) {
    assert.strictEqual(gas.admin('createEvent', { name: 'Тест', siteUrl }).ok, false, siteUrl);
  }
  assert.strictEqual(gas.admin('createEvent', { name: 'Тест', siteUrl: 'http://localhost:8080/' }).ok, true);
  assert.strictEqual(gas.admin('createEvent', { name: 'Тест', siteUrl: 'https://user.github.io/wishlist' }).ok, true);
});
