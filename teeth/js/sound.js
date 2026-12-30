/* sound.js - every sound is synthesised with WebAudio. No audio files.
   Aim: short, heavy hits (wood, metal, leather), not toy beeps.
   - Each one-shot is a "voice". At most MAX_VOICES play together; extra ones are dropped.
   - When a voice ends, all of its nodes are disconnected.
   - If AudioContext is missing or blocked, every call is a silent no-op.          */
(function () {
  'use strict';
  var PR = window.PR = window.PR || {};

  var MAX_VOICES = 6;
  var FORCE_EXTRA = 2; /* explosion and the wrong pick may go a little over the limit */

  var ctx = null, master = null, noiseBuf = null, fuseBuf = null;
  var dead = false, held = false, voices = 0, fuse = null;

  function quiet(p) { if (p && p.catch) { p.catch(function () {}); } }

  function ensure() {
    if (ctx || dead) { return ctx; }
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) { dead = true; return null; }
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.9;
      master.connect(ctx.destination);
      noiseBuf = makeNoise(1, false);
    } catch (e) {
      ctx = null; dead = true;
    }
    return ctx;
  }

  function makeNoise(sec, crackle) {
    var len = Math.floor(ctx.sampleRate * sec);
    var b = ctx.createBuffer(1, len, ctx.sampleRate);
    var d = b.getChannelData(0), i, env = 0;
    for (i = 0; i < len; i++) {
      if (crackle) {
        if (Math.random() < 0.0006) { env = 1; }
        env *= 0.9992;
        d[i] = (Math.random() * 2 - 1) * (0.25 + 0.75 * env);
      } else {
        d[i] = Math.random() * 2 - 1;
      }
    }
    return b;
  }

  function wake() {
    if (!ctx || held) { return; }
    try { if (ctx.state === 'suspended') { quiet(ctx.resume()); } } catch (e) { /* ignore */ }
  }

  function ready() {
    if (!ensure() || held) { return false; }
    if (ctx.state !== 'running') { wake(); return false; }
    return true;
  }

  /* ---- voices ---- */

  function open(force) {
    if (!ready()) { return null; }
    if (voices >= MAX_VOICES + (force ? FORCE_EXTRA : 0)) { return null; }
    voices++;
    var v = { t: ctx.currentTime + 0.005, nodes: [], out: ctx.createGain(), end: 0, last: null, closed: false };
    v.out.connect(master);
    v.nodes.push(v.out);
    return v;
  }

  function release(v) {
    if (v.closed) { return; }
    v.closed = true;
    voices--;
    for (var i = 0; i < v.nodes.length; i++) {
      try { v.nodes[i].disconnect(); } catch (e) { /* ignore */ }
    }
    v.nodes.length = 0;
    if (v.last) { v.last.onended = null; v.last = null; }
  }

  function close(v) {
    if (!v.last) { release(v); return; }
    v.last.onended = function () { release(v); };
  }

  function track(v, src, endAt) {
    if (endAt > v.end) { v.end = endAt; v.last = src; }
  }

  /* pitched hit: frequency glides f0 -> f1, level drops away over dur */
  function tone(v, type, f0, f1, dur, peak, at) {
    var t = v.t + (at || 0);
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) { o.frequency.exponentialRampToValueAtTime(f1, t + dur); }
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(v.out);
    o.start(t); o.stop(t + dur + 0.02);
    v.nodes.push(o, g);
    track(v, o, t + dur + 0.02);
  }

  /* filtered noise burst: filter sweeps f0 -> f1 */
  function burst(v, ftype, f0, f1, q, dur, peak, at) {
    var t = v.t + (at || 0);
    var s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; s.loop = true;
    f.type = ftype; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) { f.frequency.exponentialRampToValueAtTime(f1, t + dur); }
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(v.out);
    s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
    v.nodes.push(s, f, g);
    track(v, s, t + dur + 0.02);
  }

  /* ---- one-shots ---- */

  var S = {};

  /* wood block; a touch brighter as tension rises */
  S.tick = function (tension) {
    var v = open(false); if (!v) { return; }
    var x = tension || 0;
    tone(v, 'sine', 230 + 60 * x, 170, 0.06, 0.42);
    tone(v, 'sine', 980 + 420 * x, 760 + 300 * x, 0.035, 0.24);
    close(v);
  };

  /* leather: soft swish and a low thud */
  S.pass = function () {
    var v = open(false); if (!v) { return; }
    burst(v, 'lowpass', 500, 1500, 0.8, 0.16, 0.32);
    tone(v, 'sine', 120, 65, 0.14, 0.6, 0.03);
    close(v);
  };

  /* dull, muted knock */
  S.blocked = function () {
    var v = open(false); if (!v) { return; }
    tone(v, 'sine', 95, 70, 0.07, 0.4);
    burst(v, 'lowpass', 320, 320, 0.7, 0.04, 0.14);
    close(v);
  };

  /* smoke and thunder: no bright sparkle */
  S.boom = function () {
    var v = open(true); if (!v) { return; }
    burst(v, 'lowpass', 2400, 90, 0.7, 1.5, 0.95);
    burst(v, 'bandpass', 900, 300, 1.2, 0.25, 0.5);
    tone(v, 'sine', 85, 26, 1.1, 0.95);
    close(v);
  };

  /* stopwatch crown: small metal click on a heavy body */
  S.tenStart = function () {
    var v = open(false); if (!v) { return; }
    tone(v, 'sine', 2100, 2040, 0.05, 0.18);
    tone(v, 'sine', 3170, 3170, 0.04, 0.1);
    tone(v, 'sine', 170, 120, 0.07, 0.5);
    close(v);
  };

  S.tenStop = function () {
    var v = open(false); if (!v) { return; }
    tone(v, 'sine', 1500, 1450, 0.08, 0.2);
    tone(v, 'sine', 2290, 2290, 0.06, 0.1);
    tone(v, 'sine', 130, 80, 0.12, 0.6);
    tone(v, 'sine', 1250, 1210, 0.06, 0.12, 0.07);
    tone(v, 'sine', 110, 75, 0.09, 0.35, 0.07);
    close(v);
  };

  /* struck metal plate with a wooden knock; big = the final reveal */
  S.reveal = function (big) {
    var v = open(false); if (!v) { return; }
    var f = big ? 147 : 196;
    tone(v, 'sine', f, f, big ? 1.2 : 0.8, 0.34);
    tone(v, 'sine', f * 2.76, f * 2.76, big ? 0.8 : 0.55, 0.15);
    tone(v, 'sine', f * 5.4, f * 5.4, 0.35, 0.06);
    tone(v, 'sine', 300, 200, 0.05, 0.3);
    close(v);
  };

  /* a cell chosen: low wooden knock */
  S.pickPress = function () {
    var v = open(false); if (!v) { return; }
    tone(v, 'sine', 300, 190, 0.08, 0.5);
    burst(v, 'bandpass', 1800, 1800, 2, 0.02, 0.2);
    close(v);
  };

  /* nothing happened: soft leather tap */
  S.pickSafe = function () {
    var v = open(false); if (!v) { return; }
    burst(v, 'lowpass', 700, 500, 0.7, 0.07, 0.2);
    tone(v, 'sine', 150, 110, 0.09, 0.3);
    close(v);
  };

  /* the wrong one: snap, heavy thud, metal clank */
  S.pickTrap = function () {
    var v = open(true); if (!v) { return; }
    burst(v, 'highpass', 2500, 2500, 0.7, 0.03, 0.7);
    tone(v, 'sine', 75, 38, 0.32, 0.95);
    tone(v, 'sine', 430, 425, 0.25, 0.2);
    tone(v, 'sine', 1187, 1180, 0.18, 0.1);
    close(v);
  };

  /* a soft shoe: heel, then a tiny floorboard now and then */
  S.step = function (run) {
    var v = open(false); if (!v) { return; }
    burst(v, 'lowpass', 420, 300, 0.8, 0.05, 0.12 + 0.12 * (run || 0));
    tone(v, 'sine', 110, 80, 0.05, 0.14 + 0.1 * (run || 0));
    if (Math.random() < 0.12) { tone(v, 'triangle', 310, 355, 0.09, 0.03, 0.03); }
    close(v);
  };

  /* the guard hums through his nose, one note per call (our own tune) */
  S.hum = function (hz) {
    var v = open(false); if (!v) { return; }
    tone(v, 'triangle', hz, hz * 0.985, 0.3, 0.1);
    tone(v, 'sine', hz * 2, hz * 1.97, 0.22, 0.03);
    close(v);
  };

  /* he spins round: cloth, keys, lamp click */
  S.look = function () {
    var v = open(true); if (!v) { return; }
    burst(v, 'lowpass', 1400, 400, 0.8, 0.14, 0.45);
    tone(v, 'sine', 2450, 2400, 0.07, 0.09, 0.05);
    tone(v, 'sine', 3300, 3220, 0.06, 0.07, 0.1);
    tone(v, 'sine', 150, 90, 0.16, 0.5);
    close(v);
  };

  /* things knocking together in the sack: louder with more of them */
  S.clink = function (n) {
    var v = open(false); if (!v) { return; }
    var f = 1500 + Math.random() * 900;
    tone(v, 'sine', f, f * 0.99, 0.09, 0.025 * n);
    tone(v, 'sine', f * 1.47, f * 1.46, 0.06, 0.016 * n, 0.03);
    close(v);
  };

  /* pockets full: two small notes going up */
  S.packed = function () {
    var v = open(false); if (!v) { return; }
    tone(v, 'triangle', 523, 523, 0.12, 0.2, 0.12); tone(v, 'triangle', 784, 784, 0.2, 0.2, 0.25);
    close(v);
  };

  /* an old board: soft underfoot, or a proper complaint */
  S.creak = function (loud) {
    var v = open(true); if (!v) { return; }
    if (!loud) { tone(v, 'sine', 140, 110, 0.07, 0.2); close(v); return; }
    tone(v, 'triangle', 330, 560, 0.17, 0.3); tone(v, 'sawtooth', 165, 270, 0.17, 0.05);
    tone(v, 'triangle', 540, 300, 0.2, 0.24, 0.17); tone(v, 'sawtooth', 262, 150, 0.2, 0.04, 0.17);
    close(v);
  };

  /* stopped just in time: two heartbeats */
  S.heart = function () {
    var v = open(false); if (!v) { return; }
    tone(v, 'sine', 62, 45, 0.13, 0.75);
    tone(v, 'sine', 56, 40, 0.16, 0.6, 0.2);
    close(v);
  };

  /* the humming stops: a small sniff */
  S.sniff = function () {
    var v = open(true); if (!v) { return; }
    burst(v, 'bandpass', 700, 1500, 2, 0.11, 0.3);
    close(v);
  };

  S.nav = function () {
    var v = open(false); if (!v) { return; }
    burst(v, 'lowpass', 900, 900, 0.7, 0.03, 0.1);
    tone(v, 'sine', 240, 200, 0.04, 0.14);
    close(v);
  };

  S.ok = function () {
    var v = open(false); if (!v) { return; }
    tone(v, 'sine', 180, 120, 0.09, 0.4);
    burst(v, 'bandpass', 1200, 1200, 1.5, 0.02, 0.1);
    close(v);
  };

  /* ---- fuse: one looping hiss with crackle, not counted as a voice ---- */

  S.fuseStart = function () {
    if (fuse || !ready()) { return; }
    if (!fuseBuf) { fuseBuf = makeNoise(2, true); }
    var s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    var t = ctx.currentTime;
    s.buffer = fuseBuf; s.loop = true;
    f.type = 'highpass'; f.frequency.value = 3200; f.Q.value = 0.5;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.05, t + 0.2);
    s.connect(f); f.connect(g); g.connect(master);
    s.start(t);
    fuse = { src: s, filter: f, gain: g };
  };

  S.fuseLevel = function (x) {
    if (!fuse || !ctx) { return; }
    var t = ctx.currentTime;
    fuse.gain.gain.setTargetAtTime(0.05 + 0.09 * x, t, 0.2);
    fuse.src.playbackRate.setTargetAtTime(1 + 0.5 * x, t, 0.2);
  };

  S.fuseStop = function () {
    if (!fuse) { return; }
    var f = fuse; fuse = null;
    function drop() {
      f.src.onended = null;
      try { f.src.disconnect(); f.filter.disconnect(); f.gain.disconnect(); } catch (e) { /* ignore */ }
    }
    try {
      var t = ctx.currentTime;
      f.gain.gain.cancelScheduledValues(t);
      f.gain.gain.setTargetAtTime(0.0001, t, 0.02);
      f.src.onended = drop;
      f.src.stop(t + 0.12);
    } catch (e) {
      drop();
    }
  };

  /* ---- life cycle ---- */

  /* call from a key press: browsers only let audio start after user input */
  S.unlock = function () {
    if (!ensure()) { return; }
    wake();
  };

  /* app hidden: silence everything */
  S.hold = function () {
    held = true;
    S.fuseStop();
    if (ctx) { try { quiet(ctx.suspend()); } catch (e) { /* ignore */ } }
  };

  S.release = function () {
    held = false;
    wake();
  };

  S.voices = function () { return voices; };

  /* no sound call may ever break the game */
  function safe(fn) {
    return function (a) {
      try { return fn(a); } catch (e) { return undefined; }
    };
  }
  var api = {}, k;
  for (k in S) { if (S.hasOwnProperty(k)) { api[k] = safe(S[k]); } }
  PR.sound = api;
})();
