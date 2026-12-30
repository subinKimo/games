/* game.js - THAT'S NOT RAIN: a pigeon with a mission. Rules are in rules.js, pictures in img/, this file is the show. */
(function () {
  'use strict';
  var g = E.g, put = E.put, word = E.word, R = RULES, INK = '#16202b', PAPER = '#f6f2e8', KEY = 'plop.1';
  var save = { next: 0, best: 0, seen: {} };
  try { var o = JSON.parse(localStorage.getItem(KEY)); if (o && o.seen) { save = o; } } catch (e) { /* no storage */ }
  function keep() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* no storage */ } }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function ease(u) { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); }
  function pop(t, d) { var k = Math.min(1, t / (d || 0.22)); return k <= 0 ? 0 : k < 1 ? 0.4 + 0.6 * k + 0.25 * Math.sin(k * Math.PI) : 1; }
  function line(p, w) { g.beginPath(); g.moveTo(p[0], p[1]); for (var i = 2; i < p.length; i += 2) { g.lineTo(p[i], p[i + 1]); } g.lineWidth = w || 7; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = INK; g.stroke(); }
  var BG = { statue: 'bg_square', car: 'bg_street', groom: 'bg_church', stroll: 'bg_park', cleaner: 'bg_square', speech: 'bg_hall' };

  /* ---- a small military band: snare, tuba, piccolo ---- */
  var LOW = [98, 0, 147, 0, 98, 0, 147, 0, 131, 0, 98, 0, 147, 0, 147, 0], TUNE = [392, 0, 392, 440, 494, 0, 392, 0, 523, 0, 494, 440, 392, 0, 0, 0, 392, 0, 392, 440, 494, 0, 587, 0, 523, 494, 440, 494, 392, 0, 0, 0];
  function march(s, at) { var i = s % 16, n = TUNE[s % 32]; if (LOW[i]) { E.tone(LOW[i], LOW[i] * 0.98, 0.2, 0.13, 'triangle', at); } E.hiss(2600, i % 4 === 2 ? 0.11 : 0.045, i % 4 === 2 ? 0.07 : 0.028, at, 0.7); if (n && Math.floor(s / 32) % 2) { E.tone(n * 2, n * 2, 0.13, 0.03, 'square', at); } }
  function drums(s, at) { E.hiss(1800, 0.06, s % 8 < 5 ? 0.06 : 0.02, at, 0.7); if (s % 8 === 0) { E.tone(82, 60, 0.25, 0.22, 'sine', at); } }
  function splat(big) { E.hiss(700, 0.22, 0.6, 0, 0.8); E.hiss(2400, 0.12, 0.3, 0.02); E.tone(320, 70, 0.2, 0.35, 'sine'); if (big) { E.tone(190, 45, 0.5, 0.4, 'sine', 0.03); } }
  function coo(at) { E.tone(300, 420, 0.13, 0.16, 'sine', at); E.tone(430, 330, 0.24, 0.16, 'sine', (at || 0) + 0.14); }

  /* ---- the Mayor and everything he owns ---- */
  function stains(list, x, s, f) { for (var i = 0; i < list.length; i++) { var m = list[i]; put('spl' + i % 3, x + m.dx * (f || 1), m.y, { s: (m.head ? 0.8 : 1) * (s || 1) }); } }
  function mayor(kind, x, y, mood, o) { o = o || {}; put(kind + '_' + mood, x, y, { s: o.s, sx: o.sx, sy: o.sy, r: o.r }); }
  function target(q, t) {
    var s = q.s, sh = s.shock > 0, x = s.tx, mood = sh ? 'shock' : q.laugh > 0 ? 'laugh' : 'smug', y = R.GROUND, bob = Math.abs(Math.sin(t * 7)) * 7, shake = sh ? Math.sin(t * 60) * 4 * Math.min(1, s.shock) : 0;
    if (s.id === 'statue' || s.id === 'cleaner') { put('statue', x, y, { f: 0 }); stains(s.marks, x); }
    if (s.id === 'cleaner') {
      var c = s.cstun > 0 ? 'clean_dizzy' : s.cwipe > 0 ? 'clean_wipe' : 'clean' + Math.floor(t * 5) % 2;
      put(c, s.cx, y, { sx: s.cwipe > 0 ? 1 : s.cdir, r: s.cstun > 0 ? Math.sin(t * 9) * 0.05 : 0 });
      if (s.cstun > 0) { put('spl1', s.cx - 4, y - 285, { s: 0.75 }); }
    }
    if (s.id === 'statue' || s.id === 'cleaner') { mayor('m', s.id === 'statue' ? 1430 : 1560, y, s.over === 'won' || sh ? 'shock' : q.laugh > 0 ? 'laugh' : 'smug', { sx: -1, s: 0.95 }); }
    if (s.id === 'car') {
      var d = -s.tdir, j = Math.sin(t * 22) * (sh ? 0 : 2);
      put(sh ? 'bust_shock' : 'bust', x + 20 * d + shake, y - 8 + j, { sx: d, s: 0.96 }); put('car', x, y + j, { sx: d }); stains(s.marks, x);
      if (!sh && !s.over && Math.floor(t * 9) % 3 === 0) { line([x + d * 290, y - 40, x + d * 330, y - 44], 5); line([x + d * 292, y - 20, x + d * 350, y - 20], 5); }
    }
    if (s.id === 'groom') { put(q.happy > 0 ? 'bride_laugh' : 'bride', x + 235, y + (q.happy > 0 ? -Math.abs(Math.sin(t * 13)) * 12 : 0)); mayor('g', x + shake, y, mood); stains(s.marks, x); }
    if (s.id === 'stroll') { mayor('m', x + shake, y - (sh ? 0 : bob), mood); stains(s.marks, x); if (s.umb) { put('umb_open', x + 4, y - 330 - (sh ? 0 : bob), { sy: s.peek ? 0.8 + 0.12 * Math.sin(t * 30) : 1, r: 0.03 }); } else { put('umb_shut', x + 150, y - 150 - bob, { r: 0.1 }); } }
    if (s.id === 'speech') {
      mayor('m', x + shake, y - (sh ? 0 : bob), mood === 'smug' ? 'mad' : mood); stains(s.marks, x);
      var gx = s.gx + 105; put('guard', gx, y, { r: s.gaway ? 0 : Math.sin(t * 9) * 0.012 }); put('umb_open', s.gx, y - 340, { s: 0.92, r: -0.04 });
      if (s.gaway) { word('zz', gx + 40, y - 440 - (t * 30) % 40, 0); }
    }
  }
  function squad(t, happy, wind) {
    var i, y0 = 350, sag = 26; g.beginPath(); g.moveTo(-10, y0 - 30); g.quadraticCurveTo(960, y0 + sag * 2, 1930, y0 - 30); g.lineWidth = 5; g.strokeStyle = 'rgba(22,32,43,.55)'; g.stroke();
    for (i = 0; i < 4; i++) { var x = [250, 345, 1590, 1690][i], u = x / 1920, y = (1 - u) * (1 - u) * (y0 - 30) + 2 * u * (1 - u) * (y0 + sag * 2) + u * u * (y0 - 30); put(happy > 0 ? 'squad_s' : 'squad', x, y + 2 - (happy > 0 ? Math.abs(Math.sin(t * 12 + i)) * 14 : 0), { sx: x < 960 ? 1 : -1, s: 0.9 }); }
  }
  function bird(x, y, dir, t, o) { var k = [0, 1, 2, 1][Math.floor(t * 10) % 4]; put('fly' + k, x, y + Math.sin(t * 10) * 5, { sx: dir, r: (o && o.r || 0) * dir, s: o && o.s }); scarf(x - 0 * dir, y, dir, t); }
  function scarf(x, y, dir, t) { var i, p = [x + dir * 46, y - 24]; for (i = 1; i < 7; i++) { p.push(x + dir * (46 - i * 20), y - 34 - i * 5 + Math.sin(t * 14 - i) * i * 2.2); } g.beginPath(); g.moveTo(p[0], p[1]); for (i = 2; i < p.length; i += 2) { g.lineTo(p[i], p[i + 1]); } g.lineCap = g.lineJoin = 'round'; g.lineWidth = 26; g.strokeStyle = INK; g.stroke(); g.lineWidth = 13; g.strokeStyle = PAPER; g.stroke(); }
  function sign(k, x, y, okk) { if (E.still) { return; } var w = E.wordW(k) + (okk ? 104 : 0) + 60; put('sign', x - w / 2, y - 66, { sx: w / 518 }); if (okk) { put('ok', x - w / 2 + 28, y - 46); } word(k, x - w / 2 + (okk ? 134 : 30), y, 0); }
  function plate(k, x, y, s) { s = s || 1; var w = (E.wordW(k) + 90) * s; put('sign', x - w / 2, y - 80 * s, { sx: w / 518, sy: 1.2 * s }); word(k, x, y - 2, 0.5, s); }
  function sky(t, w) { /* leaves show the wind: direction and strength */
    if (!w) { return; } for (var i = 0; i < 9; i++) { var v = w * (1.2 + (i % 3) * 0.3), x = ((i * 397 + t * v) % 2100 + 2100) % 2100 - 90, y = 300 + (i * 131) % 560 + Math.sin(t * 3 + i) * 24; put('leaf', x, y, { r: t * 3 * (w > 0 ? 1 : -1) + i }); }
    var L = 70 + Math.abs(w) * 0.42, d = w > 0 ? 1 : -1, cx = 960; word('wind', cx - 210, 1005, 0.5, 0.8); put('arrow', cx + 20, 1005, { sx: -d * L / 60, s: 0.8 });
  }

  /* ================= scenes ================= */
  function fade(t) { if (t < 0.16) { g.fillStyle = PAPER; g.globalAlpha = 1 - t / 0.16; g.fillRect(0, 0, 1920, 1080); g.globalAlpha = 1; } }
  function go(s) { E.scene = s; s.t = 0; if (s.enter) { s.enter(); } }

  var cover = { enter: function () { E.music(0.17, drums); }, step: function (dt) { this.t += dt; this.n = this.n || 0; if (this.t > this.n) { this.n = this.t + 3.4; if (this.t > 1) { coo(); } } },
    draw: function () {
      var t = this.t, b = Math.sin(t * 2.2) * 5; put('bg_square', 0, 0); g.fillStyle = 'rgba(246,242,232,.55)'; g.fillRect(0, 0, 1920, 1080);
      put('face_g', 1370, 610 + b, { s: 1.32, f: Math.floor(t * 2) });
      word('title1', 130, 235, 0); word('title2', 120, 520, 0);
      var k = t % 3.4; if (k > 0.5) { put('drop', 890, -60 + Math.min(1, (k - 0.5) / 0.7) * 430, { s: 1.5, a: k < 1.2 ? 1 : 0 }); } if (k > 1.2) { put('spl0', 890, 395, { s: 1.25 * pop(k - 1.2) }); }
      sign('start', 400, 850, true); if (save.next > 0) { word('mission', 700, 850, 0, 0.8); E.num(save.next + 1 + '/6', 950, 850, 0.8); }
      if (save.best) { word('best', 130, 960, 0, 0.7); E.num(save.best, 260, 960, 0.7); }
      fade(t);
    },
    key: function (k) { if (k === 'ok') { E.tone(400, 800, 0.12, 0.2); save.next || save.seen[0] ? go(brief(save.next)) : go(intro); } else if (k === 'back') { E.ask('quitq', 'no', 'yes', null, function () { try { window.close(); } catch (e) { /* not allowed */ } }); } } };

  /* intro: bread, SHOO, goggles, how */
  var intro = { enter: function () { E.music(0, null); this.c = 0; this.u = 0; this.f = {}; coo(0.3); },
    step: function (dt) { this.t += dt; this.u += dt; var u = this.u, L = [2.0, 2.3, 2.6, 60];
      if (this.c === 1 && u > 0.15 && !this.f.a) { this.f.a = 1; E.tone(200, 330, 0.18, 0.4, 'sawtooth'); E.tone(330, 140, 0.4, 0.4, 'sawtooth', 0.2); E.hiss(900, 0.4, 0.3, 0.1); }
      if (this.c === 2 && u > 1.1 && !this.f.b) { this.f.b = 1; E.tone(1400, 700, 0.06, 0.3, 'square'); E.hiss(3000, 0.06, 0.4); E.tone(98, 90, 0.7, 0.4, 'triangle', 0.1); }
      if (u > L[this.c]) { this.next(); } },
    next: function () { this.c++; this.u = 0; if (this.c === 3) { E.music(0.17, march); } if (this.c > 3) { go(brief(0)); } },
    key: function (k) { if (k === 'ok') { this.c === 3 ? go(brief(0)) : this.u > 0.2 && this.next(); } else if (k === 'back') { go(cover); } },
    draw: function () { var u = this.u, c = this.c, i;
      if (c === 0) { zoom(1.9, 700, 820); put('bg_square', 0, 0); put('statue', 1130, 930, { f: 0 }); put('bread', 690, 930); put('sit', 560, 930, { s: 1.05, r: Math.max(0, Math.sin(u * 7)) * 0.16, rx: 0, ry: 0 }); g.restore(); }
      if (c === 1) { zoom(1.5, 800, 760); put('bg_square', 0, 0); put('statue', 1230, 930, { f: 0 }); var q = Math.min(1, u / 0.18); mayor('m', 940 - 0 + (1 - q) * 500, 930, 'mad', { sx: -1, s: 1.1 }); put('bread', 690, 930); put('sit', 560 - ease(u / 0.8) * 90, 930 - Math.abs(Math.sin(Math.min(1, u / 0.8) * Math.PI)) * 120, { r: -0.25 * Math.min(1, u * 3) }); for (i = 0; i < 5; i++) { put('feather', 520 + i * 34 - u * 60 * (i % 3), 760 - 130 * Math.sin(Math.min(1, u) * 2) + i * 22 + u * 60, { r: u * 2 + i, s: 0.8, a: u > 0.2 ? 1 : 0 }); } if (u > 0.2) { var p = pop(u - 0.2); g.save(); g.translate(720, 500); g.scale(p, p); put('bubble', -230, -170, { sx: 1 }); word('shoo', 0, -76, 0.5); g.restore(); } g.restore(); }
      if (c === 2) { g.fillStyle = '#5c8fb8'; g.fillRect(0, 0, 1920, 1080); var on = u > 1.1, z = on ? 1.75 + 0.12 * Math.max(0, 1 - (u - 1.1) / 0.15) : 1.55 + u * 0.12, sh = on && u < 1.4 ? Math.sin(u * 90) * 10 : 0; put(on ? 'face_g' : 'face', 960 + sh, 600, { s: z }); if (!on && u > 0.3) { /* his bread is gone; a thought */ put('bubble', 1230, 90, { s: 1.1 }); put('bread', 1470, 270, { s: 1.4 }); line([1390, 150, 1550, 290], 14); } }
      if (c === 3) { how(u); }
      fade(u); } };
  function zoom(z, x, y) { g.save(); g.translate(960, 540); g.scale(z, z); g.translate(-Math.min(1920 - 960 / z, Math.max(960 / z, x)), -Math.min(1080 - 540 / z, Math.max(540 / z, y))); }
  function how(u) { /* one picture: press here, it lands there */
    var k = u % 2.6, x0 = 380, t = Math.min(1, Math.max(0, (k - 0.7) / 0.9)), i;
    put('bg_square', 0, 0); put('statue', 1130, 930, { f: 0 }); var bx = 180 + k * 420; bird(bx, 250, 1, E.T);
    var ax = 180 + 0.7 * 420, tx = 1105, ty = 470; g.fillStyle = INK; for (i = 1; i < 14; i++) { var v = i / 14; g.beginPath(); g.arc(ax + (tx - ax) * v, 300 + (ty - 300) * v * v, 6, 0, 7); g.fill(); }
    if (k > 0.7 && t < 1) { put('drop', ax + (tx - ax) * t, 300 + (ty - 300) * t * t, { s: 1.25 }); } if (t >= 1) { put('spl0', tx + 14, ty, { s: pop(k - 1.6) }); }
    put('ok', ax - 140, 330, { s: k > 0.62 && k < 0.95 ? 1.35 : 1.6 }); plate('drop', ax - 60, 600);
    sign('start', 1560, 960, true);
  }

  /* mission card, then the mission */
  function brief(m) { return { m: m, enter: function () { E.music(0.17, march); }, step: function (dt) { this.t += dt; if (this.t > 2.3) { go(play(m)); } }, key: function (k) { if (k === 'ok' && this.t > 0.25) { go(play(m)); } else if (k === 'back') { go(cover); } },
    draw: function () { var t = this.t, id = R.MS[m].id; put(BG[id], 0, 0); g.fillStyle = 'rgba(31,91,143,.72)'; g.fillRect(0, 0, 1920, 1080); g.save(); g.translate(960, 540); var p = pop(t); g.scale(p, p); g.rotate(-0.02); put('card', -640, -380, { sx: 1.28, sy: 1.28 });
      word('mission', -560, -270, 0, 1.1); E.num(m + 1 + '/6', -560 + E.wordW('mission', 1.1) + 20, -270, 1.1); word(id, -560, -160, 0, id === 'cleaner' ? 0.82 : 1);
      g.save(); g.beginPath(); g.rect(-560, -80, 1130, 390); g.clip(); g.translate(0, 315); photo(id); g.restore(); if (t > 0.6) { var q = pop(t - 0.6); g.translate(FOC[id][0], FOC[id][1] + 22); g.scale(2 - q, 2 - q); g.lineWidth = 9; g.strokeStyle = '#1f5b8f'; g.beginPath(); g.arc(0, 0, 76, 0, 7); g.stroke(); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { g.beginPath(); g.moveTo(d[0] * 50, d[1] * 50); g.lineTo(d[0] * 104, d[1] * 104); g.stroke(); }); } g.restore(); fade(t); } }; }
  var FOC = { statue: [0, -10], car: [15, 70], groom: [-90, 60], stroll: [0, 90], cleaner: [-60, -10], speech: [-120, 60] };
  function photo(id) { if (id === 'statue') { put('statue', 0, 0, { s: 0.7, f: 0 }); } if (id === 'car') { put('bust', 15, 0, { s: 0.9, sx: -1 }); put('car', 0, 0, { sx: -1 }); } if (id === 'groom') { put('g_smug', -90, 0, { s: 0.9 }); put('bride', 150, 0, { s: 0.95 }); } if (id === 'stroll') { put('m_smug', 0, 50, { s: 0.86 }); put('umb_open', 0, -225, { s: 0.9 }); } if (id === 'cleaner') { put('statue', -60, 0, { s: 0.7, f: 0 }); put('clean0', 230, 0, { s: 0.9 }); } if (id === 'speech') { put('m_mad', -120, 0, { s: 0.88 }); put('guard', 170, 10, { s: 0.88 }); put('umb_open', 60, -290, { s: 0.8 }); } }

  var lost = 0, total = { used: 0, heads: 0 };
  function play(m) {
    var q = { m: m, laugh: 0, happy: 0, bits: [], say: null, freeze: 0, end: 0 }, G = R.create({ mission: m, lost: lost, emit: on }), s = G.s; q.s = s;
    function on(e, d) {
      if (e === 'drop') { E.tone(900, 260, 0.75, 0.09, 'sine'); coo(); }
      if (e === 'hit') { splat(1); q.freeze = 0.09; q.shake = 0.3; q.happy = 1.4; burst(d.x, d.y); if (d.head) { q.say = ['bull', 0]; E.tone(880, 880, 0.09, 0.16, 'square', 0.1); E.tone(1320, 1320, 0.2, 0.16, 'square', 0.2); } E.tone(520, 300, 0.4, 0.13, 'sawtooth', 0.12); }
      if (e === 'splat' || e === 'block') { splat(0); burst(d.x, d.y, 1); q.laugh = 1.5; q.flat = q.flat || []; if (e === 'splat') { q.flat.push([d.x, d.y + 22, q.flat.length % 2]); } if (e === 'block') { E.tone(500, 900, 0.1, 0.15); } [0, 0.13, 0.26].forEach(function (a) { E.tone(230 - a * 200, 170, 0.1, 0.13, 'sawtooth', 0.25 + a); }); }
      if (e === 'stun') { splat(0); burst(d.x, d.y); q.happy = 1; E.tone(1200, 500, 0.4, 0.12, 'sine', 0.1); }
      if (e === 'wipe') { E.hiss(1500, 0.2, 0.2); E.tone(900, 1300, 0.12, 0.12, 'sine'); }
      if (e === 'open') { E.hiss(500, 0.15, 0.3); } if (e === 'shut') { E.hiss(900, 0.1, 0.15); }
      if (e === 'turn' && d.wind) { E.hiss(400, 0.9, 0.16, 0, 0.6); }
      if (e === 'won' || e === 'lost') { q.end = 0.001; E.music(0, null); }
    }
    function burst(x, y, small) { for (var i = 0; i < (small ? 5 : 10); i++) { q.bits.push({ x: x, y: y, vx: rnd(-330, 330), vy: rnd(-520, -120), r: rnd(4, small ? 8 : 13) }); } }
    q.enter = function () { E.music(0.17, march); };
    q.step = function (dt) {
      this.t += dt; if (q.freeze > 0) { q.freeze -= dt; return; } if (q.end && s.over === 'won') { dt *= q.end < 0.5 ? 0.35 : 1; }
      if (q.shake > 0) { q.shake -= dt; } q.laugh -= dt; q.happy -= dt; if (q.say) { q.say[1] += dt; if (q.say[1] > 1) { q.say = null; } }
      G.step(dt); q.bits.forEach(function (b) { b.vy += 1500 * dt; b.x += b.vx * dt; b.y += b.vy * dt; }); q.bits = q.bits.filter(function (b) { return b.y < 1100; });
      if (q.end) { q.end += dt; if (q.end > 1.5) { if (s.over === 'won') { lost = 0; total.used += s.used; total.heads += s.heads; save.seen[m] = 1; if (m + 1 < 6) { save.next = m + 1; keep(); go(good(m, s)); } else { go(finale); } } else { lost++; go(bad(m)); } } }
    };
    q.draw = function () {
      var t = E.T, i; g.save(); if (q.shake > 0) { g.translate(Math.sin(t * 95) * 9 * q.shake / 0.3, Math.cos(t * 80) * 7 * q.shake / 0.3); }
      put(BG[s.id], 0, 0); squad(t, q.happy, s.wind); sky(t, s.wind); target(q, t); (q.flat || []).forEach(function (f) { put('flat' + f[2], f[0], f[1] - 8); });
      if (!save.seen[m] && m === 0 && !s.drops.length && !s.over) { var p = G.path(s.bx, s.dir, s.wind); g.fillStyle = INK; for (i = 3; i < p.length; i += 4) { g.beginPath(); g.arc(p[i][0], p[i][1], 5, 0, 7); g.fill(); } }
      s.drops.forEach(function (d) { put('drop', d.x, d.y, { s: 1.2, r: -Math.atan2(d.vx, d.vy) }); });
      q.bits.forEach(function (b) { g.beginPath(); g.arc(b.x, b.y, b.r, 0, 7); g.fillStyle = '#fffefa'; g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke(); });
      bird(s.bx, R.FLY_Y, s.dir, t); hud(); if (q.laugh > 0 && !s.over && s.shock <= 0) { var hx = Math.min(1500, Math.max(300, (s.id === 'statue' ? 1430 : s.id === 'cleaner' ? 1560 : s.tx) + 60)); word('ha', hx, 505 - (s.id === 'stroll' || s.id === 'speech' ? 60 : 0) + Math.sin(t * 20) * 5, 0.5, 0.8); }
      if (q.say) { g.save(); g.translate(s.tx > 960 ? 400 : 1520, 1000); var z = pop(q.say[1]); g.scale(z, z); g.rotate(-0.03); plate('bull', 0, 0, 0.85); g.restore(); }
      g.restore(); fade(this.t);
    };
    function hud() { var i, y = 112; for (i = 0; i < s.ammo + s.used; i++) { put('drop', 130 + i * 46, y, { s: 0.95, a: i < s.ammo ? 1 : 0.22, f: 0 }); } var n = R.MS[m].need; for (i = 0; i < n; i++) { var x = 1770 - (n - 1 - i) * 92; g.lineWidth = 7; g.strokeStyle = INK; g.fillStyle = PAPER; g.beginPath(); g.arc(x, y, 34, 0, 7); g.fill(); g.stroke(); if (i < n - s.need) { put('spl' + i % 3, x, y + 2, { s: 0.55, f: 0 }); } else { line([x - 14, y, x + 14, y], 5); line([x, y - 14, x, y + 14], 5); } } }
    q.key = function (k) { if (k === 'ok') { G.drop(); } else if (k === 'back') { q.pause(); } };
    q.pause = function () { if (!s.over) { E.ask('pause', 'resume', 'quit', null, function () { go(cover); }); } };
    q.game = G; return q;
  }
  E.away = function () { if (E.scene && E.scene.pause && !E.dlg) { E.scene.pause(); } };

  function good(m, s) { return { enter: function () { [523, 659, 784, 1047].forEach(function (f, i) { E.tone(f, f, 0.2, 0.16, 'square', i * 0.11); }); }, step: function (dt) { this.t += dt; if (this.t > 3.2) { this.key('ok'); } }, key: function (k) { if (k === 'ok' && this.t > 0.6) { go(brief(m + 1)); } else if (k === 'back') { go(cover); } },
    draw: function () { var t = this.t; g.fillStyle = '#5c8fb8'; g.fillRect(0, 0, 1920, 1080); put('face_g', 470, 640, { s: 1.25, r: t > 0.5 && t < 0.9 ? 0.05 : 0 }); g.save(); g.translate(1290, 430); var p = pop(t); g.scale(p, p); g.rotate(0.02); put('card', -510, -260, { sy: 0.86, sx: 1.02 }); word('won', 0, -160, 0.5, 0.86); word('drops', -420, 0, 0); E.num(s.used, -420 + E.wordW('drops') + 30, 0); for (var i = 0; i < 3; i++) { if (t > 0.5 + i * 0.18) { medal(-150 + i * 150, 142, i < stars(m, s), pop(t - 0.5 - i * 0.18)); } } g.restore(); sign('next', 1290, 910, true); fade(t); } }; }
  function stars(m, s) { var x = s.used - R.MS[m].need; return x <= 0 ? 3 : x <= 1 ? 2 : 1; }
  function medal(x, y, on, z) { g.save(); g.translate(x, y); g.scale(z, z); line([-22, -78, 0, -36, 22, -78], 14); g.beginPath(); g.arc(0, 0, 44, 0, 7); g.fillStyle = on ? '#1f5b8f' : PAPER; g.fill(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke(); if (on) { put('spl0', 0, 2, { s: 0.62, f: 0 }); } g.restore(); }

  /* he got away: the Mayor eats the bread, the pilot watches */
  function bad(m) { return { enter: function () { [392, 370, 349, 262].forEach(function (f, i) { E.tone(f, f * 0.97, i === 3 ? 0.8 : 0.24, 0.2, 'triangle', i * 0.26); }); this.n = 0; }, step: function (dt) { this.t += dt; if (this.t > 1.2 + this.n * 0.45 && this.n < 8) { this.n++; E.hiss(1400, 0.07, 0.22); } }, key: function (k) { if (k === 'ok' && this.t > 0.5) { E.tone(500, 800, 0.1, 0.2); go(play(m)); } else if (k === 'back') { go(cover); } },
    draw: function () { var t = this.t, ch = Math.abs(Math.sin(t * 7)); zoom(1.55, 900, 760); put(BG[R.MS[m].id], 0, 0); mayor('m', 1130, 930, 'laugh', { s: 1.1, sy: 1 + ch * 0.02 }); put('bread', 1110, 700 + ch * 8, { s: Math.max(0.35, 0.85 - this.n * 0.07) }); for (var i = 0; i < 5; i++) { var k = (t * 1.6 + i * 0.2) % 1; g.fillStyle = INK; g.fillRect(1090 + i * 22 + k * 12, 700 + k * 220, 7, 7); } put('sit', 640, 930, { s: 1.15 }); var d = t % 1.5; if (d < 1) { put('drop', 742, 790 + d * d * 130, { s: 0.42 }); } g.restore(); g.save(); g.translate(560, 260); var p = pop(t); g.scale(p, p); g.rotate(-0.02); plate('lost', 0, 0); g.restore(); sign('retry', 960, 960, true); fade(t); } }; }

  /* the end: a hero gets a statue; statues get what statues get */
  var finale = { enter: function () { var u = total.used; if (u && (!save.best || u < save.best)) { save.best = u; this.nb = true; } else { this.nb = false; } this.u = u; total = { used: 0, heads: 0 }; save.next = 0; keep(); this.f = 0; E.music(0.17, march); this.z = 0; },
    step: function (dt) { this.t += dt; if (this.t > 5.05 && !this.f) { this.f = 1; E.music(0, null); splat(1); E.tone(1500, 1900, 0.1, 0.12, 'sine', 0.5); } },
    key: function (k) { if (k === 'ok' && this.t > 0.6) { if (this.t < 5.05) { this.t = 5.05; } else if (this.t > 5.7) { go(cover); } } else if (k === 'back') { go(cover); } },
    draw: function () { var t = this.t, i, hit = t > 5.05, open = ease((t - 1.2) / 0.7);
      put('bg_square', 0, 0); squad(t, hit ? 0 : 1, 0); mayor('m', 1400, 930, hit ? 'laugh' : 'mad', { sx: -1 }); [[-30, 520, 1], [40, 690, 0], [-60, 730, 0], [70, 600, 1]].forEach(function (a, i) { put('spl' + i % 3, 1400 + a[0], a[1] + 40, { s: 0.8 }); }); put('clean0', 1700, 930);
      /* plinth of the old statue, new hero on it */ g.save(); g.beginPath(); g.rect(700, 775, 520, 170); g.clip(); put('statue', 960, 930, { f: 0 }); g.restore(); g.fillStyle = '#c3d3dc'; g.fillRect(905, 806, 110, 72);
      put('face_g', 960, 500, { s: 0.66, f: 0 }); if (hit) { put('spl0', 960, 335, { s: 1.35 * pop(t - 5.05) }); }
      if (open < 1) { g.save(); g.translate(960, 780 - open * 700); g.fillStyle = PAPER; g.beginPath(); g.moveTo(-250, 0); g.lineTo(-190, -480); g.quadraticCurveTo(0, -560, 190, -480); g.lineTo(250, 0); g.closePath(); g.fill(); line([-250, 0, -190, -480, -60, -528, 60, -528, 190, -480, 250, 0, -250, 0]); line([-110, -20, -80, -420]); line([90, -30, 70, -400]); g.restore(); }
      var cx = -100 + (t - 3.2) * 560; if (t > 3.2) { put('chick', cx, 170 + Math.sin(t * 12) * 9, { s: 1.15, r: -0.05 }); } var a = (t - 4.35) / 0.7; if (a > 0 && a < 1) { put('drop', 560 + a * 400, 190 + a * a * 150, { s: 1 }); }
      if (t > 1.9 && !hit) { plate('newhero', 960, 1000, 0.9); }
      if (t > 5.9) { g.save(); g.translate(430, 640); var p = pop(t - 5.9); g.scale(p, p); put('card', -330, -230, { s: 0.66 }); word('drops', -260, -130, 0); E.num(this.u, -260 + E.wordW('drops') + 26, -130); word('best', -260, -20, 0); E.num(save.best, -260 + E.wordW('best') + 26, -20); if (this.nb) { medal(200, -10, true, 1); } g.restore(); sign('again', 960, 985, true); }
      fade(t); } };

  window.__app = { save: function () { return save; }, go: function (n) { go({ cover: cover, intro: intro, finale: finale }[n] || (n[0] === 'b' ? bad(+n[1]) : n[0] === 'c' ? brief(+n[1]) : play(+n[0]))); }, name: function () { return E.scene === cover ? 'cover' : E.scene === intro ? 'intro' + intro.c : E.scene === finale ? 'finale' : E.scene.game ? 'play' + E.scene.m : 'card'; } };
  E.load(function () { go(cover); });
})();
