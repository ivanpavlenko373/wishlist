/*
 * Сторінка учасника: форма списку бажань і результат жеребкування.
 * Токен береться з адреси після # і передається лише в тілі запиту.
 */
(function () {
  'use strict';

  var App = window.App;
  var t = App.t;
  var el = App.el;
  var MAX_ITEMS = 15;

  var root;
  var assets = null;
  var token = '';
  var state = { view: 'loading', data: null, error: '', formError: '', saving: false, justSaved: false, editing: false };
  var draft = { name: '', items: [], dontGift: '' };

  /** Читає з адреси код бекенду організатора та персональний токен. */
  function readToken() {
    var parts = window.BackendLink.parseHash(window.location.hash);
    App.setBackend(parts.a);
    return parts.t;
  }

  function applyTheme() {
    if (!assets) return;
    var theme = App.safeTheme(state.data && state.data.theme, assets);
    window.ThemeApply.apply(theme);
    return theme;
  }

  function currentTheme() {
    return App.safeTheme(state.data && state.data.theme, assets);
  }

  function setData(data) {
    state.data = data;
    draft.name = data.me.name || '';
    draft.dontGift = data.me.dontGift || '';
    draft.items = (data.me.items || []).map(function (item) {
      return { title: item.title || '', link: item.link || '', comment: item.comment || '' };
    });
    if (!draft.items.length) draft.items.push({ title: '', link: '', comment: '' });
    if (data.event.status === 'drawn') state.view = 'drawn';
    else state.view = 'form';
    state.editing = !data.me.submitted;
  }

  function load() {
    token = readToken();
    if (!token) {
      state.view = 'error';
      state.error = '';
      render();
      return;
    }
    App.api('getWish', { token: token }).then(function (data) {
      setData(data);
      if (!App.langChosen() && data.event.lang && data.event.lang !== App.lang()) {
        App.setLang(data.event.lang, false);
        return;
      }
      applyTheme();
      render();
    }).catch(function (err) {
      state.view = 'error';
      state.error = err.message;
      render();
    });
  }

  // ---------- Відображення ----------

  function eventDetails(event) {
    var parts = [];
    if (event.date) parts.push(t('wish.date', { date: App.formatDate(event.date) }));
    if (event.budget) parts.push(t('wish.budget', { budget: event.budget }));
    if (event.deadline && event.status !== 'drawn') parts.push(t('wish.deadline', { date: App.formatDate(event.deadline) }));
    return parts.length ? el('p', { class: 'muted small' }, parts.join(' · ')) : null;
  }

  function hero(texts) {
    var event = state.data.event;
    return el('section', { class: 'card hero' }, [
      el('div', { class: 'event-name' }, event.name),
      el('h1', {}, state.view === 'drawn' ? t('wish.drawnHeading') : texts.greeting),
      el('p', {}, state.view === 'drawn' ? t('wish.drawnLead') : texts.subtitle),
      eventDetails(event)
    ]);
  }

  function wishList(items) {
    return el('ul', { class: 'wish-list' }, items.map(function (item) {
      return el('li', {}, [
        el('span', { class: 'wish-title' }, item.title),
        item.link ? [' ', App.safeLink(item.link, t('wish.openLink'))] : null,
        item.comment ? el('div', { class: 'muted' }, item.comment) : null
      ]);
    }));
  }

  function itemEditor(item, index) {
    var n = index + 1;
    return el('div', { class: 'wish-item' }, [
      el('div', { class: 'wish-item-head' }, [
        el('h3', {}, t('wish.itemN', { n: n })),
        draft.items.length > 1 ? el('button', {
          type: 'button', class: 'btn btn-small', 'aria-label': t('wish.removeItemN', { n: n }),
          onclick: function () { draft.items.splice(index, 1); render(); }
        }, t('wish.removeItem')) : null
      ]),
      el('div', { class: 'field' }, [
        el('label', { for: 'item-title-' + index }, t('wish.itemTitle')),
        el('input', {
          type: 'text', id: 'item-title-' + index, maxlength: 100, value: item.title, autocomplete: 'off',
          oninput: function (e) { item.title = e.target.value; }
        })
      ]),
      el('div', { class: 'field' }, [
        el('label', { for: 'item-link-' + index }, [t('wish.itemLink'), el('span', { class: 'hint' }, t('wish.itemLinkHint'))]),
        el('input', {
          type: 'url', id: 'item-link-' + index, maxlength: 500, value: item.link, placeholder: 'https://', inputmode: 'url', autocomplete: 'off',
          oninput: function (e) { item.link = e.target.value; }
        })
      ]),
      el('div', { class: 'field' }, [
        el('label', { for: 'item-comment-' + index }, [t('wish.itemComment'), el('span', { class: 'hint' }, t('wish.itemCommentHint'))]),
        el('input', {
          type: 'text', id: 'item-comment-' + index, maxlength: 300, value: item.comment, autocomplete: 'off',
          oninput: function (e) { item.comment = e.target.value; }
        })
      ])
    ]);
  }

  function validateDraft() {
    if (!draft.name.trim()) return t('wish.errName');
    var filled = draft.items.filter(function (i) { return i.title.trim() || i.link.trim() || i.comment.trim(); });
    if (!filled.length) return t('wish.errNoItems');
    for (var i = 0; i < filled.length; i++) {
      if (!filled[i].title.trim()) return t('wish.errItemTitle');
      if (filled[i].link.trim() && !window.ThemeCore.safeUrl(filled[i].link)) return t('wish.errLink', { title: filled[i].title.trim() });
    }
    return '';
  }

  function submit(e) {
    e.preventDefault();
    if (state.saving) return;
    state.formError = validateDraft();
    if (state.formError) { render(); focusError(); return; }
    state.saving = true;
    render();
    App.api('saveWish', { token: token, name: draft.name, items: draft.items, dontGift: draft.dontGift }).then(function (data) {
      state.saving = false;
      state.formError = '';
      setData(data);
      state.justSaved = true;
      state.editing = false;
      render();
      window.scrollTo(0, 0);
    }).catch(function (err) {
      state.saving = false;
      state.formError = err.message;
      if (err.code === 'drawn') { load(); return; }
      render();
      focusError();
    });
  }

  function focusError() {
    var node = document.getElementById('form-error');
    if (node) node.scrollIntoView({ block: 'center' });
  }

  function form(texts) {
    return el('form', { class: 'card', novalidate: true, onsubmit: submit }, [
      el('div', { class: 'field' }, [
        el('label', { for: 'name' }, [t('wish.name'), el('span', { class: 'hint' }, t('wish.nameHint'))]),
        el('input', {
          type: 'text', id: 'name', maxlength: 60, value: draft.name, autocomplete: 'name',
          oninput: function (e) { draft.name = e.target.value; }
        })
      ]),
      el('h2', {}, t('wish.itemsTitle')),
      el('p', { class: 'muted' }, t('wish.itemsHint')),
      draft.items.map(itemEditor),
      draft.items.length < MAX_ITEMS ? el('p', {}, el('button', {
        type: 'button', class: 'btn',
        onclick: function () {
          draft.items.push({ title: '', link: '', comment: '' });
          render();
          var added = document.getElementById('item-title-' + (draft.items.length - 1));
          if (added) added.focus();
        }
      }, t('wish.addItem'))) : null,
      el('div', { class: 'field' }, [
        el('label', { for: 'dont-gift' }, [t('wish.dontGift'), el('span', { class: 'hint' }, t('wish.dontGiftHint'))]),
        el('textarea', {
          id: 'dont-gift', maxlength: 500,
          oninput: function (e) { draft.dontGift = e.target.value; }
        }, draft.dontGift)
      ]),
      el('p', { class: 'muted small' }, t('wish.privacy')),
      state.formError ? el('div', { id: 'form-error' }, App.notice('error', state.formError)) : null,
      el('div', { class: 'actions' }, [
        el('button', { type: 'submit', class: 'btn btn-primary', disabled: state.saving }, state.saving ? t('common.saving') : texts.submitButton),
        state.data.me.submitted ? el('button', {
          type: 'button', class: 'btn', disabled: state.saving,
          onclick: function () { setData(state.data); state.editing = false; state.formError = ''; render(); }
        }, t('common.cancel')) : null
      ])
    ]);
  }

  function savedCard(texts) {
    var me = state.data.me;
    return el('section', { class: 'card' }, [
      state.justSaved ? App.notice('success', texts.successMessage) : null,
      el('h2', {}, t('wish.yourList', { name: me.name })),
      wishList(me.items),
      me.dontGift ? [el('h3', {}, t('wish.dontGift')), el('p', {}, me.dontGift)] : null,
      el('p', { class: 'muted small' }, t('wish.canEdit')),
      el('button', {
        type: 'button', class: 'btn',
        onclick: function () { state.editing = true; state.justSaved = false; render(); }
      }, t('wish.edit'))
    ]);
  }

  function drawnCards() {
    var data = state.data;
    var cards = [];
    if (data.recipient) {
      cards.push(el('section', { class: 'card' }, [
        el('p', { class: 'muted' }, t('wish.youGiveTo')),
        el('div', { class: 'recipient-name' }, data.recipient.name),
        data.recipient.items.length
          ? [el('h2', {}, t('wish.theirList')), wishList(data.recipient.items)]
          : el('p', {}, t('wish.noList')),
        data.recipient.dontGift ? [el('h3', {}, t('wish.dontGift')), el('p', {}, data.recipient.dontGift)] : null,
        el('p', { class: 'muted small' }, t('wish.keepSecret'))
      ]));
    }
    if (data.me.items.length) {
      cards.push(el('section', { class: 'card' }, [
        el('h2', {}, t('wish.yourList', { name: data.me.name })),
        wishList(data.me.items),
        data.me.dontGift ? [el('h3', {}, t('wish.dontGift')), el('p', {}, data.me.dontGift)] : null
      ]));
    }
    return cards;
  }

  function render() {
    App.clear(root);
    if (state.view === 'loading') {
      root.appendChild(el('section', { class: 'card center' }, el('p', {}, t('common.loading'))));
      return;
    }
    if (state.view === 'error') {
      root.appendChild(el('section', { class: 'card hero' }, [
        el('h1', {}, t('wish.linkErrorTitle')),
        el('p', {}, state.error || t('wish.noToken')),
        el('p', { class: 'muted' }, t('wish.linkErrorHelp'))
      ]));
      return;
    }
    var texts = App.themeTexts(currentTheme());
    root.appendChild(hero(texts));
    if (state.view === 'drawn') {
      drawnCards().forEach(function (card) { root.appendChild(card); });
    } else if (state.editing) {
      root.appendChild(form(texts));
    } else {
      root.appendChild(savedCard(texts));
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    root = document.getElementById('app');
    App.onLang(function () { applyTheme(); render(); });
    App.loadThemeAssets().then(function (loaded) {
      assets = loaded;
      applyTheme();
    }).catch(function () {
      assets = null;
    }).then(function () {
      if (!assets) {
        state.view = 'error';
        state.error = t('err.network');
        render();
        return;
      }
      load();
    });
    window.addEventListener('hashchange', function () { state.view = 'loading'; render(); load(); });
  });
})();
