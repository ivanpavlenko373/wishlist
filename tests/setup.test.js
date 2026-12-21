const test = require('node:test');
const assert = require('node:assert');
const vm = require('vm');
const { createGas } = require('./gas-mock.js');
const BackendLink = require('../docs/js/backend-link.js');

const ID = 'AKfycbx' + 'A1b2C3d4_-'.repeat(5);
const EXEC = 'https://script.google.com/macros/s/' + ID + '/exec';
const SITE = 'https://example.github.io/wishlist/';

test('меню Wishlist з\'являється під час відкриття таблиці', () => {
  const gas = createGas();
  gas.context.onOpen();
  assert.strictEqual(gas.state.menu.name, 'Wishlist');
  assert.deepStrictEqual(gas.state.menu.items.map((i) => i.fn), ['showSetup', 'resetOrganizerKey']);
  for (const item of gas.state.menu.items) assert.strictEqual(typeof gas.context[item.fn], 'function');
});

test('«Налаштувати» створює аркуші та ключ організатора й показує його один раз', () => {
  const gas = createGas({ key: '' });
  assert.strictEqual(gas.call('login', { key: 'будь-що-довге-12345' }).ok, false, 'без ключа вхід неможливий');
  gas.context.showSetup();
  const key = gas.state.props.ORGANIZER_KEY;
  assert.match(key, /^([0-9a-f]{4}-){7}[0-9a-f]{4}$/);
  assert.deepStrictEqual(Object.keys(gas.state.sheets).sort(), ['Events', 'Participants', 'Themes']);
  assert.ok(gas.state.dialog.html.includes(key), 'ключ показано у вікні');
  assert.strictEqual(gas.call('login', { key }).ok, true, 'згенерований ключ працює');

  gas.context.showSetup();
  assert.strictEqual(gas.state.props.ORGANIZER_KEY, key, 'повторний запуск не змінює ключ');
  assert.ok(!gas.state.dialog.html.includes(key), 'вдруге ключ не показується');
  assert.ok(!gas.state.logs.join('').includes(key), 'ключа немає в журналі');
});

test('ключі різні для кожної копії таблиці', () => {
  const keys = new Set();
  for (let i = 0; i < 20; i++) {
    const gas = createGas({ key: '' });
    gas.context.showSetup();
    keys.add(gas.state.props.ORGANIZER_KEY);
  }
  assert.strictEqual(keys.size, 20);
});

test('скрипт у вікні налаштування синтаксично коректний і не ламається від даних', () => {
  const gas = createGas({ key: '' });
  gas.state.locale = 'en';
  gas.context.showSetup();
  for (const data of [{ lang: 'uk', newKey: 'k</script><script>alert(1)//', panelUrl: '' }, { lang: 'en', newKey: '', panelUrl: SITE + 'admin.html#a=' + ID }]) {
    const html = gas.context.setupDialogHtml_(data);
    assert.strictEqual(html.split('</script>').length, 2, 'дані не можуть закрити тег script');
    const code = /<script>([\s\S]*)<\/script>/.exec(html)[1];
    const made = [];
    const node = () => { const n = { children: [], appendChild(c) { this.children.push(c); return c; }, removeChild() {}, set textContent(v) { this.text = v; this.children = []; } }; made.push(n); return n; };
    const document = { createElement: node, getElementById: node, createTextNode: (t) => ({ text: t }) };
    vm.runInNewContext(code, { document, google: { script: { run: {} } } });
    assert.ok(made.length > 3, 'вікно щось намалювало');
  }
});

test('посилання на панель будується лише з адреси веб-додатка Google', () => {
  const gas = createGas();
  const find = gas.context.setupFindPanel;
  assert.strictEqual(find(EXEC).panelUrl, 'https://ivanpavlenko373.github.io/wishlist/admin.html#a=' + ID);
  assert.strictEqual(find('https://script.google.com/a/macros/example.com/s/' + ID + '/exec').panelUrl.split('#a=')[1], ID);
  for (const bad of ['', 'https://evil.example/macros/s/' + ID + '/exec', 'https://script.google.com/macros/s/' + ID + '/dev', 'javascript:alert(1)', EXEC + '/../x']) {
    assert.strictEqual(find(bad).panelUrl, '', bad);
  }
  gas.state.webAppUrl = EXEC;
  assert.ok(find('').panelUrl.endsWith('#a=' + ID), 'скрипт сам знаходить адресу, якщо Google її повертає');
  gas.state.props.SITE_URL = 'https://other.example/app';
  assert.strictEqual(find(EXEC).panelUrl, 'https://other.example/app/admin.html#a=' + ID);
  gas.state.props.SITE_URL = 'javascript:alert(1)';
  assert.ok(find(EXEC).panelUrl.startsWith('https://ivanpavlenko373.github.io/wishlist/'));
});

test('«Новий ключ» замінює ключ, старий перестає діяти', () => {
  const gas = createGas();
  const oldKey = gas.state.props.ORGANIZER_KEY;
  gas.context.resetOrganizerKey();
  const newKey = gas.state.props.ORGANIZER_KEY;
  assert.notStrictEqual(newKey, oldKey);
  assert.ok(gas.state.alerts.some((a) => a.includes(newKey)));
  assert.strictEqual(gas.call('login', { key: oldKey }).ok, false);
  assert.strictEqual(gas.call('login', { key: newKey }).ok, true);
});

test('посилання учасника містить код бекенду організатора', () => {
  const gas = createGas();
  const eventId = gas.admin('createEvent', { name: 'Захід', siteUrl: SITE, apiId: ID }).event.id;
  gas.admin('addParticipants', { eventId, emails: ['a@example.com'] });
  gas.admin('sendInvites', { eventId });
  const link = /href="([^"]*wish\.html[^"]*)"/.exec(gas.state.mail[0].htmlBody)[1];
  const parts = BackendLink.parseHash(link.slice(link.indexOf('#')).replace(/&amp;/g, '&'));
  assert.strictEqual(parts.a, ID);
  assert.strictEqual(parts.t, gas.tokenFor('a@example.com'));

  const bad = gas.admin('createEvent', { name: 'Інший', siteUrl: SITE, apiId: '"><script>' }).event.id;
  gas.admin('addParticipants', { eventId: bad, emails: ['b@example.com'] });
  gas.admin('sendInvites', { eventId: bad });
  assert.ok(gas.state.mail[1].htmlBody.includes('wish.html#t='), 'некоректний код відкидається');
});

test('розбір посилань на бекенд', () => {
  assert.strictEqual(BackendLink.idFromText(EXEC), ID);
  assert.strictEqual(BackendLink.idFromText('  ' + EXEC + '  '), ID);
  assert.strictEqual(BackendLink.idFromText(SITE + 'admin.html#a=' + ID), ID);
  assert.strictEqual(BackendLink.idFromText(ID), ID);
  assert.strictEqual(BackendLink.urlFromId(ID), EXEC);
  for (const bad of ['', 'abc', 'https://evil.example/' + ID, 'https://script.google.com.evil.example/macros/s/' + ID + '/exec', 'javascript:alert(1)#a=' + ID, SITE + 'admin.html#a=../../x', null]) {
    assert.strictEqual(BackendLink.idFromText(bad), '', String(bad));
  }
  assert.strictEqual(BackendLink.urlFromId('../evil'), '');
  const token = 'ab'.repeat(32);
  assert.deepStrictEqual(BackendLink.parseHash('#a=' + ID + '&t=' + token), { a: ID, t: token });
  assert.deepStrictEqual(BackendLink.parseHash('#t=' + token), { a: '', t: token });
  assert.deepStrictEqual(BackendLink.parseHash('#a=https://evil.example&t=zzz'), { a: '', t: '' });
  assert.deepStrictEqual(BackendLink.parseHash(''), { a: '', t: '' });
});
