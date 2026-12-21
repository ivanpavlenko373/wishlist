/*
 * Панель організатора. Ключ зберігається лише в пам'яті сторінки й передається в тілі запитів.
 */
(function () {
  'use strict';

  var App = window.App;
  var t = App.t;
  var el = App.el;
  var Core = window.ThemeCore;

  var root;
  var assets = null;
  var state = {
    key: '',
    view: 'login',
    busy: false,
    msg: null,
    events: [],
    themes: [],
    ev: null,
    tab: 'people',
    pairs: null,
    addText: '',
    newEvent: { name: '', date: '', budget: '', deadline: '', autoDraw: true },
    deleteName: '',
    themeUi: emptyThemeUi()
  };

  // Код розгортання бекенду: не секрет і не персональні дані, тому його можна запам'ятати.
  var BACKEND_KEY = 'wishlist-backend';

  function storedBackend() {
    try {
      var id = window.localStorage.getItem(BACKEND_KEY) || '';
      return window.BackendLink.isId(id) ? id : '';
    } catch (e) { return ''; }
  }

  function useBackend(id) {
    App.setBackend(id);
    try { window.localStorage.setItem(BACKEND_KEY, id); } catch (e) { /* не критично */ }
  }

  /** Визначає, з яким бекендом працює панель, і який екран показати першим. */
  function chooseBackend() {
    var fromLink = window.BackendLink.parseHash(window.location.hash).a;
    var saved = storedBackend();
    if (fromLink && saved && fromLink !== saved) {
      App.setBackend(saved);
      state.pendingBackend = fromLink;
      state.view = 'switch';
      return;
    }
    if (fromLink || saved) useBackend(fromLink || saved);
    state.view = App.hasBackend() && !/[?&]setup\b/.test(window.location.search) ? 'login' : 'onboard';
  }

  function emptyThemeUi() {
    return { idea: '', mood: '', colors: '', wishes: '', prompt: '', pasted: '', candidate: null, errors: [], warnings: [], device: 'desktop', copied: '' };
  }

  function siteUrl() {
    return new URL('.', window.location.href).href.split('#')[0].split('?')[0];
  }

  function setMsg(kind, text) {
    state.msg = text ? { kind: kind, text: text } : null;
  }

  /** Запит організатора. Показує помилки, а при помилці ключа повертає на вхід. */
  function call(action, body, onOk) {
    if (state.busy) return;
    state.busy = true;
    setMsg(null);
    render();
    App.api(action, Object.assign({ key: state.key }, body)).then(function (data) {
      state.busy = false;
      onOk(data);
      render();
    }).catch(function (err) {
      state.busy = false;
      if (err.code === 'auth' || err.code === 'blocked') {
        state.key = '';
        state.view = 'login';
        state.ev = null;
      }
      setMsg('error', err.message);
      render();
    });
  }

  function applyPageTheme() {
    if (!assets) return;
    window.ThemeApply.apply(App.safeTheme(state.ev && state.ev.theme, assets));
  }

  function setEvent(data) {
    state.ev = { event: data.event, theme: data.theme, participants: data.participants, quota: data.quota };
    applyPageTheme();
  }

  // ---------- Вхід ----------

  function renderLogin() {
    var input = el('input', { type: 'password', id: 'key', autocomplete: 'current-password', maxlength: 200 });
    return el('form', {
      class: 'card', novalidate: true,
      onsubmit: function (e) {
        e.preventDefault();
        var key = input.value;
        if (!key) { setMsg('error', t('admin.keyEmpty')); render(); return; }
        state.key = key;
        call('login', {}, function (data) {
          state.events = data.events;
          state.themes = data.themes;
          state.quota = data.quota;
          state.view = 'events';
        });
      }
    }, [
      el('h1', {}, t('admin.title')),
      el('p', { class: 'muted' }, t('admin.loginLead')),
      el('div', { class: 'field' }, [el('label', { for: 'key' }, t('admin.key')), input]),
      el('div', { class: 'actions' }, [
        el('button', { type: 'submit', class: 'btn btn-primary', disabled: state.busy }, state.busy ? t('common.wait') : t('admin.login')),
        el('button', { type: 'button', class: 'btn', onclick: function () { setMsg(null); state.view = 'onboard'; render(); } }, t('admin.setupLink'))
      ]),
      el('p', { class: 'muted small', style: 'margin-top:12px' }, t('admin.keyLost'))
    ]);
  }

  // ---------- Перший запуск ----------

  function renderOnboard() {
    var config = window.WISHLIST_CONFIG || {};
    var template = /^https:\/\/docs\.google\.com\/spreadsheets\/d\/[A-Za-z0-9_-]+\/copy$/.test(config.templateUrl || '') ? config.templateUrl : '';
    var input = el('input', { type: 'url', id: 'backend-link', autocomplete: 'off', placeholder: 'https://script.google.com/macros/s/…/exec' });
    return [
      el('section', { class: 'card' }, [
        el('h1', {}, t('admin.onbTitle')),
        el('p', {}, t('admin.onbLead')),
        el('ol', { class: 'steps' }, [
          el('li', {}, [
            el('strong', {}, t('admin.onbStep1')),
            el('p', { class: 'muted' }, t('admin.onbStep1Text')),
            template
              ? el('p', {}, el('a', { class: 'btn btn-primary', href: template, target: '_blank', rel: 'noopener noreferrer' }, t('admin.onbCopyButton')))
              : App.notice('info', t('admin.onbNoTemplate'))
          ]),
          el('li', {}, [el('strong', {}, t('admin.onbStep2')), el('p', { class: 'muted' }, t('admin.onbStep2Text'))]),
          el('li', {}, [el('strong', {}, t('admin.onbStep3')), el('p', { class: 'muted' }, t('admin.onbStep3Text'))]),
          el('li', {}, [el('strong', {}, t('admin.onbStep4')), el('p', { class: 'muted' }, t('admin.onbStep4Text'))])
        ])
      ]),
      el('form', {
        class: 'card', novalidate: true,
        onsubmit: function (e) {
          e.preventDefault();
          var id = window.BackendLink.idFromText(input.value);
          if (!id) { setMsg('error', t('admin.onbBadLink')); render(); return; }
          useBackend(id);
          setMsg('success', t('admin.onbConnected'));
          state.view = 'login';
          render();
        }
      }, [
        el('h2', {}, t('admin.onbPasteTitle')),
        el('div', { class: 'field' }, [
          el('label', { for: 'backend-link' }, [t('admin.onbPasteLabel'), el('span', { class: 'hint' }, t('admin.onbPasteHint'))]),
          input
        ]),
        el('div', { class: 'actions' }, [
          el('button', { type: 'submit', class: 'btn btn-primary' }, t('admin.onbConnect')),
          App.hasBackend() ? el('button', { type: 'button', class: 'btn', onclick: function () { setMsg(null); state.view = 'login'; render(); } }, t('admin.onbBackToLogin')) : null
        ])
      ])
    ];
  }

  /** Посилання веде на інший бекенд, ніж запам'ятаний: питаємо, якому довіряти. */
  function renderSwitch() {
    return el('section', { class: 'card' }, [
      el('h1', {}, t('admin.switchTitle')),
      App.notice('error', t('admin.switchWarn')),
      el('div', { class: 'actions' }, [
        el('button', { type: 'button', class: 'btn btn-primary', onclick: function () { state.pendingBackend = ''; state.view = 'login'; render(); } }, t('admin.switchKeep')),
        el('button', {
          type: 'button', class: 'btn',
          onclick: function () { useBackend(state.pendingBackend); state.pendingBackend = ''; state.view = 'login'; render(); }
        }, t('admin.switchUse'))
      ])
    ]);
  }

  // ---------- Список заходів ----------

  function statusChip(event) {
    return event.status === 'drawn'
      ? el('span', { class: 'chip chip-ok' }, t('admin.statusDrawn'))
      : el('span', { class: 'chip chip-wait' }, t('admin.statusCollecting'));
  }

  function openEvent(eventId) {
    call('getEvent', { eventId: eventId }, function (data) {
      setEvent(data);
      state.view = 'event';
      state.tab = 'people';
      state.pairs = null;
      state.addText = '';
      state.deleteName = '';
      state.themeUi = emptyThemeUi();
    });
  }

  function bind(obj, key) {
    return function (e) { obj[key] = e.target.type === 'checkbox' ? e.target.checked : e.target.value; };
  }

  function renderEvents() {
    var ne = state.newEvent;
    return [
      el('section', { class: 'card' }, [
        el('h1', {}, t('admin.eventsTitle')),
        state.events.length
          ? el('ul', { class: 'rows' }, state.events.map(function (event) {
            return el('li', { class: 'row' }, [
              el('div', { class: 'row-main' }, [
                el('strong', {}, event.name), ' ', statusChip(event),
                el('div', { class: 'muted small' }, t('admin.filledOf', { submitted: event.submitted, total: event.total }))
              ]),
              el('button', { type: 'button', class: 'btn btn-small', disabled: state.busy, onclick: function () { openEvent(event.id); } }, t('admin.open'))
            ]);
          }))
          : el('p', { class: 'muted' }, t('admin.noEvents'))
      ]),
      el('form', {
        class: 'card', novalidate: true,
        onsubmit: function (e) {
          e.preventDefault();
          if (!ne.name.trim()) { setMsg('error', t('admin.errEventName')); render(); return; }
          call('createEvent', {
            name: ne.name, date: ne.date, budget: ne.budget, deadline: ne.deadline, autoDraw: ne.autoDraw, siteUrl: siteUrl(), apiId: App.backendId()
          }, function (data) {
            state.newEvent = { name: '', date: '', budget: '', deadline: '', autoDraw: true };
            state.events.push(data.event);
            state.busy = false;
            openEvent(data.event.id);
          });
        }
      }, [
        el('h2', {}, t('admin.newEvent')),
        el('div', { class: 'field' }, [
          el('label', { for: 'ev-name' }, t('admin.eventName')),
          el('input', { type: 'text', id: 'ev-name', maxlength: 100, value: ne.name, oninput: bind(ne, 'name') })
        ]),
        el('div', { class: 'grid-2' }, [
          el('div', { class: 'field' }, [
            el('label', { for: 'ev-date' }, [t('admin.eventDate'), el('span', { class: 'hint' }, t('common.optional'))]),
            el('input', { type: 'date', id: 'ev-date', value: ne.date, oninput: bind(ne, 'date') })
          ]),
          el('div', { class: 'field' }, [
            el('label', { for: 'ev-deadline' }, [t('admin.eventDeadline'), el('span', { class: 'hint' }, t('common.optional'))]),
            el('input', { type: 'date', id: 'ev-deadline', value: ne.deadline, oninput: bind(ne, 'deadline') })
          ]),
          el('div', { class: 'field' }, [
            el('label', { for: 'ev-budget' }, [t('admin.eventBudget'), el('span', { class: 'hint' }, t('admin.eventBudgetHint'))]),
            el('input', { type: 'text', id: 'ev-budget', maxlength: 60, value: ne.budget, oninput: bind(ne, 'budget') })
          ])
        ]),
        el('label', { class: 'check field' }, [
          el('input', { type: 'checkbox', checked: ne.autoDraw, onchange: bind(ne, 'autoDraw') }),
          el('span', {}, [t('admin.autoDraw'), el('span', { class: 'hint' }, t('admin.autoDrawHint'))])
        ]),
        el('p', { class: 'muted small' }, t('admin.langNote')),
        el('button', { type: 'submit', class: 'btn btn-primary', disabled: state.busy }, t('admin.create'))
      ])
    ];
  }

  // ---------- Учасники ----------

  var EMAIL_RE = /^[^\s@<>()\[\]\\,;:"']+@[^\s@<>()\[\]\\,;:"']+\.[^\s@<>()\[\]\\,;:"'.]{2,}$/;

  function parseEmails(text) {
    var seen = {};
    var existing = {};
    state.ev.participants.forEach(function (p) { existing[p.email] = true; });
    var result = { valid: [], invalid: [], duplicates: 0 };
    String(text).split(/[\s,;]+/).forEach(function (raw) {
      var email = raw.trim().toLowerCase();
      if (!email) return;
      if (!EMAIL_RE.test(email) || email.length > 254) { result.invalid.push(email.slice(0, 80)); return; }
      if (seen[email] || existing[email]) { result.duplicates++; return; }
      seen[email] = true;
      result.valid.push(email);
    });
    return result;
  }

  function participantChip(p) {
    if (p.submitted) return el('span', { class: 'chip chip-ok' }, t('admin.pFilled'));
    if (p.invited) return el('span', { class: 'chip chip-wait' }, t('admin.pInvited'));
    return el('span', { class: 'chip' }, t('admin.pNew'));
  }

  function mailResult(data) {
    var text = t('admin.sentResult', { sent: data.sent });
    if (data.notSent) text += ' ' + t('admin.notSentResult', { n: data.notSent });
    setMsg(data.notSent ? 'error' : 'success', text);
  }

  function renderPeople() {
    var ev = state.ev;
    var collecting = ev.event.status === 'collecting';
    var eventId = ev.event.id;
    var notInvited = ev.participants.filter(function (p) { return !p.invited; }).length;
    var waiting = ev.participants.filter(function (p) { return p.invited && !p.submitted; }).length;
    var parsed = parseEmails(state.addText);
    var summary = el('div', { class: 'small', 'aria-live': 'polite' });

    function showSummary() {
      parsed = parseEmails(state.addText);
      App.clear(summary);
      if (!state.addText.trim()) return;
      summary.appendChild(el('p', { class: 'muted' }, t('admin.parseSummary', { valid: parsed.valid.length, dup: parsed.duplicates })));
      if (parsed.invalid.length) {
        summary.appendChild(App.notice('error', [t('admin.parseInvalid'), el('ul', {}, parsed.invalid.slice(0, 20).map(function (e) { return el('li', {}, e); }))]));
      }
    }
    showSummary();

    return el('section', { class: 'card' }, [
      el('h2', {}, t('admin.tabPeople')),
      collecting ? el('div', {}, [
        el('div', { class: 'field' }, [
          el('label', { for: 'emails' }, [t('admin.addEmails'), el('span', { class: 'hint' }, t('admin.addEmailsHint'))]),
          el('textarea', {
            id: 'emails', autocomplete: 'off', spellcheck: 'false',
            oninput: function (e) { state.addText = e.target.value; showSummary(); }
          }, state.addText)
        ]),
        summary,
        el('div', { class: 'actions' }, [
          el('button', {
            type: 'button', class: 'btn btn-primary', disabled: state.busy,
            onclick: function () {
              var list = parseEmails(state.addText);
              if (!list.valid.length) { setMsg('error', t('admin.errNoEmails')); render(); return; }
              call('addParticipants', { eventId: eventId, emails: list.valid }, function (data) {
                setEvent(data);
                state.addText = list.invalid.join('\n');
                setMsg('success', t('admin.added', { n: data.added }));
              });
            }
          }, t('admin.addButton'))
        ]),
        el('hr')
      ]) : null,
      el('p', { class: 'muted small' }, t('admin.quota', { n: ev.quota })),
      collecting ? el('div', { class: 'actions' }, [
        el('button', {
          type: 'button', class: 'btn btn-primary', disabled: state.busy || !notInvited,
          onclick: function () {
            if (!window.confirm(t('admin.confirmInvite', { n: notInvited }))) return;
            call('sendInvites', { eventId: eventId }, function (data) { setEvent(data); mailResult(data); });
          }
        }, t('admin.sendInvites', { n: notInvited })),
        el('button', {
          type: 'button', class: 'btn', disabled: state.busy || !waiting,
          onclick: function () {
            if (!window.confirm(t('admin.confirmRemind', { n: waiting }))) return;
            call('remind', { eventId: eventId }, function (data) { setEvent(data); mailResult(data); });
          }
        }, t('admin.remind', { n: waiting }))
      ]) : null,
      ev.participants.length ? el('ul', { class: 'rows' }, ev.participants.map(function (p) {
        return el('li', { class: 'row' }, [
          el('div', { class: 'row-main' }, [el('div', {}, p.email), p.name ? el('div', { class: 'muted small' }, p.name) : null]),
          participantChip(p),
          collecting && p.invited ? el('button', {
            type: 'button', class: 'btn btn-small', disabled: state.busy,
            onclick: function () {
              if (!window.confirm(t('admin.confirmResend', { email: p.email }))) return;
              call('sendInvites', { eventId: eventId, participantId: p.id }, function (data) { setEvent(data); mailResult(data); });
            }
          }, t('admin.resend')) : null,
          collecting ? el('button', {
            type: 'button', class: 'btn btn-small btn-danger', disabled: state.busy,
            'aria-label': t('admin.removeAria', { email: p.email }),
            onclick: function () {
              if (!window.confirm(t('admin.confirmRemove', { email: p.email }))) return;
              call('removeParticipant', { eventId: eventId, participantId: p.id }, setEvent);
            }
          }, t('admin.remove')) : null
        ]);
      })) : el('p', { class: 'muted' }, t('admin.noPeople'))
    ]);
  }

  // ---------- Вішлісти ----------

  function renderWishlists() {
    var people = state.ev.participants;
    var filled = people.filter(function (p) { return p.submitted; });
    return el('section', { class: 'card' }, [
      el('h2', {}, t('admin.tabWishlists')),
      filled.length ? filled.map(function (p) {
        return el('div', { class: 'wish-item' }, [
          el('h3', {}, p.name),
          el('div', { class: 'muted small' }, p.email),
          el('ul', { class: 'wish-list' }, p.items.map(function (item) {
            return el('li', {}, [
              el('span', { class: 'wish-title' }, item.title),
              item.link ? [' ', App.safeLink(item.link, t('wish.openLink'))] : null,
              item.comment ? el('div', { class: 'muted' }, item.comment) : null
            ]);
          })),
          p.dontGift ? el('p', {}, [el('strong', {}, t('wish.dontGift') + ': '), p.dontGift]) : null
        ]);
      }) : el('p', { class: 'muted' }, t('admin.noWishlists'))
    ]);
  }

  // ---------- Жеребкування ----------

  function renderDraw() {
    var ev = state.ev;
    var eventId = ev.event.id;
    var total = ev.participants.length;
    var missing = ev.participants.filter(function (p) { return !p.submitted; }).length;
    var parts = [el('h2', {}, t('admin.tabDraw'))];

    if (ev.event.status === 'collecting') {
      parts.push(el('p', {}, ev.event.autoDraw ? t('admin.drawAutoOn') : t('admin.drawAutoOff')));
      parts.push(el('p', { class: 'muted' }, t('admin.drawRules')));
      if (total < 3) parts.push(App.notice('info', t('admin.drawNeed3')));
      parts.push(el('button', {
        type: 'button', class: 'btn btn-primary', disabled: state.busy || total < 3,
        onclick: function () {
          var question = missing ? t('admin.confirmDrawMissing', { n: missing }) : t('admin.confirmDraw', { n: total });
          if (!window.confirm(question)) return;
          call('draw', { eventId: eventId, confirmIncomplete: true }, function (data) { setEvent(data); mailResult(data); });
        }
      }, t('admin.drawNow')));
    } else {
      var unsent = ev.participants.filter(function (p) { return !p.resultSent; }).length;
      parts.push(App.notice('success', t('admin.drawDone', { sent: total - unsent, total: total })));
      if (unsent) {
        parts.push(el('p', {}, t('admin.unsentHelp', { n: unsent, quota: ev.quota })));
        parts.push(el('p', {}, el('button', {
          type: 'button', class: 'btn btn-primary', disabled: state.busy,
          onclick: function () {
            call('resendResults', { eventId: eventId }, function (data) { setEvent(data); mailResult(data); });
          }
        }, t('admin.resendResults', { n: unsent }))));
      }
      parts.push(el('hr'));
      parts.push(el('h3', {}, t('admin.pairsTitle')));
      parts.push(el('p', { class: 'muted' }, t('admin.pairsNote')));
      if (state.pairs) {
        parts.push(el('ul', { class: 'rows' }, state.pairs.map(function (pair) {
          return el('li', { class: 'row' }, [el('span', { class: 'row-main' }, pair.giver + ' → ' + pair.receiver)]);
        })));
        parts.push(el('button', { type: 'button', class: 'btn', onclick: function () { state.pairs = null; render(); } }, t('admin.hidePairs')));
      } else {
        parts.push(el('button', {
          type: 'button', class: 'btn', disabled: state.busy,
          onclick: function () {
            if (!window.confirm(t('admin.confirmPairs'))) return;
            call('getPairs', { eventId: eventId }, function (data) { state.pairs = data.pairs; });
          }
        }, t('admin.showPairs')));
      }
      parts.push(el('hr'));
      parts.push(el('h3', {}, t('admin.redoTitle')));
      parts.push(el('p', { class: 'muted' }, t('admin.redoNote')));
      parts.push(el('button', {
        type: 'button', class: 'btn btn-danger', disabled: state.busy,
        onclick: function () {
          if (!window.confirm(t('admin.confirmRedo'))) return;
          if (!window.confirm(t('admin.confirmRedo2'))) return;
          state.pairs = null;
          call('draw', { eventId: eventId, redo: true, confirmIncomplete: true }, function (data) { setEvent(data); mailResult(data); });
        }
      }, t('admin.redo')));
      parts.push(el('hr'));
      parts.push(App.notice('info', t('admin.cleanupReminder')));
    }
    return el('section', { class: 'card' }, parts);
  }

  // ---------- Тема ----------

  function previewTheme() {
    return state.themeUi.candidate || App.safeTheme(state.ev.theme, assets);
  }

  function renderPreview() {
    var ui = state.themeUi;
    var theme = previewTheme();
    var texts = App.themeTexts(theme);
    var frame = el('div', { class: 'preview-frame' + (ui.device === 'phone' ? ' phone' : '') }, [
      el('div', { class: 'preview-body' }, [
        el('div', { class: 'card hero' }, [
          el('div', { class: 'event-name' }, state.ev.event.name),
          el('h1', {}, texts.greeting),
          el('p', {}, texts.subtitle)
        ]),
        el('div', { class: 'card' }, [
          el('div', { class: 'field' }, [
            el('span', { class: 'label' }, [t('wish.itemTitle'), el('span', { class: 'hint' }, t('wish.itemCommentHint'))]),
            el('input', { type: 'text', value: t('admin.previewSample'), readOnly: true, tabindex: '-1', 'aria-hidden': 'true' })
          ]),
          el('div', { class: 'actions' }, [
            el('span', { class: 'btn btn-primary' }, texts.submitButton),
            el('span', { class: 'btn' }, t('common.cancel'))
          ]),
          el('p', {}, ''),
          App.notice('success', texts.successMessage),
          App.notice('error', t('wish.errNoItems'))
        ]),
        el('div', { class: 'card' }, [
          el('h2', {}, t('admin.title')),
          el('div', { class: 'stats' }, [
            el('div', { class: 'stat' }, [el('b', {}, '12'), t('admin.statTotal')]),
            el('div', { class: 'stat' }, [el('b', {}, '9'), t('admin.statFilled')])
          ]),
          el('div', { class: 'row' }, [
            el('span', { class: 'row-main muted' }, t('admin.previewPerson')),
            el('span', { class: 'chip chip-ok' }, t('admin.pFilled')),
            el('span', { class: 'chip chip-wait' }, t('admin.pInvited'))
          ])
        ])
      ])
    ]);
    window.ThemeApply.apply(theme, frame);

    var emailTheme = JSON.parse(JSON.stringify(theme));
    var emailHtml = Core.buildEmailHtml(emailTheme, texts.emailHeading, [
      { type: 'p', text: t('admin.previewEmailLine', { name: state.ev.event.name }) },
      { type: 'p', text: texts.emailIntro },
      { type: 'button', text: t('admin.previewEmailButton'), url: 'https://example.com/' },
      { type: 'note', text: t('admin.previewEmailNote') }
    ]);
    var iframe = el('iframe', { class: 'preview-email', sandbox: '', title: t('admin.previewEmail') });
    iframe.srcdoc = '<!DOCTYPE html><html><head><meta charset="utf-8"><base target="_blank"></head><body style="margin:0">' + emailHtml + '</body></html>';
    var emailBox = el('div', { style: 'margin:12px auto 0;max-width:' + (ui.device === 'phone' ? '375px' : '100%') }, iframe);

    return el('div', {}, [
      el('div', { class: 'actions', style: 'margin-bottom:10px' }, [
        el('strong', {}, t('admin.previewTitle', { name: texts.name })),
        el('button', {
          type: 'button', class: 'btn btn-small', 'aria-pressed': ui.device === 'desktop' ? 'true' : 'false',
          onclick: function () { ui.device = 'desktop'; render(); }
        }, t('admin.deviceDesktop')),
        el('button', {
          type: 'button', class: 'btn btn-small', 'aria-pressed': ui.device === 'phone' ? 'true' : 'false',
          onclick: function () { ui.device = 'phone'; render(); }
        }, t('admin.devicePhone'))
      ]),
      el('div', { class: 'preview-wrap' }, [
        el('p', { class: 'preview-label' }, t('admin.previewSite')),
        frame,
        el('p', { class: 'preview-label', style: 'margin-top:14px' }, t('admin.previewEmail')),
        emailBox
      ])
    ]);
  }

  function checkPasted() {
    var ui = state.themeUi;
    ui.candidate = null;
    ui.errors = [];
    ui.warnings = [];
    var found = Core.extractJson(ui.pasted, App.lang());
    if (found.error) { ui.errors = [found.error]; return; }
    var theme = found.theme;
    if (theme && theme.id === 'christmas') theme.id = 'christmas-custom';
    var result = Core.validate(theme, assets.schema, App.lang());
    if (!result.ok) { ui.errors = result.errors; ui.badTheme = theme; return; }
    ui.candidate = theme;
    ui.warnings = result.warnings;
  }

  function fixPrompt() {
    var ui = state.themeUi;
    var found = Core.extractJson(ui.pasted, 'uk');
    var errors = found.error ? [found.error] : Core.validate(found.theme, assets.schema, 'uk').errors;
    var json = found.theme ? JSON.stringify(found.theme, null, 2) : ui.pasted;
    return Core.buildFixPrompt({ schema: assets.schema, example: assets.christmas, errors: errors, json: json, textLang: state.ev.event.lang });
  }

  function copyButton(label, getText, id) {
    var ui = state.themeUi;
    return el('button', {
      type: 'button', class: 'btn',
      onclick: function () {
        App.copyText(getText()).then(function (ok) {
          ui.copied = ok ? id : '';
          if (!ok) setMsg('error', t('admin.copyFailed'));
          render();
        });
      }
    }, ui.copied === id ? t('admin.copied') : label);
  }

  function applyTheme(theme, warnCount) {
    if (warnCount && !window.confirm(t('admin.confirmLowContrast'))) return;
    call('setTheme', { eventId: state.ev.event.id, theme: theme }, function (data) {
      state.ev.theme = data.theme;
      state.themes = data.themes;
      state.themeUi = emptyThemeUi();
      applyPageTheme();
      setMsg('success', t('admin.themeApplied', { name: App.themeTexts(data.theme).name }));
    });
  }

  function renderTheme() {
    var ui = state.themeUi;
    var current = App.safeTheme(state.ev.theme, assets);
    var isChristmas = current.id === 'christmas';
    var parts = [];

    parts.push(el('section', { class: 'card' }, [
      el('h2', {}, t('admin.tabTheme')),
      el('p', {}, [t('admin.themeCurrent') + ' ', el('strong', {}, App.themeTexts(current).name)]),
      el('p', { class: 'muted' }, t('admin.themeLead')),
      !isChristmas ? el('button', {
        type: 'button', class: 'btn', disabled: state.busy,
        onclick: function () { applyTheme(null, 0); }
      }, t('admin.themeResetXmas')) : null
    ]));

    if (state.themes.length) {
      parts.push(el('section', { class: 'card' }, [
        el('h2', {}, t('admin.savedThemes')),
        el('ul', { class: 'rows' }, state.themes.map(function (item) {
          return el('li', { class: 'row' }, [
            el('span', { class: 'row-main' }, [item.name, item.id === current.id ? [' ', el('span', { class: 'chip chip-ok' }, t('admin.themeActive'))] : null]),
            el('button', {
              type: 'button', class: 'btn btn-small',
              onclick: function () {
                ui.candidate = item.theme;
                ui.errors = [];
                ui.warnings = Core.validate(item.theme, assets.schema, App.lang()).warnings;
                render();
              }
            }, t('admin.themePreview')),
            el('button', { type: 'button', class: 'btn btn-small', disabled: state.busy, onclick: function () { applyTheme(item.theme, 0); } }, t('admin.themeUse')),
            el('button', {
              type: 'button', class: 'btn btn-small', disabled: state.busy,
              onclick: function () {
                var name = window.prompt(t('admin.themeRenamePrompt'), item.name);
                if (name == null || !name.trim()) return;
                call('renameTheme', { themeId: item.id, name: name.trim() }, function (data) { state.themes = data.themes; });
              }
            }, t('admin.themeRename')),
            el('button', {
              type: 'button', class: 'btn btn-small btn-danger', disabled: state.busy,
              onclick: function () {
                if (!window.confirm(t('admin.confirmThemeDelete', { name: item.name }))) return;
                call('deleteTheme', { themeId: item.id }, function (data) { state.themes = data.themes; });
              }
            }, t('admin.remove'))
          ]);
        }))
      ]));
    }

    parts.push(el('section', { class: 'card' }, [
      el('h2', {}, t('admin.genTitle')),
      el('p', { class: 'muted' }, t('admin.genLead')),
      el('div', { class: 'field' }, [
        el('label', { for: 'th-idea' }, [t('admin.genIdea'), el('span', { class: 'hint' }, t('admin.genIdeaHint'))]),
        el('input', { type: 'text', id: 'th-idea', maxlength: 200, value: ui.idea, oninput: bind(ui, 'idea') })
      ]),
      el('div', { class: 'grid-2' }, [
        el('div', { class: 'field' }, [
          el('label', { for: 'th-mood' }, [t('admin.genMood'), el('span', { class: 'hint' }, t('common.optional'))]),
          el('input', { type: 'text', id: 'th-mood', maxlength: 200, value: ui.mood, oninput: bind(ui, 'mood') })
        ]),
        el('div', { class: 'field' }, [
          el('label', { for: 'th-colors' }, [t('admin.genColors'), el('span', { class: 'hint' }, t('common.optional'))]),
          el('input', { type: 'text', id: 'th-colors', maxlength: 200, value: ui.colors, oninput: bind(ui, 'colors') })
        ])
      ]),
      el('div', { class: 'field' }, [
        el('label', { for: 'th-wishes' }, [t('admin.genWishes'), el('span', { class: 'hint' }, t('common.optional'))]),
        el('input', { type: 'text', id: 'th-wishes', maxlength: 500, value: ui.wishes, oninput: bind(ui, 'wishes') })
      ]),
      el('div', { class: 'actions' }, [
        el('button', {
          type: 'button', class: 'btn btn-primary',
          onclick: function () {
            if (!ui.idea.trim()) { setMsg('error', t('admin.errIdea')); render(); return; }
            setMsg(null);
            ui.prompt = Core.buildPrompt({
              schema: assets.schema, example: assets.christmas, idea: ui.idea, mood: ui.mood, colors: ui.colors,
              wishes: ui.wishes, eventName: state.ev.event.name, textLang: state.ev.event.lang
            });
            ui.copied = '';
            render();
          }
        }, t('admin.genButton')),
        ui.prompt ? copyButton(t('admin.copy'), function () { return ui.prompt; }, 'prompt') : null
      ]),
      ui.prompt ? el('div', { class: 'field', style: 'margin-top:14px' }, [
        el('label', { for: 'th-prompt' }, [t('admin.genPrompt'), el('span', { class: 'hint' }, t('admin.genPromptHint'))]),
        el('textarea', { id: 'th-prompt', class: 'code', readOnly: true }, ui.prompt)
      ]) : null
    ]));

    parts.push(el('section', { class: 'card' }, [
      el('h2', {}, t('admin.pasteTitle')),
      el('div', { class: 'field' }, [
        el('label', { for: 'th-paste' }, [t('admin.pasteLabel'), el('span', { class: 'hint' }, t('admin.pasteHint'))]),
        el('textarea', { id: 'th-paste', class: 'code', spellcheck: 'false', oninput: bind(ui, 'pasted') }, ui.pasted)
      ]),
      el('div', { class: 'actions' }, [
        el('button', {
          type: 'button', class: 'btn btn-primary',
          onclick: function () { setMsg(null); checkPasted(); ui.copied = ''; render(); }
        }, t('admin.pasteCheck'))
      ]),
      ui.errors.length ? el('div', { style: 'margin-top:14px' }, [
        App.notice('error', [t('admin.themeErrors'), el('ul', {}, ui.errors.map(function (e) { return el('li', {}, e); }))]),
        el('p', { class: 'muted small' }, t('admin.themeErrorsHelp')),
        copyButton(t('admin.copyFix'), fixPrompt, 'fix')
      ]) : null
    ]));

    var preview = [el('h2', {}, t('admin.previewHeading'))];
    if (ui.candidate) {
      if (ui.warnings.length) {
        preview.push(App.notice('error', [t('admin.contrastWarn'), el('ul', {}, ui.warnings.map(function (w) { return el('li', {}, w.message); }))]));
        preview.push(el('p', {}, el('button', {
          type: 'button', class: 'btn',
          onclick: function () {
            ui.candidate = Core.fixContrast(ui.candidate);
            ui.warnings = Core.validate(ui.candidate, assets.schema, App.lang()).warnings;
            render();
          }
        }, t('admin.contrastFix'))));
      } else {
        preview.push(App.notice('success', t('admin.themeOk')));
      }
    }
    preview.push(renderPreview());
    if (ui.candidate) {
      preview.push(el('div', { class: 'actions', style: 'margin-top:14px' }, [
        el('button', {
          type: 'button', class: 'btn btn-primary', disabled: state.busy,
          onclick: function () { applyTheme(ui.candidate, ui.warnings.length); }
        }, t('admin.themeApply')),
        el('button', { type: 'button', class: 'btn', onclick: function () { ui.candidate = null; ui.warnings = []; render(); } }, t('common.cancel'))
      ]));
    }
    parts.push(el('section', { class: 'card' }, preview));
    return parts;
  }

  // ---------- Видалення ----------

  function renderDelete() {
    var ev = state.ev;
    return el('section', { class: 'card' }, [
      el('h2', {}, t('admin.tabDelete')),
      el('p', {}, t('admin.deleteLead')),
      el('div', { class: 'field' }, [
        el('label', { for: 'del-name' }, t('admin.deleteLabel', { name: ev.event.name })),
        el('input', { type: 'text', id: 'del-name', value: state.deleteName, autocomplete: 'off', oninput: bind(state, 'deleteName') })
      ]),
      el('button', {
        type: 'button', class: 'btn btn-danger', disabled: state.busy,
        onclick: function () {
          if (state.deleteName.trim() !== ev.event.name) { setMsg('error', t('admin.deleteMismatch')); render(); return; }
          call('deleteEvent', { eventId: ev.event.id, confirmName: state.deleteName.trim() }, function () {
            state.events = state.events.filter(function (e) { return e.id !== ev.event.id; });
            state.ev = null;
            state.view = 'events';
            applyPageTheme();
            setMsg('success', t('admin.deleted'));
          });
        }
      }, t('admin.deleteButton'))
    ]);
  }

  // ---------- Сторінка заходу ----------

  function renderEvent() {
    var ev = state.ev;
    var event = ev.event;
    var details = [];
    if (event.date) details.push(t('wish.date', { date: App.formatDate(event.date) }));
    if (event.budget) details.push(t('wish.budget', { budget: event.budget }));
    if (event.deadline) details.push(t('wish.deadline', { date: App.formatDate(event.deadline) }));
    var tabs = [['people', 'admin.tabPeople'], ['wishlists', 'admin.tabWishlists'], ['draw', 'admin.tabDraw'], ['theme', 'admin.tabTheme'], ['delete', 'admin.tabDelete']];
    var content = { people: renderPeople, wishlists: renderWishlists, draw: renderDraw, theme: renderTheme, delete: renderDelete }[state.tab]();
    return [
      el('section', { class: 'card' }, [
        el('div', { class: 'event-card' }, [
          el('div', {}, [el('h1', {}, event.name), details.length ? el('p', { class: 'muted small' }, details.join(' · ')) : null]),
          el('button', {
            type: 'button', class: 'btn btn-small', disabled: state.busy,
            onclick: function () {
              call('login', {}, function (data) {
                state.events = data.events;
                state.themes = data.themes;
                state.ev = null;
                state.view = 'events';
                applyPageTheme();
              });
            }
          }, t('admin.back'))
        ]),
        el('div', { class: 'stats' }, [
          el('div', { class: 'stat' }, [el('b', {}, String(ev.participants.length)), t('admin.statTotal')]),
          el('div', { class: 'stat' }, [el('b', {}, String(ev.participants.filter(function (p) { return p.submitted; }).length)), t('admin.statFilled')]),
          el('div', { class: 'stat' }, [el('b', {}, statusChip(event)), t('admin.statStatus')])
        ]),
        el('div', { class: 'tabs', role: 'tablist' }, tabs.map(function (tab) {
          return el('button', {
            type: 'button', class: 'tab', role: 'tab', 'aria-selected': state.tab === tab[0] ? 'true' : 'false',
            onclick: function () { state.tab = tab[0]; setMsg(null); render(); }
          }, t(tab[1]));
        }))
      ]),
      content
    ];
  }

  function render() {
    var scroll = window.scrollY;
    var active = document.activeElement && document.activeElement.id;
    App.clear(root);
    var body;
    if (!assets) body = el('section', { class: 'card' }, App.notice('error', t('err.network')));
    else if (state.view === 'onboard') body = renderOnboard();
    else if (state.view === 'switch') body = renderSwitch();
    else if (state.view === 'login') body = renderLogin();
    else if (state.view === 'events') body = renderEvents();
    else body = renderEvent();
    var message = state.msg ? el('div', { class: 'card', id: 'message' }, App.notice(state.msg.kind, state.msg.text)) : null;
    if (message) message.firstChild.style.margin = '0';
    var holder = el('div', {}, body);
    while (holder.firstChild) root.appendChild(holder.firstChild);
    if (message) {
      // У заході повідомлення стоїть одразу під шапкою, на інших екранах угорі.
      root.insertBefore(message, state.view === 'event' ? root.children[1] || null : root.firstChild);
    }
    if (active && document.getElementById(active)) document.getElementById(active).focus();
    window.scrollTo(0, scroll);
  }

  document.addEventListener('DOMContentLoaded', function () {
    root = document.getElementById('app');
    chooseBackend();
    App.onLang(function () {
      if (state.themeUi.pasted && (state.themeUi.errors.length || state.themeUi.candidate)) checkPasted();
      render();
    });
    App.loadThemeAssets().then(function (loaded) {
      assets = loaded;
      applyPageTheme();
    }).catch(function () { assets = null; }).then(render);
  });
})();
