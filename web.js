/* Shared by every game here: YES on "quit" goes back to the list, and touch screens get buttons where a game needs them. */
(function () {
  'use strict';
  window.close = function () { location.href = '../'; };
  var me = document.currentScript, want = me && me.getAttribute('data-pad');
  if (!want || !(window.matchMedia && matchMedia('(pointer: coarse)').matches)) { return; }
  var CODE = { left: 37, up: 38, right: 39, down: 40, ok: 13, back: 27 };
  function send(type, k) {
    var e = new Event(type, { bubbles: true, cancelable: true });
    e.keyCode = e.which = CODE[k]; e.repeat = false;
    e.key = { left: 'ArrowLeft', up: 'ArrowUp', right: 'ArrowRight', down: 'ArrowDown', ok: 'Enter', back: 'Escape' }[k];
    document.dispatchEvent(e);
  }
  var css = document.createElement('style');
  css.textContent = '.pad{position:fixed;z-index:99999;bottom:max(14px,env(safe-area-inset-bottom));display:grid;gap:8px;touch-action:none}' +
    '.pad.l{left:max(14px,env(safe-area-inset-left));grid-template-columns:repeat(3,56px)}.pad.r{right:max(14px,env(safe-area-inset-right))}' +
    '.pad.b{right:max(14px,env(safe-area-inset-right));top:max(10px,env(safe-area-inset-top));bottom:auto}' +
    '.pad button{width:56px;height:56px;border:3px solid #111;border-radius:16px;background:#fff;color:#111;font:900 20px/1 sans-serif;padding:0;opacity:.82;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}' +
    '@media(orientation:landscape){.pad button{opacity:.5}}' +
    '.pad.r button{width:84px;height:84px;border-radius:50%}.pad.b button{width:44px;height:44px}.pad button.on{background:#ffd400;opacity:1}';
  document.head.appendChild(css);
  function btn(k, text, name, col, row) {
    var b = document.createElement('button'), on = false; b.type = 'button'; b.textContent = text; b.setAttribute('aria-label', name);
    if (col) { b.style.gridColumn = col; b.style.gridRow = row; }
    b.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); try { b.setPointerCapture(e.pointerId); } catch (x) { /* fine */ } on = true; b.className = 'on'; send('keydown', k); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) { b.addEventListener(n, function (e) { e.stopPropagation(); if (on) { on = false; b.className = ''; send('keyup', k); } }); });
    b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    return b;
  }
  function box(c, list) { var d = document.createElement('div'); d.className = 'pad ' + c; list.forEach(function (b) { d.appendChild(b); }); document.body.appendChild(d); }
  addEventListener('load', function () {
    box('l', want === 'all'
      ? [btn('up', '\u2191', 'up', 2, 1), btn('left', '\u2190', 'left', 1, 2), btn('down', '\u2193', 'down', 2, 2), btn('right', '\u2192', 'right', 3, 2)]
      : [btn('left', '\u2190', 'left', 1, 1), btn('right', '\u2192', 'right', 2, 1)]);
    box('r', [btn('ok', 'OK', 'ok')]); box('b', [btn('back', 'II', 'pause')]);
  });
})();
