/* engine.js - pictures, keys, sound and the frame loop. Knows nothing about the game. Chrome 68 or newer, no libraries. */
(function () {
  'use strict';
  var cv = document.getElementById('c'), g = cv.getContext('2d'), IM = {}, left = 0, E = window.E = { g: g, T: 0, dim: 1, scene: null };
  E.ready = false;
  E.load = function (done) {
    var n, f; for (n in PICS) { IM[n] = []; for (f = 0; f < PICS[n][4]; f++) { left++; IM[n][f] = pic(n, f); } }
    function pic(n, f) { var i = new Image(); i.onload = i.onerror = function () { if (!--left) { E.ready = true; done(); } }; i.src = 'img/' + n + '_' + f + '.webp'; return i; }
  };
  /* draw picture n with its own zero point on x,y. o: s scale, sx sy, r turn, a alpha, f frame, rx ry turn about this point of the picture */
  E.put = function (n, x, y, o) {
    var p = PICS[n], im = IM[n]; o = o || 0; if (!p) { return; }
    var fr = im[(o.f !== undefined ? o.f : Math.floor(E.T * 3)) % im.length];
    g.save(); g.translate(x, y); if (o.a !== undefined || E.dim < 1) { g.globalAlpha = Math.max(0, Math.min(1, (o.a === undefined ? 1 : o.a) * E.dim)); }
    if (o.r) { g.translate(o.rx || 0, o.ry || 0); g.rotate(o.r); g.translate(-(o.rx || 0), -(o.ry || 0)); }
    var s = o.s || 1; g.scale(s * (o.sx || 1), s * (o.sy || 1)); g.drawImage(fr, -p[2], -p[3]); g.restore();
  };
  /* baked words: y = middle; al 0 left, .5 centre, 1 right */
  E.word = function (k, x, y, al, s) { var p = PICS['t_' + k], w = p[0] * (s || 1), h = p[1] * (s || 1); E.put('t_' + k, x - w * (al || 0) + p[2] * (s || 1), y - h / 2 + p[3] * (s || 1), { s: s }); return w; };
  E.wordW = function (k, s) { return PICS['t_' + k][0] * (s || 1); };
  E.num = function (t, x, y, s) { t = String(t); s = s || 1; for (var i = 0; i < t.length; i++) { var c = t.charAt(i), n = 'n_' + (c === '/' ? 'of' : c === ':' ? 'co' : c), p = PICS[n]; if (p) { E.put(n, x + p[2] * s, y - p[1] * s / 2 + p[3] * s, { s: s }); x += (p[0] - 8) * s; } else { x += 24 * s; } } return x; };

  /* ---- sound: everything is made here ---- */
  var ac = null, noise = null, out = null;
  E.unlock = function () {
    if (!ac) { var A = window.AudioContext || window.webkitAudioContext; if (!A) { return; } ac = new A(); out = ac.createGain(); out.gain.value = 0.9; out.connect(ac.destination); noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); var d = noise.getChannelData(0); for (var i = 0; i < d.length; i++) { d[i] = Math.random() * 2 - 1; } }
    if (ac.state === 'suspended' && !document.hidden) { ac.resume(); }
  };
  E.tone = function (f, to, len, v, type, at) { if (!ac) { return; } var t = ac.currentTime + (at || 0), o = ac.createOscillator(), a = ac.createGain(); o.type = type || 'triangle'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + len); a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(v, t + 0.008); a.gain.exponentialRampToValueAtTime(0.0008, t + len); o.connect(a); a.connect(out); o.start(t); o.stop(t + len + 0.02); };
  E.hiss = function (f, len, v, at, q) { if (!ac) { return; } var t = ac.currentTime + (at || 0), s = ac.createBufferSource(), b = ac.createBiquadFilter(), a = ac.createGain(); s.buffer = noise; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q || 1; a.gain.setValueAtTime(v, t); a.gain.exponentialRampToValueAtTime(0.0008, t + len); s.connect(b); b.connect(a); a.connect(out); s.start(t, Math.random() * 0.5, len + 0.02); };
  /* a tune is steps of one beat; play(step) is asked for a little ahead of time */
  var song = null, next = 0, step = 0;
  E.music = function (beat, play) { song = play ? { beat: beat, play: play } : null; step = 0; next = ac ? ac.currentTime + 0.05 : 0; };
  function band() { if (!song || !ac || ac.state !== 'running') { return; } if (next < ac.currentTime - 0.3) { next = ac.currentTime + 0.03; } while (next < ac.currentTime + 0.12) { song.play(step++, Math.max(0, next - ac.currentTime)); next += song.beat; } }

  /* ---- keys: ok back left right up down ; a touch or click is OK ---- */
  var N = { 13: 'ok', 32: 'ok', 461: 'back', 27: 'back', 8: 'back', 37: 'left', 38: 'up', 39: 'right', 40: 'down' };
  function key(k) { E.unlock(); if (!E.ready) { return; } if (E.dlg) { E.dlg.key(k); } else if (E.scene) { E.scene.key(k); } }
  document.addEventListener('keydown', function (e) { var k = N[e.keyCode]; if (!k) { return; } e.preventDefault(); if (e.repeat && !(E.repeat && E.repeat(k))) { return; } key(k); });
  cv.addEventListener('pointerdown', function (e) { e.preventDefault(); var r = cv.getBoundingClientRect(), s = Math.min(r.width / 1920, r.height / 1080); E.tap = { x: (e.clientX - r.left - (r.width - 1920 * s) / 2) / s, y: (e.clientY - r.top - (r.height - 1080 * s) / 2) / s }; if (E.dlg) { E.dlg.sel = E.tap.x < 960 ? 0 : 1; } key('ok'); E.tap = null; });
  document.addEventListener('visibilitychange', function () { if (document.hidden) { if (ac) { ac.suspend(); } if (E.away) { E.away(); } } else if (ac) { ac.resume(); } });
  /* a question with two answers */
  E.ask = function (q, a, b, fa, fb) {
    E.dlg = { sel: 0, key: function (k) { if (k === 'left' || k === 'right') { this.sel = k === 'left' ? 0 : 1; E.tone(700, 700, 0.05, 0.1); return; } if (k !== 'ok' && k !== 'back') { return; } var f = k === 'back' || this.sel === 0 ? fa : fb; E.dlg = null; E.tone(500, 800, 0.09, 0.15); if (f) { f(); } },
      draw: function () { g.fillStyle = 'rgba(0,0,0,.72)'; g.fillRect(0, 0, 1920, 1080); E.put('card', 960 - 350, 330, { s: 0.7 }); E.word(q, 960, 430, 0.5, 1.15); var me = this; [a, b].forEach(function (w, i) { var x = 790 + i * 340; if (me.sel === i) { g.fillStyle = '#e4573d'; g.fillRect(x - 145, 565, 290, 100); } E.word(w, x, 615, 0.5); }); } };
  };
  var last = 0, acc = 0;
  E.clock = function () { return performance.now(); };
  function frame() {
    var t = E.clock(), dt = Math.min(0.05, Math.max(0, (t - last) / 1000)); last = t;
    if (E.ready && E.scene) { if (!E.dlg) { E.T += dt; E.scene.step(dt); } E.scene.draw(); if (E.dlg) { E.dlg.draw(); } if (!E.dlg) { band(); } }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
