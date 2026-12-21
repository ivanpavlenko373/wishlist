/*
 * Перетворює перевірену тему на CSS-змінні та декорації.
 * Тема це дані: усі елементи створюються тут, розмітка з теми ніколи не вставляється.
 */
(function () {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';
  var RADIUS = { none: '0px', small: '6px', medium: '12px', large: '20px' };
  var SHADOW = {
    none: 'none',
    soft: '0 6px 24px rgba(0, 0, 0, 0.14)',
    strong: '0 12px 36px rgba(0, 0, 0, 0.32)'
  };
  var SPEED = { slow: [16, 28], medium: [10, 17], fast: [5, 10] };

  function pageBackground(bg) {
    if (bg.type === 'gradient') {
      return 'linear-gradient(' + (bg.angle == null ? 160 : bg.angle) + 'deg, ' + bg.color + ', ' + bg.color2 + ')';
    }
    if (bg.type === 'pattern') {
      var c = bg.patternColor;
      var patterns = {
        dots: 'radial-gradient(' + c + ' 2px, transparent 2.5px) 0 0 / 24px 24px',
        stripes: 'repeating-linear-gradient(45deg, ' + c + ' 0 3px, transparent 3px 22px)',
        grid: 'linear-gradient(' + c + ' 1px, transparent 1px) 0 0 / 28px 28px, linear-gradient(90deg, ' + c + ' 1px, transparent 1px) 0 0 / 28px 28px',
        checks: 'conic-gradient(' + c + ' 25%, transparent 0 50%, ' + c + ' 0 75%, transparent 0) 0 0 / 36px 36px'
      };
      return (patterns[bg.pattern] || patterns.dots) + ', ' + bg.color;
    }
    return bg.color;
  }

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  function decorNode(item, size) {
    if (item.kind === 'shape') {
      var svg = document.createElementNS(SVG_NS, 'svg');
      svg.setAttribute('viewBox', item.viewBox);
      svg.setAttribute('width', size);
      svg.setAttribute('height', size);
      svg.setAttribute('aria-hidden', 'true');
      var path = document.createElementNS(SVG_NS, 'path');
      path.setAttribute('d', item.path);
      path.setAttribute('fill', item.color);
      svg.appendChild(path);
      return svg;
    }
    var span = document.createElement('span');
    span.textContent = item.emoji;
    span.style.fontSize = size + 'px';
    return span;
  }

  function buildDecor(theme) {
    var layer = document.createElement('div');
    layer.className = 'decor motion-' + theme.decor.motion;
    layer.setAttribute('aria-hidden', 'true');
    var items = theme.decor.items;
    var range = SPEED[theme.decor.speed] || SPEED.medium;
    if (items.length) {
      for (var i = 0; i < theme.decor.count; i++) {
        var item = items[i % items.length];
        var holder = document.createElement('div');
        holder.className = 'decor-item';
        var duration = rand(range[0], range[1]);
        holder.style.left = rand(0, 96).toFixed(1) + '%';
        holder.style.setProperty('--y', rand(2, 94).toFixed(1) + '%');
        holder.style.opacity = rand(0.45, 0.95).toFixed(2);
        holder.style.animationDuration = duration.toFixed(1) + 's';
        holder.style.animationDelay = (-rand(0, duration)).toFixed(1) + 's';
        holder.appendChild(decorNode(item, Math.round(rand(10, 26))));
        layer.appendChild(holder);
      }
    }
    return layer;
  }

  function buildGarland(theme) {
    var kind = theme.decor.garland;
    if (kind !== 'lights' && kind !== 'flags') return null;
    var colors = theme.decor.garlandColors && theme.decor.garlandColors.length ? theme.decor.garlandColors : [theme.colors.accent];
    var garland = document.createElement('div');
    garland.className = 'garland garland-' + kind;
    garland.setAttribute('aria-hidden', 'true');
    var count = kind === 'lights' ? 28 : 22;
    for (var i = 0; i < count; i++) {
      var piece = document.createElement('span');
      piece.className = 'garland-piece';
      piece.style.setProperty('--c', colors[i % colors.length]);
      piece.style.animationDelay = (-(i % 4) * 0.6).toFixed(1) + 's';
      piece.style.setProperty('--drop', (Math.sin(i / (count - 1) * Math.PI * 4) * 4 + 6).toFixed(1) + 'px');
      garland.appendChild(piece);
    }
    return garland;
  }

  /**
   * Застосовує тему. root: елемент, на якому задаються CSS-змінні
   * (сторінка цілком або рамка попереднього перегляду). Тема має бути вже перевірена.
   */
  function apply(theme, root) {
    var isPage = !root || root === document.documentElement;
    var target = isPage ? document.documentElement : root;
    var fonts = window.ThemeCore.FONT_STACKS;
    var c = theme.colors;
    var vars = {
      '--bg': c.background,
      '--surface': c.surface,
      '--text': c.text,
      '--muted': c.textMuted,
      '--accent': c.accent,
      '--on-accent': c.onAccent,
      '--border': c.border,
      '--success': c.success,
      '--error': c.error,
      '--font-heading': fonts[theme.fonts.heading] || fonts.system,
      '--font-body': fonts[theme.fonts.body] || fonts.system,
      '--radius': RADIUS[theme.shape.radius] || RADIUS.medium,
      '--shadow': SHADOW[theme.shape.shadow] || SHADOW.none,
      '--page-bg': pageBackground(theme.background)
    };
    Object.keys(vars).forEach(function (name) { target.style.setProperty(name, vars[name]); });

    var host = isPage ? document.body : root;
    Array.prototype.slice.call(host.children).forEach(function (child) {
      if (child.classList.contains('decor') || child.classList.contains('garland')) host.removeChild(child);
    });
    host.insertBefore(buildDecor(theme), host.firstChild);
    var garland = buildGarland(theme);
    if (garland) host.insertBefore(garland, host.firstChild);
    if (isPage) {
      var meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute('content', theme.background.color);
    }
  }

  window.ThemeApply = { apply: apply, pageBackground: pageBackground };
})();
