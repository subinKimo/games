/* rules.js - SORRY, HONEY. No drawing, no clock: step(dt) in seconds.
   look: the light is on and the mosquito hops about, then settles.  dark: move the hand from spot to spot and slap.  show: light on, see what was hit.
   Three misses and the night is lost. Events: light{on} | hop | drift | move | slap | got{spot} | miss{spot,why} | next | won | lost            */
(function () {
  'use strict';
  /* places a mosquito can sit on; x,y = where the hand goes */
  var SPOTS = [
    { id: 'picture', x: 400, y: 215 }, { id: 'clock', x: 960, y: 200 }, { id: 'cactus', x: 1510, y: 215 },
    { id: 'vase', x: 235, y: 560 }, { id: 'me', x: 725, y: 545 }, { id: 'honey', x: 1200, y: 545 }, { id: 'lamp', x: 1690, y: 560 },
    { id: 'knee', x: 710, y: 845 }, { id: 'toes', x: 1215, y: 865 }
  ];
  /* what a press of an arrow does: left, right, up, down (-1 = stays) */
  var GO = [[-1, 1, -1, 3], [0, 2, -1, 4], [1, -1, -1, 6], [-1, 4, 0, 7], [3, 5, 1, 7], [4, 6, 1, 8], [5, -1, 2, 8], [3, 8, 4, -1], [7, 6, 5, -1]];
  /* All difficulty in one place. need = mosquitoes to get, hops = landings while the light is on, stay = seconds on each,
     rest = seconds on the last one, dark = seconds you have, drift = moves in the dark, twin = two at once, moth = one innocent guest */
  var NIGHTS = [
    { need: 2, hops: 1, stay: 0.50, rest: 1.30, dark: 7.0, drift: 0, twin: 0, moth: 0 },
    { need: 3, hops: 4, stay: 0.42, rest: 0.55, dark: 5.0, drift: 0, twin: 0, moth: 0 },
    { need: 3, hops: 2, stay: 0.45, rest: 0.60, dark: 5.0, drift: 1, twin: 0, moth: 0 },
    { need: 3, hops: 2, stay: 0.55, rest: 0.85, dark: 6.0, drift: 0, twin: 1, moth: 0 },
    { need: 3, hops: 3, stay: 0.42, rest: 0.60, dark: 4.6, drift: 1, twin: 0, moth: 1 },
    { need: 4, hops: 3, stay: 0.38, rest: 0.60, dark: 5.2, drift: 2, twin: 1, moth: 1 }
  ];
  var FLY = 0.24, SHOW = 1.25, LIVES = 3;
  function create(o) {
    var N = NIGHTS[o.night], rand = o.rand || Math.random, emit = o.emit || function () {}, e = Math.min(3, Math.max(0, (o.lost || 0) - 1));
    var slow = 1 + 0.14 * e, s = { n: o.night, t: 0, phase: 'show', pt: SHOW - 0.35, bugs: [], moth: null, hand: 4, got: 0, need: N.need, lives: LIVES, over: '', slaps: 0, left: 0, dark: N.dark * slow, last: null, seen: {} };
    function pick(not) { var i; do { i = Math.floor(rand() * SPOTS.length); } while (not.indexOf(i) >= 0); return i; }
    function near(from, not) { var L = GO[from].filter(function (i) { return i >= 0 && not.indexOf(i) < 0; }); return L.length ? L[Math.floor(rand() * L.length)] : pick(not); }
    function taken() { var L = s.bugs.map(function (b) { return b.to; }); if (s.moth) { L.push(s.moth.to); } return L; }
    function start() {
      var two = N.twin && (o.night < 5 || s.got % 2 === 1), k, first = [];
      s.bugs = []; s.moth = null; s.phase = 'look'; s.pt = 0; s.last = null;
      for (k = 0; k < (two ? 2 : 1); k++) { var a = pick(first.concat(s.got === 0 && s.lives === LIVES ? [s.hand] : [])); first.push(a); s.bugs.push({ from: a, to: a, u: 1, hops: Math.max(1, (two ? Math.min(2, N.hops) : N.hops) - (e > 1 ? 1 : 0)), wait: 0.35 + k * 0.2, dead: false }); }
      if (N.moth && (o.night < 5 || !two)) { var m = pick(first); s.moth = { from: m, to: m, u: 1 }; }
      s.drifts = two ? 0 : Math.max(N.drift ? 1 : 0, N.drift - (e > 1 ? 1 : 0)); s.wait = 0.55;
      emit('light', { on: true });
    }
    function fly(b, dt) { if (b.u < 1) { b.u = Math.min(1, b.u + dt / FLY); } }
    function miss(spot, why) { s.lives--; s.last = { ok: false, spot: spot, why: why }; s.seen[spot] = (s.seen[spot] || 0) + 1; end(); emit('miss', { spot: spot, why: why }); if (s.lives <= 0) { s.over = 'lost'; emit('lost', {}); } }
    function end() { s.phase = 'show'; s.pt = 0; emit('light', { on: true }); }
    function key(k) {
      if (s.over || s.phase !== 'dark') { return false; }
      if (k !== 'ok') { var g = GO[s.hand][{ left: 0, right: 1, up: 2, down: 3 }[k]]; if (g >= 0) { s.hand = g; emit('move', {}); } return true; }
      s.slaps++; emit('slap', { spot: s.hand });
      var hit = null; s.bugs.forEach(function (b) { if (!b.dead && b.to === s.hand && b.u > 0.6) { hit = b; } });
      if (!hit) { miss(s.hand, s.moth && s.moth.to === s.hand ? 'moth' : 'air'); return true; }
      hit.dead = true; s.last = { ok: true, spot: s.hand }; emit('got', { spot: s.hand });
      if (s.bugs.every(function (b) { return b.dead; })) { s.got++; end(); if (s.got >= s.need) { s.over = 'won'; emit('won', {}); } }
      return true;
    }
    function step(dt) {
      s.t += dt; s.pt += dt; s.bugs.forEach(function (b) { fly(b, dt); }); if (s.moth) { fly(s.moth, dt); }
      if (s.phase === 'show') { if (!s.over && s.pt >= SHOW) { start(); } return; }
      if (s.phase === 'look') {
        var busy = false;
        s.bugs.forEach(function (b) {
          if (b.u < 1) { busy = true; return; }
          b.wait -= dt; if (b.hops > 0) { busy = true; if (b.wait <= 0) { var no = taken(); b.hops--; b.from = b.to; b.to = pick(no); b.u = 0; b.wait = b.hops ? N.stay * slow : N.rest * slow; emit('hop', {}); } } else if (b.wait > 0) { busy = true; }
        });
        if (!busy) { s.phase = 'dark'; s.pt = 0; s.left = s.dark; emit('light', { on: false }); }
        return;
      }
      s.left -= dt;
      if (s.drifts > 0) { s.wait -= dt; if (s.wait <= 0 && s.bugs[0].u >= 1) { var b = s.bugs[0]; s.drifts--; s.wait = 0.75; b.from = b.to; b.to = near(b.from, taken()); b.u = 0; emit('drift', { from: b.from, to: b.to }); } }
      if (s.left <= 0) { var w = s.bugs.filter(function (b) { return !b.dead; })[0]; miss(4, 'bite'); s.last.bug = w.to; }
    }
    return { s: s, step: step, key: key };
  }
  var R = { create: create, SPOTS: SPOTS, GO: GO, NIGHTS: NIGHTS, LIVES: LIVES };
  if (typeof module !== 'undefined') { module.exports = R; } else { window.RULES = R; }
})();
