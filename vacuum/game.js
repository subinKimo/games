/* DUST YOURSELF - flow, input and drawing each frame (blits of baked art plus a few live shapes) */
(function () {
  'use strict';
  var INK = ART.INK, PAPER = ART.PAPER, ACC = ART.ACC, LW = ART.LW;
  var T = RULES.T, ROOMS = RULES.ROOMS;
  var FONT = '"Arial Black","Arial Bold",Arial,Helvetica,sans-serif';
  var TWO_PI = Math.PI * 2;

  var cv, ctx, K = 1;
  var keys = { left: false, right: false, up: false, down: false };
  var st = 'cover', stT = 0, last = 0, clock = 0;
  var run = null, G = null, roomIdx = 0;
  var paused = false, pauseSel = 0, exitAsk = false, exitSel = 1;
  var tipIdx = 0, tipNext = 0;
  var fx = { shake: 0, parts: [], banner: 0, winT: 0, note: 0, noteI: 0, msg: '', msgT: 0, msgAcc: false, endSnd: 0, failSnd: 0 };
  var btns = [];
  var store = { best: 0, bestDust: 0, tips: 0 };
  var ptr = { down: false, x: 0, y: 0 };

  /* ---------------------------------------------------------------- utils */
  function lerp(a, b, u) { return a + (b - a) * u; }
  function clamp01(u) { return u < 0 ? 0 : (u > 1 ? 1 : u); }
  function ease(u) { u = clamp01(u); return u * u * (3 - 2 * u); }
  function fmt(t) {
    t = Math.max(0, Math.floor(t));
    var m = Math.floor(t / 60), s = t % 60;
    return m + ':' + (s < 10 ? '0' : '') + s;
  }
  function load() {
    try {
      var j = JSON.parse(window.localStorage.getItem('dustyourself') || '{}');
      if (j && typeof j === 'object') {
        store.best = +j.best || 0; store.bestDust = +j.bestDust || 0; store.tips = +j.tips || 0;
      }
    } catch (e) {}
  }
  function save() {
    try { window.localStorage.setItem('dustyourself', JSON.stringify(store)); } catch (e) {}
  }
  function clearKeys() { keys.left = keys.right = keys.up = keys.down = false; ptr.down = false; }
  /* remote keys, or (nice to have) hold a finger / mouse where the robot should go */
  function input() {
    if (!ptr.down || !G) return keys;
    var dx = ptr.x - G.s.x, dy = ptr.y - G.s.y;
    return {
      left: keys.left || dx < -40, right: keys.right || dx > 40,
      up: keys.up || dy < -40, down: keys.down || dy > 40
    };
  }
  function ptrAt(e, down) {
    var r = cv.getBoundingClientRect(), p = (e.touches && e.touches.length) ? e.touches[0] : e;
    if (!r.width || !r.height) return;
    if (typeof p.clientX === 'number') {
      ptr.x = (p.clientX - r.left) / r.width * 1920;
      ptr.y = (p.clientY - r.top) / r.height * 1080;
    }
    if (down) ptr.down = true;
  }

  function txt(s, x, y, size, col, align, maxW) {
    ctx.font = '900 ' + size + 'px ' + FONT;
    if (maxW) {
      var w = ctx.measureText(s).width;
      if (w > maxW) { size = Math.floor(size * maxW / w); ctx.font = '900 ' + size + 'px ' + FONT; }
    }
    ctx.fillStyle = col || INK;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(s, x, y);
  }
  function inkStroke(w) { ctx.strokeStyle = INK; ctx.lineWidth = w || LW; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; }
  function button(label, x, y, w, h, sel, fn) {
    ctx.fillStyle = INK; ART.rr(ctx, x + 6, y + 8, w, h, 16); ctx.fill();
    ART.rr(ctx, x, y, w, h, 16);
    ctx.fillStyle = sel ? ACC : PAPER; ctx.fill();
    inkStroke(); ctx.stroke();
    txt(label, x + w / 2, y + h / 2 + h * 0.2, Math.floor(h * 0.54), sel ? PAPER : INK, 'center', w - 40);
    btns.push({ x: x, y: y, w: w, h: h, fn: fn });
  }
  function plate(label, acc) {
    /* sits in the top strip, over the wall line, clear of the furniture */
    ctx.fillStyle = INK; ART.rr(ctx, 796, 66, 560, 78, 16); ctx.fill();
    ctx.fillStyle = acc ? ACC : INK;
    ART.rr(ctx, 790, 58, 560, 78, 16); ctx.fill();
    txt(label, 1070, 115, 46, PAPER, 'center', 520);
  }

  /* ---------------------------------------------------------------- flow */
  function newRun() {
    var i, tot = 0;
    for (i = 0; i < ROOMS.length; i++) tot += ROOMS[i].dust.length;
    run = { room: 0, time: 0, dust: 0, total: tot, lost: [0, 0, 0, 0, 0, 0], isBest: false };
  }
  function goSt(name) { st = name; stT = 0; }
  function startRoom(i) {
    roomIdx = i; run.room = i;
    G = RULES.create({ room: i, lost: run.lost[i], rand: Math.random, emit: onEv });
    fx.parts = []; fx.banner = 1.8; fx.winT = 0; fx.shake = 0; fx.msgT = 0; fx.failSnd = 0;
    paused = false;
    goSt('room');
  }
  function enterRoom(i) {
    var tp = ROOMS[i].tip;
    if (tp >= 0 && !(store.tips & (1 << tp))) {
      store.tips |= (1 << tp); save();
      tipIdx = tp; tipNext = i; goSt('how');
    } else startRoom(i);
  }
  function roomDone() {
    run.time += G.s.t; run.dust += G.s.dustN;
    if (roomIdx < ROOMS.length - 1) enterRoom(roomIdx + 1);
    else { fx.endSnd = 0; goSt('ending'); }
  }
  function retry() {
    run.time += G.s.t; run.lost[roomIdx]++;
    startRoom(roomIdx);
  }
  function finish() {
    run.isBest = false;
    if (!store.best || run.time < store.best) { store.best = run.time; run.isBest = true; }
    if (run.dust > store.bestDust) store.bestDust = run.dust;
    save();
    goSt('result');
  }
  function say(m, acc) { fx.msg = m; fx.msgT = 1.5; fx.msgAcc = !!acc; }

  function onEv(name, val) {
    var s = G ? G.s : null, i;
    switch (name) {
      case 'bump':
        if (val > 90) { SND.play('bump', val); fx.shake = Math.min(0.16, val / 2200); }
        break;
      case 'dust':
        SND.play('dust');
        if (s) for (i = 0; i < 5; i++) fx.parts.push({ x: s.x, y: s.y, vx: (Math.random() - 0.5) * 260, vy: (Math.random() - 0.5) * 260, t: 0, life: 0.35, r: 5 });
        break;
      case 'caught': SND.play('caught'); say('BUSTED.', false); break;
      case 'warn': SND.play('warn'); break;
      case 'sleep': SND.play('sleep'); break;
      case 'thud': SND.play('thud'); fx.shake = 0.12; if (!s || !s.auto) say('TOO SLOW. BACK UP.', false); break;
      default: SND.play(name);
    }
  }

  function update(dt) {
    var i, p, s;
    stT += dt; clock += dt;
    if (fx.shake > 0) fx.shake -= dt;
    if (fx.banner > 0) fx.banner -= dt;
    if (fx.msgT > 0) fx.msgT -= dt;
    for (i = fx.parts.length - 1; i >= 0; i--) {
      p = fx.parts[i]; p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.t >= p.life) fx.parts.splice(i, 1);
    }
    if (st === 'intro') {
      if (stT > 7.4) enterRoom(0);
    } else if (st === 'room') {
      s = G.s;
      if (s.phase === 'won') {
        fx.winT += dt;
        SND.motor(0.6, false);
        if (fx.winT > 1.0) { SND.motor(0); roomDone(); }
      } else {
        G.step(dt, input());
        if (s.phase === 'asleep') { SND.motor(0); goSt('fail'); return; }
        if (s.phase === 'play') {
          SND.motor(Math.sqrt(s.vx * s.vx + s.vy * s.vy) / 386, s.auto);
          if (s.auto) {
            fx.note -= dt;
            if (fx.note <= 0) {
              fx.note = 0.17;
              SND.tone([523, 659, 784, 659, 880, 784, 659, 587][fx.noteI % 8], 0.12, 'square', 0.07);
              fx.noteI++;
            }
          }
        } else SND.motor(0);
      }
    } else if (st === 'fail') {
      if (fx.failSnd === 0 && stT > 1.7) { fx.failSnd = 1; SND.play('pinch'); }
      if (fx.failSnd === 1 && stT > 3.7) { fx.failSnd = 2; SND.play('drop'); }
      if (stT > 4.6) retry();
    } else if (st === 'ending') {
      if (fx.endSnd === 0 && stT > 5.4) { fx.endSnd = 1; SND.play('fwip'); }
      if (fx.endSnd === 1 && stT > 10) { fx.endSnd = 2; SND.play('end'); }
      SND.motor(stT > 6 ? 0.9 : (stT < 1.6 ? 0.5 : 0), stT > 6);
      if (stT > 13) { SND.motor(0); finish(); }
    }
  }

  /* ---------------------------------------------------------------- input */
  function doPause() {
    paused = true; pauseSel = 0; clearKeys(); SND.motor(0);
  }
  function nav() {
    if (exitAsk) { exitSel = 1 - exitSel; SND.play('tick'); }
    else if (paused) { pauseSel = 1 - pauseSel; SND.play('tick'); }
  }
  function quitApp() {
    try { window.close(); } catch (e) {}
    exitAsk = false;
  }
  function ok() {
    if (exitAsk) {
      if (exitSel === 0) quitApp(); else { exitAsk = false; SND.play('back'); }
      return;
    }
    if (paused) {
      paused = false; clearKeys();
      if (pauseSel === 1) { SND.motor(0); goSt('cover'); SND.play('back'); } else SND.play('ok');
      return;
    }
    switch (st) {
      case 'cover': SND.play('ok'); newRun(); goSt('intro'); break;
      case 'intro': SND.play('ok'); enterRoom(0); break;
      case 'how': SND.play('ok'); startRoom(tipNext); break;
      case 'fail': if (stT > 1.2) retry(); break;
      case 'ending': if (stT > 1) { SND.motor(0); finish(); } break;
      case 'result': SND.play('ok'); newRun(); enterRoom(0); break;
    }
  }
  function back() {
    if (exitAsk) { exitAsk = false; SND.play('back'); return; }
    if (paused) { paused = false; clearKeys(); SND.play('ok'); return; }
    SND.play('back');
    if (st === 'cover') { exitAsk = true; exitSel = 1; }
    else if (st === 'room' || st === 'fail') doPause();
    else { SND.motor(0); goSt('cover'); }
  }
  function onKey(e, down) {
    var c = e.keyCode;
    if (down) SND.init();
    if (c >= 37 && c <= 40) {
      e.preventDefault();
      var nm = ['left', 'up', 'right', 'down'][c - 37];
      if (down && !keys[nm]) nav();
      keys[nm] = down;
      return;
    }
    if (!down) return;
    if (c === 13 || c === 32) { e.preventDefault(); if (!e.repeat) ok(); }
    else if (c === 461 || c === 27 || c === 8) { e.preventDefault(); if (!e.repeat) back(); }
  }

  /* ---------------------------------------------------------------- drawing: pieces */
  function drawRobot(x, y, sc, heading, mode, lift, rot) {
    var L = lift || 0, z = sc * (1 + 0.12 * L);
    var sp = ART.robot(sc > 1.3 ? sc : 1);
    ctx.fillStyle = INK;
    ART.circ(ctx, x + (5 + L * 16) * sc, y + (7 + L * 24) * sc, 53 * sc); ctx.fill();
    ctx.save();
    ctx.translate(x, y);
    if (rot) ctx.rotate(rot);
    ctx.drawImage(sp, -75 * z, -75 * z, 150 * z, 150 * z);
    ctx.strokeStyle = INK; ctx.lineWidth = 11 * z; ctx.lineCap = 'butt';
    ctx.beginPath(); ctx.arc(0, 0, 49.5 * z, heading - 0.75, heading + 0.75); ctx.stroke();
    ART.face(ctx, 0, 3 * z, z, mode);
    ctx.restore();
  }
  /* the runaway bundle on a stick. Draw it BEFORE the robot so the stick comes out from behind */
  function drawBindle(x, y, sc) {
    inkStroke(LW * (sc > 1.3 ? sc * 0.6 : 1));
    ART.line(ctx, x, y, x + 62 * sc, y - 84 * sc);
    ART.circ(ctx, x + 62 * sc, y - 84 * sc, 26 * sc);
    ctx.fillStyle = PAPER; ctx.fill(); ctx.fillStyle = ART.pat(0.5); ctx.fill(); ctx.stroke();
  }
  function hint(s) {
    ctx.font = '900 36px ' + FONT;
    var w = ctx.measureText(s).width + 48;
    ART.rr(ctx, 1810 - w, 956, w, 60, 12); ctx.fillStyle = PAPER; ctx.fill(); inkStroke(); ctx.stroke();
    txt(s, 1810 - w / 2, 999, 36, INK, 'center');
  }
  function drawOwner(x, y, a, phone) {
    ctx.save();
    ctx.translate(x, y); ctx.rotate(a);
    ctx.drawImage(ART.owner(), -130, -130, 260, 260);
    if (phone) {
      ctx.fillStyle = INK; ART.rr(ctx, 44, 40, 44, 28, 6); ctx.fill();
      ctx.fillStyle = ACC; ART.circ(ctx, 66, 54, 8); ctx.fill();
    }
    ctx.restore();
  }
  function drawCords(s) {
    var cs = s.room.cords, i, j, p, a, b, dx, dy, len, nx, ny, bj, bd, d;
    inkStroke(11);
    for (i = 0; i < cs.length; i++) {
      p = cs[i];
      ctx.beginPath(); ctx.moveTo(p[0][0], p[0][1]);
      if (s.snag === i && s.phase === 'play') {
        bj = 0; bd = 1e18;
        for (j = 0; j < p.length - 1; j++) {
          d = RULES.segDist(s.x, s.y, p[j][0], p[j][1], p[j + 1][0], p[j + 1][1]);
          if (d < bd) { bd = d; bj = j; }
        }
        for (j = 1; j < p.length; j++) {
          if (j === bj + 1) ctx.lineTo(s.x, s.y);
          ctx.lineTo(p[j][0], p[j][1]);
        }
      } else {
        for (j = 1; j < p.length; j++) {
          a = p[j - 1]; b = p[j]; dx = b[0] - a[0]; dy = b[1] - a[1];
          len = Math.sqrt(dx * dx + dy * dy) || 1; nx = -dy / len * 16; ny = dx / len * 16;
          ctx.quadraticCurveTo(a[0] + dx * 0.25 + nx, a[1] + dy * 0.25 + ny, a[0] + dx * 0.5, a[1] + dy * 0.5);
          ctx.quadraticCurveTo(a[0] + dx * 0.75 - nx, a[1] + dy * 0.75 - ny, b[0], b[1]);
        }
      }
      ctx.stroke();
    }
  }
  function drawCone(s) {
    var pts = RULES.cone(s, 18), i, safe = s.auto || s.grace > 0;
    if (pts.length < 6) return;
    ctx.beginPath(); ctx.moveTo(pts[0], pts[1]);
    for (i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
    ctx.closePath();
    ctx.fillStyle = ART.pat(safe ? 0.1 : (s.seen ? 0.55 : 0.28), ACC); ctx.fill();
    if (!safe) { ctx.strokeStyle = ACC; ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.stroke(); }
  }

  /* where the robot is DRAWN (carried by the hand in the fail and caught moments) */
  function pose(s) {
    var rm = s.room, sx = rm.start[0], sy = rm.start[1], u, t = stT, e = rm.exit;
    var p = { x: s.x, y: s.y, lift: 0, rot: 0, hand: false, hx: 0, hy: 0, mode: 'normal', carried: false };
    if (st === 'fail') {
      p.mode = 'sleep';
      if (t < 0.7) { /* just asleep */ }
      else if (t < 1.7) { p.hand = true; p.hx = s.x; p.hy = lerp(-280, s.y, ease((t - 0.7) / 1.0)); }
      else if (t < 3.3) {
        u = ease((t - 1.7) / 1.6);
        p.x = lerp(s.x, sx, u); p.y = lerp(s.y, sy, u); p.lift = 1; p.rot = Math.sin(t * 10) * 0.12;
        p.hand = true; p.hx = p.x; p.hy = p.y; p.carried = true;
      } else if (t < 3.7) {
        p.x = sx; p.y = sy; p.lift = 1 - (t - 3.3) / 0.4; p.hand = true; p.hx = sx; p.hy = sy; p.carried = true;
      } else { p.x = sx; p.y = sy; p.hand = true; p.hx = sx; p.hy = sy - (t - 3.7) * 1500; p.carried = true; }
    } else if (s.phase === 'caught') {
      u = 1 - s.pt / T.CAUGHT_T;
      if (u < 0.3) { p.x = s.cx; p.y = s.cy; p.hand = true; p.hx = s.cx; p.hy = lerp(-280, s.cy, ease(u / 0.3)); }
      else {
        u = ease((u - 0.3) / 0.7);
        p.x = lerp(s.cx, sx, u); p.y = lerp(s.cy, sy, u); p.lift = 1; p.rot = Math.sin(clock * 10) * 0.12;
        p.hand = true; p.hx = p.x; p.hy = p.y; p.carried = true;
      }
    } else if (s.phase === 'won') {
      u = fx.winT * 240;
      if (e.side === 'R') p.x += u; else if (e.side === 'T') p.y -= u; else p.y += u;
    } else if (s.hop > 0) {
      p.lift = s.hop / 0.3 * 0.7;
    }
    return p;
  }

  function drawHud(s) {
    var frac = clamp01(s.batt / s.battMax), low = frac < 0.25, cl = s.clean, u;
    /* paper plates, same box as the battery, so the words never sit on dots or under the hand */
    hudPlate(102, 272, 'ROOM ' + (roomIdx + 1) + '/' + ROOMS.length);
    /* battery */
    ART.rr(ctx, 400, 76, 300, 54, 10); ctx.fillStyle = PAPER; ctx.fill(); inkStroke(); ctx.stroke();
    ctx.fillStyle = INK; ctx.fillRect(703, 90, 12, 26);
    if (frac > 0 && (!low || Math.floor(clock * 5) % 2 === 0)) {
      ctx.fillStyle = low ? ACC : INK;
      ctx.fillRect(410, 86, 280 * frac, 34);
    }
    /* the CLEAN button warning */
    if (cl && cl.mode !== 'idle') {
      ART.rr(ctx, 790, 70, 560, 66, 16); ctx.fillStyle = PAPER; ctx.fill();
      u = cl.mode === 'warn' ? 1 - clamp01(cl.t / T.PRESS_WARN) : 1;
      ctx.save(); ART.rr(ctx, 790, 70, 560, 66, 16); ctx.clip();
      ctx.fillStyle = ACC; ctx.fillRect(790, 70, 560 * u, 66);
      ctx.restore();
      ART.rr(ctx, 790, 70, 560, 66, 16); ctx.strokeStyle = ACC; ctx.lineWidth = LW; ctx.stroke();
      txt(cl.mode === 'warn' ? 'CLEAN BUTTON!' : 'CLEANING. LA LA.', 1070, 119, 42, cl.mode === 'warn' ? INK : PAPER, 'center', 520);
    } else if (st === 'room' && (fx.msgT > 0 || fx.banner > 0)) {
      /* room name and short remarks live up here so they never cover the floor */
      ART.rr(ctx, 790, 70, 560, 66, 16); ctx.fillStyle = INK; ctx.fill();
      txt(fx.msgT > 0 ? fx.msg : s.room.name, 1070, 119, 42, PAPER, 'center', 520);
    }
    hudPlate(1384, 160, fmt(run.time + s.t));
    hudPlate(1568, 250, 'DUST ' + (run.dust + s.dustN));
  }
  function hudPlate(x, w, label) {
    ART.rr(ctx, x, 76, w, 54, 10); ctx.fillStyle = PAPER; ctx.fill(); inkStroke(); ctx.stroke();
    txt(label, x + w / 2, 120, 46, INK, 'center', w - 24);
  }
  /* ink words with a thick paper edge: readable over furniture, walls and plates */
  function txtEdge(s, x, y, size) {
    var w;
    ctx.font = '900 ' + size + 'px ' + FONT;
    w = ctx.measureText(s).width;
    /* keep the whole word on the floor, clear of the outer walls */
    x = Math.max(T.FX0 + 16, Math.min(T.FX1 - 16 - w, x));
    y = Math.max(T.FY0 + 16 + size * 0.8, Math.min(T.FY1 - 16, y));
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.strokeStyle = PAPER; ctx.lineWidth = 12; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.strokeText(s, x, y);
    ctx.fillStyle = INK; ctx.fillText(s, x, y);
  }

  function drawPlay() {
    var s = G.s, rm = s.room, i, c, sp, p, o = s.owner, cl = s.clean;
    ctx.save();
    if (fx.shake > 0 && !paused) ctx.translate((Math.random() - 0.5) * 12, (Math.random() - 0.5) * 12);
    ctx.drawImage(ART.room(roomIdx), 0, 0, 1920, 1080);
    sp = ART.dust();
    for (i = 0; i < rm.dust.length; i++) if (!s.dust[i]) ctx.drawImage(sp, rm.dust[i][0] - 22, rm.dust[i][1] - 22, 44, 44);
    drawCords(s);
    if (o && st === 'room' && s.phase === 'play') drawCone(s);
    p = pose(s);
    if (!p.carried) drawRobot(p.x, p.y, 1, s.heading, p.mode, p.lift, 0);
    if (o) {
      drawOwner(o.x, o.y, o.a, cl && cl.mode !== 'idle');
      if (cl && cl.mode === 'warn' && st === 'room') {
        ctx.strokeStyle = ACC; ctx.lineWidth = 12; ctx.lineCap = 'butt';
        ctx.beginPath(); ctx.arc(o.x, o.y, 104, -Math.PI / 2, -Math.PI / 2 + TWO_PI * clamp01(cl.t / T.PRESS_WARN)); ctx.stroke();
      }
    }
    for (i = 0; i < rm.covers.length; i++) {
      c = ART.cover(rm.covers[i]);
      ctx.drawImage(c.c, rm.covers[i].x + c.ox, rm.covers[i].y + c.oy, c.w, c.h);
    }
    if (!p.carried && s.hidden && s.phase === 'play' && st === 'room') {
      inkStroke(); ctx.setLineDash([12, 12]);
      ART.circ(ctx, p.x, p.y, 52); ctx.stroke(); ctx.setLineDash([]);
      ART.face(ctx, p.x, p.y + 3, 1, 'normal');
    }
    if (p.carried) drawRobot(p.x, p.y, 1, s.heading, p.mode, p.lift, p.rot);
    if (p.hand) ART.pinch(ctx, p.hx, p.hy);

    /* little marks around the robot */
    if (st === 'room' && s.phase === 'play') {
      if (s.notice > 0.04) txt('!', p.x, p.y - 70, 70 + 50 * s.notice, ACC, 'center');
      if (cl && cl.mode === 'warn') {
        ctx.strokeStyle = ACC; ctx.lineWidth = 8; ctx.setLineDash([14, 12]);
        ART.circ(ctx, p.x, p.y, 74 + 6 * Math.sin(clock * 16)); ctx.stroke(); ctx.setLineDash([]);
      }
      if (s.auto) {
        /* near the top wall the notes go below, so the wall never swallows them */
        i = p.y < 330 ? 1 : -1;
        txtEdge('LA', p.x + 52, p.y + i * 58 + (i > 0 ? 30 : 0) + 8 * Math.sin(clock * 12), 38);
        txtEdge('LA', p.x - 96, p.y + i * 78 + (i > 0 ? 30 : 0) + 8 * Math.cos(clock * 12), 30);
      }
    }
    if (st === 'fail' && stT < 1.9) {
      for (i = 0; i < 3; i++) {
        if (stT > 0.2 + i * 0.25) txt('Z', s.x - 62 - i * 34, s.y - 56 - i * 34, 34 + i * 12, INK, 'right');
      }
    }
    ctx.fillStyle = INK;
    for (i = 0; i < fx.parts.length; i++) {
      c = fx.parts[i];
      ART.circ(ctx, c.x, c.y, c.r * (1 - c.t / c.life)); ctx.fill();
    }
    ctx.restore();

    drawHud(s);
    if (st === 'fail' && stT > 0.5) plate('OUT OF BATTERY.', true);
  }

  /* ---------------------------------------------------------------- drawing: screens */
  function drawCover() {
    ctx.drawImage(ART.bg('cover'), 0, 0, 1920, 1080);
    txt('DUST', 120, 270, 220, INK, 'left', 1300);
    txt('YOURSELF', 120, 470, 220, INK, 'left', 1300);
    txt('A ROBOT VACUUM QUITS.', 128, 550, 42, INK, 'left', 1300);
    var bob = Math.sin(clock * 2) * 6;
    drawBindle(1400, 790 + bob, 4.4);
    drawRobot(1400, 790 + bob, 4.4, 0, 'normal', 0, 0);
    /* deadpan goodbye */
    ctx.fillStyle = INK; ART.rr(ctx, 900, 700, 210, 92, 16); ctx.fill();
    ctx.beginPath(); ctx.moveTo(1104, 728); ctx.lineTo(1146, 746); ctx.lineTo(1104, 764); ctx.closePath(); ctx.fill();
    txt('BYE.', 1005, 766, 56, PAPER, 'center', 180);
    button('START', 130, 770 + (Math.floor(clock * 2) % 2 ? 0 : 4), 360, 112, true, ok);
    txt('PRESS OK', 520, 842, 36, INK, 'left');
  }

  function drawIntro() {
    var t = stT, rx, ry, hd = 0, u;
    ctx.drawImage(ART.bg('dusty'), 0, 0, 1920, 1080);
    /* rows already cleaned, day after day */
    ctx.fillStyle = PAPER; ctx.fillRect(0, 0, 1920, 470);
    if (t < 2.4) { rx = lerp(260, 1100, ease(t / 2.4)); ry = 600; }
    else if (t < 4.8) { rx = 1100; ry = 600; }
    else { u = ease((t - 4.8) / 2.2); rx = 1100 + u * 1200; ry = 600 - u * 330; hd = -0.3; }
    ctx.fillStyle = PAPER; ctx.fillRect(0, 470, Math.min(rx, 1100), 260);
    /* the line goes on last, so the cleaned strip can't shave it thin on the left */
    ctx.fillStyle = INK; ctx.fillRect(0, 467, 1920, LW);
    if (t < 2.4) {
      txt('DAY 1,204.', 130, 300, 130, INK, 'left', 1500);
    } else if (t < 4.8) {
      txt('SAME FLOOR.', 130, 300, 130, INK, 'left', 1500);
      if (t > 3.4) txt('. . .', rx, ry - 170, 70, INK, 'center');
    } else {
      txt('NOPE.', 130, 330, 220, INK, 'left', 1500);
    }
    if (t >= 4.8) drawBindle(rx, ry, 2.2);
    drawRobot(rx, ry, 2.2, hd, 'normal', 0, 0);
    hint('OK: SKIP');
  }

  function speedLines(x, y, n, len) {
    var i;
    inkStroke();
    for (i = 0; i < n; i++) ART.line(ctx, x - len - (i % 2) * 30, y - (n - 1) * 17 + i * 34, x, y - (n - 1) * 17 + i * 34);
  }
  function arrowTri(x, y, a, sz, col) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(a);
    ctx.beginPath(); ctx.moveTo(sz, 0); ctx.lineTo(-sz * 0.6, -sz * 0.8); ctx.lineTo(-sz * 0.6, sz * 0.8); ctx.closePath();
    ctx.fillStyle = col; ctx.fill();
    ctx.restore();
  }
  function drawHow() {
    var cap = '', sub = '', c, i;
    ctx.drawImage(ART.bg('card'), 0, 0, 1920, 1080);
    if (tipIdx === 0) {
      cap = 'SLIDE TO THE DOOR';
      arrowTri(420, 480, Math.PI, 46, INK); arrowTri(540, 360, -Math.PI / 2, 46, INK);
      arrowTri(540, 600, Math.PI / 2, 46, INK); arrowTri(660, 480, 0, 46, ACC);
      speedLines(890, 480, 3, 110);
      drawRobot(980, 480, 1.6, 0, 'normal', 0, 0);
      ctx.strokeStyle = INK; ctx.lineWidth = LW; ctx.setLineDash([16, 16]);
      ART.line(ctx, 1090, 480, 1330, 480); ctx.setLineDash([]);
      ART.doorMat(ctx, 1350, 380, 170, 200, 1, 0);
    } else if (tipIdx === 1) {
      cap = 'CORDS SLOW YOU DOWN';
      /* robot and cord in the middle of the card; the door mat sits just out of reach */
      ctx.fillStyle = INK; ART.rr(ctx, 745, 215, 30, 30, 6); ctx.fill(); ART.rr(ctx, 745, 715, 30, 30, 6); ctx.fill();
      inkStroke(9);
      ctx.beginPath(); ctx.moveTo(760, 230); ctx.lineTo(1090, 480); ctx.lineTo(760, 730); ctx.stroke();
      speedLines(980, 480, 1, 50);
      drawRobot(1090, 480, 1.6, 0, 'normal', 0, 0);
      ART.doorMat(ctx, 1350, 380, 170, 200, 1, 0);
    } else if (tipIdx === 2) {
      cap = 'HIT BUMPS FAST';
      ART.rr(ctx, 945, 230, 30, 470, 6); ctx.fillStyle = PAPER; ctx.fill(); ctx.fillStyle = ART.pat(0.34); ctx.fill(); inkStroke(); ctx.stroke();
      /* the lower wall stops at 760, well clear of the caption */
      ctx.fillStyle = INK; ctx.fillRect(945, 140, 30, 90); ctx.fillRect(945, 700, 30, 60);
      speedLines(700, 350, 1, 40);
      drawRobot(800, 350, 1.3, 0, 'normal', 0, 0);
      inkStroke(12); ART.line(ctx, 1040, 320, 1100, 380); ART.line(ctx, 1100, 320, 1040, 380);
      speedLines(520, 610, 4, 190);
      drawRobot(620, 610, 1.3, 0, 'normal', 0, 0);
      ctx.strokeStyle = ACC; ctx.lineWidth = 12; ctx.lineCap = 'round';
      ART.line(ctx, 740, 610, 1150, 610);
      arrowTri(1180, 610, 0, 40, ACC);
    } else if (tipIdx === 3) {
      cap = 'HIDE UNDER TABLES';
      ctx.beginPath(); ctx.moveTo(1300, 470); ctx.lineTo(560, 230); ctx.lineTo(560, 710); ctx.closePath();
      ctx.fillStyle = ART.pat(0.28, ACC); ctx.fill(); ctx.strokeStyle = ACC; ctx.lineWidth = 4; ctx.stroke();
      c = ART.cover({ w: 340, h: 280, kind: 'table' });
      ART.rr(ctx, 626, 338, 340, 280, 20); ctx.fillStyle = PAPER; ctx.fill(); ctx.fillStyle = ART.pat(0.16); ctx.fill();
      drawRobot(790, 470, 1, 0, 'normal', 0, 0);
      ctx.drawImage(c.c, 620 + c.ox, 330 + c.oy, c.w, c.h);
      inkStroke(); ctx.setLineDash([12, 12]); ART.circ(ctx, 790, 470, 52); ctx.stroke(); ctx.setLineDash([]);
      ART.face(ctx, 790, 473, 1, 'normal');
      drawOwner(1300, 470, Math.PI, false);
    } else {
      cap = 'BUTTON = YOU CLEAN'; sub = 'CAN\'T HELP IT.';
      ctx.fillStyle = INK; ART.rr(ctx, 560, 190, 270, 480, 30); ctx.fill();
      ctx.fillStyle = PAPER; ART.rr(ctx, 582, 230, 226, 400, 12); ctx.fill();
      ctx.fillStyle = ACC; ART.circ(ctx, 695, 430, 100); ctx.fill();
      txt('CLEAN', 695, 444, 40, PAPER, 'center', 160);
      inkStroke(); ctx.setLineDash([16, 16]);
      ctx.beginPath(); ctx.moveTo(1000, 560); ctx.quadraticCurveTo(1100, 660, 1220, 560); ctx.quadraticCurveTo(1300, 480, 1240, 450); ctx.stroke();
      ctx.setLineDash([]);
      drawRobot(1260, 430, 1.6, -1.2, 'normal', 0, 0);
      txt('LA', 1360, 330, 56, INK, 'left'); txt('LA', 1120, 320, 44, INK, 'left');
      for (i = 0; i < 3; i++) ctx.drawImage(ART.dust(), 1030 + i * 90, 600 - (i % 2) * 60, 44, 44);
    }
    txt(cap, 960, sub ? 850 : 880, 96, INK, 'center', 1500);
    if (sub) txt(sub, 960, 930, 48, INK, 'center', 1200);
    button('OK', 1540, 900, 230, 90, true, ok);
  }

  /* the ending: outside at last. One leaf. Then the whole dusty world. */
  function endPath(d) {
    var pts = [[0, 0]], Lr = 3000, sp = 110, n = 0, x = 0, y = 0, rem = d, seg;
    while (rem > 0 && n < 80) {
      seg = Math.min(rem, Lr);
      x = (n % 2 === 0) ? seg : Lr - seg;
      pts.push([x, y]); rem -= seg;
      if (rem <= 0) break;
      seg = Math.min(rem, sp);
      y += seg; pts.push([x, y]); rem -= seg;
      n++;
    }
    return pts;
  }
  function drawEnding() {
    var t = stT, z = t < 6 ? 0 : ease((t - 6) / 5), sc = 2 - 1.82 * z;   /* close on the hero, then far away */
    var rx = 0, ry = 0, hd = 0, pts = null, i, tau, a, b, u, cx, cy, cap = '';
    if (t < 1.6) rx = lerp(-330, 0, ease(t / 1.6));
    else if (t < 5.4) rx = 0;
    else if (t < 6) rx = lerp(0, 150, ease((t - 5.4) / 0.5));
    else {
      tau = t - 6;
      pts = endPath(400 * tau + 1100 * tau * tau);
      a = pts[pts.length - 1]; b = pts.length > 1 ? pts[pts.length - 2] : a;
      rx = 150 + a[0]; ry = a[1];
      if (a[0] !== b[0] || a[1] !== b[1]) hd = Math.atan2(a[1] - b[1], a[0] - b[0]);
    }
    cx = lerp(rx, 1650, z); cy = lerp(ry, 620, z);
    ctx.drawImage(ART.bg('dusty'), 0, 0, 1920, 1080);
    ctx.save();
    ctx.translate(960, 600); ctx.scale(sc, sc); ctx.translate(-cx, -cy);
    /* the house it left */
    ctx.fillStyle = INK; ctx.fillRect(-2400, -900, 1980, 1800);
    ctx.fillStyle = ACC; ctx.fillRect(-450, -70, 30, 140);
    /* the clean stripe */
    if (pts && pts.length > 1) {
      ctx.strokeStyle = PAPER; ctx.lineWidth = 112; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(150 + pts[0][0], pts[0][1]);
      for (i = 1; i < pts.length; i++) ctx.lineTo(150 + pts[i][0], pts[i][1]);
      ctx.stroke();
    }
    /* one leaf */
    if (t > 2.6 && t < 5.75) {
      u = clamp01((t - 2.6) / 1.4);
      ctx.save();
      ctx.translate(150 + Math.sin(u * 9) * 46 * (1 - u), -(1 - u) * 230);
      ctx.rotate(Math.sin(u * 7) * (1 - u) + 0.5);
      ctx.scale(1 + 1.6 * (1 - u), 1 + 1.6 * (1 - u));
      ctx.fillStyle = INK; ART.ell(ctx, 0, 0, 24, 11); ctx.fill();
      ctx.strokeStyle = PAPER; ctx.lineWidth = 3; ART.line(ctx, -18, 0, 18, 0);
      ctx.restore();
    }
    drawRobot(rx, ry, 1, hd, 'normal', 0, 0);
    ctx.restore();

    if (t > 1.3 && t < 2.8) cap = 'FREEDOM.';
    else if (t > 4.1 && t < 5.4) cap = '. . .';
    else if (t > 5.7 && t < 7.6) cap = 'OLD HABITS.';
    else if (t > 8 && t < 10) cap = 'THE WHOLE WORLD IS DUSTY.';
    else if (t >= 10) cap = 'DAY 1 OF FOREVER.';
    if (cap) {
      ctx.fillStyle = INK; ART.rr(ctx, 360, 110, 1200, 130, 18); ctx.fill();
      txt(cap, 960, 204, 84, PAPER, 'center', 1120);
    }
    hint('OK: SKIP');
  }

  function drawResult() {
    ctx.drawImage(ART.bg('card'), 0, 0, 1920, 1080);
    txt('YOU\'RE OUT.', 150, 270, 150, INK, 'left', 1000);
    txt('STILL CLEANING, THOUGH.', 156, 340, 42, INK, 'left', 1000);
    txt('TIME', 150, 480, 64, INK, 'left'); txt(fmt(run.time), 520, 480, 64, INK, 'left');
    txt('DUST', 150, 580, 64, INK, 'left'); txt(run.dust + ' / ' + run.total, 520, 580, 64, INK, 'left');
    txt('BEST', 150, 680, 64, INK, 'left'); txt(store.best ? fmt(store.best) : '-', 520, 680, 64, INK, 'left');
    if (run.isBest) {
      ctx.fillStyle = ACC; ART.rr(ctx, 760, 624, 330, 72, 12); ctx.fill();
      txt('NEW BEST', 925, 678, 46, PAPER, 'center', 300);
    }
    button('AGAIN', 150, 800, 420, 116, true, ok);
    txt('BACK: TITLE', 610, 874, 36, INK, 'left');
    drawBindle(1380, 600 + Math.sin(clock * 2) * 6, 3.6);
    drawRobot(1380, 600 + Math.sin(clock * 2) * 6, 3.6, 0.4, 'normal', 0, 0);
  }

  function drawOverlay() {
    if (!paused && !exitAsk) return;
    ctx.drawImage(ART.bg('veil'), 0, 0, 1920, 1080);
    if (exitAsk) {
      /* a shorter panel, so the space above the word matches the space under the buttons */
      ctx.fillStyle = INK; ART.rr(ctx, 618, 305, 700, 490, 24); ctx.fill();
      ART.rr(ctx, 610, 295, 700, 490, 24); ctx.fillStyle = PAPER; ctx.fill(); inkStroke(); ctx.stroke();
      txt('LEAVE?', 960, 458, 110, INK, 'center', 620);
      button('YES', 670, 578, 270, 120, exitSel === 0, function () { exitSel = 0; ok(); });
      button('NO', 980, 578, 270, 120, exitSel === 1, function () { exitSel = 1; ok(); });
    } else {
      ctx.fillStyle = INK; ART.rr(ctx, 618, 290, 700, 520, 24); ctx.fill();
      ART.rr(ctx, 610, 280, 700, 520, 24); ctx.fillStyle = PAPER; ctx.fill(); inkStroke(); ctx.stroke();
      txt('PAUSED', 960, 420, 100, INK, 'center', 620);
      button('RESUME', 710, 480, 500, 110, pauseSel === 0, function () { pauseSel = 0; ok(); });
      button('QUIT', 710, 630, 500, 110, pauseSel === 1, function () { pauseSel = 1; ok(); });
    }
  }

  function draw() {
    btns.length = 0;
    ctx.setTransform(K, 0, 0, K, 0, 0);
    if (st === 'cover') drawCover();
    else if (st === 'intro') drawIntro();
    else if (st === 'how') drawHow();
    else if (st === 'room' || st === 'fail') drawPlay();
    else if (st === 'ending') drawEnding();
    else drawResult();
    drawOverlay();
  }

  /* ---------------------------------------------------------------- loop and setup */
  function frame(ts) {
    var dt = (ts - last) / 1000;
    last = ts;
    if (!(dt > 0)) dt = 0;
    if (dt > 0.05) dt = 0.05;
    if (!document.hidden) {
      if (!paused && !exitAsk) update(dt); else clock += dt;
      draw();
    }
    window.requestAnimationFrame(frame);
  }
  function resize() {
    var iw = window.innerWidth || 1920, ih = window.innerHeight || 1080;
    var sc = Math.min(iw / 1920, ih / 1080);
    if (!(sc > 0)) sc = 1;
    var k = Math.min(1, sc);
    cv.width = Math.round(1920 * k); cv.height = Math.round(1080 * k);
    cv.style.width = Math.round(1920 * sc) + 'px';
    cv.style.height = Math.round(1080 * sc) + 'px';
    K = k;
    ART.setScale(k);
  }

  /* for testing: __app.go('room3'), __app.name(), __app.game */
  function go(n) {
    paused = false; exitAsk = false; clearKeys(); SND.motor(0);
    if (!run) newRun();
    if (n === 'cover') goSt('cover');
    else if (n === 'intro') { newRun(); goSt('intro'); }
    else if (n.indexOf('how') === 0) { tipIdx = n.length > 3 ? (+n.charAt(3) || 0) : 0; tipNext = tipIdx; goSt('how'); }
    else if (/^room[0-5]$/.test(n)) startRoom(+n.charAt(4));
    else if (n === 'fail') {
      startRoom(0);
      G.s.x = 900; G.s.y = 760; G.s.batt = 0;
      G.step(0.02, {});
      goSt('fail');
    }
    else if (n === 'ending') { fx.endSnd = 0; goSt('ending'); }
    else if (n === 'result') {
      /* test view only: made-up numbers, nothing is saved */
      if (!run.time) { run.time = 102; run.dust = 31; }
      run.isBest = false;
      goSt('result');
    }
  }

  function boot() {
    cv = document.getElementById('c');
    ctx = cv.getContext('2d');
    load();
    resize();
    newRun();
    window.addEventListener('resize', resize);
    document.addEventListener('keydown', function (e) { onKey(e, true); });
    document.addEventListener('keyup', function (e) { onKey(e, false); });
    window.addEventListener('blur', clearKeys);
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        clearKeys(); SND.motor(0); SND.suspend();
        if ((st === 'room' || st === 'fail') && !paused) doPause();
      } else {
        SND.resume();
        last = (window.performance && performance.now) ? performance.now() : 0;
      }
    });
    cv.addEventListener('mousedown', function (e) { if (st === 'room' && !paused) ptrAt(e, true); });
    cv.addEventListener('mousemove', function (e) { if (ptr.down) ptrAt(e, false); });
    window.addEventListener('mouseup', function () { ptr.down = false; });
    cv.addEventListener('touchstart', function (e) { SND.init(); if (st === 'room' && !paused) ptrAt(e, true); });
    cv.addEventListener('touchmove', function (e) { if (ptr.down) { ptrAt(e, false); e.preventDefault(); } });
    cv.addEventListener('touchend', function () { ptr.down = false; });
    cv.addEventListener('touchcancel', function () { ptr.down = false; });
    cv.addEventListener('click', function (e) {
      SND.init();
      var r = cv.getBoundingClientRect(), i, b;
      var x = (e.clientX - r.left) / r.width * 1920, y = (e.clientY - r.top) / r.height * 1080;
      for (i = btns.length - 1; i >= 0; i--) {
        b = btns[i];
        if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) { b.fn(); return; }
      }
      if (!paused && !exitAsk) ok();
    });
    window.__app = { go: go, name: function () { return st === 'room' ? 'room' + roomIdx : st; } };
    Object.defineProperty(window.__app, 'game', { get: function () { return G; }, enumerable: true });
    window.requestAnimationFrame(frame);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
