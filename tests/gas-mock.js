/*
 * Імітація сервісів Google Apps Script для тестів і локального сервера.
 * Запускає справжній backend/Code.gs у пам'яті, без Google.
 */
const vm = require('vm');
const crypto = require('crypto');
const { build } = require('../tools/build.js');

function createGas(options) {
  const opts = Object.assign({ key: 'test-organizer-key-123', quota: 100 }, options);
  const sheets = {};
  const state = {
    mail: [],
    quota: opts.quota,
    failFor: new Set(),
    props: { ORGANIZER_KEY: opts.key },
    cache: {},
    logs: [],
    alerts: [],
    sheets
  };

  // Як справжня Таблиця: апостроф на початку означає «це текст»; без нього "=..." стало б формулою.
  function store(value) {
    if (typeof value === 'string') {
      if (value.startsWith("'")) return value.slice(1);
      if (/^[=+]/.test(value)) throw new Error('Значення потрапило б у таблицю як формула');
      if (value !== '' && !isNaN(Number(value))) return Number(value);
    }
    return value;
  }

  function makeSheet() {
    const rows = [];
    return {
      rows,
      appendRow(values) { rows.push(values.map(store)); },
      setFrozenRows() {},
      getLastRow() { return rows.length; },
      getDataRange() { return { getValues: () => rows.map((r) => r.slice()) }; },
      getRange(row, col, numRows, numCols) {
        return {
          setValues(values) {
            for (let r = 0; r < numRows; r++) {
              if (!rows[row - 1 + r]) rows[row - 1 + r] = [];
              for (let c = 0; c < numCols; c++) rows[row - 1 + r][col - 1 + c] = store(values[r][c]);
            }
          }
        };
      },
      deleteRow(row) { rows.splice(row - 1, 1); }
    };
  }

  const spreadsheet = {
    getSheetByName: (name) => sheets[name] || null,
    insertSheet: (name) => (sheets[name] = makeSheet())
  };

  const context = {
    console: { error: (m) => state.logs.push(String(m)), log: (m) => state.logs.push(String(m)) },
    SpreadsheetApp: {
      getActiveSpreadsheet: () => spreadsheet,
      getUi: () => ({
        ButtonSet: { YES_NO: 'YES_NO', OK: 'OK' },
        Button: { YES: 'YES' },
        createMenu: (name) => { const menu = { name, items: [], addItem(label, fn) { this.items.push({ label, fn }); return this; }, addToUi() { state.menu = this; } }; return menu; },
        showModalDialog: (output, title) => { state.dialog = { html: output.html, title }; },
        alert: (title, text) => { state.alerts.push(text); return 'YES'; }
      })
    },
    MailApp: {
      getRemainingDailyQuota: () => state.quota,
      sendEmail(message) {
        if (state.quota < 1) throw new Error('Service invoked too many times for one day: email.');
        if (state.failFor.has(message.to)) throw new Error('Invalid email: ' + message.to);
        state.quota--;
        state.mail.push(message);
      }
    },
    LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }) },
    CacheService: {
      getScriptCache: () => ({
        get: (k) => (k in state.cache ? state.cache[k] : null),
        put: (k, v) => { state.cache[k] = v; },
        remove: (k) => { delete state.cache[k]; }
      })
    },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => state.props[k] || null, setProperty: (k, v) => { state.props[k] = String(v); } }) },
    Utilities: {
      DigestAlgorithm: { SHA_256: 'sha256' },
      Charset: { UTF_8: 'utf8' },
      computeDigest: (alg, text) => Array.from(crypto.createHash('sha256').update(text, 'utf8').digest()).map((b) => (b > 127 ? b - 256 : b)),
      getUuid: () => crypto.randomUUID()
    },
    ScriptApp: { getService: () => ({ getUrl: () => state.webAppUrl || null }) },
    Session: { getActiveUserLocale: () => state.locale || 'uk' },
    HtmlService: { createHtmlOutput: (html) => ({ html, setWidth() { return this; }, setHeight() { return this; } }) },
    ContentService: {
      MimeType: { JSON: 'json', TEXT: 'text' },
      createTextOutput: (text) => ({ text, setMimeType() { return this; }, getContent() { return this.text; } })
    }
  };
  vm.createContext(context);
  vm.runInContext(build(), context, { filename: 'Code.gs' });

  /** Виконує запит до бекенду так само, як це робить сайт. */
  function call(action, body) {
    const raw = JSON.stringify(Object.assign({ action }, body));
    return JSON.parse(context.doPost({ postData: { contents: raw } }).getContent());
  }

  /** Те саме з ключем організатора. */
  function admin(action, body) {
    return call(action, Object.assign({ key: opts.key }, body));
  }

  /** Токен з останнього листа з посиланням для цієї адреси. */
  function tokenFor(email) {
    for (let i = state.mail.length - 1; i >= 0; i--) {
      const m = /[#&;]t=([0-9a-f]{64})/.exec(state.mail[i].htmlBody);
      if (state.mail[i].to === email && m) return m[1];
    }
    return null;
  }

  return { call, admin, tokenFor, state, context, rawPost: (raw) => JSON.parse(context.doPost({ postData: { contents: raw } }).getContent()) };
}

module.exports = { createGas };
