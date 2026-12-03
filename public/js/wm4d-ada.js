/*!
 * ADA Accessibility Toolbar v1.0.0
 * Dependency-free accessibility preferences widget. One <script> tag install.
 * License: MIT
 *
 * Install:
 *   <script src="https://YOUR-CDN/wm4d-ada.js" defer
 *           data-position="bottom-right" data-color="#1d4ed8"></script>
 *
 * Options (data-* attributes on the script tag, or window.WM4D_ADAConfig before the script):
 *   data-position       bottom-right | bottom-left | top-right | top-left   (default bottom-right)
 *   data-color          any CSS color for the button/header                  (default #1d4ed8)
 *   data-offset         distance from the screen edge in px                  (default 20)
 *   data-statement-url  link to your accessibility statement page            (optional)
 *   data-storage-key    localStorage key for saved settings                  (default w_ada-settings)
 *   window.WM4D_ADAConfig = { labels: { ... } }  to translate/override any UI text
 */
(function (window, document) {
  'use strict';

  if (window.WM4D_ADA && window.WM4D_ADA.version) return; // already loaded

  var VERSION = '1.0.0';
  var P = 'w_ada';                 // CSS class / id prefix
  var HOST_ID = P + '-root';
  var HTML_NS = 'http://www.w3.org/1999/xhtml';

  // ---------------------------------------------------------------- config
  var scriptEl = document.currentScript ||
    document.querySelector('script[src*="wm4d-ada"]');
  var dataset = (scriptEl && scriptEl.dataset) || {};
  var userConfig = window.WM4D_ADAConfig || {};

  function opt(key, fallback) {
    if (userConfig[key] !== undefined && userConfig[key] !== null) return userConfig[key];
    if (dataset[key] !== undefined && dataset[key] !== '') return dataset[key];
    return fallback;
  }

  var POSITIONS = ['bottom-right', 'bottom-left', 'top-right', 'top-left'];
  var position = String(opt('position', 'bottom-right'));
  var color = String(opt('color', '#1d4ed8'));
  var offset = parseInt(opt('offset', 20), 10);

  var config = {
    position: POSITIONS.indexOf(position) > -1 ? position : 'bottom-right',
    color: window.CSS && CSS.supports && CSS.supports('color', color) ? color : '#1d4ed8',
    offset: isFinite(offset) && offset >= 0 && offset <= 200 ? offset : 20,
    statementUrl: safeUrl(opt('statementUrl', '')),
    storageKey: String(opt('storageKey', P + '-settings'))
  };

  var T = Object.assign({
    title: 'Accessibility options',
    close: 'Close accessibility options',
    textSize: 'Text size',
    decrease: 'Decrease text size',
    increase: 'Increase text size',
    colorMode: 'Color & contrast',
    mode_default: 'Default colors',
    'mode_hc-dark': 'High contrast (dark)',
    'mode_hc-light': 'High contrast (light)',
    mode_invert: 'Inverted colors',
    mode_grayscale: 'Grayscale',
    aids: 'Visual & reading aids',
    links: 'Highlight links',
    headings: 'Highlight headings',
    font: 'Readable font',
    spacing: 'Text spacing',
    cursor: 'Large cursor',
    guide: 'Reading guide',
    motion: 'Pause animations',
    images: 'Hide images',
    focus: 'Strong focus outline',
    reset: 'Reset all settings',
    resetDone: 'All accessibility settings were reset',
    statement: 'Accessibility statement',
    saved: 'Settings are saved in this browser.'
  }, userConfig.labels || {});

  // ---------------------------------------------------------------- state
  var SCALES = [1, 1.15, 1.3, 1.5, 1.75, 2];
  var MODES = ['default', 'hc-dark', 'hc-light', 'invert', 'grayscale'];
  var TOGGLES = ['links', 'headings', 'font', 'spacing', 'cursor', 'guide', 'motion', 'images', 'focus'];

  var DEFAULTS = { textScale: 0, colorMode: 'default' };
  TOGGLES.forEach(function (k) { DEFAULTS[k] = false; });

  var state = sanitize(loadState());

  function sanitize(o) {
    var s = Object.assign({}, DEFAULTS);
    if (!o || typeof o !== 'object') return s;
    var ts = parseInt(o.textScale, 10);
    if (ts >= 0 && ts < SCALES.length) s.textScale = ts;
    if (MODES.indexOf(o.colorMode) > -1) s.colorMode = o.colorMode;
    TOGGLES.forEach(function (k) { s[k] = o[k] === true; });
    return s;
  }
  function loadState() {
    try { return JSON.parse(window.localStorage.getItem(config.storageKey) || '{}'); }
    catch (e) { return {}; }
  }
  function saveState() {
    try { window.localStorage.setItem(config.storageKey, JSON.stringify(state)); } catch (e) { /* storage blocked */ }
  }

  // ---------------------------------------------------------------- helpers
  function safeUrl(s) {
    if (!s) return '';
    try {
      var u = new URL(String(s), window.location.href);
      return /^https?:$/.test(u.protocol) ? u.href : '';
    } catch (e) { return ''; }
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function rgbOf(c) {
    try {
      var ctx = document.createElement('canvas').getContext('2d');
      ctx.fillStyle = '#000'; ctx.fillStyle = c;
      var v = ctx.fillStyle;
      if (v.charAt(0) === '#') return [1, 3, 5].map(function (i) { return parseInt(v.substr(i, 2), 16); });
      var m = v.match(/[\d.]+/g);
      return m ? m.slice(0, 3).map(Number) : null;
    } catch (e) { return null; }
  }
  function luminance(rgb) {
    var a = rgb.map(function (x) {
      x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2];
  }
  function contrast(l1, l2) {
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  }
  function svgCursor(svg, x, y, fallback) {
    return 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '") ' + x + ' ' + y + ', ' + fallback;
  }
  function onReady(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn, { once: true });
    else fn();
  }

  // ---------------------------------------------------------------- page stylesheet
  // :where() keeps specificity low so later, more specific rules (e.g. link highlight) win.
  var ALL = 'body :where(:not(#' + HOST_ID + '))';
  var ARROW = svgCursor("<svg xmlns='http://www.w3.org/2000/svg' width='48' height='48' viewBox='0 0 48 48'><path d='M8 4v35l9-9 6 14 7-3-6-14h13z' fill='#000' stroke='#fff' stroke-width='2.5' stroke-linejoin='round'/></svg>", 8, 4, 'auto');
  var HAND = svgCursor("<svg xmlns='http://www.w3.org/2000/svg' width='48' height='48' viewBox='0 0 48 48'><path d='M18 8a4 4 0 0 1 8 0v14a4 4 0 0 1 7 1a4 4 0 0 1 7 2v11c0 6-4 10-10 10h-6c-4 0-7-2-9-5l-7-11a3.5 3.5 0 0 1 5-5l5 5z' fill='#000' stroke='#fff' stroke-width='2.5' stroke-linejoin='round'/></svg>", 22, 4, 'pointer');
  var REINVERT = 'invert(1) hue-rotate(180deg)';
  var ICON_FONTS = 'i[class], [class*="icon"], [class*="Icon"], [class*="fa-"], .fa, .fas, .far, .fab, .material-icons, [class*="material-symbols"], .glyphicon, code, pre, kbd, samp';

  var PAGE_CSS = [
    '@media print{#' + HOST_ID + '{display:none!important}}',

    // Color modes ------------------------------------------------------
    'html.' + P + '-hc-dark,html.' + P + '-hc-dark body{background-color:#000!important;color:#fff!important}',
    'html.' + P + '-hc-dark ' + ALL + '{background-color:#000!important;background-image:none!important;color:#fff!important;border-color:#fff!important;text-shadow:none!important;box-shadow:none!important}',
    'html.' + P + '-hc-dark body :where(a,a *){color:#ff0!important;text-decoration:underline!important}',
    'html.' + P + '-hc-dark ::placeholder{color:#ccc!important;opacity:1!important}',

    'html.' + P + '-hc-light,html.' + P + '-hc-light body{background-color:#fff!important;color:#000!important}',
    'html.' + P + '-hc-light ' + ALL + '{background-color:#fff!important;background-image:none!important;color:#000!important;border-color:#000!important;text-shadow:none!important;box-shadow:none!important}',
    'html.' + P + '-hc-light body :where(a,a *){color:#0000d6!important;text-decoration:underline!important}',
    'html.' + P + '-hc-light ::placeholder{color:#444!important;opacity:1!important}',

    // The root element is exempt from filter's containing-block side effect, so fixed headers keep working.
    'html.' + P + '-invert{filter:' + REINVERT + '!important}',
    'html.' + P + '-invert-bg{background-color:#fff!important}',
    'html.' + P + '-invert body :where(img,video,canvas,iframe,embed,object),html.' + P + '-invert #' + HOST_ID + '{filter:' + REINVERT + '!important}',
    'html.' + P + '-grayscale{filter:grayscale(1)!important}',

    // Visual aids -------------------------------------------------------
    'html.' + P + '-links body :where(a[href],[role="link"]){text-decoration:underline!important;text-underline-offset:3px!important;background-color:#ff0!important;color:#000!important;outline:3px solid #000!important;outline-offset:1px!important}',
    'html.' + P + '-links body :where(a[href] *,[role="link"] *){color:#000!important;background-color:transparent!important}',

    'html.' + P + '-headings body :where(h1,h2,h3,h4,h5,h6,[role="heading"]){outline:3px dashed #b45309!important;outline-offset:4px!important}',

    'html.' + P + '-font body :where(:not(#' + HOST_ID + ', ' + ICON_FONTS + ')){font-family:Verdana,Tahoma,"Segoe UI",Arial,Helvetica,sans-serif!important}',

    // WCAG 1.4.12 Text Spacing values
    'html.' + P + '-spacing ' + ALL + '{line-height:1.5!important;letter-spacing:.12em!important;word-spacing:.16em!important}',
    'html.' + P + '-spacing body :where(p){margin-bottom:2em!important}',

    'html.' + P + '-cursor,html.' + P + '-cursor ' + ALL + '{cursor:' + ARROW + '!important}',
    'html.' + P + '-cursor body :where(a[href],a[href] *,button,button *,[role="button"],[role="link"],label,summary,select,input[type="checkbox"],input[type="radio"],input[type="submit"],input[type="button"]){cursor:' + HAND + '!important}',

    'html.' + P + '-motion ' + ALL + ',html.' + P + '-motion ' + ALL + '::before,html.' + P + '-motion ' + ALL + '::after{animation-duration:.001ms!important;animation-delay:0s!important;animation-iteration-count:1!important;transition-duration:.001ms!important;transition-delay:0s!important;scroll-behavior:auto!important}',
    'html.' + P + '-motion{scroll-behavior:auto!important}',

    'html.' + P + '-images body :where(img,picture,video,svg image,[role="img"]:not(svg)){visibility:hidden!important}',
    'html.' + P + '-images ' + ALL + '{background-image:none!important}',

    'html.' + P + '-focus ' + ALL + ':focus{outline:4px solid #ff6a00!important;outline-offset:2px!important;box-shadow:0 0 0 8px #000!important}'
  ].join('\n');

  // ---------------------------------------------------------------- widget stylesheet (shadow DOM)
  var WIDGET_CSS = [
    ':host{all:initial}',
    '*,*::before,*::after{box-sizing:border-box}',
    '[hidden]{display:none!important}',
    '.w{font:400 16px/1.4 system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;color:#111827;letter-spacing:normal;word-spacing:normal;text-align:left;text-transform:none;text-indent:0;-webkit-font-smoothing:antialiased}',
    'button{font:inherit;color:inherit;margin:0;cursor:pointer;-webkit-appearance:none;appearance:none}',
    ':focus-visible{outline:3px solid #111827;outline-offset:2px}',

    '.trigger{position:fixed;pointer-events:auto;width:56px;height:56px;border-radius:50%;border:2px solid var(--fg);background:var(--c);color:var(--fg);display:flex;align-items:center;justify-content:center;padding:0;box-shadow:0 4px 14px rgba(0,0,0,.35)}',
    '.trigger svg{width:34px;height:34px}',
    '.trigger:focus-visible{outline:3px solid #fff;outline-offset:2px;box-shadow:0 0 0 7px #111827}',

    '.w[data-pos$="right"] .trigger,.w[data-pos$="right"] .panel{right:var(--o)}',
    '.w[data-pos$="left"] .trigger,.w[data-pos$="left"] .panel{left:var(--o)}',
    '.w[data-pos^="bottom"] .trigger{bottom:var(--o)}',
    '.w[data-pos^="bottom"] .panel{bottom:calc(var(--o) + 68px)}',
    '.w[data-pos^="top"] .trigger{top:var(--o)}',
    '.w[data-pos^="top"] .panel{top:calc(var(--o) + 68px)}',

    '.panel{position:fixed;pointer-events:auto;width:380px;max-width:calc(100vw - 24px);max-height:calc(100vh - var(--o) - 84px);overflow-y:auto;overscroll-behavior:contain;background:#fff;color:#111827;border:1px solid #9ca3af;border-radius:14px;box-shadow:0 12px 40px rgba(0,0,0,.3)}',
    '.panel:focus{outline:none}',
    '@media (max-width:440px){.w .panel{left:12px;right:12px;width:auto;max-width:none}}',

    '.head{position:sticky;top:0;z-index:1;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 10px 10px 18px;background:var(--c);color:var(--fg);border-radius:13px 13px 0 0}',
    '.head h2{margin:0;font-size:18px;font-weight:700;line-height:1.3;color:inherit}',
    '.close{width:44px;height:44px;border-radius:8px;border:2px solid transparent;background:transparent;color:inherit;display:inline-flex;align-items:center;justify-content:center;padding:0;flex:none}',
    '.close:hover{border-color:currentColor}',
    '.close:focus-visible{outline:3px solid var(--fg);outline-offset:1px}',

    '.body{padding:4px 18px}',
    '.sec{border:0;margin:0;padding:14px 0;border-bottom:1px solid #e5e7eb;min-width:0}',
    '.sec-title{display:block;margin:0 0 10px;padding:0;font-size:13px;font-weight:700;line-height:1.3;text-transform:uppercase;letter-spacing:.06em;color:#374151}',

    '.stepper{display:flex;align-items:center;gap:10px}',
    '.step{min-width:64px;height:44px;border-radius:10px;border:1px solid #6b7280;background:#f3f4f6;font-weight:700;font-size:16px;padding:0 12px}',
    '.step:hover{background:#e5e7eb}',
    '.step[aria-disabled="true"]{opacity:.45;cursor:not-allowed}',
    '.ts-val{flex:1;text-align:center;font-size:18px;font-weight:700;font-variant-numeric:tabular-nums}',

    '.modes{display:grid;gap:6px}',
    '.mode{display:flex;align-items:center;gap:10px;min-height:44px;padding:8px 12px;border:1px solid #d1d5db;border-radius:10px;cursor:pointer;font-size:15px}',
    '.mode:hover{border-color:#6b7280}',
    '.mode:has(input:checked){border-color:var(--accent);box-shadow:inset 0 0 0 1px var(--accent);background:#f8fafc}',
    '.mode input{width:20px;height:20px;margin:0;accent-color:var(--accent);flex:none;cursor:pointer}',

    '.grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}',
    '.tgl{position:relative;display:flex;flex-direction:column;align-items:flex-start;gap:8px;min-height:84px;padding:12px;border:1px solid #6b7280;border-radius:10px;background:#f9fafb;text-align:left;font-size:14px;font-weight:600;line-height:1.25}',
    '.tgl:hover{border-color:#111827}',
    '.tgl svg{width:24px;height:24px;flex:none}',
    '.tgl .chk{position:absolute;top:8px;right:8px;width:22px;height:22px;border-radius:50%;display:none;align-items:center;justify-content:center;background:var(--fg);color:var(--c)}',
    '.tgl .chk svg{width:16px;height:16px}',
    '.tgl[aria-pressed="true"]{background:var(--c);color:var(--fg);border-color:var(--c)}',
    '.tgl[aria-pressed="true"] .chk{display:flex}',

    '.foot{padding:14px 18px 18px;display:grid;gap:10px}',
    '.reset{display:flex;align-items:center;justify-content:center;gap:8px;min-height:44px;border-radius:10px;border:1px solid #6b7280;background:#fff;font-weight:600}',
    '.reset:hover{background:#f3f4f6}',
    '.reset svg{width:20px;height:20px}',
    '.link{color:#1d4ed8;text-decoration:underline;text-align:center;font-size:14px}',
    '.note{margin:0;font-size:12px;color:#4b5563;text-align:center}',
    '.sr{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap;border:0}',

    '.guide{position:fixed;left:0;right:0;top:0;height:12px;background:#ffd400;border-top:3px solid #111;border-bottom:3px solid #111;pointer-events:none;will-change:transform}',

    '@media (prefers-reduced-motion:no-preference){.trigger{transition:transform .15s ease}.trigger:hover{transform:scale(1.06)}.panel{animation:w_ada-in .16s ease-out}}',
    '@keyframes w_ada-in{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}',
    '@media (forced-colors:active){.trigger,.panel,.tgl,.step,.mode,.reset{border:2px solid CanvasText}.tgl[aria-pressed="true"]{outline:4px double Highlight;outline-offset:-6px}.tgl .chk{forced-color-adjust:none}}',
    '@media print{.w{display:none}}'
  ].join('\n');

  // ---------------------------------------------------------------- icons
  function icon(d) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="' + d + '"/></svg>';
  }
  var ICONS = {
    person: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M12 2.5a2 2 0 1 1 0 4 2 2 0 0 1 0-4ZM20.5 8.5 15 9.6V14l1.8 7.1a1 1 0 0 1-1.94.48L13.2 15h-2.4l-1.66 6.58a1 1 0 0 1-1.94-.48L9 14V9.6L3.5 8.5a1 1 0 1 1 .4-1.96L9.6 7.6h4.8l5.7-1.06a1 1 0 1 1 .4 1.96Z"/></svg>',
    close: icon('M6 6l12 12M18 6 6 18'),
    check: icon('M5 12.5l4.5 4.5L19 7'),
    reset: icon('M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5'),
    links: icon('M10 13a5 5 0 0 0 7.07 0l3-3a5 5 0 0 0-7.07-7.07l-1.5 1.5M14 11a5 5 0 0 0-7.07 0l-3 3a5 5 0 0 0 7.07 7.07l1.5-1.5'),
    headings: icon('M6 4v16M18 4v16M6 12h12'),
    font: icon('M4 20 10 4l6 16M6.5 14h7M19 9v11'),
    spacing: icon('M3 6h18M3 12h18M3 18h18'),
    cursor: icon('M5 3l14 8-6 2-3 6z'),
    guide: icon('M3 10h18v4H3zM3 5h12M3 19h12'),
    motion: icon('M9 5v14M15 5v14'),
    images: icon('M3 5h18v14H3zM3 3l18 18'),
    focus: icon('M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5')
  };

  // ---------------------------------------------------------------- apply settings to the page
  var root = document.documentElement;
  var host, shadow, ui = null;
  var isOpen = false;

  function injectPageCss() {
    if (document.getElementById(P + '-page-css')) return;
    var style = document.createElement('style');
    style.id = P + '-page-css';
    style.textContent = PAGE_CSS;
    (document.head || root).appendChild(style);
  }

  function applyClasses() {
    var cl = root.classList;
    TOGGLES.forEach(function (k) { cl.toggle(P + '-' + k, state[k]); });
    MODES.forEach(function (m) { if (m !== 'default') cl.toggle(P + '-' + m, state.colorMode === m); });
    cl.remove(P + '-invert-bg');
    if (state.colorMode === 'invert') {
      var bg = getComputedStyle(root).backgroundColor;
      if (!bg || bg === 'transparent' || bg === 'rgba(0, 0, 0, 0)') cl.add(P + '-invert-bg');
    }
  }

  // --- text resizing: scales each text-bearing element's computed size, so it works on px-, em- and rem-based sites
  var SKIP = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TEMPLATE: 1, LINK: 1, META: 1, BR: 1, HR: 1, WBR: 1, IMG: 1, PICTURE: 1, SOURCE: 1, TRACK: 1, VIDEO: 1, AUDIO: 1, CANVAS: 1, IFRAME: 1, OBJECT: 1, EMBED: 1 };
  var FORM = { INPUT: 1, SELECT: 1, TEXTAREA: 1, BUTTON: 1 };
  var scaled = new Map();
  var textTimer = 0;

  function hasOwnText(el) {
    for (var n = el.firstChild; n; n = n.nextSibling) {
      if (n.nodeType === 3 && /\S/.test(n.nodeValue)) return true;
    }
    return false;
  }
  function snap(el, prop) { return [el.style.getPropertyValue(prop), el.style.getPropertyPriority(prop)]; }
  function restore(el, prop, saved) {
    if (saved[0]) el.style.setProperty(prop, saved[0], saved[1]);
    else el.style.removeProperty(prop);
  }
  function revertText() {
    scaled.forEach(function (o, el) {
      restore(el, 'font-size', o.fs);
      if (o.lh) restore(el, 'line-height', o.lh);
      if (el.getAttribute('style') === '') el.removeAttribute('style');
    });
    scaled.clear();
  }
  function applyText() {
    clearTimeout(textTimer);
    revertText();
    var factor = SCALES[state.textScale];
    if (factor === 1 || !document.body) return;

    var all = document.body.getElementsByTagName('*');
    var targets = [];
    for (var i = 0; i < all.length; i++) {
      var el = all[i];
      if (el === host || el.namespaceURI !== HTML_NS || SKIP[el.tagName]) continue;
      if (FORM[el.tagName] || hasOwnText(el)) targets.push(el);
    }
    // Read everything first (one style recalc), then write — avoids layout thrashing and double-scaling.
    var metrics = targets.map(function (el) {
      var cs = getComputedStyle(el);
      return [parseFloat(cs.fontSize), parseFloat(cs.lineHeight)];
    });
    var scaleLineHeight = !state.spacing; // spacing mode sets a relative line-height that already scales
    targets.forEach(function (el, i) {
      var fs = metrics[i][0], lh = metrics[i][1];
      if (!fs) return;
      var entry = { fs: snap(el, 'font-size'), lh: null };
      el.style.setProperty('font-size', (fs * factor).toFixed(2) + 'px', 'important');
      if (scaleLineHeight && lh) {
        entry.lh = snap(el, 'line-height');
        el.style.setProperty('line-height', (lh * factor).toFixed(2) + 'px', 'important');
      }
      scaled.set(el, entry);
    });
  }
  function scheduleText() {
    clearTimeout(textTimer);
    textTimer = setTimeout(applyText, 200);
  }

  // --- pause autoplaying video
  var pausedVideos = new Set();
  function pauseMedia() {
    document.querySelectorAll('video[autoplay]').forEach(function (v) {
      v.removeAttribute('autoplay');
      try { v.pause(); } catch (e) { /* ignore */ }
      pausedVideos.add(v);
    });
  }
  function resumeMedia() {
    pausedVideos.forEach(function (v) {
      if (!v.isConnected) return;
      v.setAttribute('autoplay', '');
      var p = v.play();
      if (p && p.catch) p.catch(function () {});
    });
    pausedVideos.clear();
  }

  // --- reading guide
  var guideOn = false;
  function onPointerMove(e) {
    if (!ui) return;
    ui.guide.hidden = false;
    ui.guide.style.transform = 'translateY(' + Math.round(e.clientY + 10) + 'px)';
  }
  function onPointerLeave(e) {
    if (ui && !e.relatedTarget) ui.guide.hidden = true;
  }
  function syncGuide() {
    if (state.guide === guideOn) return;
    guideOn = state.guide;
    if (guideOn) {
      document.addEventListener('mousemove', onPointerMove, { passive: true });
      document.addEventListener('mouseout', onPointerLeave);
    } else {
      document.removeEventListener('mousemove', onPointerMove);
      document.removeEventListener('mouseout', onPointerLeave);
      if (ui) ui.guide.hidden = true;
    }
  }

  var motionOn = false;
  function syncMotion() {
    if (state.motion && !motionOn) pauseMedia();
    if (!state.motion && motionOn) resumeMedia();
    motionOn = state.motion;
  }

  function applyAll() {
    applyClasses();
    if (document.body) {
      applyText();
      syncGuide();
      syncMotion();
    }
  }

  // ---------------------------------------------------------------- UI
  function buildUI() {
    host = document.createElement('ada-toolbar');
    host.id = HOST_ID;
    // Inline !important beats any page stylesheet, so site CSS can't break the host box.
    host.setAttribute('style', [
      'position:fixed', 'top:0', 'left:0', 'width:100%', 'height:100%', 'margin:0', 'padding:0',
      'border:0', 'background:transparent', 'display:block', 'pointer-events:none', 'visibility:visible',
      'opacity:1', 'transform:none', 'z-index:2147483647', 'overflow:visible'
    ].map(function (d) { return d + '!important'; }).join(';'));

    shadow = host.attachShadow({ mode: 'open' });

    var rgb = rgbOf(config.color) || [29, 78, 216];
    var L = luminance(rgb);
    var fg = contrast(L, 1) >= 4.5 || contrast(L, 1) >= contrast(L, 0) ? '#ffffff' : '#000000';
    var accent = contrast(L, 1) >= 3 ? config.color : '#111827';

    var modesHtml = MODES.map(function (m) {
      return '<label class="mode"><input type="radio" name="mode" value="' + m + '"> <span>' + esc(T['mode_' + m]) + '</span></label>';
    }).join('');
    var togglesHtml = TOGGLES.map(function (k) {
      return '<button type="button" class="tgl" data-key="' + k + '" aria-pressed="false">' + ICONS[k] +
        '<span>' + esc(T[k]) + '</span><span class="chk">' + ICONS.check + '</span></button>';
    }).join('');
    var statement = config.statementUrl
      ? '<a class="link" href="' + esc(config.statementUrl) + '">' + esc(T.statement) + '</a>' : '';

    shadow.innerHTML =
      '<style>' + WIDGET_CSS + '</style>' +
      '<div class="w" data-pos="' + config.position + '">' +
        '<button type="button" class="trigger" aria-expanded="false" aria-controls="panel" aria-label="' + esc(T.title) + '">' + ICONS.person + '</button>' +
        '<div class="panel" id="panel" role="dialog" aria-labelledby="title" tabindex="-1" hidden>' +
          '<div class="head"><h2 id="title">' + esc(T.title) + '</h2>' +
            '<button type="button" class="close" aria-label="' + esc(T.close) + '">' + ICONS.close + '</button></div>' +
          '<div class="body">' +
            '<div class="sec" role="group" aria-labelledby="ts-label">' +
              '<h3 class="sec-title" id="ts-label">' + esc(T.textSize) + '</h3>' +
              '<div class="stepper">' +
                '<button type="button" class="step" data-step="-1" aria-label="' + esc(T.decrease) + '">A&minus;</button>' +
                '<span class="ts-val" aria-hidden="true"></span>' +
                '<button type="button" class="step" data-step="1" aria-label="' + esc(T.increase) + '">A+</button>' +
              '</div>' +
            '</div>' +
            '<div class="sec" role="radiogroup" aria-labelledby="mode-label"><h3 class="sec-title" id="mode-label">' + esc(T.colorMode) + '</h3><div class="modes">' + modesHtml + '</div></div>' +
            '<div class="sec" role="group" aria-labelledby="aids-label"><h3 class="sec-title" id="aids-label">' + esc(T.aids) + '</h3><div class="grid">' + togglesHtml + '</div></div>' +
          '</div>' +
          '<div class="foot">' +
            '<button type="button" class="reset">' + ICONS.reset + '<span>' + esc(T.reset) + '</span></button>' +
            statement +
            '<p class="note">' + esc(T.saved) + '</p>' +
          '</div>' +
        '</div>' +
        '<div class="sr" role="status" aria-live="polite"></div>' +
        '<div class="guide" hidden></div>' +
      '</div>';

    var w = shadow.querySelector('.w');
    w.style.setProperty('--c', config.color);
    w.style.setProperty('--fg', fg);
    w.style.setProperty('--accent', accent);
    w.style.setProperty('--o', config.offset + 'px');

    ui = {
      trigger: shadow.querySelector('.trigger'),
      panel: shadow.querySelector('.panel'),
      close: shadow.querySelector('.close'),
      dec: shadow.querySelector('[data-step="-1"]'),
      inc: shadow.querySelector('[data-step="1"]'),
      tsVal: shadow.querySelector('.ts-val'),
      radios: shadow.querySelectorAll('input[name="mode"]'),
      toggles: shadow.querySelectorAll('.tgl'),
      reset: shadow.querySelector('.reset'),
      sr: shadow.querySelector('.sr'),
      guide: shadow.querySelector('.guide')
    };

    ui.trigger.addEventListener('click', function () { isOpen ? close(true) : open(); });
    ui.close.addEventListener('click', function () { close(true); });
    ui.dec.addEventListener('click', function () { stepText(-1); });
    ui.inc.addEventListener('click', function () { stepText(1); });
    ui.radios.forEach(function (r) {
      r.addEventListener('change', function () { if (r.checked) { state.colorMode = r.value; commit(); } });
    });
    ui.toggles.forEach(function (b) {
      b.addEventListener('click', function () {
        var k = b.getAttribute('data-key');
        state[k] = !state[k];
        commit();
      });
    });
    ui.reset.addEventListener('click', function () {
      state = Object.assign({}, DEFAULTS);
      commit();
      announce(T.resetDone);
    });

    shadow.addEventListener('keydown', function (e) {
      if ((e.key === 'Escape' || e.key === 'Esc') && isOpen) {
        e.stopPropagation();
        close(true);
      }
    });
    document.addEventListener('pointerdown', function (e) {
      if (isOpen && e.composedPath().indexOf(host) === -1) close(false);
    }, true);

    document.body.appendChild(host);
    render();
  }

  function open() {
    if (!ui) return;
    isOpen = true;
    ui.panel.hidden = false;
    ui.trigger.setAttribute('aria-expanded', 'true');
    ui.panel.focus();
  }
  function close(returnFocus) {
    if (!ui) return;
    isOpen = false;
    ui.panel.hidden = true;
    ui.trigger.setAttribute('aria-expanded', 'false');
    if (returnFocus) ui.trigger.focus();
  }
  function announce(msg) {
    if (!ui) return;
    ui.sr.textContent = '';
    setTimeout(function () { ui.sr.textContent = msg; }, 60);
  }
  function pct() { return Math.round(SCALES[state.textScale] * 100) + '%'; }

  function stepText(d) {
    var n = state.textScale + d;
    if (n < 0 || n >= SCALES.length) return;
    state.textScale = n;
    commit();
    announce(T.textSize + ' ' + pct());
  }

  function render() {
    if (!ui) return;
    ui.tsVal.textContent = pct();
    ui.dec.setAttribute('aria-disabled', String(state.textScale === 0));
    ui.inc.setAttribute('aria-disabled', String(state.textScale === SCALES.length - 1));
    ui.radios.forEach(function (r) { r.checked = r.value === state.colorMode; });
    ui.toggles.forEach(function (b) {
      b.setAttribute('aria-pressed', String(!!state[b.getAttribute('data-key')]));
    });
  }

  function commit() {
    saveState();
    applyAll();
    render();
  }

  // ---------------------------------------------------------------- dynamic pages (SPAs, lazy content)
  function watchDom() {
    if (!window.MutationObserver) return;
    new MutationObserver(function (list) {
      if (host && !host.isConnected && document.body) document.body.appendChild(host);
      var relevant = false;
      for (var i = 0; i < list.length && !relevant; i++) {
        var added = list[i].addedNodes;
        for (var j = 0; j < added.length; j++) {
          if (added[j] !== host && (added[j].nodeType === 1 || added[j].nodeType === 3)) { relevant = true; break; }
        }
      }
      if (!relevant) return;
      if (state.textScale > 0) scheduleText();
      if (state.motion) pauseMedia();
    }).observe(document.body, { childList: true, subtree: true });

    var lastWidth = window.innerWidth;
    window.addEventListener('resize', function () {
      if (window.innerWidth === lastWidth) return; // ignore mobile URL-bar height changes
      lastWidth = window.innerWidth;
      if (state.textScale > 0) scheduleText();
    });
  }

  // ---------------------------------------------------------------- boot
  injectPageCss();
  applyClasses(); // before first paint where possible, to avoid a flash of default styles

  onReady(function () {
    if (!document.body) return;
    buildUI();
    applyAll();
    watchDom();
  });

  // ---------------------------------------------------------------- public API
  window.WM4D_ADA = {
    version: VERSION,
    open: open,
    close: function () { close(false); },
    toggle: function () { isOpen ? close(true) : open(); },
    reset: function () { state = Object.assign({}, DEFAULTS); commit(); },
    getSettings: function () { return Object.assign({}, state); },
    setSettings: function (partial) { state = sanitize(Object.assign({}, state, partial)); commit(); }
  };
})(window, document);
