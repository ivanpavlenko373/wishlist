/*
 * Спільне для всіх сторінок: мова, запити до бекенду, створення елементів, теми.
 */
(function () {
  'use strict';

  // ---------- Мова ----------

  var LANG_KEY = 'wishlist-lang'; // зберігається лише вибір мови, жодних персональних даних
  var listeners = [];
  var lang = 'uk';
  var explicit = false;
  try {
    var saved = window.localStorage.getItem(LANG_KEY);
    if (saved === 'uk' || saved === 'en') { lang = saved; explicit = true; }
  } catch (e) { /* сховище недоступне: лишаємо українську */ }

  /** Переклад за ключем. Параметри підставляються замість {назва}. */
  function t(key, params) {
    var dict = window.I18N[lang] || window.I18N.uk;
    var text = Object.prototype.hasOwnProperty.call(dict, key) ? dict[key] : window.I18N.uk[key];
    if (text == null) return key;
    return String(text).replace(/\{(\w+)\}/g, function (m, name) {
      return params && params[name] != null ? String(params[name]) : '';
    });
  }

  function applyStaticTexts() {
    document.documentElement.lang = lang;
    document.querySelectorAll('[data-i18n]').forEach(function (node) {
      node.textContent = t(node.getAttribute('data-i18n'));
    });
    document.querySelectorAll('[data-i18n-title]').forEach(function (node) {
      document.title = t(node.getAttribute('data-i18n-title'));
    });
  }

  function setLang(next, byUser) {
    if (next !== 'uk' && next !== 'en') return;
    lang = next;
    if (byUser) {
      explicit = true;
      try { window.localStorage.setItem(LANG_KEY, next); } catch (e) { /* не критично */ }
    }
    applyStaticTexts();
    renderLangSwitch();
    listeners.forEach(function (fn) { fn(lang); });
  }

  function renderLangSwitch() {
    var host = document.getElementById('lang-switch');
    if (!host) return;
    host.textContent = '';
    host.setAttribute('role', 'group');
    host.setAttribute('aria-label', t('lang.label'));
    [['uk', 'Українська', 'UA'], ['en', 'English', 'EN']].forEach(function (item) {
      host.appendChild(el('button', {
        type: 'button',
        class: 'lang-btn' + (lang === item[0] ? ' active' : ''),
        'aria-pressed': lang === item[0] ? 'true' : 'false',
        title: item[1],
        onclick: function () { setLang(item[0], true); }
      }, item[2]));
    });
  }

  // ---------- Елементи ----------

  /**
   * Створює елемент. Текст додається лише як текст (textContent), ніколи як HTML.
   * attrs: атрибути; class, value, checked, disabled і on* обробляються окремо.
   */
  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (name) {
      var value = attrs[name];
      if (value == null || value === false) return;
      if (name === 'class') node.className = value;
      else if (name.slice(0, 2) === 'on' && typeof value === 'function') node.addEventListener(name.slice(2), value);
      else if (name === 'value') node.value = value;
      else if (name === 'checked' || name === 'disabled' || name === 'required' || name === 'readOnly') node[name] = !!value;
      else node.setAttribute(name, value === true ? '' : value);
    });
    append(node, children);
    return node;
  }

  function append(node, children) {
    if (children == null || children === false) return;
    if (Array.isArray(children)) children.forEach(function (c) { append(node, c); });
    else if (children instanceof Node) node.appendChild(children);
    else node.appendChild(document.createTextNode(String(children)));
  }

  function clear(node) {
    while (node.firstChild) node.removeChild(node.firstChild);
    return node;
  }

  /** Посилання, яке відкривається лише для http і https. */
  function safeLink(url, text) {
    var safe = window.ThemeCore.safeUrl(url);
    if (!safe) return document.createTextNode('');
    return el('a', { href: safe, target: '_blank', rel: 'noopener noreferrer nofollow' }, text);
  }

  function formatDate(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    return m ? m[3] + '.' + m[2] + '.' + m[1] : '';
  }

  // ---------- Запити до бекенду ----------

  var backendId = '';

  /** Задає бекенд організатора за кодом розгортання (з посилання). */
  function setBackend(id) {
    backendId = window.BackendLink.isId(id) ? id : '';
  }

  function apiUrl() {
    if (backendId) return window.BackendLink.urlFromId(backendId);
    var configured = (window.WISHLIST_CONFIG && window.WISHLIST_CONFIG.apiUrl) || '';
    if (configured) return configured;
    var host = window.location.hostname;
    if (host === 'localhost' || host === '127.0.0.1') return '/api';
    return '';
  }

  /**
   * Запит до бекенду. Ключі й токени передаються лише в тілі POST.
   * Content-Type text/plain: Apps Script не обробляє CORS preflight.
   */
  function api(action, body) {
    var url = apiUrl();
    if (!url) return Promise.reject(new Error(t('err.noBackend')));
    var payload = Object.assign({}, body, { action: action, lang: lang });
    return fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload),
      redirect: 'follow',
      credentials: 'omit',
      referrerPolicy: 'no-referrer'
    }).then(function (response) {
      return response.json();
    }).catch(function () {
      throw new Error(t('err.network'));
    }).then(function (data) {
      if (!data || data.ok !== true) {
        var err = new Error((data && data.error) || t('err.network'));
        err.code = data && data.code;
        throw err;
      }
      return data;
    });
  }

  // ---------- Теми ----------

  var assets = null;

  /** Завантажує схему та різдвяну тему (один раз). */
  function loadThemeAssets() {
    if (!assets) {
      assets = Promise.all([
        fetch('themes/schema.json').then(function (r) { return r.json(); }),
        fetch('themes/christmas.json').then(function (r) { return r.json(); })
      ]).then(function (list) {
        return { schema: list[0], christmas: list[1] };
      });
    }
    return assets;
  }

  /** Повертає тему, якщо вона проходить перевірку, інакше різдвяну. */
  function safeTheme(theme, loaded) {
    if (theme && window.ThemeCore.validate(theme, loaded.schema).ok) return theme;
    return loaded.christmas;
  }

  /** Тексти теми. Вбудована різдвяна тема має англійський переклад. */
  function themeTexts(theme) {
    if (theme.id === 'christmas' && lang === 'en') {
      return {
        greeting: t('xmas.greeting'),
        subtitle: t('xmas.subtitle'),
        submitButton: t('xmas.submitButton'),
        successMessage: t('xmas.successMessage'),
        emailHeading: t('xmas.emailHeading'),
        emailIntro: t('xmas.emailIntro'),
        name: t('xmas.name')
      };
    }
    return {
      greeting: theme.texts.greeting,
      subtitle: theme.texts.subtitle,
      submitButton: theme.texts.submitButton,
      successMessage: theme.texts.successMessage,
      emailHeading: theme.email.heading,
      emailIntro: theme.email.intro,
      name: theme.name
    };
  }

  /** Показує повідомлення в елементі: kind = 'error' | 'success' | 'info'. */
  function notice(kind, text) {
    return el('div', { class: 'notice notice-' + kind, role: kind === 'error' ? 'alert' : 'status' }, text);
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return fallbackCopy(text); });
    }
    return Promise.resolve(fallbackCopy(text));
  }

  function fallbackCopy(text) {
    var area = el('textarea', { class: 'visually-hidden', readOnly: true });
    area.value = text;
    document.body.appendChild(area);
    area.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(area);
    return ok;
  }

  window.App = {
    t: t,
    lang: function () { return lang; },
    langChosen: function () { return explicit; },
    setLang: setLang,
    onLang: function (fn) { listeners.push(fn); },
    el: el,
    clear: clear,
    safeLink: safeLink,
    formatDate: formatDate,
    api: api,
    setBackend: setBackend,
    backendId: function () { return backendId; },
    hasBackend: function () { return !!apiUrl(); },
    loadThemeAssets: loadThemeAssets,
    safeTheme: safeTheme,
    themeTexts: themeTexts,
    notice: notice,
    copyText: copyText
  };

  document.addEventListener('DOMContentLoaded', function () {
    applyStaticTexts();
    renderLangSwitch();
  });
})();
