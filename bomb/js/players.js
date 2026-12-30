/* players.js - 2 to 6 players, each with a colour tag and a simple shape.
   Colour VALUES live only in css (--p1 .. --p6). Shape drawings live in art.js. */
(function () {
  'use strict';
  var PR = window.PR = window.PR || {};

  var MIN = 2, MAX = 6, KEY = PR.APP.id + '.players';
  var SHAPES = ['circle', 'square', 'triangle', 'diamond', 'cross', 'hexagon'];
  var count = 4;

  try {
    var saved = parseInt(window.localStorage.getItem(KEY), 10);
    if (saved >= MIN && saved <= MAX) { count = saved; }
  } catch (e) { /* storage may be blocked */ }

  function make(i) {
    return {
      index: i,
      number: i + 1,
      label: 'Player ' + (i + 1),
      shape: SHAPES[i],
      colorVar: '--p' + (i + 1),
      color: 'var(--p' + (i + 1) + ')'
    };
  }

  var all = [];
  for (var i = 0; i < MAX; i++) { all.push(make(i)); }

  PR.players = {
    MIN: MIN,
    MAX: MAX,
    count: function () { return count; },
    setCount: function (n) {
      n = n < MIN ? MIN : (n > MAX ? MAX : n);
      count = n;
      try { window.localStorage.setItem(KEY, String(n)); } catch (e) { /* ignore */ }
      return count;
    },
    get: function (i) { return all[i]; },
    list: function () { return all.slice(0, count); }
  };
})();
