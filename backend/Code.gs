/*
 * Wishlist: бекенд для Google Apps Script.
 * ЦЕЙ ФАЙЛ ЗІБРАНО АВТОМАТИЧНО (node tools/build.js). Не редагуйте його вручну:
 * змінюйте backend/src/*.js, docs/js/theme-core.js і docs/themes/*.json.
 */

// ===== Схема тем (docs/themes/schema.json) =====
var THEME_SCHEMA = {
  "$schema": "http://json-schema.org/draft-07/schema#",
  "title": "Тема оформлення Wishlist",
  "description": "Тема це лише дані. Заборонено HTML, CSS, JavaScript і будь-які посилання. Невідомі поля не приймаються.",
  "type": "object",
  "additionalProperties": false,
  "required": [
    "schemaVersion",
    "id",
    "name",
    "colors",
    "fonts",
    "shape",
    "background",
    "decor",
    "texts",
    "email"
  ],
  "properties": {
    "schemaVersion": {
      "description": "Версія формату, завжди 1.",
      "type": "integer",
      "enum": [
        1
      ]
    },
    "id": {
      "description": "Короткий ідентифікатор: малі латинські літери, цифри та дефіс.",
      "type": "string",
      "minLength": 1,
      "maxLength": 40,
      "pattern": "^[a-z0-9]+(-[a-z0-9]+)*$"
    },
    "name": {
      "description": "Назва теми українською, звичайний текст.",
      "type": "string",
      "minLength": 1,
      "maxLength": 60,
      "pattern": "^[^<>{}\\\\]*$"
    },
    "colors": {
      "description": "Кольори сайту у форматі #RRGGBB. Увесь текст розміщено на поверхні (surface) або на акценті (accent).",
      "type": "object",
      "additionalProperties": false,
      "required": [
        "background",
        "surface",
        "text",
        "textMuted",
        "accent",
        "onAccent",
        "border",
        "success",
        "error"
      ],
      "properties": {
        "background": {
          "description": "Тло сторінки.",
          "$ref": "#/definitions/color"
        },
        "surface": {
          "description": "Поверхня карток і форм.",
          "$ref": "#/definitions/color"
        },
        "text": {
          "description": "Основний текст на поверхні. Контраст із surface не менше 4.5:1.",
          "$ref": "#/definitions/color"
        },
        "textMuted": {
          "description": "Другорядний текст на поверхні. Контраст із surface не менше 4.5:1.",
          "$ref": "#/definitions/color"
        },
        "accent": {
          "description": "Акцент: кнопки, посилання, заголовки. Контраст із surface не менше 4.5:1.",
          "$ref": "#/definitions/color"
        },
        "onAccent": {
          "description": "Текст на акценті. Контраст з accent не менше 4.5:1.",
          "$ref": "#/definitions/color"
        },
        "border": {
          "description": "Рамки карток і полів.",
          "$ref": "#/definitions/color"
        },
        "success": {
          "description": "Текст повідомлень про успіх на поверхні. Контраст із surface не менше 4.5:1.",
          "$ref": "#/definitions/color"
        },
        "error": {
          "description": "Текст повідомлень про помилку на поверхні. Контраст із surface не менше 4.5:1.",
          "$ref": "#/definitions/color"
        }
      }
    },
    "fonts": {
      "description": "Шрифти лише з вбудованого списку, усі підтримують українську.",
      "type": "object",
      "additionalProperties": false,
      "required": [
        "heading",
        "body"
      ],
      "properties": {
        "heading": {
          "description": "Шрифт заголовків.",
          "$ref": "#/definitions/font"
        },
        "body": {
          "description": "Шрифт основного тексту.",
          "$ref": "#/definitions/font"
        }
      }
    },
    "shape": {
      "type": "object",
      "additionalProperties": false,
      "required": [
        "radius",
        "shadow"
      ],
      "properties": {
        "radius": {
          "description": "Заокруглення кутів.",
          "type": "string",
          "enum": [
            "none",
            "small",
            "medium",
            "large"
          ]
        },
        "shadow": {
          "description": "Тінь карток.",
          "type": "string",
          "enum": [
            "none",
            "soft",
            "strong"
          ]
        }
      }
    },
    "background": {
      "description": "Тло сторінки. Для type=solid використовується color. Для type=gradient обов'язкові color і color2. Для type=pattern обов'язкові color, pattern і patternColor.",
      "type": "object",
      "additionalProperties": false,
      "required": [
        "type",
        "color"
      ],
      "properties": {
        "type": {
          "type": "string",
          "enum": [
            "solid",
            "gradient",
            "pattern"
          ]
        },
        "color": {
          "description": "Основний колір тла.",
          "$ref": "#/definitions/color"
        },
        "color2": {
          "description": "Другий колір градієнта.",
          "$ref": "#/definitions/color"
        },
        "angle": {
          "description": "Кут градієнта в градусах.",
          "type": "integer",
          "minimum": 0,
          "maximum": 360
        },
        "pattern": {
          "description": "Вбудований візерунок.",
          "type": "string",
          "enum": [
            "dots",
            "stripes",
            "grid",
            "checks"
          ]
        },
        "patternColor": {
          "description": "Колір візерунка.",
          "$ref": "#/definitions/color"
        }
      }
    },
    "decor": {
      "description": "Декорації поверх тла.",
      "type": "object",
      "additionalProperties": false,
      "required": [
        "items",
        "motion",
        "count",
        "speed",
        "garland"
      ],
      "properties": {
        "items": {
          "description": "Від 0 до 6 видів декорацій. Для kind=emoji обов'язкове поле emoji. Для kind=shape обов'язкові viewBox, path і color.",
          "type": "array",
          "minItems": 0,
          "maxItems": 6,
          "items": {
            "type": "object",
            "additionalProperties": false,
            "required": [
              "kind"
            ],
            "properties": {
              "kind": {
                "type": "string",
                "enum": [
                  "emoji",
                  "shape"
                ]
              },
              "emoji": {
                "description": "Один емодзі або символ, без літер і цифр.",
                "type": "string",
                "minLength": 1,
                "maxLength": 16,
                "pattern": "^[^\\u0000-\\u007F]+$"
              },
              "viewBox": {
                "description": "Чотири цілі числа через пробіл, наприклад 0 0 24 24.",
                "type": "string",
                "maxLength": 30,
                "pattern": "^-?[0-9]{1,4} -?[0-9]{1,4} [0-9]{1,4} [0-9]{1,4}$"
              },
              "path": {
                "description": "Лише дані атрибута d для SVG path: команди M L H V C S Q T A Z і числа. Жодних тегів.",
                "type": "string",
                "minLength": 1,
                "maxLength": 1500,
                "pattern": "^[MmLlHhVvCcSsQqTtAaZz0-9 ,.\\-]+$"
              },
              "color": {
                "description": "Колір фігури.",
                "$ref": "#/definitions/color"
              }
            }
          }
        },
        "motion": {
          "description": "Рух: падіння, підйом, мерехтіння або без руху.",
          "type": "string",
          "enum": [
            "fall",
            "rise",
            "twinkle",
            "none"
          ]
        },
        "count": {
          "description": "Скільки декорацій одночасно на екрані.",
          "type": "integer",
          "minimum": 0,
          "maximum": 40
        },
        "speed": {
          "type": "string",
          "enum": [
            "slow",
            "medium",
            "fast"
          ]
        },
        "garland": {
          "description": "Гірлянда вгорі сторінки: вогники, прапорці або без неї.",
          "type": "string",
          "enum": [
            "none",
            "lights",
            "flags"
          ]
        },
        "garlandColors": {
          "description": "Кольори гірлянди, від 1 до 6.",
          "type": "array",
          "minItems": 1,
          "maxItems": 6,
          "items": {
            "$ref": "#/definitions/color"
          }
        }
      }
    },
    "texts": {
      "description": "Тексти українською. Лише звичайний текст, без розмітки й посилань.",
      "type": "object",
      "additionalProperties": false,
      "required": [
        "greeting",
        "subtitle",
        "submitButton",
        "successMessage"
      ],
      "properties": {
        "greeting": {
          "description": "Привітання над формою вішліста.",
          "type": "string",
          "minLength": 1,
          "maxLength": 80,
          "pattern": "^[^<>{}\\\\]*$"
        },
        "subtitle": {
          "description": "Підзаголовок під привітанням.",
          "type": "string",
          "minLength": 1,
          "maxLength": 200,
          "pattern": "^[^<>{}\\\\]*$"
        },
        "submitButton": {
          "description": "Підпис кнопки збереження вішліста.",
          "type": "string",
          "minLength": 1,
          "maxLength": 30,
          "pattern": "^[^<>{}\\\\]*$"
        },
        "successMessage": {
          "description": "Повідомлення після заповнення форми.",
          "type": "string",
          "minLength": 1,
          "maxLength": 200,
          "pattern": "^[^<>{}\\\\]*$"
        }
      }
    },
    "email": {
      "description": "Оформлення листів. Контраст: text із surface, headerText із headerBackground, buttonText із buttonBackground не менше 4.5:1.",
      "type": "object",
      "additionalProperties": false,
      "required": [
        "background",
        "surface",
        "text",
        "headerBackground",
        "headerText",
        "buttonBackground",
        "buttonText",
        "heading",
        "intro"
      ],
      "properties": {
        "background": {
          "description": "Тло навколо листа.",
          "$ref": "#/definitions/color"
        },
        "surface": {
          "description": "Тло тексту листа.",
          "$ref": "#/definitions/color"
        },
        "text": {
          "description": "Текст листа.",
          "$ref": "#/definitions/color"
        },
        "headerBackground": {
          "description": "Тло шапки листа.",
          "$ref": "#/definitions/color"
        },
        "headerText": {
          "description": "Текст шапки листа.",
          "$ref": "#/definitions/color"
        },
        "buttonBackground": {
          "description": "Тло кнопки в листі.",
          "$ref": "#/definitions/color"
        },
        "buttonText": {
          "description": "Текст кнопки в листі.",
          "$ref": "#/definitions/color"
        },
        "heading": {
          "description": "Заголовок листа-запрошення.",
          "type": "string",
          "minLength": 1,
          "maxLength": 80,
          "pattern": "^[^<>{}\\\\]*$"
        },
        "intro": {
          "description": "Вступ листа-запрошення, одне-два речення.",
          "type": "string",
          "minLength": 1,
          "maxLength": 300,
          "pattern": "^[^<>{}\\\\]*$"
        }
      }
    }
  },
  "definitions": {
    "color": {
      "type": "string",
      "pattern": "^#[0-9a-fA-F]{6}$"
    },
    "font": {
      "type": "string",
      "enum": [
        "system",
        "georgia",
        "times",
        "palatino",
        "verdana",
        "trebuchet",
        "tahoma",
        "courier"
      ]
    }
  }
};

// ===== Різдвяна тема (docs/themes/christmas.json) =====
var CHRISTMAS_THEME = {
  "schemaVersion": 1,
  "id": "christmas",
  "name": "Різдво",
  "colors": {
    "background": "#0f3d2e",
    "surface": "#fffaf2",
    "text": "#22302a",
    "textMuted": "#56665e",
    "accent": "#b3261e",
    "onAccent": "#ffffff",
    "border": "#e3d5bd",
    "success": "#1b6e3c",
    "error": "#a3211a"
  },
  "fonts": {
    "heading": "georgia",
    "body": "system"
  },
  "shape": {
    "radius": "large",
    "shadow": "soft"
  },
  "background": {
    "type": "gradient",
    "color": "#0f3d2e",
    "color2": "#0b2438",
    "angle": 160
  },
  "decor": {
    "items": [
      {
        "kind": "emoji",
        "emoji": "❄️"
      },
      {
        "kind": "emoji",
        "emoji": "❄️"
      },
      {
        "kind": "shape",
        "viewBox": "0 0 24 24",
        "path": "M12 2 L14.6 9.2 L22 9.6 L16.2 14.3 L18.2 21.6 L12 17.4 L5.8 21.6 L7.8 14.3 L2 9.6 L9.4 9.2 Z",
        "color": "#f4c95d"
      },
      {
        "kind": "shape",
        "viewBox": "0 0 24 24",
        "path": "M12 3 A9 9 0 1 0 12 21 A9 9 0 1 0 12 3 Z",
        "color": "#ffffff"
      }
    ],
    "motion": "fall",
    "count": 26,
    "speed": "slow",
    "garland": "lights",
    "garlandColors": [
      "#e53935",
      "#f4c95d",
      "#43a047",
      "#42a5f5"
    ]
  },
  "texts": {
    "greeting": "Час загадувати різдвяні бажання!",
    "subtitle": "Розкажіть, що вас потішить, і ваш таємний дарувальник підготує подарунок до свята.",
    "submitButton": "Зберегти бажання",
    "successMessage": "Дякуємо! Ваш список бажань збережено. Коли всі заповнять форму, ви отримаєте лист з іменем людини, якій даруєте подарунок."
  },
  "email": {
    "background": "#0f3d2e",
    "surface": "#fffaf2",
    "text": "#22302a",
    "headerBackground": "#b3261e",
    "headerText": "#ffffff",
    "buttonBackground": "#b3261e",
    "buttonText": "#ffffff",
    "heading": "Вас запрошено до обміну подарунками!",
    "intro": "Наближається Різдво, а з ним і наш святковий обмін подарунками. Заповніть свій список бажань, щоб таємний дарувальник знав, чим вас потішити."
  }
};

// ===== docs/js/theme-core.js =====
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

// ===== backend/src/draw.js =====
/*
 * Жеребкування: перемішати список (Фішер-Єйтс), кожен дарує наступному, останній першому.
 * Так ніхто не дарує сам собі, кожен дарує рівно одній людині й отримує рівно від однієї.
 */

/** Перемішує копію масиву. random: функція, що повертає число в [0, 1). */
function shuffleList(list, random) {
  var rnd = random || Math.random;
  var a = list.slice();
  for (var i = a.length - 1; i > 0; i--) {
    var j = Math.floor(rnd() * (i + 1));
    var tmp = a[i];
    a[i] = a[j];
    a[j] = tmp;
  }
  return a;
}

/**
 * Повертає об'єкт { дарувальник: отримувач } для списку унікальних ідентифікаторів.
 * Кидає помилку, якщо учасників менше трьох або є дублікати.
 */
function drawPairs(ids, random) {
  if (!Array.isArray(ids) || ids.length < 3) {
    throw new Error('Для жеребкування потрібно щонайменше 3 учасники.');
  }
  var seen = {};
  ids.forEach(function (id) {
    var key = String(id);
    if (seen[key]) throw new Error('У списку учасників є дублікати.');
    seen[key] = true;
  });
  var order = shuffleList(ids, random);
  var pairs = {};
  for (var i = 0; i < order.length; i++) {
    pairs[order[i]] = order[(i + 1) % order.length];
  }
  return pairs;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { shuffleList: shuffleList, drawPairs: drawPairs };
}

// ===== backend/src/main.js =====
/*
 * Wishlist: бекенд на Google Apps Script.
 * Дані лежать у Google Таблиці, до якої прив'язаний цей скрипт.
 * Ключ організатора зберігається у Script Properties (ORGANIZER_KEY).
 */

var SHEETS = {
  Events: ['id', 'name', 'date', 'budget', 'deadline', 'autoDraw', 'siteUrl', 'themeJson', 'status', 'createdAt', 'drawnAt', 'lang', 'apiId'],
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

/**
 * Запасний спосіб для редактора Apps Script: створює аркуші й просить дозволи.
 * Звичайний шлях: меню таблиці «Wishlist → Налаштувати» (воно ще й створює ключ організатора).
 */
function setup() {
  Object.keys(SHEETS).forEach(function (name) { sheet_(name); });
  MailApp.getRemainingDailyQuota();
  return 'Готово. Тепер у таблиці відкрийте меню «Wishlist → Налаштувати».';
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
    fail_(L_('Ключ організатора ще не створено. У таблиці відкрийте меню «Wishlist → Налаштувати».', 'The organizer key has not been created yet. In the sheet, open the “Wishlist → Set up” menu.'));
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

/** Код розгортання веб-додатка організатора: потрапляє в посилання учасників. */
function apiId_(value) {
  var id = String(value || '');
  return /^[A-Za-z0-9_-]{20,200}$/.test(id) ? id : '';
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
    lang: REQ_LANG,
    apiId: apiId_(req.apiId)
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
    url: event.siteUrl + 'wish.html#' + (event.apiId ? 'a=' + event.apiId + '&' : '') + 't=' + token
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

// ---------- Швидке налаштування з меню таблиці ----------

/** Адреса сайту. Для власної копії сайту задайте властивість скрипта SITE_URL. */
var DEFAULT_SITE_URL = 'https://ivanpavlenko373.github.io/wishlist/';

/** Додає меню «Wishlist» у таблицю. Запускається само під час відкриття таблиці. */
function onOpen() {
  SpreadsheetApp.getUi().createMenu('Wishlist')
    .addItem('Налаштувати / Set up', 'showSetup')
    .addItem('Новий ключ організатора / New organizer key', 'resetOrganizerKey')
    .addToUi();
}

function uiLang_() {
  var locale = '';
  try { locale = String(Session.getActiveUserLocale() || ''); } catch (err) { locale = ''; }
  return /^(uk|ru|be)/i.test(locale) ? 'uk' : 'en';
}

function generateKey_() {
  var hex = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '').slice(0, 32);
  return hex.replace(/(.{4})(?=.)/g, '$1-');
}

function siteBase_() {
  var custom = PropertiesService.getScriptProperties().getProperty('SITE_URL');
  if (custom) {
    try { return siteUrl_(custom); } catch (err) { /* некоректна адреса: беремо стандартну */ }
  }
  return DEFAULT_SITE_URL;
}

/** Код розгортання з адреси веб-додатка (…/exec) або порожній рядок. */
function deploymentId_(url) {
  var m = /^https:\/\/script\.google\.com\/(?:a\/macros\/[A-Za-z0-9.-]+|macros)\/s\/([A-Za-z0-9_-]{20,200})\/exec\/?(?:[?#].*)?$/.exec(String(url || '').trim());
  return m ? m[1] : '';
}

/**
 * Викликається з вікна налаштування. Повертає посилання на панель організатора.
 * pasted: адреса веб-додатка, яку вставив організатор, або порожньо (тоді скрипт шукає її сам).
 */
function setupFindPanel(pasted) {
  var url = String(pasted || '').trim();
  if (!url) {
    try { url = ScriptApp.getService().getUrl() || ''; } catch (err) { url = ''; }
  }
  var id = deploymentId_(url);
  return { panelUrl: id ? siteBase_() + 'admin.html#a=' + id : '', pasted: !!String(pasted || '').trim() };
}

/** Меню «Налаштувати»: створює аркуші, ключ організатора й показує подальші кроки. */
function showSetup() {
  Object.keys(SHEETS).forEach(function (name) { sheet_(name); });
  MailApp.getRemainingDailyQuota();
  var props = PropertiesService.getScriptProperties();
  var existing = props.getProperty('ORGANIZER_KEY');
  var newKey = '';
  if (!existing || existing.length < 12) {
    newKey = generateKey_();
    props.setProperty('ORGANIZER_KEY', newKey);
  }
  var data = { lang: uiLang_(), newKey: newKey, panelUrl: setupFindPanel('').panelUrl };
  var html = HtmlService.createHtmlOutput(setupDialogHtml_(data)).setWidth(560).setHeight(600);
  SpreadsheetApp.getUi().showModalDialog(html, 'Wishlist');
}

/** Меню «Новий ключ»: замінює ключ організатора. Старий перестає діяти. */
function resetOrganizerKey() {
  var ui = SpreadsheetApp.getUi();
  var uk = uiLang_() === 'uk';
  var answer = ui.alert('Wishlist',
    uk ? 'Створити новий ключ організатора? Старий ключ перестане діяти.' : 'Create a new organizer key? The old key will stop working.',
    ui.ButtonSet.YES_NO);
  if (answer !== ui.Button.YES) return;
  var key = generateKey_();
  PropertiesService.getScriptProperties().setProperty('ORGANIZER_KEY', key);
  CacheService.getScriptCache().remove('loginFails');
  ui.alert('Wishlist',
    (uk ? 'Новий ключ організатора (збережіть його, більше він не показуватиметься):' : 'New organizer key (save it, it will not be shown again):') + '\n\n' + key,
    ui.ButtonSet.OK);
}

function setupDialogHtml_(data) {
  var json = JSON.stringify(data).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');
  return [
    '<!DOCTYPE html><html><head><base target="_blank"><meta charset="utf-8"><style>',
    'body{font-family:Arial,sans-serif;font-size:14px;line-height:1.45;color:#22302a;margin:0;padding:4px 6px}',
    'h2{font-size:16px;margin:16px 0 6px;color:#b3261e}h2:first-child{margin-top:0}',
    'p{margin:0 0 8px}ol{margin:0 0 8px;padding-left:20px}li{margin-bottom:3px}',
    '.box{background:#fffaf2;border:1px solid #e3d5bd;border-radius:8px;padding:10px 12px;margin:0 0 8px}',
    '.key{font-family:Consolas,monospace;font-size:15px;font-weight:bold;word-break:break-all;user-select:all}',
    'input{width:100%;box-sizing:border-box;font-size:13px;padding:8px;border:1px solid #b9ad97;border-radius:6px;margin:0 0 8px}',
    'button{font-size:14px;font-weight:bold;padding:8px 14px;border-radius:6px;border:1px solid #b3261e;background:#b3261e;color:#fff;cursor:pointer}',
    'button.ghost{background:#fff;color:#22302a;border-color:#b9ad97}',
    '.ok{color:#1b6e3c;font-weight:bold}.err{color:#a3211a}.muted{color:#56665e;font-size:13px}a{color:#b3261e;word-break:break-all}',
    '</style></head><body><div id="root"></div><script>',
    'var DATA = ' + json + ';',
    'var T = DATA.lang === "uk" ? {',
    ' keyTitle:"1. Ваш ключ організатора", keyNew:"Збережіть його в надійному місці, наприклад у менеджері паролів. Він показується лише зараз.", keyOld:"Ключ уже створено раніше. Якщо ви його загубили, закрийте це вікно й оберіть у меню Wishlist пункт «Новий ключ організатора».",',
    ' deployTitle:"2. Увімкніть бекенд", deploySteps:["У меню таблиці оберіть «Розширення → Apps Script».","Угорі праворуч натисніть синю кнопку «Ввести в дію» (Deploy) і оберіть «Нове введення в дію».","Натисніть шестерню біля вибору типу й оберіть «Веб-додаток» (Web app).","У полі, від чийого імені виконувати, оберіть себе («Я»). У полі доступу оберіть «Усі» (Anyone): найширший варіант, без слів про обліковий запис Google.","Натисніть синю кнопку внизу вікна і скопіюйте адресу веб-додатка: вона закінчується на /exec."],',
    ' deployNote:"Доступ «Усі» означає лише те, що сайт може звертатися до бекенду. Таблицю ніхто, крім вас, не бачить.",',
    ' pasteTitle:"3. Вставте сюди адресу веб-додатка", pastePlaceholder:"https://script.google.com/macros/s/…/exec", pasteButton:"Отримати посилання на панель", wait:"Зачекайте…",',
    ' bad:"Це не схоже на адресу веб-додатка. Вона починається з https://script.google.com/macros/s/ і закінчується на /exec.",',
    ' doneTitle:"Готово! Ваша панель організатора", doneText:"Відкрийте це посилання, додайте його в закладки й увійдіть зі своїм ключем:", copy:"Копіювати посилання", copied:"Скопійовано ✓", again:"Вставити іншу адресу"',
    '} : {',
    ' keyTitle:"1. Your organizer key", keyNew:"Save it somewhere safe, for example in a password manager. It is shown only now.", keyOld:"The key was created earlier. If you lost it, close this window and choose “New organizer key” in the Wishlist menu.",',
    ' deployTitle:"2. Turn on the backend", deploySteps:["In the sheet menu choose “Extensions → Apps Script”.","At the top right click “Deploy → New deployment”.","Next to “Select type” click the gear and choose “Web app”.","“Execute as”: Me. “Who has access”: Anyone (not “Anyone with Google account”).","Click “Deploy” and copy the “Web app URL”: it ends with /exec."],',
    ' deployNote:"“Anyone” only means that the site can talk to the backend. Nobody but you can see the sheet.",',
    ' pasteTitle:"3. Paste the web app URL here", pastePlaceholder:"https://script.google.com/macros/s/…/exec", pasteButton:"Get my panel link", wait:"Please wait…",',
    ' bad:"This does not look like a web app URL. It starts with https://script.google.com/macros/s/ and ends with /exec.",',
    ' doneTitle:"Done! Your organizer panel", doneText:"Open this link, bookmark it and sign in with your key:", copy:"Copy link", copied:"Copied ✓", again:"Paste a different address"',
    '};',
    'function el(tag, cls, text){var n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;}',
    'var root=document.getElementById("root");',
    'function keyBlock(){root.appendChild(el("h2",null,T.keyTitle));if(DATA.newKey){var b=el("div","box");b.appendChild(el("div","key",DATA.newKey));root.appendChild(b);root.appendChild(el("p",null,T.keyNew));}else{root.appendChild(el("p","muted",T.keyOld));}}',
    'function done(url){root.textContent="";keyBlock();root.appendChild(el("h2","ok",T.doneTitle));root.appendChild(el("p",null,T.doneText));var b=el("div","box");var a=el("a",null,url);a.href=url;a.target="_blank";a.rel="noopener";b.appendChild(a);root.appendChild(b);',
    ' var c=el("button",null,T.copy);c.onclick=function(){var i=el("input");i.value=url;root.appendChild(i);i.select();try{document.execCommand("copy");c.textContent=T.copied;}catch(e){}root.removeChild(i);};root.appendChild(c);',
    ' root.appendChild(document.createTextNode(" "));var g=el("button","ghost",T.again);g.onclick=function(){form("");};root.appendChild(g);}',
    'function form(msg){root.textContent="";keyBlock();root.appendChild(el("h2",null,T.deployTitle));var ol=el("ol");T.deploySteps.forEach(function(s){ol.appendChild(el("li",null,s));});root.appendChild(ol);root.appendChild(el("p","muted",T.deployNote));',
    ' root.appendChild(el("h2",null,T.pasteTitle));var i=el("input");i.type="url";i.placeholder=T.pastePlaceholder;root.appendChild(i);if(msg)root.appendChild(el("p","err",msg));',
    ' var b=el("button",null,T.pasteButton);b.onclick=function(){var v=i.value.trim();if(!v){form(T.bad);return;}b.disabled=true;b.textContent=T.wait;',
    '  google.script.run.withSuccessHandler(function(r){if(r&&r.panelUrl)done(r.panelUrl);else form(T.bad);}).withFailureHandler(function(){form(T.bad);}).setupFindPanel(v);};root.appendChild(b);}',
    'if(DATA.panelUrl)done(DATA.panelUrl);else form("");',
    '</script></body></html>'
  ].join('\n');
}
