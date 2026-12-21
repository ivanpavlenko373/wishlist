/*
 * ThemeCore: спільна логіка тем для браузера, Google Apps Script і тестів.
 * Перевірка за схемою, контраст, пошук JSON у тексті, промт, HTML листів.
 * Цей файл автоматично вбудовується в backend/Code.gs (tools/build.js).
 */
var ThemeCore = (function () {
  'use strict';

  var MAX_THEME_BYTES = 20000;
  var MIN_CONTRAST = 4.5;

  // Мова повідомлень: 'uk' (за замовчуванням) або 'en'.
  var lang = 'uk';
  function L(uk, en) { return lang === 'en' ? en : uk; }

  var FONT_STACKS = {
    system: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
    georgia: 'Georgia, "Times New Roman", serif',
    times: '"Times New Roman", Times, serif',
    palatino: '"Palatino Linotype", Palatino, "Book Antiqua", Georgia, serif',
    verdana: 'Verdana, Geneva, Tahoma, sans-serif',
    trebuchet: '"Trebuchet MS", "Segoe UI", Tahoma, sans-serif',
    tahoma: 'Tahoma, Verdana, Geneva, sans-serif',
    courier: '"Courier New", Courier, monospace'
  };

  // Пари «текст / тло», для яких потрібен контраст не менше 4.5:1.
  var CONTRAST_PAIRS = [
    ['colors.text', 'colors.surface'],
    ['colors.textMuted', 'colors.surface'],
    ['colors.accent', 'colors.surface'],
    ['colors.onAccent', 'colors.accent'],
    ['colors.success', 'colors.surface'],
    ['colors.error', 'colors.surface'],
    ['email.text', 'email.surface'],
    ['email.headerText', 'email.headerBackground'],
    ['email.buttonText', 'email.buttonBackground']
  ];

  var FORBIDDEN = /(https?:|ftp:|mailto:|javascript:|data:|\/\/|www\.|url\s*\(|@import|expression\s*\(|&#|&[a-z]+;|<|>)/i;
  var DOMAIN_LIKE = /[a-z0-9-]+\.[a-z]{2,}/i;

  // ---------- Перевірка за схемою ----------

  function typeOf(v) {
    if (v === null) return 'null';
    if (Array.isArray(v)) return 'array';
    if (typeof v === 'number') return Math.floor(v) === v ? 'integer' : 'number';
    return typeof v;
  }

  var TYPE_NAMES = {
    object: ['об\'єктом у фігурних дужках', 'an object in curly braces'],
    array: ['списком у квадратних дужках', 'a list in square brackets'],
    string: ['текстом у лапках', 'text in quotes'],
    integer: ['цілим числом', 'a whole number'],
    number: ['числом', 'a number'],
    boolean: ['значенням true або false', 'true or false']
  };

  function resolve(schema, root) {
    var guard = 0;
    while (schema && schema.$ref && guard++ < 10) {
      var name = String(schema.$ref).replace('#/definitions/', '');
      var target = root.definitions && root.definitions[name];
      if (!target) return schema;
      var merged = {};
      Object.keys(target).forEach(function (k) { merged[k] = target[k]; });
      Object.keys(schema).forEach(function (k) { if (k !== '$ref') merged[k] = schema[k]; });
      schema = merged;
    }
    return schema;
  }

  function hint(schema) {
    return schema.description && lang !== 'en' ? ' Підказка: ' + schema.description : '';
  }

  function checkNode(value, schema, root, path, errors) {
    schema = resolve(schema, root);
    var label = path ? L('Поле «', 'Field “') + path + L('»', '”') : L('Тема', 'The theme');
    var t = typeOf(value);
    if (schema.type) {
      var ok = t === schema.type || (schema.type === 'number' && t === 'integer');
      if (!ok) {
        var tn = TYPE_NAMES[schema.type];
        errors.push(label + L(' має бути ', ' must be ') + (tn ? L(tn[0], tn[1]) : schema.type) + '.' + hint(schema));
        return;
      }
    }
    if (schema.enum && schema.enum.indexOf(value) === -1) {
      errors.push(label + L(': значення ', ': the value ') + JSON.stringify(value).slice(0, 60) + L(' недопустиме. Можливі значення: ', ' is not allowed. Allowed values: ') + schema.enum.join(', ') + '.');
      return;
    }
    if (t === 'string') {
      if (schema.minLength != null && value.length < schema.minLength) {
        errors.push(label + L(' не може бути порожнім.', ' cannot be empty.') + hint(schema));
      }
      if (schema.maxLength != null && value.length > schema.maxLength) {
        errors.push(label + L(' задовге: ', ' is too long: ') + value.length + L(' символів, дозволено до ', ' characters, the limit is ') + schema.maxLength + '.');
      }
      if (schema.pattern && !(new RegExp(schema.pattern)).test(value)) {
        errors.push(label + L(' має недопустимий формат або символи.', ' has an invalid format or characters.') + hint(schema));
      }
    }
    if (t === 'integer' || t === 'number') {
      if (schema.minimum != null && value < schema.minimum) {
        errors.push(label + L(' має бути не менше ', ' must be at least ') + schema.minimum + '.');
      }
      if (schema.maximum != null && value > schema.maximum) {
        errors.push(label + L(' має бути не більше ', ' must be at most ') + schema.maximum + '.');
      }
    }
    if (t === 'array') {
      if (schema.minItems != null && value.length < schema.minItems) {
        errors.push(label + L(' має містити щонайменше ', ' must have at least ') + schema.minItems + L(' елементів.', ' items.'));
      }
      if (schema.maxItems != null && value.length > schema.maxItems) {
        errors.push(label + L(' має містити не більше ', ' must have at most ') + schema.maxItems + L(' елементів, зараз ', ' items, now it has ') + value.length + '.');
      }
      if (schema.items) {
        value.slice(0, 50).forEach(function (item, i) {
          checkNode(item, schema.items, root, path + '[' + i + ']', errors);
        });
      }
    }
    if (t === 'object') {
      var props = schema.properties || {};
      (schema.required || []).forEach(function (key) {
        if (!Object.prototype.hasOwnProperty.call(value, key)) {
          errors.push(L('Немає обов\'язкового поля «', 'Required field “') + (path ? path + '.' : '') + key + L('».', '” is missing.') + hint(resolve(props[key] || {}, root)));
        }
      });
      Object.keys(value).forEach(function (key) {
        var childPath = (path ? path + '.' : '') + key;
        if (!Object.prototype.hasOwnProperty.call(props, key)) {
          if (schema.additionalProperties === false) {
            errors.push(L('Невідоме поле «', 'Unknown field “') + childPath.slice(0, 80) + L('». Приберіть його: дозволені лише поля зі схеми.', '”. Remove it: only fields from the schema are allowed.'));
          }
          return;
        }
        checkNode(value[key], props[key], root, childPath, errors);
      });
    }
  }

  function walkStrings(value, path, fn) {
    if (typeof value === 'string') fn(value, path);
    else if (Array.isArray(value)) value.forEach(function (v, i) { walkStrings(v, path + '[' + i + ']', fn); });
    else if (value && typeof value === 'object') {
      Object.keys(value).forEach(function (k) { walkStrings(value[k], (path ? path + '.' : '') + k, fn); });
    }
  }

  function getPath(obj, path) {
    return path.split('.').reduce(function (o, k) { return o == null ? undefined : o[k]; }, obj);
  }

  function setPath(obj, path, value) {
    var keys = path.split('.');
    var last = keys.pop();
    var target = keys.reduce(function (o, k) { return o[k]; }, obj);
    target[last] = value;
  }

  /**
   * Перевіряє тему. Повертає { ok, errors: [рядки], warnings: [{path, against, ratio, message}] }.
   * errors блокують застосування, warnings (контраст) лише попереджають.
   */
  function validate(theme, schema, language) {
    lang = language === 'en' ? 'en' : 'uk';
    var errors = [];
    var warnings = [];
    if (typeOf(theme) !== 'object') {
      return { ok: false, errors: [L('Тема має бути одним JSON-об\'єктом у фігурних дужках.', 'The theme must be a single JSON object in curly braces.')], warnings: [] };
    }
    var size;
    try { size = JSON.stringify(theme).length; } catch (e) { size = Infinity; }
    if (size > MAX_THEME_BYTES) {
      return { ok: false, errors: [L('Тема завелика: дозволено до ', 'The theme is too large: the limit is ') + MAX_THEME_BYTES + L(' символів.', ' characters.')], warnings: [] };
    }
    checkNode(theme, schema, schema, '', errors);

    walkStrings(theme, '', function (str, path) {
      var isPath = /\.path$/.test(path);
      if (FORBIDDEN.test(str) || (!isPath && DOMAIN_LIKE.test(str))) {
        errors.push(L('Поле «', 'Field “') + path.slice(0, 80) + L('» містить посилання, HTML або код. Залиште лише звичайний текст.', '” contains a link, HTML or code. Keep plain text only.'));
      }
    });

    var bg = theme.background;
    if (typeOf(bg) === 'object') {
      if (bg.type === 'gradient' && bg.color2 == null) {
        errors.push(L('Для градієнта потрібне поле «background.color2» (другий колір).', 'A gradient needs the field “background.color2” (the second colour).'));
      }
      if (bg.type === 'pattern') {
        if (bg.pattern == null) errors.push(L('Для візерунка потрібне поле «background.pattern».', 'A pattern needs the field “background.pattern”.'));
        if (bg.patternColor == null) errors.push(L('Для візерунка потрібне поле «background.patternColor».', 'A pattern needs the field “background.patternColor”.'));
      }
    }
    var decor = theme.decor;
    if (typeOf(decor) === 'object' && Array.isArray(decor.items)) {
      decor.items.forEach(function (item, i) {
        if (typeOf(item) !== 'object') return;
        var p = 'decor.items[' + i + ']';
        if (item.kind === 'emoji' && item.emoji == null) {
          errors.push(L('Поле «' + p + '»: для kind=emoji потрібне поле emoji.', 'Field “' + p + '”: kind=emoji needs the field emoji.'));
        }
        if (item.kind === 'shape') {
          ['viewBox', 'path', 'color'].forEach(function (k) {
            if (item[k] == null) errors.push(L('Поле «' + p + '»: для kind=shape потрібне поле ', 'Field “' + p + '”: kind=shape needs the field ') + k + '.');
          });
        }
      });
    }

    // Унікальні помилки, не більше 30.
    errors = errors.filter(function (e, i) { return errors.indexOf(e) === i; }).slice(0, 30);

    if (!errors.length) {
      CONTRAST_PAIRS.forEach(function (pair) {
        var fg = getPath(theme, pair[0]);
        var back = getPath(theme, pair[1]);
        var ratio = contrast(fg, back);
        if (ratio < MIN_CONTRAST) {
          warnings.push({
            path: pair[0],
            against: pair[1],
            ratio: Math.round(ratio * 100) / 100,
            message: L('Низький контраст: «', 'Low contrast: “') + pair[0] + L('» (', '” (') + fg + L(') на «', ') on “') + pair[1] + L('» (', '” (') + back + L(') має ', ') is ') +
              (Math.round(ratio * 10) / 10) + L(':1, потрібно щонайменше 4.5:1. Текст буде важко читати.', ':1, at least 4.5:1 is needed. The text will be hard to read.')
          });
        }
      });
    }
    return { ok: errors.length === 0, errors: errors, warnings: warnings };
  }

  // ---------- Контраст ----------

  function hexToRgb(hex) {
    var m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(String(hex));
    if (!m) return null;
    return [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)];
  }

  function rgbToHex(rgb) {
    return '#' + rgb.map(function (c) {
      var s = Math.max(0, Math.min(255, Math.round(c))).toString(16);
      return s.length === 1 ? '0' + s : s;
    }).join('');
  }

  function luminance(hex) {
    var rgb = hexToRgb(hex);
    if (!rgb) return 0;
    var lin = rgb.map(function (c) {
      c = c / 255;
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
  }

  function contrast(a, b) {
    if (!hexToRgb(a) || !hexToRgb(b)) return 1;
    var la = luminance(a);
    var lb = luminance(b);
    return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
  }

  function mix(hex, targetHex, amount) {
    var a = hexToRgb(hex);
    var b = hexToRgb(targetHex);
    return rgbToHex(a.map(function (c, i) { return c + (b[i] - c) * amount; }));
  }

  /** Найближчий до fg колір, який має контраст не менше 4.5:1 з bg. */
  function readableColor(fg, bg) {
    if (contrast(fg, bg) >= MIN_CONTRAST) return fg;
    var target = contrast('#000000', bg) >= contrast('#ffffff', bg) ? '#000000' : '#ffffff';
    for (var i = 1; i <= 20; i++) {
      var candidate = mix(fg, target, i / 20);
      if (contrast(candidate, bg) >= MIN_CONTRAST) return candidate;
    }
    return target;
  }

  /** Повертає копію теми з виправленими кольорами тексту. Тему з помилками схеми не чіпає. */
  function fixContrast(theme) {
    var copy = JSON.parse(JSON.stringify(theme));
    for (var pass = 0; pass < 2; pass++) {
      CONTRAST_PAIRS.forEach(function (pair) {
        var fg = getPath(copy, pair[0]);
        var bg = getPath(copy, pair[1]);
        if (hexToRgb(fg) && hexToRgb(bg)) setPath(copy, pair[0], readableColor(fg, bg));
      });
    }
    return copy;
  }

  // ---------- Пошук JSON у вставленому тексті ----------

  function balancedObjects(text) {
    var found = [];
    var depth = 0;
    var start = -1;
    var inString = false;
    var escaped = false;
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      if (inString) {
        if (escaped) escaped = false;
        else if (ch === '\\') escaped = true;
        else if (ch === '"') inString = false;
        continue;
      }
      if (ch === '"' && depth > 0) inString = true;
      else if (ch === '{') {
        if (depth === 0) start = i;
        depth++;
      } else if (ch === '}' && depth > 0) {
        depth--;
        if (depth === 0) found.push(text.slice(start, i + 1));
      }
    }
    return found;
  }

  /** Знаходить JSON теми в довільному тексті. Повертає { theme } або { error }. */
  function extractJson(text, language) {
    lang = language === 'en' ? 'en' : 'uk';
    text = String(text == null ? '' : text);
    if (!text.trim()) return { error: L('Поле порожнє. Вставте відповідь Claude з JSON теми.', 'The field is empty. Paste Claude\'s reply with the theme JSON.') };
    if (text.length > 200000) return { error: L('Текст завеликий. Вставте лише відповідь із JSON теми.', 'The text is too large. Paste only the reply with the theme JSON.') };
    var candidates = [];
    var fence = /```[a-zA-Z]*\s*([\s\S]*?)```/g;
    var m;
    while ((m = fence.exec(text))) candidates = candidates.concat(balancedObjects(m[1]));
    candidates = candidates.concat(balancedObjects(text));
    var firstObject = null;
    for (var i = 0; i < candidates.length; i++) {
      var parsed;
      try { parsed = JSON.parse(candidates[i]); } catch (e) { continue; }
      if (typeOf(parsed) !== 'object') continue;
      if ('schemaVersion' in parsed || 'colors' in parsed) return { theme: parsed };
      if (!firstObject) firstObject = parsed;
    }
    if (firstObject) return { theme: firstObject };
    if (text.indexOf('{') === -1) {
      return { error: L('У тексті немає JSON: не знайдено фігурних дужок. Скопіюйте відповідь Claude повністю.', 'There is no JSON in the text: no curly braces found. Copy Claude\'s reply in full.') };
    }
    return { error: L('JSON пошкоджений або неповний: його не вдалося прочитати. Скопіюйте відповідь Claude повністю, від першої { до останньої }.', 'The JSON is damaged or incomplete and could not be read. Copy Claude\'s reply in full, from the first { to the last }.') };
  }

  // ---------- Промт для Claude ----------

  function allowedValues(schema) {
    var lines = [];
    (function walk(node, path) {
      node = resolve(node, schema);
      if (node.enum && node.type === 'string') lines.push('- ' + path + ': ' + node.enum.join(', '));
      if (node.type === 'integer' && node.minimum != null && node.maximum != null) {
        lines.push('- ' + path + ': ціле число від ' + node.minimum + ' до ' + node.maximum);
      }
      if (node.properties) {
        Object.keys(node.properties).forEach(function (k) { walk(node.properties[k], path ? path + '.' + k : k); });
      }
      if (node.items) walk(node.items, path + '[]');
    })(schema, '');
    return lines.join('\n');
  }

  function clean(value, max) {
    return String(value == null ? '' : value).replace(/\s+/g, ' ').trim().slice(0, max);
  }

  var RULES = [
    'Поверни лише один JSON-об\'єкт. Без пояснень, без тексту до чи після, без коментарів у JSON.',
    'Використовуй лише поля зі схеми. Жодних додаткових полів.',
    'Усі тексти (name, texts, email.heading, email.intro) пиши %LANG%, звичайним текстом. Без HTML, Markdown, CSS, JavaScript, без посилань, адрес сайтів і електронних адрес.',
    'Не використовуй символи < > { } \\ у текстах.',
    'Усі кольори у форматі #RRGGBB (шість шістнадцяткових цифр).',
    'Контраст не менше 4.5:1 (WCAG AA) для пар: colors.text / colors.surface, colors.textMuted / colors.surface, colors.accent / colors.surface, colors.onAccent / colors.accent, colors.success / colors.surface, colors.error / colors.surface, email.text / email.surface, email.headerText / email.headerBackground, email.buttonText / email.buttonBackground. Перевір кожну пару перед відповіддю.',
    'Увесь текст сайту розміщено на картках кольору surface або на кнопках кольору accent, тому тло (background) може бути будь-яким: декорації видно саме на ньому. Добирай кольори декорацій так, щоб їх було видно на тлі.',
    'Шрифти обирай лише з дозволеного списку.',
    'Декорації: емодзі (kind=emoji) або прості фігури (kind=shape). Для фігури дай лише viewBox і дані path (атрибут d), без жодних SVG-тегів. Фігури мають бути простими й упізнаваними.',
    'id теми: малі латинські літери, цифри й дефіс, наприклад easter-2027.',
    'Не вигадуй імен людей, адрес і назв компаній.'
  ];

  function rulesText(textLang) {
    var name = textLang === 'en' ? 'англійською мовою' : 'українською мовою';
    return RULES.map(function (r, i) { return (i + 1) + '. ' + r.replace('%LANG%', name); }).join('\n');
  }

  /**
   * Формує самодостатній промт. textLang: мова текстів теми ('uk' або 'en'). opts: { schema, example, idea, mood, colors, wishes, eventName }.
   * У промт потрапляють лише ці поля, жодних персональних даних.
   */
  function buildPrompt(opts) {
    var idea = clean(opts.idea, 200);
    var parts = [];
    parts.push('Ти дизайнер візуальних тем для вебсайту обміну подарунками між колегами (на зразок «Таємного Санти»). Учасники заповнюють на сайті список бажань і отримують листи.');
    parts.push('Створи нову тему оформлення у вигляді одного JSON-об\'єкта за схемою нижче.');
    var brief = ['## Завдання', 'Свято або ідея: ' + idea];
    if (clean(opts.eventName, 100)) brief.push('Назва заходу: ' + clean(opts.eventName, 100));
    if (clean(opts.mood, 200)) brief.push('Настрій: ' + clean(opts.mood, 200));
    if (clean(opts.colors, 200)) brief.push('Побажання щодо кольорів: ' + clean(opts.colors, 200));
    if (clean(opts.wishes, 500)) brief.push('Додаткові побажання: ' + clean(opts.wishes, 500));
    parts.push(brief.join('\n'));
    parts.push('## Правила\n' + rulesText(opts.textLang));
    parts.push('## Допустимі значення\n' + allowedValues(opts.schema));
    parts.push('## Повна схема (JSON Schema)\n```json\n' + JSON.stringify(opts.schema, null, 2) + '\n```');
    parts.push('## Приклад правильної теми (Різдво)\nЦе лише зразок формату. Не копіюй його кольори й тексти, створи тему саме для завдання вище.\n```json\n' + JSON.stringify(opts.example, null, 2) + '\n```');
    parts.push('## Відповідь\nПоверни лише JSON нової теми, одним блоком, без жодного іншого тексту.');
    return parts.join('\n\n');
  }

  /** Промт для виправлення теми. opts: { schema, example, errors: [рядки], json: текст теми }. */
  function buildFixPrompt(opts) {
    var parts = [];
    parts.push('Нижче JSON теми оформлення для вебсайту обміну подарунками. Під час перевірки в ньому знайдено помилки. Виправ їх і поверни тему повністю.');
    parts.push('## Помилки\n' + opts.errors.map(function (e, i) { return (i + 1) + '. ' + e; }).join('\n'));
    parts.push('## Тема з помилками\n```json\n' + String(opts.json).slice(0, MAX_THEME_BYTES * 2) + '\n```');
    parts.push('## Правила\n' + rulesText(opts.textLang));
    parts.push('## Допустимі значення\n' + allowedValues(opts.schema));
    parts.push('## Повна схема (JSON Schema)\n```json\n' + JSON.stringify(opts.schema, null, 2) + '\n```');
    parts.push('## Приклад правильної теми\n```json\n' + JSON.stringify(opts.example, null, 2) + '\n```');
    parts.push('## Відповідь\nПоверни лише виправлений JSON теми, одним блоком, без жодного іншого тексту. Збережи задум теми, зміни тільки те, що потрібно для виправлення помилок.');
    return parts.join('\n\n');
  }

  // ---------- HTML листів ----------

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /** Повертає адресу, лише якщо це http або https, інакше порожній рядок. */
  function safeUrl(value) {
    var url = String(value == null ? '' : value).trim();
    if (url.length > 500 || /[\s<>"'`\\]/.test(url)) return '';
    return /^https?:\/\/[^\s/?#]+\.[^\s]+$/i.test(url) || /^https?:\/\/localhost(:\d+)?(\/|$)/i.test(url) ? url : '';
  }

  /**
   * Будує HTML листа за темою. blocks: список із
   * { type: 'p' | 'h' | 'note', text }, { type: 'button', text, url },
   * { type: 'list', items: [{ title, link, comment }] }.
   * Увесь текст екранується.
   */
  function buildEmailHtml(theme, heading, blocks, linkLabel) {
    var e = theme.email;
    var font = FONT_STACKS[theme.fonts.body] || FONT_STACKS.system;
    var headFont = FONT_STACKS[theme.fonts.heading] || font;
    var html = [];
    html.push('<div style="margin:0;padding:24px 12px;background:' + e.background + ';font-family:' + escapeHtml(font) + ';">');
    html.push('<table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" width="100%" style="max-width:560px;margin:0 auto;border-collapse:collapse;">');
    html.push('<tr><td style="background:' + e.headerBackground + ';color:' + e.headerText + ';padding:24px;border-radius:12px 12px 0 0;font-family:' + escapeHtml(headFont) + ';font-size:22px;line-height:1.3;font-weight:bold;text-align:center;">' + escapeHtml(heading) + '</td></tr>');
    html.push('<tr><td style="background:' + e.surface + ';color:' + e.text + ';padding:24px;border-radius:0 0 12px 12px;font-size:16px;line-height:1.5;">');
    (blocks || []).forEach(function (b) {
      if (b.type === 'p') {
        html.push('<p style="margin:0 0 16px;">' + escapeHtml(b.text) + '</p>');
      } else if (b.type === 'h') {
        html.push('<p style="margin:20px 0 8px;font-weight:bold;font-size:17px;font-family:' + escapeHtml(headFont) + ';">' + escapeHtml(b.text) + '</p>');
      } else if (b.type === 'note') {
        html.push('<p style="margin:16px 0 0;font-size:13px;line-height:1.4;opacity:0.85;">' + escapeHtml(b.text) + '</p>');
      } else if (b.type === 'button') {
        var url = safeUrl(b.url);
        if (url) {
          html.push('<p style="margin:24px 0;text-align:center;"><a href="' + escapeHtml(url) + '" style="display:inline-block;background:' + e.buttonBackground + ';color:' + e.buttonText + ';text-decoration:none;font-weight:bold;padding:14px 28px;border-radius:8px;">' + escapeHtml(b.text) + '</a></p>');
        }
      } else if (b.type === 'list') {
        html.push('<ul style="margin:0 0 16px;padding-left:22px;">');
        (b.items || []).forEach(function (item) {
          var line = '<strong>' + escapeHtml(item.title) + '</strong>';
          var link = safeUrl(item.link);
          if (link) line += ' <a href="' + escapeHtml(link) + '" style="color:' + e.text + ';">' + escapeHtml(linkLabel || 'посилання') + '</a>';
          if (item.comment) line += '<br><span style="font-size:14px;">' + escapeHtml(item.comment) + '</span>';
          html.push('<li style="margin:0 0 10px;">' + line + '</li>');
        });
        html.push('</ul>');
      }
    });
    html.push('</td></tr></table></div>');
    return html.join('');
  }

  return {
    MAX_THEME_BYTES: MAX_THEME_BYTES,
    MIN_CONTRAST: MIN_CONTRAST,
    FONT_STACKS: FONT_STACKS,
    CONTRAST_PAIRS: CONTRAST_PAIRS,
    validate: validate,
    contrast: contrast,
    readableColor: readableColor,
    fixContrast: fixContrast,
    extractJson: extractJson,
    buildPrompt: buildPrompt,
    buildFixPrompt: buildFixPrompt,
    escapeHtml: escapeHtml,
    safeUrl: safeUrl,
    buildEmailHtml: buildEmailHtml
  };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = ThemeCore;
