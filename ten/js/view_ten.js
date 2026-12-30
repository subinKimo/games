/* view_ten.js - Exactly 10, hand-drawn. The running number comes from game.shown(t).
   The five places are made once; only the visible digit of a place changes. */
(function () {
  'use strict';
  var PR = window.PR = window.PR || {};
  PR.views = PR.views || {};
  var A = PR.art;

  var root = null, who = null, num = null, foot = null, chips = null, diff = null, cells = [], now = '';
  var running = false, times = [], thump = 0, turnOver = 0;
  var SEE_MS = 300;    /* the stopped number is seen where it ran before the page changes */
  var SAFE = 96;       /* 5 % of the width: nothing important nearer to the edge */
  var STAMP_MS = 400;  /* same delay as .stamp in app.css */
  var X = [0, 190, 380, 470, 660];

  function place(p) {
    var h = '<span class="place" style="left:' + X[p] / 100 + 'rem">', d;
    if (p === 2) { return h + A.at('d_dot', 20, 0) + '</span>'; }
    for (d = 0; d <= 9; d++) { h += A.at('d_' + d, 95 - A.size('d_' + d)[0] / 2, 0, 'v'); }
    return h + '</span>';
  }

  function setNum(text) {
    if (text.length < 5) { text = ' ' + text; }
    for (var p = 0; p < 5; p++) {
      if (p === 2 || text.charAt(p) === now.charAt(p)) { continue; }
      if (now.charAt(p) > ' ') { cells[p].children[+now.charAt(p)].style.visibility = 'hidden'; }
      if (text.charAt(p) > ' ') { cells[p].children[+text.charAt(p)].style.visibility = 'visible'; }
    }
    now = text;
  }

  /* One dry line under the time. cs = the shown time in 1/100 s. Every time gets one. */
  function say(cs) {
    return cs === 1000 ? 'clock' : cs >= 990 && cs <= 1010 ? 'close' : cs > 1100 ? 'nap' : cs > 1010 ? 'late' : cs < 900 ? 'relax' : 'rush';
  }
  /* a strip painted in the player's colour with the line on it; ink on orange, paper on the rest */
  function sticker(cs, player) {
    var k = say(cs);
    return '<div class="stamp">' + A.mid('strip_' + (k === 'relax' ? 's' : k === 'nap' ? 'm' : 'l') + player, 960, 780) +
      A.mid('t_say_' + k + (player === 4 ? '_k' : ''), 960, 780) + '</div>';
  }

  /* Bottom row, between the TV safe edges: everybody's time on the left, a dash for those still to come. */
  function small(text) {
    var h = '', x = 0, i, c, n;
    for (i = 0; i < text.length; i++) {
      c = text.charAt(i); n = 'e_' + (c === '.' ? 'dot' : c);
      h += A.at(n, x, 0); x += A.size(n)[0] - 26;
    }
    return h;
  }
  function row() {   /* result screen */
    var h = '', i, r, x;
    for (i = 0; i < PR.players.count(); i++) {
      r = times[i]; x = SAFE + i * 208;
      h += A.at('mant' + i, x, 22) + '<span class="c" style="left:' + (x + 67) / 100 + 'rem;top:0.27rem">' +
        (!r ? A.at('e_none', 0, 4) : r.timeout ? A.at('e_none', 0, 4) + A.at('e_none', 54, 4) : small(PR.ui.fmtCs(r.cs))) + '</span>';
    }
    chips.innerHTML = h;
  }
  /* the same times while the clock runs, larger and in the middle; only those already played */
  function chipRow() {
    var h = '', i, r, x;
    for (i = 0; i < times.length; i++) {
      r = times[i];
      if (!r) { continue; }
      x = 960 + (i - (PR.players.count() - 1) / 2) * 290;
      h += A.at('mans' + i, x - 140, 0) + '<span class="c" style="left:' + (x - 20) / 100 + 'rem;top:0.38rem">' +
        (r.timeout ? A.digits('--.--', 44) : A.digits(PR.ui.fmtCs(r.cs), 44)) + '</span>';
    }
    chips.innerHTML = h;
  }
  function next(word) {
    var w = A.size(word)[0], x = 1920 - SAFE - w;
    return A.at('oks', x - 126, 900) + A.at(word, x, 960 - A.size(word)[1] / 2);
  }
  /* The number stands in the middle whether it has one digit before the point or two. */
  function centre(two) { num.style.left = (two ? 5.15 : 4.37) + 'rem'; }

  function ready(player) {
    running = false; clearTimeout(thump); clearTimeout(turnOver);
    root.classList.remove('told');
    who.innerHTML = A.mid('man' + player, 380, 360);
    num.className = 'ten-num';
    num.style.left = '';
    setNum('0.00');
    diff.innerHTML = '';
    foot.innerHTML = PR.ui.hint('t_start', 960, 770);
    chipRow();
  }

  /* From the running layout to the result layout, in one cut. */
  function tell(d) {
    root.classList.add('told');
    who.innerHTML = A.mid('mans' + d.player, 960, 187);
    centre(d.timeout || d.cs >= 1000);
    diff.innerHTML = (d.timeout ? A.mid('t_toolate', 960, 610) :
      '<span class="c mid" style="top:5.58rem">' + A.digits(PR.ui.fmtDiff(d.diffCs), 52) + '</span>') + sticker(d.cs, d.player);
    row();
    foot.innerHTML = next(d.last ? 't_results_s' : 't_nextp_s');
    thump = setTimeout(function () { if (!document.hidden) { PR.sound.pickPress(); } }, STAMP_MS);
  }

  PR.views.ten = {
    enter: function (el, d) {
      var h = '<div class="ten-title">' + A.mid('t_stopat', 960, 120) + '</div><div class="ten-who"></div><div class="ten-num">', p, i;
      for (p = 0; p < 5; p++) { h += place(p); }
      el.innerHTML = h + A.at('scribble', 20, 10, 'scr') + '</div><div class="ten-diff"></div><div class="ten-foot"></div><div class="chips"></div>';
      root = el;
      who = el.querySelector('.ten-who');
      num = el.querySelector('.ten-num');
      diff = el.querySelector('.ten-diff');
      foot = el.querySelector('.ten-foot');
      chips = el.querySelector('.chips');
      cells = el.querySelectorAll('.place');
      now = '     '; times = [];
      for (i = 0; i < d.view.results.length; i++) { times[d.view.results[i].player] = d.view.results[i]; }
      ready(d.view.turn);
    },

    on: function (ev, d) {
      if (!root) { return; }
      if (ev === 'turn') {
        ready(d.player);
      } else if (ev === 'start') {
        running = true;
        foot.innerHTML = PR.ui.hint('t_stop', 960, 770);
      } else if (ev === 'hide') {
        num.className = 'ten-num hid';
      } else if (ev === 'stop') {
        running = false;
        num.className = 'ten-num hid';
        foot.innerHTML = '';
      } else if (ev === 'reveal') {
        times[d.player] = d;
        if (d.timeout) { tell(d); return; }      /* no number to look at */
        setNum(PR.ui.fmtCs(d.cs));
        num.className = 'ten-num pop';
        turnOver = setTimeout(function () { tell(d); }, SEE_MS);
      }
    },

    frame: function (t, game) {
      if (!running || !game || !num) { return; }
      var ms = game.shown(t);
      if (ms >= 0) { setNum((Math.floor(ms / 10) / 100).toFixed(2)); }
    }
  };
})();
