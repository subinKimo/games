/* view_core.js - hand-drawn screens (ink on paper).
   The view only draws what flow.js tells it: init(), on(name, data), frame(t, game),
   and reports pointer use back with PR.flow.hover / PR.flow.click.
   Selectable things carry data-i (index) and, inside a dialog, data-s="overlay".
   A game screen registers itself as PR.views.<game> = {enter(el, data), on(ev, data), frame(t, game)}. */
(function () {
  'use strict';
  var PR = window.PR = window.PR || {};
  PR.views = PR.views || {};
  var A = PR.art;

  var BOIL_MS = 143;   /* 7 drawings a second */

  var stage = null, screenEl = null, overlayEl = null;
  var current = '', boil = -1;

  function fmtCs(cs) { return (cs / 100).toFixed(2); }
  function fmtDiff(d) { return d === 0 ? '0.00' : (d > 0 ? '+' : '-') + (Math.abs(d) / 100).toFixed(2); }

  /* OK in a circle and what it does, centred on x */
  function hint(word, x, y) {
    var w = A.size(word)[0], all = 210 + 10 + w;
    return A.at('ok', x - all / 2, y - 100) + A.at(word, x - all / 2 + 220, y - A.size(word)[1] / 2);
  }
  PR.ui = { hint: hint, fmtCs: fmtCs, fmtDiff: fmtDiff };

  function setOn(list, index) {
    for (var i = 0; i < list.length; i++) {
      if (parseInt(list[i].getAttribute('data-i'), 10) === index) { list[i].classList.add('on'); }
      else { list[i].classList.remove('on'); }
    }
  }

  function button(word, i, x, y, scope) {
    return '<span class="btn" data-i="' + i + '"' + (scope ? ' data-s="' + scope + '"' : '') + ' style="left:' + (x - 240) / 100 +
      'rem;top:' + (y - 65) / 100 + 'rem">' + A.at('btn', 0, 0, 'off') + A.at('btnon', 0, 0, 'lit') +
      A.mid(word, 238, 64, 'off') + A.mid(word + '_p', 238, 64, 'lit') + '</span>';
  }

  /* ---- menu screens ---- */

  function drawTitle() {
    screenEl.innerHTML = PR.APP.title(A, hint);
  }

  function drawPlayers(d) {
    var h = A.mid('t_howmany', 960, 180), n, i;
    for (n = PR.players.MIN; n <= PR.players.MAX; n++) {
      h += '<span class="num" data-i="' + n + '" style="left:' + (3.4 + (n - 2) * 2.5) + 'rem;top:2.9rem">' +
        A.mid('n_' + n, 125, 125) + A.mid('ring', 125, 125, 'lit') + '</span>';
    }
    for (i = 0; i < PR.players.MAX; i++) { h += A.mid('manm' + i, 335 + i * 250, 690, 'who'); }
    screenEl.innerHTML = h + hint('t_next', 960, 920);
    updatePlayers(d.count);
  }

  function updatePlayers(count) {
    setOn(screenEl.querySelectorAll('.num'), count);
    var b = screenEl.querySelectorAll('.who'), i;
    for (i = 0; i < b.length; i++) {
      if (i < count) { b[i].classList.remove('out'); } else { b[i].classList.add('out'); }
    }
  }

  function drawSafety() {
    screenEl.innerHTML = A.mid('safety', 960, 330) + A.mid('t_safety', 960, 660) + hint('t_gotit', 960, 870);
  }

  /* only before an ad: input is dead here */
  function drawReady() {
    var n = PR.players.count(), h = A.mid('t_nextround', 960, 380), i;
    for (i = 0; i < n; i++) { h += A.mid('manm' + i, 960 + (i - (n - 1) / 2) * 220, 660); }
    screenEl.innerHTML = h;
  }

  function drawResult(d) {
    var r = d.result, h = '', i, x, y, step;
    if (r.game === 'ten') {
      var by = {};
      for (i = 0; i < r.results.length; i++) { by[r.results[i].player] = r.results[i]; }
      h += A.mid('t_closest', 960, 115);
      step = Math.min(125, 640 / r.order.length);
      for (i = 0; i < r.order.length; i++) {
        x = by[r.order[i]];
        y = 260 + i * step;
        h += '<div class="row' + (x.rank === 1 ? ' best' : '') + '" data-p="' + x.player + '" style="top:' + (y - 60) / 100 + 'rem">' +
          '<span class="c c1">' + A.digits(String(x.rank), 74) + '</span>' + A.at('mans' + x.player, 200, 0) +
          (x.timeout ? A.at('t_toolate', 400, 28) :
            '<span class="c c2">' + A.digits(fmtCs(x.cs), 74) + '</span><span class="c c3">' + A.digits(fmtDiff(x.diffCs), 74) + '</span>') +
          (x.rank === 1 ? A.at('band', 130, 104) : '') + '</div>';
      }
    } else {
      h += '<div class="res-one" data-p="' + r.loser + '">' + A.mid('splat', 580, 440) + A.mid('man' + r.loser, 580, 440) +
        A.mid('t_isout', 1430, 440) + '</div>';
    }
    screenEl.innerHTML = h + '<div class="btns locked">' + button('b_again', 0, 690, 960) + button('b_players', 1, 1230, 960) + '</div>';
    setOn(screenEl.querySelectorAll('.btn'), d.index);
  }

  /* ---- dialogs ---- */

  function drawOverlay(d) {
    if (!d.name) {
      overlayEl.className = 'overlay';
      overlayEl.innerHTML = '';
      return;
    }
    var exit = d.name === 'exit';
    overlayEl.innerHTML = A.mid('dialog', 960, 540) + A.mid(exit ? 't_exitq' : 't_paused', 960, 430) +
      button(exit ? 'b_cancel' : 'b_resume', 0, 700, 650, 'overlay') + button(exit ? 'b_exit' : 'b_quit', 1, 1220, 650, 'overlay');
    overlayEl.className = 'overlay open';
    setOn(overlayEl.querySelectorAll('.btn'), d.index);
  }

  /* ---- events from flow ---- */

  function onScreen(d) {
    current = d.name;
    screenEl.className = 'screen s-' + d.name;
    drawOverlay({ name: null });
    if (d.name === 'title') { drawTitle(); }
    else if (d.name === 'players') { drawPlayers(d); }
    else if (d.name === 'safety') { drawSafety(); }
    else if (d.name === 'ready') { drawReady(d); }
    else if (d.name === 'result') { drawResult(d); }
    else if (PR.views[d.name]) { PR.views[d.name].enter(screenEl, d); }
    else { screenEl.innerHTML = ''; }
  }

  function onFocus(d) {
    if (d.screen !== current) { return; }
    if (current === 'players') { updatePlayers(d.count); }
    else if (current === 'result') { setOn(screenEl.querySelectorAll('.btn'), d.index); }
  }

  function onLock(d) {
    if (current !== 'result') { return; }
    var b = screenEl.querySelector('.btns');
    if (!b) { return; }
    if (d.locked) { b.classList.add('locked'); } else { b.classList.remove('locked'); }
  }

  function onReveal(d) {
    if (current !== 'result') { return; }
    var e = screenEl.querySelector('[data-p="' + d.player + '"]');
    if (e) { e.classList.add('show'); }
  }

  function on(name, d) {
    if (name === 'screen') { onScreen(d); return; }
    if (name === 'focus') { onFocus(d); return; }
    if (name === 'overlay') { drawOverlay(d); return; }
    if (name === 'lock') { onLock(d); return; }
    if (name === 'result:reveal') { onReveal(d); return; }
    var cut = name.indexOf(':');
    if (cut > 0) {
      var g = name.substring(0, cut);
      if (g === current && PR.views[g] && PR.views[g].on) { PR.views[g].on(name.substring(cut + 1), d); }
    }
  }

  function frame(t, game) {
    var b = Math.floor(PR.env.realNow() / BOIL_MS) % 3;
    if (b !== boil) { boil = b; stage.className = 'b' + b; }
    var v = PR.views[current];
    if (v && v.frame) { v.frame(t, game); }
  }

  /* ---- pointer: hover moves focus, click is OK ---- */

  function pick(e) {
    return e.target && e.target.closest ? e.target.closest('[data-i]') : null;
  }

  function init() {
    stage = document.getElementById('stage');
    screenEl = document.createElement('div');
    screenEl.className = 'screen';
    overlayEl = document.createElement('div');
    overlayEl.className = 'overlay';
    stage.appendChild(screenEl);
    stage.appendChild(overlayEl);
    A.preload();

    stage.addEventListener('mouseover', function (e) {
      var el = pick(e);
      if (el) { PR.flow.hover(el.getAttribute('data-s') || 'screen', parseInt(el.getAttribute('data-i'), 10)); }
    });
    stage.addEventListener('click', function (e) {
      var el = pick(e);
      if (el) {
        PR.flow.click(el.getAttribute('data-s') || 'screen', parseInt(el.getAttribute('data-i'), 10));
      } else {
        PR.flow.click(overlayEl.contains(e.target) ? 'overlay' : 'screen', null);
      }
    });
  }

  PR.view = { init: init, on: on, frame: frame };
})();
