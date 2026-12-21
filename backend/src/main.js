/*
 * Wishlist: бекенд на Google Apps Script.
 * Дані лежать у Google Таблиці, до якої прив'язаний цей скрипт.
 * Ключ організатора зберігається у Script Properties (ORGANIZER_KEY).
 */

var SHEETS = {
  Events: ['id', 'name', 'date', 'budget', 'deadline', 'autoDraw', 'siteUrl', 'themeJson', 'status', 'createdAt', 'drawnAt', 'lang'],
  Participants: ['eventId', 'id', 'email', 'name', 'tokenHash', 'wishlistJson', 'dontGift', 'submittedAt', 'invitedAt', 'givesTo', 'resultSentAt'],
  Themes: ['id', 'name', 'json', 'savedAt']
};

var LIMITS = {
  participants: 200,
  events: 50,
  themes: 30,
  items: 15,
  name: 60,
  eventName: 100,
  itemTitle: 100,
  itemLink: 500,
  itemComment: 300,
  dontGift: 500,
  loginFails: 5,
  loginBlockSeconds: 900
};

// Мова відповіді на поточний запит: 'uk' (за замовчуванням) або 'en'.
var REQ_LANG = 'uk';

function P_(lang, uk, en) {
  return lang === 'en' ? en : uk;
}

function L_(uk, en) {
  return P_(REQ_LANG, uk, en);
}

// Англійські тексти вбудованої різдвяної теми для листів англомовних заходів.
var CHRISTMAS_EMAIL_EN = {
  heading: 'You are invited to a gift exchange!',
  intro: 'Christmas is coming, and so is our festive gift exchange. Fill in your wishlist so that your secret gifter knows what would make you happy.'
};

// ---------- Вхідні точки ----------

/** Запустіть один раз у редакторі Apps Script: створює аркуші й просить дозволи. */
function setup() {
  Object.keys(SHEETS).forEach(function (name) { sheet_(name); });
  MailApp.getRemainingDailyQuota();
  var key = PropertiesService.getScriptProperties().getProperty('ORGANIZER_KEY');
  if (!key || key.length < 12) {
    throw new Error('Додайте у «Налаштування проєкту» → «Властивості скрипта» властивість ORGANIZER_KEY: ваш секретний ключ, щонайменше 12 символів.');
  }
  return 'Готово: аркуші створено, ключ знайдено.';
}

function doGet() {
  return ContentService.createTextOutput('Бекенд Wishlist працює.').setMimeType(ContentService.MimeType.TEXT);
}

function doPost(e) {
  var result;
  var action = '';
  try {
    var raw = e && e.postData && e.postData.contents;
    if (!raw || raw.length > 200000) fail_(L_('Некоректний запит.', 'Invalid request.'));
    var req;
    try { req = JSON.parse(raw); } catch (err) { fail_(L_('Некоректний запит.', 'Invalid request.')); }
    if (!req || typeof req !== 'object') fail_(L_('Некоректний запит.', 'Invalid request.'));
    action = String(req.action || '');
    REQ_LANG = req.lang === 'en' ? 'en' : 'uk';
    var lock = LockService.getScriptLock();
    if (!lock.tryLock(25000)) fail_(L_('Сервер зараз зайнятий. Спробуйте ще раз за хвилину.', 'The server is busy right now. Try again in a minute.'));
    try {
      result = route_(action, req);
    } finally {
      lock.releaseLock();
    }
    result.ok = true;
  } catch (err) {
    if (err && err.userFacing) {
      result = { ok: false, error: err.message, code: err.code || '' };
    } else {
      // У журнал не потрапляють адреси, вішлісти й токени.
      console.error('Помилка дії «' + action.slice(0, 30) + '»: ' + redact_(err && err.message));
      result = { ok: false, error: L_('Сталася внутрішня помилка. Спробуйте ще раз.', 'An internal error occurred. Please try again.') };
    }
  }
  return ContentService.createTextOutput(JSON.stringify(result)).setMimeType(ContentService.MimeType.JSON);
}

function route_(action, req) {
  var participantActions = { getWish: getWish_, saveWish: saveWish_ };
  var organizerActions = {
    login: login_,
    createEvent: createEvent_,
    getEvent: getEvent_,
    addParticipants: addParticipants_,
    removeParticipant: removeParticipant_,
    sendInvites: sendInvites_,
    remind: remind_,
    draw: draw_,
    resendResults: resendResults_,
    getPairs: getPairs_,
    setTheme: setTheme_,
    saveTheme: saveTheme_,
    renameTheme: renameTheme_,
    deleteTheme: deleteTheme_,
    deleteEvent: deleteEvent_
  };
  if (Object.prototype.hasOwnProperty.call(participantActions, action)) {
    return participantActions[action](req);
  }
  if (Object.prototype.hasOwnProperty.call(organizerActions, action)) {
    requireOrganizer_(req.key);
    return organizerActions[action](req);
  }
  fail_(L_('Невідома дія.', 'Unknown action.'));
}

// ---------- Допоміжне ----------

function fail_(message, code) {
  var err = new Error(message);
  err.userFacing = true;
  err.code = code || '';
  throw err;
}

function redact_(text) {
  return String(text || '').replace(/[^\s@]+@[^\s@]+/g, '[адреса]').replace(/[0-9a-f]{32,}/gi, '[токен]').slice(0, 300);
}

function now_() {
  return new Date().toISOString();
}

function sha256_(text) {
  var bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(text), Utilities.Charset.UTF_8);
  return bytes.map(function (b) {
    var v = (b < 0 ? b + 256 : b).toString(16);
    return v.length === 1 ? '0' + v : v;
  }).join('');
}

function newToken_() {
  return (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '');
}

function newId_() {
  return Utilities.getUuid().replace(/-/g, '').slice(0, 16);
}

/** Текст користувача: рядок без керівних символів, обрізаний до max. */
function text_(value, max) {
  return String(value == null ? '' : value).replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, '').trim().slice(0, max);
}

function oneLine_(value, max) {
  return text_(String(value == null ? '' : value).replace(/\s+/g, ' '), max);
}

function validEmail_(email) {
  return email.length <= 254 && /^[^\s@<>()\[\]\\,;:"']+@[^\s@<>()\[\]\\,;:"']+\.[^\s@<>()\[\]\\,;:"'.]{2,}$/.test(email);
}

// ---------- Таблиця ----------

function sheet_(name) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.appendRow(SHEETS[name]);
    sh.setFrozenRows(1);
  }
  return sh;
}

/**
 * Кожне значення записується як текст з апострофом на початку:
 * так Таблиця не виконує його як формулу й не перетворює на число чи дату.
 */
function cell_(value) {
  var s = String(value == null ? '' : value);
  return s === '' ? '' : "'" + s;
}

function rowValues_(name, obj) {
  return SHEETS[name].map(function (col) { return cell_(obj[col]); });
}

function readAll_(name) {
  var values = sheet_(name).getDataRange().getValues();
  var cols = SHEETS[name];
  var rows = [];
  for (var r = 1; r < values.length; r++) {
    var obj = { _row: r + 1 };
    for (var c = 0; c < cols.length; c++) {
      var v = values[r][c];
      obj[cols[c]] = v == null ? '' : String(v);
    }
    rows.push(obj);
  }
  return rows;
}

function append_(name, obj) {
  var sh = sheet_(name);
  sh.getRange(sh.getLastRow() + 1, 1, 1, SHEETS[name].length).setValues([rowValues_(name, obj)]);
}

function update_(name, obj) {
  sheet_(name).getRange(obj._row, 1, 1, SHEETS[name].length).setValues([rowValues_(name, obj)]);
}

function deleteRows_(name, rows) {
  var sh = sheet_(name);
  rows.map(function (r) { return r._row; })
    .sort(function (a, b) { return b - a; })
    .forEach(function (row) { sh.deleteRow(row); });
}

// ---------- Доступ ----------

function requireOrganizer_(key) {
  var stored = PropertiesService.getScriptProperties().getProperty('ORGANIZER_KEY');
  if (!stored || stored.length < 12) {
    fail_(L_('Ключ організатора не налаштовано. Додайте властивість ORGANIZER_KEY у властивостях скрипта.', 'The organizer key is not set up. Add the ORGANIZER_KEY property in the script properties.'));
  }
  var cache = CacheService.getScriptCache();
  var fails = Number(cache.get('loginFails') || 0);
  if (fails >= LIMITS.loginFails) {
    fail_(L_('Забагато невдалих спроб входу. Спробуйте знову за 15 хвилин.', 'Too many failed sign-in attempts. Try again in 15 minutes.'), 'blocked');
  }
  if (typeof key !== 'string' || key.length > 200 || sha256_(key) !== sha256_(stored)) {
    cache.put('loginFails', String(fails + 1), LIMITS.loginBlockSeconds);
    fail_(L_('Неправильний ключ організатора.', 'Wrong organizer key.'), 'auth');
  }
  if (fails) cache.remove('loginFails');
}

function findEvent_(eventId) {
  var id = String(eventId || '');
  var event = readAll_('Events').filter(function (ev) { return ev.id === id; })[0];
  if (!event) fail_(L_('Захід не знайдено.', 'Event not found.'));
  return event;
}

function participantsOf_(eventId) {
  return readAll_('Participants').filter(function (p) { return p.eventId === eventId; });
}

function findByToken_(token) {
  if (typeof token !== 'string' || !/^[0-9a-f]{64}$/.test(token)) {
    fail_(L_('Посилання недійсне. Відкрийте посилання з останнього листа.', 'This link is not valid. Open the link from the latest email.'), 'token');
  }
  var hash = sha256_(token);
  var me = readAll_('Participants').filter(function (p) { return p.tokenHash === hash; })[0];
  if (!me) fail_(L_('Посилання недійсне або застаріле. Відкрийте посилання з останнього листа або зверніться до організатора.', 'This link is not valid or has expired. Open the link from the latest email or contact the organizer.'), 'token');
  return me;
}

// ---------- Теми ----------

function eventTheme_(event) {
  if (event.themeJson) {
    try {
      var theme = JSON.parse(event.themeJson);
      if (ThemeCore.validate(theme, THEME_SCHEMA).ok) return theme;
    } catch (err) { /* пошкоджена тема: використовуємо Різдво */ }
  }
  return CHRISTMAS_THEME;
}

function checkedTheme_(theme) {
  var result = ThemeCore.validate(theme, THEME_SCHEMA, REQ_LANG);
  if (!result.ok) fail_(L_('Тема не пройшла перевірку: ', 'The theme did not pass validation: ') + result.errors.slice(0, 5).join(' '));
  return JSON.parse(JSON.stringify(theme));
}

function savedThemes_() {
  var list = [];
  readAll_('Themes').forEach(function (row) {
    try {
      var theme = JSON.parse(row.json);
      if (ThemeCore.validate(theme, THEME_SCHEMA).ok) list.push({ id: row.id, name: row.name, theme: theme });
    } catch (err) { /* пропускаємо пошкоджену */ }
  });
  return list;
}

function upsertTheme_(theme) {
  var rows = readAll_('Themes');
  var existing = rows.filter(function (r) { return r.id === theme.id; })[0];
  if (existing) {
    existing.name = theme.name;
    existing.json = JSON.stringify(theme);
    existing.savedAt = now_();
    update_('Themes', existing);
  } else {
    if (rows.length >= LIMITS.themes) fail_(L_('Збережено забагато тем. Видаліть непотрібні.', 'Too many saved themes. Delete the ones you do not need.'));
    append_('Themes', { id: theme.id, name: theme.name, json: JSON.stringify(theme), savedAt: now_() });
  }
}

function setTheme_(req) {
  var event = findEvent_(req.eventId);
  if (req.theme == null) {
    event.themeJson = '';
  } else {
    var theme = checkedTheme_(req.theme);
    if (theme.id === 'christmas') {
      event.themeJson = '';
    } else {
      event.themeJson = JSON.stringify(theme);
      upsertTheme_(theme);
    }
  }
  update_('Events', event);
  return { theme: eventTheme_(event), themes: savedThemes_() };
}

function saveTheme_(req) {
  var theme = checkedTheme_(req.theme);
  if (theme.id === 'christmas') fail_(L_('Різдвяна тема вбудована, її не потрібно зберігати.', 'The Christmas theme is built in, there is no need to save it.'));
  upsertTheme_(theme);
  return { themes: savedThemes_() };
}

function renameTheme_(req) {
  var row = readAll_('Themes').filter(function (r) { return r.id === String(req.themeId || ''); })[0];
  if (!row) fail_(L_('Тему не знайдено.', 'Theme not found.'));
  var theme;
  try { theme = JSON.parse(row.json); } catch (err) { fail_(L_('Тема пошкоджена. Видаліть її.', 'The theme is damaged. Delete it.')); }
  theme.name = oneLine_(req.name, 60);
  checkedTheme_(theme);
  row.name = theme.name;
  row.json = JSON.stringify(theme);
  update_('Themes', row);
  return { themes: savedThemes_() };
}

function deleteTheme_(req) {
  var rows = readAll_('Themes').filter(function (r) { return r.id === String(req.themeId || ''); });
  deleteRows_('Themes', rows);
  return { themes: savedThemes_() };
}

// ---------- Організатор ----------

function eventSummary_(event, participants) {
  return {
    id: event.id,
    name: event.name,
    date: event.date,
    budget: event.budget,
    deadline: event.deadline,
    autoDraw: event.autoDraw === '1',
    status: event.status,
    lang: event.lang === 'en' ? 'en' : 'uk',
    createdAt: event.createdAt,
    drawnAt: event.drawnAt,
    total: participants.length,
    submitted: participants.filter(function (p) { return p.submittedAt; }).length
  };
}

function login_() {
  var all = readAll_('Participants');
  var events = readAll_('Events').map(function (event) {
    return eventSummary_(event, all.filter(function (p) { return p.eventId === event.id; }));
  });
  return { events: events, themes: savedThemes_(), quota: MailApp.getRemainingDailyQuota() };
}

function isoDate_(value) {
  var s = String(value || '').trim();
  if (!s) return '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) fail_(L_('Дата має бути у форматі РРРР-ММ-ДД.', 'The date must be in the YYYY-MM-DD format.'));
  return s;
}

function siteUrl_(value) {
  var url = String(value || '').trim();
  var ok = /^https:\/\/[a-z0-9.-]+\.[a-z]{2,}(\/[A-Za-z0-9._~\/-]*)?$/i.test(url) ||
    /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/[A-Za-z0-9._~\/-]*)?$/i.test(url);
  if (!ok || url.length > 200) fail_(L_('Некоректна адреса сайту.', 'Invalid site address.'));
  return url.charAt(url.length - 1) === '/' ? url : url + '/';
}

function createEvent_(req) {
  var name = oneLine_(req.name, LIMITS.eventName);
  if (!name) fail_(L_('Вкажіть назву заходу.', 'Enter the event name.'));
  if (readAll_('Events').length >= LIMITS.events) fail_(L_('Забагато заходів. Видаліть завершені.', 'Too many events. Delete the finished ones.'));
  var event = {
    id: newId_(),
    name: name,
    date: isoDate_(req.date),
    budget: oneLine_(req.budget, 60),
    deadline: isoDate_(req.deadline),
    autoDraw: req.autoDraw === false ? '0' : '1',
    siteUrl: siteUrl_(req.siteUrl),
    themeJson: '',
    status: 'collecting',
    createdAt: now_(),
    drawnAt: '',
    lang: REQ_LANG
  };
  append_('Events', event);
  return { event: eventSummary_(event, []) };
}

function wishlistOf_(p) {
  var items = [];
  if (p.wishlistJson) {
    try { items = JSON.parse(p.wishlistJson); } catch (err) { items = []; }
  }
  return Array.isArray(items) ? items : [];
}

function eventView_(event) {
  var participants = participantsOf_(event.id);
  return {
    event: eventSummary_(event, participants),
    theme: eventTheme_(event),
    participants: participants.map(function (p) {
      return {
        id: p.id,
        email: p.email,
        name: p.name,
        invited: !!p.invitedAt,
        submitted: !!p.submittedAt,
        resultSent: !!p.resultSentAt,
        items: wishlistOf_(p),
        dontGift: p.dontGift
      };
    }),
    quota: MailApp.getRemainingDailyQuota()
  };
}

function getEvent_(req) {
  return eventView_(findEvent_(req.eventId));
}

function addParticipants_(req) {
  var event = findEvent_(req.eventId);
  if (event.status !== 'collecting') fail_(L_('Жеребкування вже відбулося: додавати учасників не можна.', 'The draw has already happened: participants cannot be added.'));
  if (!Array.isArray(req.emails)) fail_(L_('Некоректний список адрес.', 'Invalid list of addresses.'));
  var existing = participantsOf_(event.id);
  var known = {};
  existing.forEach(function (p) { known[p.email.toLowerCase()] = true; });
  var added = 0;
  var invalid = [];
  var duplicates = 0;
  req.emails.slice(0, 500).forEach(function (rawEmail) {
    var email = oneLine_(rawEmail, 300).toLowerCase();
    if (!email) return;
    if (!validEmail_(email)) { invalid.push(email.slice(0, 80)); return; }
    if (known[email]) { duplicates++; return; }
    if (existing.length + added >= LIMITS.participants) fail_(L_('В одному заході може бути до ', 'An event can have up to ') + LIMITS.participants + L_(' учасників.', ' participants.'));
    known[email] = true;
    added++;
    append_('Participants', {
      eventId: event.id, id: newId_(), email: email, name: '', tokenHash: '', wishlistJson: '',
      dontGift: '', submittedAt: '', invitedAt: '', givesTo: '', resultSentAt: ''
    });
  });
  var view = eventView_(event);
  view.added = added;
  view.invalid = invalid;
  view.duplicates = duplicates;
  return view;
}

function removeParticipant_(req) {
  var event = findEvent_(req.eventId);
  if (event.status !== 'collecting') fail_(L_('Жеребкування вже відбулося: видаляти учасників не можна.', 'The draw has already happened: participants cannot be removed.'));
  var rows = participantsOf_(event.id).filter(function (p) { return p.id === String(req.participantId || ''); });
  deleteRows_('Participants', rows);
  return eventView_(event);
}

// ---------- Листи ----------

/** Тема для листів: англомовний захід із різдвяною темою отримує англійські тексти. */
function emailTheme_(event) {
  var theme = eventTheme_(event);
  if (theme.id === 'christmas' && event.lang === 'en') {
    theme = JSON.parse(JSON.stringify(theme));
    theme.email.heading = CHRISTMAS_EMAIL_EN.heading;
    theme.email.intro = CHRISTMAS_EMAIL_EN.intro;
  }
  return theme;
}

function plainText_(heading, blocks) {
  var lines = [heading, ''];
  blocks.forEach(function (b) {
    if (b.type === 'button') lines.push(b.text + ': ' + b.url, '');
    else if (b.type === 'list') {
      b.items.forEach(function (item) {
        lines.push('• ' + item.title + (item.link ? ' (' + item.link + ')' : '') + (item.comment ? ': ' + item.comment : ''));
      });
      lines.push('');
    } else lines.push(b.text, '');
  });
  return lines.join('\n');
}

/** Надсилає лист. Повертає true, якщо вдалося. */
function sendMail_(to, subject, event, heading, blocks) {
  try {
    MailApp.sendEmail({
      to: to,
      subject: subject,
      name: event.name,
      body: plainText_(heading, blocks),
      htmlBody: ThemeCore.buildEmailHtml(emailTheme_(event), heading, blocks, P_(event.lang, 'посилання', 'link'))
    });
    return true;
  } catch (err) {
    console.error('Не вдалося надіслати лист: ' + redact_(err && err.message));
    return false;
  }
}

function formatDate_(iso) {
  var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
  return m ? m[3] + '.' + m[2] + '.' + m[1] : '';
}

function detailsLine_(event) {
  var lang = event.lang;
  var parts = [];
  if (event.date) parts.push(P_(lang, 'Дата заходу: ', 'Event date: ') + formatDate_(event.date) + '.');
  if (event.budget) parts.push(P_(lang, 'Бюджет подарунка: ', 'Gift budget: ') + event.budget + '.');
  return parts.join(' ');
}

/** Створює новий токен учасника й надсилає лист із посиланням. reminder: чи це нагадування. */
function sendLink_(event, p, reminder) {
  var lang = event.lang;
  var token = newToken_();
  var previousHash = p.tokenHash;
  p.tokenHash = sha256_(token);
  update_('Participants', p);
  var theme = emailTheme_(event);
  var blocks = [];
  blocks.push({ type: 'p', text: reminder
    ? P_(lang, 'Нагадуємо: ви ще не заповнили список бажань для заходу «' + event.name + '».',
      'A reminder: you have not filled in your wishlist for “' + event.name + '” yet.')
    : P_(lang, 'Вас запрошено до заходу «' + event.name + '».', 'You are invited to “' + event.name + '”.') });
  if (!reminder) blocks.push({ type: 'p', text: theme.email.intro });
  var details = detailsLine_(event);
  if (event.deadline) {
    details += (details ? ' ' : '') + P_(lang, 'Заповніть форму до ', 'Please fill in the form by ') + formatDate_(event.deadline) + '.';
  }
  if (details) blocks.push({ type: 'p', text: details });
  blocks.push({
    type: 'button',
    text: P_(lang, 'Заповнити список бажань', 'Fill in my wishlist'),
    url: event.siteUrl + 'wish.html#t=' + token
  });
  blocks.push({ type: 'note', text: P_(lang,
    'Це ваше персональне посилання, реєстрація не потрібна. Не пересилайте його іншим: за ним відкривається саме ваш список. Попередні посилання більше не діють.',
    'This is your personal link, no sign-up is needed. Do not forward it: it opens your own wishlist. Earlier links no longer work.') });
  var heading = reminder ? P_(lang, 'Не забудьте про список бажань', 'Do not forget your wishlist') : theme.email.heading;
  var subject = (reminder ? P_(lang, 'Нагадування: ', 'Reminder: ') : P_(lang, 'Запрошення: ', 'Invitation: ')) + event.name;
  var sent = sendMail_(p.email, subject, event, heading, blocks);
  if (sent) {
    p.invitedAt = now_();
  } else {
    p.tokenHash = previousHash;
  }
  update_('Participants', p);
  return sent;
}

function sendLinks_(event, list, reminder) {
  var sent = 0;
  var notSent = 0;
  list.forEach(function (p) {
    if (MailApp.getRemainingDailyQuota() < 1) { notSent++; return; }
    if (sendLink_(event, p, reminder)) sent++; else notSent++;
  });
  var view = eventView_(event);
  view.sent = sent;
  view.notSent = notSent;
  return view;
}

function sendInvites_(req) {
  var event = findEvent_(req.eventId);
  if (event.status !== 'collecting') fail_(L_('Жеребкування вже відбулося: запрошення більше не надсилаються.', 'The draw has already happened: invitations are no longer sent.'));
  var participants = participantsOf_(event.id);
  var list;
  if (req.participantId) {
    list = participants.filter(function (p) { return p.id === String(req.participantId); });
    if (!list.length) fail_(L_('Учасника не знайдено.', 'Participant not found.'));
  } else {
    list = participants.filter(function (p) { return !p.invitedAt; });
  }
  return sendLinks_(event, list, false);
}

function remind_(req) {
  var event = findEvent_(req.eventId);
  if (event.status !== 'collecting') fail_(L_('Жеребкування вже відбулося: нагадування не потрібні.', 'The draw has already happened: reminders are not needed.'));
  var list = participantsOf_(event.id).filter(function (p) { return p.invitedAt && !p.submittedAt; });
  return sendLinks_(event, list, true);
}

// ---------- Жеребкування ----------

function displayName_(p) {
  return p.name || p.email;
}

/** Надсилає результати лише тим, кому ще не надіслано. Пар не змінює. */
function sendResults_(event) {
  var lang = event.lang;
  var participants = participantsOf_(event.id);
  var byId = {};
  participants.forEach(function (p) { byId[p.id] = p; });
  var sent = 0;
  var notSent = 0;
  participants.forEach(function (p) {
    if (!p.givesTo || p.resultSentAt) return;
    var receiver = byId[p.givesTo];
    if (!receiver) { notSent++; return; }
    if (MailApp.getRemainingDailyQuota() < 1) { notSent++; return; }
    var blocks = [{ type: 'p', text: P_(lang,
      'Жеребкування для заходу «' + event.name + '» відбулося. Ви даруєте подарунок цій людині:',
      'The draw for “' + event.name + '” has taken place. You are giving a gift to:') }];
    blocks.push({ type: 'h', text: displayName_(receiver) });
    var items = wishlistOf_(receiver);
    if (items.length) {
      blocks.push({ type: 'h', text: P_(lang, 'Список бажань', 'Wishlist') });
      blocks.push({ type: 'list', items: items });
    } else {
      blocks.push({ type: 'p', text: P_(lang,
        'Ця людина не заповнила список бажань, тож оберіть подарунок на свій смак.',
        'This person has not filled in a wishlist, so pick a gift to your own taste.') });
    }
    if (receiver.dontGift) {
      blocks.push({ type: 'h', text: P_(lang, 'Краще не дарувати', 'Better not to give') });
      blocks.push({ type: 'p', text: receiver.dontGift });
    }
    var details = detailsLine_(event);
    if (details) blocks.push({ type: 'p', text: details });
    blocks.push({ type: 'note', text: P_(lang, 'Тримайте це в таємниці до вручення подарунка.', 'Keep it secret until the gift is handed over.') });
    var subject = P_(lang, 'Кому ви даруєте подарунок: ', 'Who you are giving a gift to: ') + event.name;
    var heading = P_(lang, 'Жеребкування відбулося!', 'The draw has taken place!');
    if (sendMail_(p.email, subject, event, heading, blocks)) {
      p.resultSentAt = now_();
      update_('Participants', p);
      sent++;
    } else {
      notSent++;
    }
  });
  return { sent: sent, notSent: notSent };
}

/** Визначає пари й зберігає їх. Листи надсилає окремо sendResults_. */
function assignPairs_(event) {
  var participants = participantsOf_(event.id);
  if (participants.length < 3) fail_(L_('Для жеребкування потрібно щонайменше 3 учасники.', 'The draw needs at least 3 participants.'));
  var pairs = drawPairs(participants.map(function (p) { return p.id; }));
  participants.forEach(function (p) {
    p.givesTo = pairs[p.id];
    p.resultSentAt = '';
    update_('Participants', p);
  });
  event.status = 'drawn';
  event.drawnAt = now_();
  update_('Events', event);
}

function draw_(req) {
  var event = findEvent_(req.eventId);
  var participants = participantsOf_(event.id);
  if (event.status === 'drawn' && req.redo !== true) {
    fail_(L_('Жеребкування вже відбулося. Повторний запуск змінить усі пари й потребує окремого підтвердження.', 'The draw has already happened. Running it again changes all pairs and needs a separate confirmation.'), 'drawn');
  }
  var missing = participants.filter(function (p) { return !p.submittedAt; }).length;
  if (missing && req.confirmIncomplete !== true) {
    fail_(L_('Не всі заповнили форму (', 'Not everyone has filled in the form (') + missing + L_('). Підтвердіть запуск без них.', '). Confirm running the draw without them.'), 'incomplete');
  }
  assignPairs_(event);
  var result = sendResults_(event);
  var view = eventView_(event);
  view.sent = result.sent;
  view.notSent = result.notSent;
  return view;
}

function resendResults_(req) {
  var event = findEvent_(req.eventId);
  if (event.status !== 'drawn') fail_(L_('Жеребкування ще не відбулося.', 'The draw has not happened yet.'));
  var result = sendResults_(event);
  var view = eventView_(event);
  view.sent = result.sent;
  view.notSent = result.notSent;
  return view;
}

function getPairs_(req) {
  var event = findEvent_(req.eventId);
  if (event.status !== 'drawn') fail_(L_('Жеребкування ще не відбулося.', 'The draw has not happened yet.'));
  var participants = participantsOf_(event.id);
  var byId = {};
  participants.forEach(function (p) { byId[p.id] = p; });
  return {
    pairs: participants.map(function (p) {
      return { giver: displayName_(p), receiver: byId[p.givesTo] ? displayName_(byId[p.givesTo]) : '' };
    })
  };
}

function deleteEvent_(req) {
  var event = findEvent_(req.eventId);
  if (String(req.confirmName || '').trim() !== event.name) {
    fail_(L_('Назва не збігається. Для видалення введіть назву заходу точно.', 'The name does not match. To delete, type the event name exactly.'));
  }
  deleteRows_('Participants', participantsOf_(event.id));
  deleteRows_('Events', [findEvent_(event.id)]);
  return {};
}

// ---------- Учасник ----------

function cleanItems_(rawItems) {
  if (!Array.isArray(rawItems)) fail_(L_('Некоректний список бажань.', 'Invalid wishlist.'));
  var items = [];
  rawItems.slice(0, LIMITS.items + 5).forEach(function (raw) {
    if (!raw || typeof raw !== 'object') return;
    var title = oneLine_(raw.title, LIMITS.itemTitle);
    var linkRaw = oneLine_(raw.link, LIMITS.itemLink + 1);
    var comment = text_(raw.comment, LIMITS.itemComment);
    if (!title && !linkRaw && !comment) return;
    if (!title) fail_(L_('У кожного бажання має бути назва.', 'Every wish needs a title.'));
    var link = '';
    if (linkRaw) {
      link = ThemeCore.safeUrl(linkRaw);
      if (!link) fail_(L_('Посилання в бажанні «', 'The link in the wish “') + title.slice(0, 40) + L_('» має починатися з http:// або https://.', '” must start with http:// or https://.'));
    }
    items.push({ title: title, link: link, comment: comment });
  });
  if (!items.length) fail_(L_('Додайте хоча б одне бажання.', 'Add at least one wish.'));
  if (items.length > LIMITS.items) fail_(L_('Можна додати до ', 'You can add up to ') + LIMITS.items + L_(' бажань.', ' wishes.'));
  return items;
}

function wishView_(event, me) {
  var view = {
    event: { name: event.name, date: event.date, budget: event.budget, deadline: event.deadline, status: event.status, lang: event.lang === 'en' ? 'en' : 'uk' },
    theme: eventTheme_(event),
    me: { name: me.name, items: wishlistOf_(me), dontGift: me.dontGift, submitted: !!me.submittedAt },
    recipient: null
  };
  if (event.status === 'drawn' && me.givesTo) {
    var receiver = participantsOf_(event.id).filter(function (p) { return p.id === me.givesTo; })[0];
    if (receiver) {
      view.recipient = { name: displayName_(receiver), items: wishlistOf_(receiver), dontGift: receiver.dontGift };
    }
  }
  return view;
}

function getWish_(req) {
  var me = findByToken_(req.token);
  return wishView_(findEvent_(me.eventId), me);
}

function saveWish_(req) {
  var me = findByToken_(req.token);
  var event = findEvent_(me.eventId);
  if (event.status !== 'collecting') fail_(L_('Жеребкування вже відбулося: список бажань змінити не можна.', 'The draw has already happened: the wishlist can no longer be changed.'), 'drawn');
  var name = oneLine_(req.name, LIMITS.name);
  if (!name) fail_(L_('Вкажіть ваше ім\'я.', 'Enter your name.'));
  me.name = name;
  me.wishlistJson = JSON.stringify(cleanItems_(req.items));
  me.dontGift = text_(req.dontGift, LIMITS.dontGift);
  me.submittedAt = now_();
  update_('Participants', me);

  // Автоматичне жеребкування, коли форму заповнили всі.
  if (event.autoDraw === '1') {
    var participants = participantsOf_(event.id);
    var everyone = participants.every(function (p) { return p.submittedAt; });
    if (everyone && participants.length >= 3) {
      assignPairs_(event);
      sendResults_(event);
      me = participantsOf_(event.id).filter(function (p) { return p.id === me.id; })[0];
    }
  }
  return wishView_(event, me);
}
