/* game.js - SORRY, HONEY: three in the morning, one mosquito, one husband who never wakes. Rules in rules.js, pictures in img/. */
(function () {
  'use strict';
  var g = E.g, put = E.put, word = E.word, R = RULES, SP = R.SPOTS, W = '#f1eee6', BG = '#14171a', RED = '#e4573d', KEY = 'honey.1';
  var save = { next: 0, best: -1, honey: 0, slaps: 0, prints: [], hits: {}, told: 0, met: 0 };
  try { var o = JSON.parse(localStorage.getItem(KEY)); if (o && o.hits) { save = o; } } catch (e) { /* no storage */ }
  function keep() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* no storage */ } }
  function fresh() { save.next = 0; save.honey = 0; save.slaps = 0; save.prints = []; save.hits = {}; }
  function ease(u) { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); }
  function pop(t, d) { var k = Math.min(1, t / (d || 0.2)); return k <= 0 ? 0 : k < 1 ? 0.4 + 0.6 * k + 0.25 * Math.sin(k * Math.PI) : 1; }
  function black(a) { g.globalAlpha = a === undefined ? 1 : a; g.fillStyle = BG; g.fillRect(0, 0, 1920, 1080); g.globalAlpha = 1; }
  var TIMES = ['3:07', '3:24', '3:48', '4:12', '4:36', '4:55'];
  var SAY = { picture: 'oops', clock: 'ring', cactus: 'ow', vase: 'crash', me: 'ow', honey: 'mmph', lamp: 'clink', knee: 'ow', toes: 'hehe' };

  /* ---- sounds ---- */
  var bz = 0;
  function buzz(dt, v) { bz -= dt; if (bz <= 0) { bz = 0.09; var f = 640 + Math.sin(E.T * 9) * 60 + Math.random() * 40; E.tone(f, f * 1.04, 0.1, v, 'sawtooth'); } }
  var sn = 0; function snore(dt) { sn -= dt; if (sn <= 0) { sn = 3.4; for (var i = 0; i < 9; i++) { E.hiss(180 + i * 9, 0.07, 0.10, i * 0.11, 2); E.tone(62 + i, 60, 0.08, 0.06, 'sawtooth', i * 0.11); } E.tone(700, 1100, 0.7, 0.025, 'sine', 1.5); } }
  function click(on) { E.tone(on ? 1900 : 1200, on ? 1500 : 800, 0.03, 0.3, 'square'); E.hiss(3000, 0.03, 0.3); }
  function smack() { E.hiss(1200, 0.12, 0.9, 0, 0.6); E.hiss(3200, 0.05, 0.6); E.tone(210, 60, 0.12, 0.5, 'sine'); }
  function hurt(id) {
    if (id === 'vase' || id === 'lamp') { [2100, 2900, 2500, 3400].forEach(function (f, i) { E.tone(f, f * 0.9, 0.25, 0.1, 'triangle', 0.05 + i * 0.05); }); E.hiss(4200, 0.3, 0.25, 0.04); }
    else if (id === 'clock') { for (var i = 0; i < 10; i++) { E.tone(i % 2 ? 1500 : 1250, i % 2 ? 1500 : 1250, 0.06, 0.13, 'square', 0.08 + i * 0.07); } }
    else if (id === 'honey') { E.tone(150, 95, 0.35, 0.3, 'sawtooth', 0.12); E.tone(110, 85, 0.4, 0.22, 'sawtooth', 0.5); }
    else if (id === 'toes') { [500, 640, 520, 700].forEach(function (f, i) { E.tone(f, f * 1.2, 0.08, 0.14, 'triangle', 0.1 + i * 0.1); }); }
    else if (id === 'picture') { E.tone(500, 160, 0.25, 0.25, 'triangle', 0.08); E.hiss(600, 0.1, 0.3, 0.2); }
    else { E.tone(620, 380, 0.3, 0.25, 'sawtooth', 0.08); }
  }
  /* a sleepy bass that tiptoes */
  var WALK = [110, 0, 131, 0, 147, 0, 139, 0, 131, 0, 110, 0, 98, 0, 104, 0];
  function tune(s, at) { var n = WALK[s % 16]; if (n) { E.tone(n, n * 0.99, 0.26, 0.17, 'triangle', at); } if (s % 4 === 2) { E.hiss(5200, 0.04, 0.045, at); } if (s % 32 === 27 || s % 32 === 29) { E.tone(s % 32 === 27 ? 659 : 622, 620, 0.16, 0.04, 'sine', at); } }

  /* ---- the bedroom. v: who does what ---- */
  function thing(id, x, y, v) { var k = save.hits[id] ? id + '_hit' : id, q = v.hit === id ? Math.sin(v.ht * 55) * 12 * Math.max(0, 1 - v.ht / 0.4) : 0; put(k, x + q, y); }
  function room(v) {
    var t = E.T, br = Math.sin(t * 1.9), sk = function (id) { return v.hit === id ? Math.sin(v.ht * 55) * 12 * Math.max(0, 1 - v.ht / 0.4) : 0; };
    put('room', 0, 0); thing('picture', 400, 215, v); thing('clock', 960, 200, v); thing('cactus', 1510, 215, v); thing('vase', 235, 560, v); thing('lamp', 1690, 560, v);
    put(v.me || 'me', 725 + sk('me'), 545); if (save.hits.me) { put('print', 790 + sk('me'), 606, { s: 0.34, r: 0.4, f: 0 }); } if (save.hits.bite) { for (var i = 0; i < Math.min(5, save.hits.bite); i++) { put('bump', 725 + [-6, 38, -44, 14, -20][i] + sk('me'), 545 + [40, 66, 62, -44, 92][i], { f: 0 }); } }
    put(v.honey || (br > 0 ? 'honey' : 'honey_shut'), 1200 + sk('honey'), 545, { sy: 1 + br * 0.012 }); save.prints.forEach(function (p) { put('print', 1200 + p[0] + sk('honey'), 545 + p[1], { s: 0.62, r: p[2], f: 0 }); });
    put('blanket', 0, 0); if (save.hits.knee) { put('knee_hit', 710, 845); } put(save.hits.toes ? 'toes_hit' : 'toes', 1215 + sk('toes'), 865);
  }
  function eyes() { /* two tired eyes in the dark */ if (E.T % 3.6 < 0.16) { return; } g.fillStyle = W; [692, 762].forEach(function (x) { g.beginPath(); g.arc(x, 551, 7, 0, 7); g.fill(); }); }
  function zzz(a) { var i, t = E.T * 0.5; for (i = 0; i < 1; i++) { var k = (t + i) % 1; put('t_zz', 1330 + k * 60, 330 - k * 90, { s: 0.7 + k * 0.3, a: (1 - k) * (a || 1) }); } }
  function button(k, x, y) { if (E.still) { return; } var w = E.wordW(k) + 170; put('box', x - w / 2, y - 62, { sx: w / 398, sy: 1.22 }); put('ok', x - w / 2 + 28, y - 44); word(k, x - w / 2 + 136, y, 0); }
  function plate(k, x, y, s) { s = s || 1; var w = (E.wordW(k) + 80) * s; put('box', x - w / 2, y - 66 * s, { sx: w / 398, sy: 1.3 * s }); word(k, x, y, 0.5, s); }
  function bugAt(b) { var a = SP[b.from], c = SP[b.to], u = ease(b.u), n = { x: a.x + (c.x - a.x) * u, y: a.y + (c.y - a.y) * u - Math.sin(u * Math.PI) * 70 }; return n; }
  function go(s) { E.dim = 1; E.scene = s; s.t = 0; if (s.enter) { s.enter(); } }

  /* ================= scenes ================= */
  var cover = { enter: function () { E.music(0.3, tune); this.n = 1.5; this.p = []; }, step: function (dt) { this.t += dt; if (this.t > this.n) { this.n += 2.6; this.h = this.t; smack(); this.p.push([[-70, 20, -0.4], [80, 40, 0.5], [-10, -90, 0.1], [90, -60, 0.8], [-90, -60, -0.8]][this.p.length % 5]); if (this.p.length > 5) { this.p = []; } hurt('honey'); } },
    draw: function () { var t = this.t, me = this, q = this.h ? t - this.h : 9, x = 1465, y = 620; black();
      put(q < 0.5 ? 'honey_oof' : Math.sin(t * 2) > 0 ? 'honey' : 'honey_shut', x + (q < 0.4 ? Math.sin(q * 60) * 10 : 0), y, { s: 1.95 }); this.p.forEach(function (p, i) { put('print', x + p[0] * 1.95, y + p[1] * 1.95, { s: 1.15 * (i === me.p.length - 1 ? pop(q, 0.12) : 1), r: p[2], f: 0 }); });
      var a = (t * 0.42) % 1, mx = 980 + Math.sin(t * 1.3) * 120, my = 250 + Math.sin(t * 2.7) * 30; put('mos_fly', mx, my, { s: 1.15 });
      word('title1', 110, 260, 0, 0.8); word('title2', 110, 540, 0, 0.8); button('start', 330, 850); if (save.next > 0) { word('night', 580, 850, 0); E.num(save.next + 1 + '/6', 800, 850, 0.6); } if (save.best >= 0) { word('best', 120, 975, 0, 0.8); word('honeys', 270, 975, 0, 0.8); E.num(save.best, 290 + E.wordW('honeys', 0.8), 975, 0.45); } },
    key: function (k) { if (k === 'ok') { click(1); if (save.told) { go(card(save.next)); } else { fresh(); go(intro); } } else if (k === 'back') { E.ask('quitq', 'no', 'yes', null, function () { try { window.close(); } catch (e) { /* not allowed */ } }); } } };

  /* dark, quiet; bzzz; light; there it is; how */
  var intro = { enter: function () { E.music(0, null); this.c = 0; this.u = 0; this.f = 0; sn = 0.2; },
    step: function (dt) { this.t += dt; this.u += dt; if (this.c < 2) { snore(dt); } if (this.c === 1) { buzz(dt, 0.05); } if (this.c === 2 && !this.f) { this.f = 1; click(1); E.tone(220, 208, 0.9, 0.2, 'triangle', 0.4); E.tone(262, 247, 0.9, 0.2, 'triangle', 0.4); } if (this.u > [2.2, 2.4, 2.6, 99][this.c]) { this.next(); } },
    next: function () { this.c++; this.u = 0; if (this.c === 3) { E.music(0.3, tune); } if (this.c > 3) { this.end(); } },
    end: function () { save.told = 1; keep(); go(card(0)); },
    key: function (k) { if (k === 'ok') { if (this.c === 3) { this.end(); } else if (this.u > 0.2) { this.next(); } } else if (k === 'back') { go(cover); } },
    draw: function () { var u = this.u, c = this.c, v = { me: c === 2 ? 'me_wide' : 'me' }; black(); if (c === 3) { how(u); return; }
      g.save(); var z = c === 2 ? 1.75 : 1.15 + (c + u / 2.4) * 0.08, fx = c === 2 ? 1010 : 960, fy = c === 2 ? 480 : 540; g.translate(960, 540); g.scale(z, z); g.translate(-fx, -fy); E.dim = c === 2 ? 1 : 0.16; room(v); E.dim = 1; if (c < 2) { if (c === 1) { eyes(); var a = u * 1.4; word('bzz', 700 + Math.sin(a * 2) * 300, 330 + Math.cos(a * 3) * 60, 0.5, 0.8); } zzz(0.8); } else { put('mos', 1200, 545 - 20); } g.restore();
      if (c === 0) { E.num('3:00', 150, 170, 1); } } };
  function how(u) { /* 1 look where it sits  2 dark: go there, slap */
    var k = u % 4.4, on = k < 1.7, sl = k > 3.4, i; g.save(); g.translate(960, 440); g.scale(0.72, 0.72); g.translate(-960, -500); E.dim = on || sl ? 1 : 0.16; room({ me: on || sl ? 'me_wide' : 'me' });
    if (on) { put('mos', 400, 215); } E.dim = 1; if (sl) { put('hand', 400, 215); put('star', 300, 110, { s: pop(k - 3.4) }); }
    if (!on && !sl) { eyes(); var a = ease((k - 1.9) / 0.4), b = ease((k - 2.6) / 0.4); put('hand', 725 + (960 - 725) * a + (400 - 960) * b, 545 + (200 - 545) * a + 15 * b); } g.restore();
    if (on) { plate('look', 960, 950); } else { var up = k > 1.8 && k < 2.3, lf = k > 2.5 && k < 3; put('key', 560, 950, { s: up ? 1.25 : 1 }); put('key', 680, 950, { s: lf ? 1.25 : 1, r: -Math.PI / 2 }); put('ok', 850, 950 - 48, { s: sl ? 1.3 : 1.1 }); word('slap', 980, 950, 0); }
    button('start', 1600, 950); }

  function card(n) { return { enter: function () { E.music(0.3, tune); for (var i = 0; i < 2; i++) { E.tone(1250, 1250, 0.04, 0.2, 'square', i * 0.25); } }, step: function (dt) { this.t += dt; if (this.t > 2.4) { go(play(n)); } }, key: function (k) { if (k === 'ok' && this.t > 0.25) { go(play(n)); } else if (k === 'back') { go(cover); } },
    draw: function () { var t = this.t, a = E.T, x = 960; black(); E.num(TIMES[n], 960 - 345, 270, 2); word('n' + n, 960, 880, 0.5, 1.15); g.save(); g.translate(x, 640); var q = Math.sin(a * 3) * 14;
      if (n === 0) { put('mos', 0, 40, { s: 1.7 }); }
      if (n === 1) { for (var i = 3; i >= 0; i--) { put('mos_fly', 230 - i * 170, 20 + (i % 2) * 40, { s: 1.4, a: 1 - i * 0.28 }); } }
      if (n === 2) { E.dim = 0.35; put('mos', -330, 40, { s: 1.4 }); E.dim = 1; dots(-300, -30, 300, -30, Math.min(1, (t * 0.7) % 1.3)); word('bzz', 0, -150, 0.5); put('mos', 330, 40, { s: 1.4 }); }
      if (n === 3) { put('mos', -210, 40, { s: 1.6 }); put('mos', 210, 40, { s: 1.6, sx: -1 }); }
      if (n === 4) { put('mos', -260, 40, { s: 1.6 }); put('moth', 260, 50, { s: 1.6 }); if (t > 0.5) { g.save(); g.lineWidth = 12; g.strokeStyle = RED; g.lineCap = 'round'; var p = pop(t - 0.5); g.beginPath(); g.arc(260, -60, 190 * p, 0, 7); g.moveTo(260 - 134 * p, -60 + 134 * p); g.lineTo(260 + 134 * p, -60 - 134 * p); g.stroke(); g.restore(); } }
      if (n === 5) { put('mos', -420, 40, { s: 1.4 }); put('mos', -60, 40, { s: 1.4, sx: -1 }); put('moth', 330, 50 + q, { s: 1.4 }); }
      g.restore(); } }; }
  function dots(x0, y0, x1, y1, u) { var i; g.fillStyle = W; for (i = 0; i <= 12; i++) { var v = i / 12; if (v > u) { break; } g.globalAlpha = 0.35 + 0.65 * v; g.beginPath(); g.arc(x0 + (x1 - x0) * v, y0 + (y1 - y0) * v - Math.sin(v * Math.PI) * 60, 7, 0, 7); g.fill(); } g.globalAlpha = 1; }

  var lost = 0;
  function play(n) {
    var q = { n: n, light: 0, hit: null, ht: 9, trail: [], end: 0, hx: 725, hy: 545, sl: 9, dead: [] }, G = R.create({ night: n, lost: lost, emit: on }), s = G.s; q.s = s;
    function on(e, d) {
      if (e === 'light') { click(d.on); q.light = d.on ? 1 : 0; if (s.phase === 'look') { q.dead = []; q.hit = null; q.trail = []; } }
      if (e === 'hop') { E.tone(900, 1300, 0.12, 0.05, 'sawtooth'); }
      if (e === 'drift') { q.trail.push([d.from, d.to, 0]); for (var i = 0; i < 6; i++) { E.tone(620 + i * 25, 660 + i * 25, 0.07, 0.1, 'sawtooth', i * 0.05); } }
      if (e === 'move') { E.hiss(420, 0.08, 0.2); }
      if (e === 'slap') { smack(); q.sl = 0; save.slaps++; }
      if (e === 'got') { q.dead.push(d.spot); q.ht = 0; q.hit = SP[d.spot].id; [660, 880, 1320].forEach(function (f, i) { E.tone(f, f, 0.1, 0.14, 'triangle', 0.08 + i * 0.07); }); if (d.spot === 5) { print(); hurt('honey'); } }
      if (e === 'miss') { var id = SP[d.spot].id; q.ht = 0; if (d.why === 'bite') { save.hits.bite = (save.hits.bite || 0) + 1; q.hit = 'me'; E.tone(300, 900, 0.5, 0.15, 'sine'); } else if (d.why === 'moth') { q.hit = null; E.tone(500, 340, 0.5, 0.15, 'sine', 0.1); } else { save.hits[id] = 1; q.hit = id; hurt(id); if (id === 'honey') { print(); } } }
      if (e === 'won' || e === 'lost') { q.end = 0.001; keep(); }
    }
    function print() { var L = [[-70, 20, -0.4], [80, 40, 0.5], [-10, -90, 0.1], [90, -60, 0.8], [-90, -60, -0.8], [20, 90, 0.2]]; save.honey++; save.prints.push(L[(save.honey - 1) % 6]); if (save.prints.length > 6) { save.prints.shift(); } }
    q.enter = function () { E.music(0, null); q.light = 0; };
    q.step = function (dt) {
      this.t += dt; q.ht += dt; q.sl += dt; G.step(dt); if (!q.light) { snore(dt); } q.trail.forEach(function (a) { a[2] += dt; });
      if (s.phase === 'look') { buzz(dt, 0.035); } var h = SP[s.hand], k = 1 - Math.pow(0.000001, dt); q.hx += (h.x - q.hx) * k; q.hy += (h.y - q.hy) * k;
      if (q.end) { q.end += dt; if (q.end > 1.7) { if (s.over === 'won') { lost = 0; save.next = n + 1; if (n < 5) { keep(); go(good(n, s)); } else { go(finale); } } else { lost++; go(bad(n)); } } }
    };
    q.draw = function () {
      var lit = q.light, dark = s.phase === 'dark', L = s.last, show = s.phase === 'show' && L; black(); E.dim = lit ? 1 : 0.17;
      room({ me: lit ? 'me_wide' : 'me', honey: q.hit === 'honey' && q.ht < 0.9 ? 'honey_oof' : null, hit: q.hit, ht: q.ht }); E.dim = 1;
      if (!lit) { eyes(); zzz(0.5); }
      if (lit) { s.bugs.forEach(function (b, i) { if (!b.dead) { var p = bugAt(b); put(b.u < 1 ? 'mos_fly' : show && !L.ok ? (L.why === 'bite' ? 'mos_fat' : 'mos') : 'mos', p.x, p.y - (b.to < 3 ? 0 : 20), { sx: b.u < 1 && SP[b.to].x < SP[b.from].x ? -1 : 1 }); } }); if (s.moth) { put('moth', bugAt(s.moth).x, bugAt(s.moth).y); } }
      if (dark) { q.trail.forEach(function (a) { var A = SP[a[0]], B = SP[a[1]]; if (a[2] < 0.7) { dots(A.x, A.y, B.x, B.y, a[2] / 0.24); word('bzz', (A.x + B.x) / 2, (A.y + B.y) / 2 - 120, 0.5, 0.8); } }); }
      q.dead.forEach(function (i) { put('mos_x', SP[i].x, SP[i].y, { r: 0.1 }); if (dark) { g.globalAlpha = 1; } });
      if (dark || show) { var sc = q.sl < 0.1 ? 0.8 : dark ? 1 + Math.sin(E.T * 5) * 0.03 : 1.05, away = show ? ease((q.ht - 0.35) / 0.3) : 0, spike = L && show && !L.ok && L.why === 'air' && (SP[L.spot].id === 'cactus'); put(spike ? 'hand_ouch' : 'hand', q.hx + away * 60, q.hy + away * 260, { s: sc, a: 1 - away, r: away * 0.3 }); }
      if (q.sl < 0.3 && show) { for (var i = 0; i < 4; i++) { put('star', q.hx + [-130, 130, -110, 120][i], q.hy + [-110, -100, 90, 80][i], { s: 0.7 * pop(q.sl), r: i }); } }
      if (show && q.ht > 0.25) { var id = L.ok ? 'got' : L.why === 'bite' ? 'bite' : L.why === 'moth' ? 'why' : SAY[SP[L.spot].id], p = SP[L.spot]; g.save(); g.translate(p.x === 1215 ? 700 : 960, 960); var z = pop(q.ht - 0.25); g.scale(z, z); g.rotate(-0.04); plate(id, 0, 0); g.restore(); }
      hud();
    };
    function hud() { var i; for (i = 0; i < R.NIGHTS[n].need; i++) { put(i < s.got ? 'mos_x' : 'mos', 135 + i * 72, i < s.got ? 96 : 114, { s: 0.36, f: 0, a: i < s.got ? 1 : 0.7 }); } for (i = 0; i < R.LIVES; i++) { put('hand', 1800 - i * 72, 104, { s: 0.28, f: 0, a: i < s.lives ? 1 : 0.2 }); }
      if (s.phase === 'dark') { var u = Math.max(0, s.left / s.dark); g.fillStyle = 'rgba(241,238,230,.16)'; g.fillRect(660, 1012, 600, 12); g.fillStyle = u < 0.3 ? RED : W; g.fillRect(660, 1012, 600 * u, 12); } }
    q.key = function (k) { if (k === 'back') { q.pause(); } else { G.key(k); } };
    q.pause = function () { if (!s.over) { E.ask('pause', 'resume', 'quit', null, function () { keep(); go(cover); }); } };
    q.game = G; return q;
  }
  E.away = function () { if (E.scene && E.scene.pause && !E.dlg) { E.scene.pause(); } };

  /* a night survived: a moment of silence */
  function good(n, s) { return { enter: function () { E.music(0, null); sn = 1; this.f = 0; }, step: function (dt) { this.t += dt; snore(dt); if (this.t > 2.3) { buzz(dt, 0.06); } if (this.t > 3.5) { this.key('ok'); } }, key: function (k) { if (k === 'ok' && this.t > 0.6) { go(card(n + 1)); } else if (k === 'back') { go(cover); } },
    draw: function () { var t = this.t, b = t > 2.3; black(); E.dim = 0.2; room({ me: b ? 'me' : 'me_shut' }); E.dim = 1; if (b) { eyes(); word('bzz', 960 + Math.sin(t * 5) * 260, 420 + Math.cos(t * 7) * 50, 0.5); } else { zzz(0.8); plate('quiet', 960, 400); } button('next', 960, 950); } }; }

  function bad(n) { return { enter: function () { [196, 185, 175, 131].forEach(function (f, i) { E.tone(f, f * 0.97, i === 3 ? 0.9 : 0.26, 0.24, 'triangle', i * 0.28); }); this.n = 1.4; }, step: function (dt) { this.t += dt; if (this.t > this.n) { this.n += 1.3; E.tone(240, 460, 0.35, 0.13, 'sine'); } }, key: function (k) { if (k === 'ok' && this.t > 0.5) { click(1); go(play(n)); } else if (k === 'back') { go(cover); } },
    draw: function () { var t = this.t, br = 1 + Math.sin(t * 4.8) * 0.03; black(); g.save(); g.translate(960, 540); g.scale(2.1, 2.1); g.translate(-860, -500); room({ me: 'me', honey: null }); put('mos_fat', 735, 420, { s: 1.25, sx: br, sy: br }); g.restore(); g.save(); g.translate(1400, 170); var p = pop(t); g.scale(p, p); g.rotate(0.02); plate('lost', 0, 0, 1.1); g.restore(); button('retry', 960, 960); } }; }

  /* five o'clock: one of us slept */
  var finale = { enter: function () { this.h = save.honey; this.sl = save.slaps; this.nb = save.best < 0 || this.h < save.best; if (this.nb) { save.best = this.h; } this.old = { p: save.prints, h: save.hits }; var P = save.prints, H = save.hits; fresh(); keep(); this.p = P; this.hh = H; E.music(0, null); this.f = 0; },
    step: function (dt) { this.t += dt; var t = this.t; if (t < 2) { snore(dt); } if (t > 2 && this.f < 1) { this.f = 1; hurt('clock'); } if (t > 3 && this.f < 2) { this.f = 2; click(1); [523, 659, 784].forEach(function (f, i) { E.tone(f, f, 0.5, 0.14, 'triangle', 0.2 + i * 0.12); }); } if (t > 6.6) { buzz(dt, 0.045); } },
    key: function (k) { if (k === 'ok') { if (this.t < 5.2) { this.t = Math.max(this.t, 5.2); } else if (this.t > 5.7) { go(cover); } } else if (k === 'back') { go(cover); } },
    draw: function () { var t = this.t, lit = t > 3, P = save.prints, H = save.hits; save.prints = this.p; save.hits = this.hh; black(); g.save(); var z = 1 + 0.35 * ease((t - 3) / 0.6); g.translate(960, 540); g.scale(z, z); g.translate(-960 - 40 * (z - 1) / 0.35, -540); E.dim = lit ? 1 : 0.17; room({ me: 'me', honey: lit ? 'honey_up' : null, hit: t > 2 && t < 3 ? 'clock' : null, ht: (t - 2) % 0.3 }); E.dim = 1; if (!lit) { eyes(); } g.restore(); save.prints = P; save.hits = H;
      if (t < 3) { E.num('5:00', 150, 170, 1); } if (t > 3.8) { g.save(); g.translate(1330, 800); var p = pop(t - 3.8); g.scale(p, p); plate('slept', 0, 0, 1); g.restore(); }
      if (t > 5.2) { g.save(); g.translate(390, 800); p = pop(t - 5.2); g.scale(p, p); put('card', -290, -150, { sx: 0.64, sy: 0.5 }); var w = E.wordW('honeys', 0.9); word('slaps', -240, -70, 0, 0.9); E.num(this.sl, -220 + w, -70, 0.55); word('honeys', -240, 10, 0, 0.9); E.num(this.h, -220 + w, 10, 0.55); word('best', -240, 90, 0, 0.9); E.num(save.best, -220 + w, 90, 0.55); g.restore(); button('again', 960, 970); }
      if (t > 6.6) { var u = Math.min(1, (t - 6.6) / 1.6); put(u < 1 ? 'mos_fly' : 'mos', 1980 - u * 1370, 250 + Math.sin(u * 9) * 60 * (1 - u) + u * 160, { s: 1.4, sx: u < 1 ? -1 : 1 }); } } };

  window.__app = { go: function (n) { go({ cover: cover, intro: intro, finale: finale }[n] || (n[0] === 'b' ? bad(+n[1]) : n[0] === 'g' ? good(+n[1]) : n[0] === 'c' ? card(+n[1]) : play(+n[0]))); }, save: function () { return save; }, name: function () { return E.scene === cover ? 'cover' : E.scene === intro ? 'intro' + intro.c : E.scene === finale ? 'finale' : E.scene.game ? 'play' + E.scene.n : 'card'; } };
  E.load(function () { go(cover); });
})();
