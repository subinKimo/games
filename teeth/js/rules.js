/* rules.js - Tiptoe, night by night. No DOM. Time and randomness are injected.
   x: 0 = door, 1 = the table right behind the guard. RIGHT held = creep in, LEFT held = creep out,
   OK at the table = take one thing. Moving (or taking) while the guard looks = caught.
   Out of the door with at least one thing = done.
     hold(dir, t, repeat) dir 1|-1    release(dir, t)    take(t)    tick(t)    pause(t) resume(t)
   A held key differs between remotes, so a press counts until: keyup | holdGapMs without a repeat
   once repeats have started | firstGapMs after the press when neither came (maxHoldMs when this
   remote is known to send keyup). Any press moves for at least stepMs.
   Phases: wait (guard idle until the first step) -> back <-> cue -> look -> ... -> caught | done
   Events: go | cue {ms} | look {ms} | calm {close} close = stopped only just in time | away |
           turn {dir} | full | take {n} | caught {why, x, n} | done {n, ms}                      */
(function () {
  'use strict';
  var PR = window.PR = window.PR || {};
  var CFG = {
    walkMs: 11500, slow: 0.8, fast: 1.75, runUpMs: 1700,
    loadSlow: 0.075,                       /* each extra thing: this much slower */
    hearRun: 0.9, hearLoad: 0.22,          /* how much faster his patience runs out */
    backMinMs: 1100, backMaxMs: 3300, nearMinMs: 850, nearMaxMs: 2400,
    shortBack: 0.18, shortMinMs: 450, shortMaxMs: 700,     /* now and then he looks again at once */
    cueMinMs: 480, cueMaxMs: 760, cueNearMinMs: 330, cueNearMaxMs: 520,
    lookMinMs: 750, lookMaxMs: 1500, graceMs: 220, closeMs: 170,
    firstCueMs: 0,                         /* the very first warning of a round lasts at least this long */
    planks: [], plankHalf: 0.03, creakRun: 0.62,   /* a loose board shouts only when it is hurried over */
    takeMs: 520, items: 4,
    stepMs: 170, holdGapMs: 200, firstGapMs: 600, maxHoldMs: 8000, quietMs: 250
  };

  /* The numbers above are the full difficulty, kept for the later nights. Night 1 teaches: long warnings,
     more forgiveness, no double looks. lost = times caught in a row; from two on it quietly loosens a little. */
  var NIGHTS = { 1: {
    walkMs: 10500, hearRun: 0.45, backMinMs: 1700, backMaxMs: 4000, nearMinMs: 1400, nearMaxMs: 3000, shortBack: 0,
    cueMinMs: 900, cueMaxMs: 1200, cueNearMinMs: 720, cueNearMaxMs: 950, firstCueMs: 1500, graceMs: 350
  }, 2: {
    walkMs: 10500, hearRun: 0.6, backMinMs: 1400, backMaxMs: 3600, nearMinMs: 1150, nearMaxMs: 2650, shortBack: 0,
    cueMinMs: 620, cueMaxMs: 850, cueNearMinMs: 480, cueNearMaxMs: 680, firstCueMs: 850, graceMs: 280,
    planks: [0.33, 0.68]
  } };
  function night(n, lost) {
    var c = {}, k, own = NIGHTS[n] || {}, e = Math.min(3, Math.max(0, (lost || 0) - 1));
    for (k in CFG) { c[k] = own[k] !== undefined ? own[k] : CFG[k]; }
    if (NIGHTS[n] && e) {
      c.cueMinMs *= 1 + 0.12 * e; c.cueMaxMs *= 1 + 0.12 * e; c.cueNearMinMs *= 1 + 0.15 * e; c.cueNearMaxMs *= 1 + 0.15 * e;
      c.graceMs += 40 * e; c.backMinMs += 200 * e; c.nearMinMs += 200 * e;
    }
    return c;
  }

  function create(o) {
    var now = o.now, rand = o.rand, emit = o.emit || function () {}, C = o.cfg || CFG;
    var x = 0, gone = 0, dir = 1, n = 0, phase = 'wait', goAt = -1, phaseAt = now(), left = 0, until = 0;
    var last = now(), looks = 0, takeAt = -1, takeEnd = -1, pausedAt = -1, short = false;
    var down = false, downAt = -1e9, sigAt = -1e9, repeats = false, upKnown = !!o.upKnown, stopAt = -1e9, runFrom = -1;
    var lastMove = -1e9, endMs = 0, on = -1;

    function mix(a, b, u) { return a + (b - a) * u; }
    function between(a, b) { return a + rand() * (b - a); }
    function over() { return phase === 'caught' || phase === 'done'; }
    function pressEnd() {
      var e = !down ? stopAt : repeats ? sigAt + C.holdGapMs : downAt + (upKnown ? C.maxHoldMs : C.firstGapMs);
      return Math.max(e, downAt + C.stepMs);
    }
    function wants(t) { return t >= downAt && t < pressEnd(); }
    function moving(t) {
      if (!wants(t) || t < takeEnd) { return false; }
      return dir > 0 ? x < 1 : (n > 0 || x > 0);
    }
    function speed(t) {
      var u = Math.min(1, Math.max(0, (t - runFrom) / C.runUpMs));
      return mix(C.slow, C.fast, u * u) * (1 - C.loadSlow * Math.max(0, n - 1));
    }
    function run(t) { return moving(t) ? Math.min(1, Math.max(0, (t - runFrom) / C.runUpMs)) : 0; }

    function start(t) { if (phase === 'wait') { goAt = t; emit('go', {}); toBack(t); } }

    function hold(d, t, repeat) {
      if (over() || pausedAt >= 0) { return; }
      var fresh = d !== dir || (!repeat && (!down || t - sigAt > C.holdGapMs)) || !down;
      if (phase === 'wait' && d < 0) { return; }
      if (d !== dir) {
        if (takeEnd > t) { return; }
        dir = d; runFrom = t; emit('turn', { dir: d });
      }
      sigAt = t;
      if (fresh) {
        if (runFrom < 0 || t - pressEnd() > C.quietMs) { runFrom = t; }
        down = true; downAt = t; repeats = false;
      } else { repeats = true; }
      start(t);
    }
    function release(d, t) {
      upKnown = true;
      if (d === dir && down) { down = false; stopAt = t; }
    }
    function take(t) {
      if (over() || pausedAt >= 0 || x < 1 || t < takeEnd) { return false; }
      if (n >= C.items) { emit('full', {}); return false; }
      takeAt = t; takeEnd = t + C.takeMs; down = false; stopAt = t;
      return true;
    }

    function toBack(t) {
      phase = 'back'; phaseAt = t;
      short = looks > 1 && !short && rand() < C.shortBack;
      left = short ? between(C.shortMinMs, C.shortMaxMs)
                   : between(mix(C.backMinMs, C.nearMinMs, x), mix(C.backMaxMs, C.nearMaxMs, x));
    }
    function caught(t, why) { phase = 'caught'; phaseAt = t; emit('caught', { why: why, x: x, n: n }); }

    function tick(t) {
      if (over() || pausedAt >= 0) { return; }
      var dt = Math.min(100, Math.max(0, t - last)), was = x, m;
      last = t;
      if (takeAt >= 0 && t >= takeEnd) { takeAt = -1; n++; emit('take', { n: n }); }
      m = moving(t);
      if (phase === 'look' && t > phaseAt + C.graceMs) {
        /* Remotes without a clean key-up are noticed late (holdGapMs). That lateness is never the player's
           fault: only a key signal after the grace, or a key known to be down, counts as moving. */
        if (m && (sigAt > phaseAt + C.graceMs || (down && upKnown && !repeats))) { caught(t, 'move'); return; }
        m = false;
        if (t < takeEnd) { caught(t, 'take'); return; }
      }
      if (m) {
        x = Math.min(1, Math.max(0, x + dir * dt * speed(t) / C.walkMs));
        gone += Math.abs(x - was);
        lastMove = t;
        var k, at = -1;
        for (k = 0; k < C.planks.length; k++) { if (Math.abs(x - C.planks[k]) < C.plankHalf) { at = k; } }
        if (at >= 0 && at !== on) {
          var loud = run(t) > C.creakRun;
          emit('plank', { i: at, loud: loud });
          if (loud && phase === 'back') { left = 0; }       /* he stirs at once, with the usual warning */
        }
        on = at;
        if (x <= 0 && dir < 0) {
          if (n > 0) { phase = 'done'; phaseAt = t; endMs = t - goAt; emit('done', { n: n, ms: endMs }); return; }
        }
      }
      if (phase === 'back') {
        left -= dt * (1 + C.hearRun * run(t) + (m ? C.hearLoad * Math.max(0, n - 1) : 0));
        if (left <= 0) {
          phase = 'cue'; phaseAt = t;
          until = t + between(mix(C.cueMinMs, C.cueNearMinMs, x), mix(C.cueMaxMs, C.cueNearMaxMs, x));
          if (!looks) { until = Math.max(until, t + C.firstCueMs); }
          emit('cue', { ms: until - t });
        }
      } else if (phase === 'cue' && t >= until) {
        phase = 'look'; phaseAt = t; looks++;
        until = t + between(C.lookMinMs, C.lookMaxMs);
        emit('look', { ms: until - t });
      } else if (phase === 'look') {
        if (last >= phaseAt + C.graceMs && last - dt < phaseAt + C.graceMs) {
          emit('calm', { close: lastMove > phaseAt - C.closeMs + 0 });
        }
        if (t >= until) { emit('away', {}); toBack(t); }
      }
    }
    function pause(t) { if (!over() && pausedAt < 0) { pausedAt = t; down = false; stopAt = t; } }
    function resume(t) {
      if (pausedAt < 0) { return; }
      var d = t - pausedAt;
      goAt += goAt >= 0 ? d : 0; phaseAt += d; until += d; last = t;
      if (takeAt >= 0) { takeAt += d; } takeEnd += d;
      downAt = sigAt = stopAt = -1e9; runFrom = -1; pausedAt = -1;
    }
    function view(t) {
      var taking = takeAt >= 0;
      return {
        phase: phase, x: x, gone: gone, dir: dir, n: n, items: C.items, moving: !over() && moving(t), run: over() ? 0 : run(t),
        atTable: x >= 1, taking: taking ? Math.min(1, (t - takeAt) / C.takeMs) : 0,
        plank: on, planks: C.planks, lookMs: phase === 'look' ? t - phaseAt : 0, ms: over() ? endMs : (goAt < 0 ? 0 : t - goAt)
      };
    }
    return { hold: hold, release: release, take: take, tick: tick, pause: pause, resume: resume, view: view,
      state: function (t) { var v = view(t); v.until = until; v.left = left; v.down = down; return v; } };
  }
  PR.rules = { create: create, CFG: CFG, night: night };
})();
