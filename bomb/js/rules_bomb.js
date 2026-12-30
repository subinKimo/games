/* rules_bomb.js - Bomb Remote rules. No DOM. Time and randomness are injected.

   create({players, first, now, rand, emit}) -> game
   rand() call order at create: 1 duration, 2 curve exponent, 3 floor, 4 ceiling,
                                5 wobble size, 6 wobble speed, 7 wobble phase.
   Phases: ready -> live -> sealed -> boom
   Events (emit(name, data)):
     start   {holder, fuse}
     pass    {from, to, passes}
     blocked {holder, waitMs}
     beat    {tension, intervalMs, fuse}    tick/shake pulse, faster as tension rises
     hush    {loser, waitMs}                the moment before: the fuse has reached the bomb,
                                            nothing can be passed any more, boom follows in waitMs
     boom    {loser, passes}
   For screens:
     tension(t) 0..1   how close it feels; the curve differs every round
     fuse(t)    0..1   how much of the fuse has burnt. It comes from tension (never from
                       the clock), only ever grows, stops somewhere short of 1 while live
                       and becomes 1 at 'hush'. The remaining time cannot be read from it.
     view(t)           phase, holder, passes, tension, fuse, blockLeftMs
   state(t) -> everything including the boom time, for automated tests only        */
(function () {
  'use strict';
  var PR = window.PR = window.PR || {};
  PR.rules = PR.rules || {};

  var CFG = {
    minMs: 10000,
    maxMs: 40000,
    blockMs: 1000,
    beatSlowMs: 900,
    beatFastMs: 150,
    hushMs: 450,
    fuseBase: 0.08,
    fuseSpan: 0.8
  };

  function clamp01(x) { return x < 0 ? 0 : (x > 1 ? 1 : x); }

  function create(opts) {
    var now = opts.now, rand = opts.rand;
    var emit = opts.emit || function () {};
    var n = opts.players;

    var durationMs = CFG.minMs + rand() * (CFG.maxMs - CFG.minMs);
    var curve = {
      exp: 1.5 + rand() * 1.7,
      floor: 0.05 + rand() * 0.17,
      ceil: 0.8 + rand() * 0.2,
      amp: 0.03 + rand() * 0.05,
      freq: 0.08 + rand() * 0.12,
      phase: rand()
    };

    var phase = 'ready';
    var holder = ((opts.first || 0) % n + n) % n;
    var passes = 0;
    var startAt = 0, boomAt = 0, lastPassAt = 0, nextBeatAt = 0;
    var pausedAt = -1;
    var loser = -1;
    var burn = 0;

    function time(t) { return t === undefined ? now() : t; }

    function tension(t) {
      if (phase === 'ready') { return 0; }
      if (phase === 'sealed' || phase === 'boom') { return 1; }
      var tt = pausedAt >= 0 ? pausedAt : time(t);
      var el = tt - startAt;
      var p = clamp01(el / durationMs);
      var base = curve.floor + (curve.ceil - curve.floor) * Math.pow(p, curve.exp);
      var wob = curve.amp * Math.sin(2 * Math.PI * (el / 1000 * curve.freq + curve.phase));
      return clamp01(base + wob);
    }

    function grow(x) {
      var b = CFG.fuseBase + CFG.fuseSpan * x;
      if (b > burn) { burn = b; }
    }

    function beatInterval(x) {
      return CFG.beatSlowMs + (CFG.beatFastMs - CFG.beatSlowMs) * x;
    }

    function seal() {
      phase = 'sealed';
      loser = holder;
      burn = 1;
      emit('hush', { loser: loser, waitMs: CFG.hushMs });
    }

    function boom() {
      phase = 'boom';
      emit('boom', { loser: loser, passes: passes });
    }

    function tick(t) {
      t = time(t);
      if (pausedAt >= 0) { return; }
      if (phase === 'sealed') {
        if (t >= boomAt + CFG.hushMs) { boom(); }
        return;
      }
      if (phase !== 'live') { return; }
      if (t >= boomAt) { seal(); return; }
      var x = tension(t);
      grow(x);
      if (t >= nextBeatAt) {
        var iv = beatInterval(x);
        nextBeatAt = t + iv;
        emit('beat', { tension: x, intervalMs: iv, fuse: burn });
      }
    }

    function press(t) {
      t = time(t);
      if (pausedAt >= 0) { return 'ignored'; }
      if (phase === 'ready') {
        phase = 'live';
        startAt = t;
        boomAt = t + durationMs;
        lastPassAt = t;
        var x = tension(t);
        grow(x);
        nextBeatAt = t + beatInterval(x);
        emit('start', { holder: holder, fuse: burn });
        return 'start';
      }
      if (phase === 'live') {
        if (t >= boomAt) { seal(); return 'hush'; }
        if (t - lastPassAt < CFG.blockMs) {
          emit('blocked', { holder: holder, waitMs: CFG.blockMs - (t - lastPassAt) });
          return 'blocked';
        }
        var from = holder;
        holder = (holder + 1) % n;
        passes++;
        lastPassAt = t;
        emit('pass', { from: from, to: holder, passes: passes });
        return 'pass';
      }
      return 'ignored';
    }

    function pause(t) {
      if ((phase === 'live' || phase === 'sealed') && pausedAt < 0) { pausedAt = time(t); }
    }

    function resume(t) {
      if (pausedAt < 0) { return; }
      var d = time(t) - pausedAt;
      if (d < 0) { d = 0; }
      startAt += d; boomAt += d; lastPassAt += d; nextBeatAt += d;
      pausedAt = -1;
    }

    function view(t) {
      t = time(t);
      var left = 0;
      if (phase === 'live') {
        left = CFG.blockMs - ((pausedAt >= 0 ? pausedAt : t) - lastPassAt);
        if (left < 0) { left = 0; }
      }
      return {
        game: 'bomb', phase: phase, players: n, holder: holder, passes: passes,
        tension: tension(t), fuse: burn, blockLeftMs: left, paused: pausedAt >= 0
      };
    }

    function state(t) {
      t = time(t);
      var v = view(t);
      v.durationMs = durationMs;
      v.hushMs = CFG.hushMs;
      v.startAt = startAt;
      v.boomAt = boomAt;
      v.remainingMs = phase === 'live' ? boomAt - (pausedAt >= 0 ? pausedAt : t) : (phase === 'ready' ? durationMs : 0);
      v.lastPassAt = lastPassAt;
      v.loser = loser;
      v.curve = {
        exp: curve.exp, floor: curve.floor, ceil: curve.ceil,
        amp: curve.amp, freq: curve.freq, phase: curve.phase
      };
      return v;
    }

    return {
      name: 'bomb',
      press: press,
      tick: tick,
      pause: pause,
      resume: resume,
      tension: tension,
      fuse: function () { return burn; },
      view: view,
      state: state
    };
  }

  PR.rules.bomb = { create: create, CFG: CFG };
})();
