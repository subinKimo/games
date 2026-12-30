/* game.js - screens, keys and the night itself. */
(function () {
  'use strict';
  var PR = window.PR, U = PR.puppets, S = PR.sound, stage = document.getElementById('stage');
  var lang = /[?&]lang=en/.test(location.search) ? 'en' : 'ko', W = PR.WORDS[lang];
  document.documentElement.lang = lang; document.title = W.title;
  var X0 = 300, X1 = 1040, READY = 2, ALL = 6, SETS = ['i', 'j'], PROG = 'teeth.next', TOLD = 'teeth.told', HUM = [196, 220, 262, 220, 196, 165, 196, 0, 175, 196, 220, 175, 165, 147, 165, 0], KEY = 'heist.n';
  var env = { now: function () { return performance.now(); }, rand: Math.random };
  function now() { return env.now(); }

  function el(cls, parent, html) { var e = document.createElement('div'); e.className = cls; if (html) { e.innerHTML = html; } (parent || stage).appendChild(e); return e; }
  function pic(n, parent) { var i = document.createElement('img'); i.className = 'full'; i.src = 'img/' + n + '.webp'; parent.appendChild(i); return i; }
  function okTag() { return '<span class="ok">' + (lang === 'ko' ? '확인' : 'OK') + '</span>'; }
  function arrow(left) { return '<span class="ok"><img src="img/key.webp" style="' + (left ? 'transform:scaleX(-1);' : '') + 'filter:invert(0)"></span>'; }
  function vis(e, on) { if (e._on !== on) { e._on = on; e.classList[on ? 'remove' : 'add']('off'); } }
  function text(e, html) { if (e._h !== html) { e._h = html; e.innerHTML = html; } }

  /* ---- build every screen once ---- */
  var sTitle = el('scr'); pic('title', sTitle); el('shout', sTitle, W.shout); el('low', sTitle, W.titleLine); var tCta = el('cta', sTitle, okTag() + W.start);
  var tMenu = el('menu off', sTitle), tb = [el('btn', tMenu), el('btn', tMenu, W.anew)]; tb[0].style.cssText = 'left:0;top:0;width:400px'; tb[1].style.cssText = 'left:420px;top:0;width:250px';
  var sStory = el('scr off'); pic('story', sStory); var stTop = el('band', sStory), stLine = el('low', sStory); el('cta', sStory, okTag() + W.go);
  var sPlay = el('scr off'); pic('bg', sPlay); var beam = pic('beam', sPlay), glow = el('scr', sPlay);
  var guard = U.guard(sPlay), items = [], i, sets = [], planks = [U.piece('plank', sPlay), U.piece('plank', sPlay)], label = el('label', sPlay);
  var table = U.piece('table', sPlay);
  var glint = U.piece('glint', sPlay), out = U.piece('out', sPlay);
  SETS.forEach(function (s) { var a = []; for (i = 0; i < 4; i++) { a.push(U.piece(s + i, sPlay)); } sets.push(a); });
  var thief = U.thief(sPlay), notes = [];
  for (i = 0; i < 4; i++) { notes.push({ e: U.piece('note', sPlay), at: -1e9 }); }
  var drop = U.piece('drop', sPlay), hand = U.piece('hand', sPlay);
  glow.style.background = '#ffe9b4'; glow.style.opacity = 0;
  var hint = el('hint', sPlay), card = el('card off', sPlay);
  var cardH = el('h', card), cardP = el('p', card), cardB = el('btn on', card, W.again); cardB.style.cssText = 'left:277px;top:274px';
  var sWin = el('scr off'); var wPics = [pic('win', sWin), pic('win2', sWin)]; el('band', sWin, W.win); var wLine = el('low', sWin); var tease = U.piece('teeth', sWin); tease.style.zIndex = 5;
  var panel = el('panel', sWin), slots = [], slotT = [], slotI = [];
  el('', panel, W.gave).style.cssText = 'left:48px;top:34px;font-size:34px;color:#f0b05a;font-weight:400';
  for (i = 0; i < 4; i++) {
    var sl = el('', panel); sl.style.cssText = 'left:' + (24 + i * 176) + 'px;top:92px;width:176px;height:190px';
    var lit = el('', sl); lit.style.cssText = 'left:8px;top:8px;width:160px;height:130px;background:#d98a30';
    var im = document.createElement('img'); im.src = 'img/i' + i + '.webp'; im.style.cssText = 'left:18px;top:20px;width:140px'; sl.appendChild(im); slotI.push(im);
    var nm = el('', sl); slotT.push(nm); nm.style.cssText = 'left:0;top:146px;width:176px;text-align:center;font-size:28px'; slots.push(sl);
  }
  var wTime = el('', panel), wBest = el('', panel); wTime.style.cssText = 'left:48px;top:312px;font-size:52px;white-space:nowrap'; wBest.style.cssText = 'left:48px;top:392px;font-size:32px;color:#f0b05a;font-weight:400;white-space:nowrap';
  var wb = [el('btn', panel, W.once), el('btn', panel, W.home)]; wb[0].style.cssText = 'left:36px;top:500px'; wb[1].style.cssText = 'left:384px;top:500px';
  var sAd = el('scr off'); sAd.style.background = '#1d0c04'; var adT = el('hint', sAd, W.ad), adN = el('hint', sAd); adT.style.top = '440px'; adN.style.top = '540px';
  [sTitle, sStory, sPlay, sWin].forEach(function (s) { var d = el('strip', s); s.insertBefore(d, s.children[1]); });
  pic('cloth', stage);
  var sDlg = el('scr off'); sDlg.style.zIndex = 10; el('dim', sDlg); var dc = el('card', sDlg), dh = el('h', dc), db = [el('btn', dc), el('btn', dc)];
  db[0].style.cssText = 'left:90px;top:240px'; db[1].style.cssText = 'left:464px;top:240px';
  var SCR = { title: sTitle, story: sStory, play: sPlay, win: sWin, ad: sAd };

  /* ---- state ---- */
  var screen = '', dlg = null, sel = 0, lock = 0, g = null, best = null, seen = { stop: false }, adAt = 0, adNext = null, n = 1, prog = 1, menu = false;
  var creakI = -1, ev = {}, humAt = 0, humI = 0, lastStep = 0, tries = 0, lost = 0, keyups = false; /* this remote tells when a key is let go */
  function load(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* no storage */ } }
  prog = Math.min(ALL, Math.max(1, load(PROG) || (load(KEY + 1) ? 2 : 1)));   /* the next night to play */
  var told = {}; (function (o) { for (var k in o || {}) { told[k] = -1; } })(load(TOLD));   /* told in an earlier sitting */
  function title() {
    g = null; menu = prog > 1; vis(tMenu, menu); vis(tCta, !menu); sel = 0; mark(tb, 0);
    text(tb[0], W.cont + ' ' + Math.min(prog, READY) + '/' + ALL); go('title');
  }
  function story(k) {
    n = k; tries = 0; lost = 0; if (told[n]) { told[n] = -1; } best = load(KEY + n); text(stTop, W.nights[n - 1].top + ' ' + n + '/' + ALL); text(stLine, W.nights[n - 1].line); go('story');
  }

  function go(n) { screen = n; for (var k in SCR) { vis(SCR[k], k === n); } lock = now() + 250; }
  function mark(list, k) { for (var j = 0; j < list.length; j++) { list[j].className = 'btn' + (j === k ? ' on' : ''); } }
  function openDlg(k) { dlg = k; sel = 0; text(dh, k === 'pause' ? W.pause : W.exit); text(db[0], k === 'pause' ? W.resume : W.no); text(db[1], k === 'pause' ? W.leave : W.yes); mark(db, 0); vis(sDlg, true); if (g) { g.pause(now()); ev.pauseAt = now(); } }
  function closeDlg() { dlg = null; vis(sDlg, false); if (g && screen === 'play') { var d = now() - ev.pauseAt; for (var k in ev) { if (k !== 'pauseAt') { ev[k] += d; } } g.resume(now()); } }

  function begin() {
    tries++; ev = { start: now() }; humAt = now() + 300; humI = 0; lastStep = 0;
    vis(card, false); glow.style.opacity = 0; text(label, n + '/' + ALL);
    items = sets[n - 1]; sets.forEach(function (a) { if (a !== items) { a.forEach(function (e) { U.show(e, false); }); } });
    notes.forEach(function (n) { n.at = -1e9; });
    g = PR.rules.create({ now: now, rand: env.rand, cfg: PR.rules.night(n, lost), upKnown: keyups, emit: function (k, d) { onGame(k, d || {}); } });
    go('play'); lock = 0; draw();
  }
  function onGame(k, d) {
    var t = now(); ev[k] = t;
    if (k === 'cue') { S.sniff(); }
    if (k === 'look') { S.look(); ev.away = -1e9; }
    if (k === 'calm' && d.close) { S.heart(); ev.phew = t; }
    if (k === 'plank') { S.creak(d.loud); if (d.loud) { ev.creak = t; creakI = d.i; } }
    if (k === 'take') { S.pickPress(); S.clink(3); if (d.n === 4) { S.packed(); } }
    if (k === 'full') { S.blocked(); }
    if (k === 'caught') {
      lost++; S.pickTrap();
      text(cardH, W.caught); text(cardP, d.why === 'take' ? W.caughtTake : t - ev.creak < 2200 ? W.caughtPlank : (d.n > 0 && d.x < 0.25 ? W.near : W.caughtMove));
    }
    if (k === 'done') { win(d); }
  }
  function sec(ms) { return (ms / 1000).toFixed(1); }
  var more = false;
  function win(d) {
    S.reveal(true); lost = 0;
    var nb = !best || d.n > best.n || (d.n === best.n && d.ms < best.ms);
    if (nb) { best = { n: d.n, ms: d.ms }; save(KEY + n, best); }
    if (n + 1 > prog && n < ALL) { prog = n + 1; save(PROG, prog); }
    wPics.forEach(function (p, j) { vis(p, j === n - 1); }); text(wLine, W.nights[n - 1].win + (n === READY && n < ALL ? ' (' + W.soon + ')' : '')); U.put(tease, 1700, 1004, -6, 0.42);
    more = n < READY; text(wb[0], more ? W.next : W.once); text(wb[1], more ? W.once : W.home);
    slotI.forEach(function (im, j) { im.src = 'img/' + SETS[n - 1] + j + '.webp'; text(slotT[j], W.nights[n - 1].names[j]); });
    slots.forEach(function (s, j) { s.style.opacity = j < d.n ? 1 : 0.22; });
    text(wTime, W.time + ' ' + sec(d.ms) + W.sec);
    text(wBest, nb ? W.newBest : W.best + ' ' + best.n + '/4, ' + sec(best.ms) + W.sec);
    sel = 0; mark(wb, 0); go('win'); lock = now() + 700;
  }
  /* The one place an ad may ever stand: after a finished night, never after being caught. Test screen only. */
  function showAd(next) { next(); }

  /* What is new on a night is explained once, ever: not at the next board, not on a retry, not after a reload.
     It stays up for that one walk; starting over from the beginning makes it new again. */
  function firstTime() {
    if (told[n]) { return told[n] === tries; }
    told[n] = tries; save(TOLD, told); return true;
  }

  /* ---- drawing ---- */
  function ease(u) { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); }
  function draw() {
    var t = now(), v = g.view(t), px = X0 + (X1 - X0) * v.x, c = v.phase === 'caught' ? t - ev.caught : -1;
    var up = c < 0 ? 0 : ease((c - 520) / 900) * 900, down = c < 0 ? 0 : ease(c / 420);
    thief.draw({ px: px, gone: v.gone * (X1 - X0) / U.SC, dir: v.dir, run: v.run, load: v.n, t: t,
      reach: v.taking ? Math.sin(v.taking * Math.PI) : 0, dangle: c > 420 ? 1 : 0, lift: up, scared: c >= 0 || (v.phase === 'look') });
    U.show(hand, c >= 0);
    if (c >= 0) { U.put(hand, px, 905 - 480 * U.SC - up - (1 - down) * 560, 0); }
    /* guard: flip in 110 ms, back in 260 ms */
    var face = -1, arm = 0, cue = v.phase === 'cue', looking = v.phase === 'look' || v.phase === 'caught', q;
    if (looking) { q = Math.min(1, (t - ev.look) / 110); face = -1 + 2 * q; arm = ease((t - ev.look) / 150); }
    else if (ev.away > 0) { q = Math.min(1, (t - ev.away) / 260); face = 1 - 2 * q; arm = 1 - ease((t - ev.away) / 200); }
    guard.draw({ face: face, arm: arm, hum: v.phase === 'back' || v.phase === 'wait', tense: cue, jolt: cue ? t - ev.cue : -1, t: t, nod: c >= 0 ? Math.sin(t / 90) * 4 : 0 });
    beam.style.opacity = looking ? Math.min(1, Math.max(0, (t - ev.look - 70) / 90)) : 0;
    glow.style.opacity = c < 0 ? 0 : 0.3 * ease(c / 300);
    planks.forEach(function (p, j) {
      var on = j < v.planks.length, q = t - ev.creak, a = on && creakI === j && q < 420 ? Math.sin(q / 420 * Math.PI * 3) * 7 * (1 - q / 420) : 0;
      U.show(p, on); if (on) { U.put(p, X0 + (X1 - X0) * v.planks[j], 907 + (v.plank === j ? 6 : 0), a, 1.4); }
    });
    /* what is still on the table */
    var quiet = n > 1 && c < 0, can = quiet && v.atTable && v.n < v.items && !v.taking && !looking, beat = Math.sin(t / 190);
    U.show(glint, can);
    for (var k = 0; k < 4; k++) {
      var tx = 1163 + k * 58, ty = [704, 705, 702, 709][k], w = 0.66, a = v.taking && k === v.n ? ease((v.taking - 0.45) / 0.55) : 0;
      if (a) { tx += (px - 60 - tx) * a; ty += (560 - ty) * a - Math.sin(a * Math.PI) * 90; w = 0.66 - 0.2 * a; }
      if (can && k === v.n) { ty -= 16 + 8 * beat; w = 0.8 + 0.04 * beat; U.put(glint, tx, ty, 0, 0.8 + 0.1 * beat); }
      U.show(items[k], k >= v.n); U.put(items[k], tx, ty, 0, w);
    }
    /* pockets full: an arrow sways at the door until he is nearly there; harder when OK is pressed for nothing */
    var full = quiet && v.n >= v.items && v.x > 0.12, push = t - ev.full < 500 ? 2.2 : 1;
    U.show(out, full); if (full) { U.put(out, 205 - Math.abs(Math.sin(t / 330)) * 26 * push, 640, 0, 0.95); }
    /* humming: a note leaves his mouth, first to tell that it is safe */
    if ((v.phase === 'back' || v.phase === 'wait') && t >= humAt) {
      if (HUM[humI]) { if (v.phase !== 'wait' || humI % 2 === 0) { S.hum(HUM[humI]); } var note = notes[humI % 4]; note.at = t; note.h = HUM[humI]; }
      humI = (humI + 1) % HUM.length; humAt = t + 340;
    }
    notes.forEach(function (n, j) {
      var a = (t - n.at) / 1300, on = a >= 0 && a < 1 && (v.phase === 'back' || v.phase === 'wait');
      n.e.style.opacity = on ? Math.min(1, (1 - a) * 1.6) : 0;
      if (on) { U.put(n.e, 1700 + a * 90 + Math.sin(a * 7 + j) * 14, 400 - a * 170 - (n.h - 147) * 0.5, Math.sin(a * 6 + j) * 14, 0.9); }
    });
    /* the tune breaks off: every note in the air drops like a stone */
    if (cue || (looking && t - ev.cue < 700)) {
      var fall = t - ev.cue;
      notes.forEach(function (n, j) {
        var a = (ev.cue - n.at) / 1300; if (j === (humI + 3) % 4) { a = Math.min(a, 0.35); }
        if (a < 0 || a >= 1 || fall > 700) { return; }
        n.e.style.opacity = 1;
        U.put(n.e, 1700 + a * 90 + Math.sin(a * 7 + j) * 14, Math.min(880, 400 - a * 170 - (n.h - 147) * 0.5 + fall * fall * 0.0021), fall * (j % 2 ? 0.4 : -0.4), 1.25);
      });
    }
    var ph = t - ev.phew; U.show(drop, ph >= 0 && ph < 800); if (ph >= 0 && ph < 800) { U.put(drop, px - 50 * v.dir, 420 + ph * 0.09, 0, 1.2); }
    /* steps are heard exactly when a foot lands */
    var st = Math.floor(v.gone * (X1 - X0) / U.SC / U.STEP + 0.62);
    if (st !== lastStep) { lastStep = st; if (v.moving) { S.step(v.run); if (v.n > 1) { S.clink(v.n - 1); } } }
    /* one line of help, only where it is needed */
    var h = '';
    if (v.phase === 'wait') { h = arrow() + W.hintGo; }
    else if (c >= 0) { h = ''; }
    else if (n === 1 && v.atTable && v.dir > 0) { h = v.n >= v.items ? arrow(true) + W.hintFull : okTag() + W.hintTake + (v.n ? '&emsp;&emsp;' + arrow(true) + W.hintBack : ''); }
    else if (v.planks.length && v.dir > 0 && v.x > v.planks[0] - 0.2 && v.x < v.planks[0] + 0.02 && firstTime()) { h = W.hintPlank; }
    else if (n === 1 && tries <= 2 && v.x < 0.5 && v.dir > 0) { h = W.hintStop; }
    if (cue && n === 1 && tries <= 6) {   /* the word belongs to night 1; later his body and the sniff must do */
      h = '<span class="ok stop">' + W.stop + '</span>'; }
    text(hint, h); hint.style.opacity = h ? 1 : 0;
    vis(card, c > 1000);
  }

  function frame() {
    if (screen === 'play' && !dlg) { g.tick(now()); if (screen === 'play') { draw(); } }
    if (screen === 'ad') { var l = 5 - Math.floor((now() - adAt) / 1000); text(adN, String(Math.max(0, l))); if (l <= 0) { var f = adNext; adNext = null; f(); } }
  }
  (function loop() { frame(); requestAnimationFrame(loop); })();

  /* ---- keys ---- */
  function name(c) { return { 37: 'left', 39: 'right', 13: 'ok', 32: 'ok', 461: 'back', 27: 'back', 8: 'back' }[c]; }
  function key(code, repeat) {
    var k = name(code), t = now(); if (!k) { return false; }
    S.unlock();
    if (dlg) {
      if (repeat) { return true; }
      if (k === 'left' || k === 'right') { sel = k === 'left' ? 0 : 1; mark(db, sel); S.nav(); }
      else if (k === 'back' || sel === 0) { S.ok(); closeDlg(); }
      else { S.ok(); if (dlg === 'pause') { dlg = null; vis(sDlg, false); title(); } else { try { window.close(); } catch (e) { /* not allowed */ } } }
      return true;
    }
    if (screen === 'play') {
      var v = g.view(t);
      if (v.phase === 'caught') { if (!repeat && t - ev.caught > 900) { if (k === 'ok') { S.ok(); begin(); } else if (k === 'back') { title(); } } return true; }
      if (k === 'right') { g.hold(1, t, repeat); }
      if (k === 'left') { g.hold(-1, t, repeat); }
      if (k === 'ok' && !repeat) { g.take(t); }
      if (k === 'back' && !repeat) { openDlg('pause'); }
      return true;
    }
    if (repeat || t < lock) { return true; }
    if (screen === 'title') { 
      if (k === 'back') { g = null; openDlg('exit'); }
      else if (k === 'ok') { S.ok(); if (menu && sel === 1) { prog = 1; save(PROG, 1); told = {}; save(TOLD, told); } story(Math.min(prog, READY)); }
      else if (menu) { sel = k === 'left' ? 0 : 1; mark(tb, sel); S.nav(); }
    }
    else if (screen === 'story') { if (k === 'ok') { S.ok(); begin(); } else if (k === 'back') { title(); } }
    else if (screen === 'win') {
      if (k === 'left' || k === 'right') { sel = k === 'left' ? 0 : 1; mark(wb, sel); S.nav(); }
      else { S.ok(); showAd(k !== 'ok' ? title : more ? (sel === 0 ? function () { story(n + 1); } : begin) : sel === 0 ? begin : title); }
    }
    return true;
  }
  document.addEventListener('keydown', function (e) { if (key(e.keyCode, !!e.repeat)) { e.preventDefault(); } });
  document.addEventListener('keyup', function (e) { var k = name(e.keyCode); keyups = true; if (g && screen === 'play' && (k === 'left' || k === 'right')) { g.release(k === 'left' ? -1 : 1, now()); } });
  document.addEventListener('visibilitychange', function () { if (document.hidden) { S.hold(); if (screen === 'play' && !dlg && g.view(now()).phase !== 'caught') { openDlg('pause'); } } else { S.release(); } });
  function fit() { var d = document.documentElement, w = d.clientWidth, h = d.clientHeight, s = Math.min(w / 1920, h / 1080); stage.style.transform = 'translate(' + (w - 1920 * s) / 2 + 'px,' + (h - 1080 * s) / 2 + 'px) scale(' + s + ')'; }
  window.addEventListener('resize', fit); fit(); title(); lock = 0;
  window.__app = { screen: function () { return dlg || (screen === 'play' ? 'play:' + g.view(now()).phase : screen); }, state: function () { return g && g.state(now()); }, env: env };
})();
