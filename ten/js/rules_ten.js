/* rules_ten.js - Exactly 10 rules. No DOM. Time is injected.

   Times come from the t passed to press(t): the caller reads the clock inside the
   key event handler, so the measurement is not tied to screen frames.

   create({players, now, rand, emit}) -> game      (rand is not used)
   Events:
     turn    {player, redo}          next player is up (redo: attempt cancelled by pause)
     start   {player}
     hide    {player}                the running number must disappear (3 s)
     blocked {player}                stop pressed inside the first second, ignored
     stop    {player, timeout, waitMs}   clock stopped; the result is held back for waitMs
     reveal  {player, ms, cs, diffCs, absCs, timeout, last}
     done    {results, order, winners}
   A result: {player, ms, cs, diffCs, absCs, timeout, rank}
     cs = time in 1/100 s, diffCs = cs - 1000 (signed), rank filled in at 'done'.
   order = player indexes best first. Same absCs -> same rank (1,1,3).
   No press for 20 s -> the turn ends by itself as a timeout, ranked last.        */
(function () {
  'use strict';
  var PR = window.PR = window.PR || {};
  PR.rules = PR.rules || {};

  var CFG = {
    targetMs: 10000,
    hideMs: 3000,
    maxMs: 20000,
    minStopMs: 1000,
    suspenseMs: 900,
    holdMs: 1400       /* long enough for the remark to land and be read: 0.3 s number, 0.4 s, stamp, then 0.5 s */
  };

  function create(opts) {
    var now = opts.now;
    var emit = opts.emit || function () {};
    var n = opts.players;

    var phase = 'ready';
    var turn = 0;
    var startAt = 0, revealAt = 0, pausedAt = -1;
    var hidden = false;
    var results = [];
    var order = [], winners = [];

    function time(t) { return t === undefined ? now() : t; }

    function copy(r) {
      return {
        player: r.player, ms: r.ms, cs: r.cs, diffCs: r.diffCs, absCs: r.absCs,
        timeout: r.timeout, rank: r.rank
      };
    }

    function stop(t, el, timeout) {
      var cs = Math.round(el / 10);
      var target = Math.round(CFG.targetMs / 10);
      results.push({
        player: turn, ms: el, cs: cs, diffCs: cs - target, absCs: Math.abs(cs - target),
        timeout: timeout, rank: 0
      });
      phase = 'suspense';
      revealAt = t + CFG.suspenseMs;
      emit('stop', { player: turn, timeout: timeout, waitMs: CFG.suspenseMs });
    }

    function finish() {
      var sorted = results.slice();
      sorted.sort(function (a, b) {
        if (a.timeout !== b.timeout) { return a.timeout ? 1 : -1; }
        if (a.absCs !== b.absCs) { return a.absCs - b.absCs; }
        return a.player - b.player;
      });
      var i, out = [];
      order = []; winners = [];
      for (i = 0; i < sorted.length; i++) {
        if (i > 0 && sorted[i].timeout === sorted[i - 1].timeout && sorted[i].absCs === sorted[i - 1].absCs) {
          sorted[i].rank = sorted[i - 1].rank;
        } else {
          sorted[i].rank = i + 1;
        }
        order.push(sorted[i].player);
        if (sorted[i].rank === 1) { winners.push(sorted[i].player); }
      }
      for (i = 0; i < results.length; i++) { out.push(copy(results[i])); }
      phase = 'done';
      emit('done', { results: out, order: order.slice(), winners: winners.slice() });
    }

    function press(t) {
      t = time(t);
      if (pausedAt >= 0) { return 'ignored'; }
      if (phase === 'ready') {
        phase = 'running';
        startAt = t;
        hidden = false;
        emit('start', { player: turn });
        return 'start';
      }
      if (phase === 'running') {
        var el = t - startAt;
        if (el >= CFG.maxMs) { stop(startAt + CFG.maxMs, CFG.maxMs, true); return 'timeout'; }
        if (el < CFG.minStopMs) { emit('blocked', { player: turn }); return 'blocked'; }
        stop(t, el, false);
        return 'stop';
      }
      if (phase === 'revealed') {
        if (t < revealAt + CFG.holdMs) { return 'ignored'; }
        if (turn + 1 >= n) { finish(); return 'done'; }
        turn++;
        phase = 'ready';
        emit('turn', { player: turn, redo: false });
        return 'turn';
      }
      return 'ignored';
    }

    function tick(t) {
      t = time(t);
      if (pausedAt >= 0) { return; }
      if (phase === 'running') {
        var el = t - startAt;
        if (!hidden && el >= CFG.hideMs) { hidden = true; emit('hide', { player: turn }); }
        if (el >= CFG.maxMs) { stop(startAt + CFG.maxMs, CFG.maxMs, true); }
      }
      if (phase === 'suspense' && t >= revealAt) {
        phase = 'revealed';
        revealAt = t;
        var r = copy(results[results.length - 1]);
        r.last = turn + 1 >= n;
        emit('reveal', r);
      }
    }

    /* Pausing a running clock would be a way to cheat, so the attempt is cancelled. */
    function pause(t) {
      t = time(t);
      if (phase === 'running') {
        phase = 'ready';
        emit('turn', { player: turn, redo: true });
      } else if (phase === 'suspense' && pausedAt < 0) {
        pausedAt = t;
      }
    }

    function resume(t) {
      if (pausedAt < 0) { return; }
      var d = time(t) - pausedAt;
      if (d < 0) { d = 0; }
      revealAt += d;
      pausedAt = -1;
    }

    /* Milliseconds to draw while running, or -1 when the number must stay hidden. */
    function shown(t) {
      if (phase !== 'running') { return -1; }
      var el = time(t) - startAt;
      return el < CFG.hideMs ? el : -1;
    }

    function view(t) {
      var i, out = [];
      for (i = 0; i < results.length; i++) { out.push(copy(results[i])); }
      return {
        game: 'ten', phase: phase, players: n, turn: turn, results: out,
        order: order.slice(), winners: winners.slice(), paused: pausedAt >= 0
      };
    }

    function state(t) {
      t = time(t);
      var v = view(t);
      v.startAt = startAt;
      v.elapsedMs = phase === 'running' ? t - startAt : -1;
      v.hidden = hidden;
      v.revealAt = revealAt;
      return v;
    }

    return {
      name: 'ten',
      press: press,
      tick: tick,
      pause: pause,
      resume: resume,
      shown: shown,
      view: view,
      state: state
    };
  }

  PR.rules.ten = { create: create, CFG: CFG };
})();
