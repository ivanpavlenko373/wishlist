/*
 * Адреса бекенду. Кожен організатор має власний веб-додаток Apps Script,
 * а сайт дізнається про нього з посилання: admin.html#a=<код> або wish.html#a=<код>&t=<токен>.
 * Код розгортання не є секретом: він є в кожному посиланні учасника.
 */
var BackendLink = (function () {
  'use strict';

  var ID = /^[A-Za-z0-9_-]{20,200}$/;
  var WEB_APP = /^https:\/\/script\.google\.com\/(?:a\/macros\/[A-Za-z0-9.-]+|macros)\/s\/([A-Za-z0-9_-]{20,200})\/exec\/?(?:[?#].*)?$/;

  function isId(value) {
    return typeof value === 'string' && ID.test(value);
  }

  /** Розбирає частину адреси після #: повертає { a, t } (порожні рядки, якщо немає або некоректні). */
  function parseHash(hash) {
    var result = { a: '', t: '' };
    String(hash || '').replace(/^#/, '').split('&').forEach(function (part) {
      var eq = part.indexOf('=');
      if (eq < 1) return;
      var name = part.slice(0, eq);
      var value = part.slice(eq + 1);
      if (name === 'a' && isId(value)) result.a = value;
      if (name === 't' && /^[0-9a-f]{64}$/.test(value)) result.t = value;
    });
    return result;
  }

  /**
   * Код розгортання з того, що вставив організатор: адреса веб-додатка (…/exec),
   * посилання на панель (…admin.html#a=…) або сам код. Інакше порожній рядок.
   */
  function idFromText(text) {
    var value = String(text == null ? '' : text).trim();
    if (!value || value.length > 600) return '';
    if (isId(value)) return value;
    var m = WEB_APP.exec(value);
    if (m) return m[1];
    var hashAt = value.indexOf('#');
    if (/^https?:\/\//i.test(value) && hashAt !== -1) return parseHash(value.slice(hashAt)).a;
    return '';
  }

  /** Адреса веб-додатка лише на script.google.com. */
  function urlFromId(id) {
    return isId(id) ? 'https://script.google.com/macros/s/' + id + '/exec' : '';
  }

  return { isId: isId, parseHash: parseHash, idFromText: idFromText, urlFromId: urlFromId };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = BackendLink;
