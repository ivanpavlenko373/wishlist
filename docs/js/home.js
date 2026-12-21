/* Головна сторінка: лише різдвяна тема за замовчуванням. */
(function () {
  'use strict';
  window.App.loadThemeAssets().then(function (assets) {
    window.ThemeApply.apply(window.App.safeTheme(assets.christmas, assets));
  }).catch(function () { /* стилі за замовчуванням уже різдвяні */ });
})();
