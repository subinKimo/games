/* rules.js - THAT'S NOT RAIN. No drawing, no clock of its own: step(dt) in seconds, numbers in screen px (1920x1080).
   The bird crosses the sky, turns outside the picture and comes back. OK lets one drop go; it keeps half of the bird's
   speed, falls, and is pushed by the wind. Run out of drops before the target is done = mission failed.
   Events: turn | drop | splat{x,y,on} | hit{x,y,left,head} | block{x,y} | stun | wipe | warn | won | lost            */
(function () {
  'use strict';
  var GROUND = 930, FLY_Y = 235, G = 1150, KEEP = 0.5, EDGE = 230;
  /* All difficulty in one place.  need = splats wanted, ammo = drops, fly = speed of the bird, faster = added per crossing,
     walk = speed of the target, wind = largest sideways push, open/shut = seconds the umbrella is up / down              */
  var MS = [
    { id: 'statue',  need: 1, ammo: 3, fly: 440, faster: 0,  walk: 0,   wind: 0 },
    { id: 'car',     need: 3, ammo: 5, fly: 500, faster: 12, walk: 220, wind: 0 },
    { id: 'groom',   need: 3, ammo: 5, fly: 530, faster: 12, walk: 55,  wind: 380 },
    { id: 'stroll',  need: 3, ammo: 5, fly: 550, faster: 12, walk: 130, wind: 0, open: 1.9, shut: 2.1, peek: 0.5 },
    { id: 'cleaner', need: 3, ammo: 6, fly: 580, faster: 10, walk: 0,   wind: 0, clean: 200, wipe: 1.2, stun: 3.2 },
    { id: 'speech',  need: 4, ammo: 8, fly: 600, faster: 8, walk: 150, wind: 220, look: 1.9, away: 3.0 }
  ];
  function create(o) {
    var M = MS[o.mission], rand = o.rand || Math.random, emit = o.emit || function () {}, e = Math.min(3, Math.max(0, (o.lost || 0) - 1));
    var ease = 1 - 0.1 * e, fat = 14 * e;                               /* lost again and again: slower, a bit wider, one more drop */
    var s = { m: o.mission, id: M.id, t: 0, dir: 1, bx: -EDGE + 60, speed: M.fly * ease, ammo: M.ammo + (e > 1 ? 1 : 0), need: M.need, drops: [], cool: 0.5, wind: 0,
      tx: 960, tdir: 1, home: 960, umb: false, umbT: 0, peek: false, marks: [], used: 0, heads: 0, over: '', passes: 0,
      cx: 300, cdir: 1, cstun: 0, cwipe: 0, gx: 960, gaway: 0, gT: 2.2, shock: 0 };
    if (M.id === 'statue') { s.tx = s.home = 1010; }
    if (M.id === 'car') { s.tx = 1500; s.tdir = -1; }
    if (M.id === 'groom') { s.tx = s.home = 880; newWind(); }
    if (M.id === 'stroll') { s.umb = true; s.umbT = M.open; s.tx = 700; }
    if (M.id === 'speech') { s.gx = 960; newWind(); }
    function newWind() { if (M.wind) { var w = (0.45 + 0.55 * rand()) * M.wind * (1 - 0.12 * e); s.wind = (rand() < 0.5 ? -1 : 1) * w; } }

    /* boxes from top to bottom; on = what the drop lands on */
    function boxes() {
      var x = s.tx, b = [];
      if (s.id === 'statue' || s.id === 'cleaner') {
        if (s.id === 'cleaner') { b.push({ on: 'cleaner', x: s.cx, w: 120, top: 640 }); }
        b.push({ on: 'target', head: 1, x: x, w: 120 + fat, top: 455 }, { on: 'target', x: x, w: 170 + fat, top: 590 });
      }
      else if (s.id === 'car') { b.push({ on: 'target', head: 1, x: x - 20 * s.tdir, w: 120 + fat, top: 590 }, { on: 'target', x: x, w: 330 + fat, top: 770 }); }
      else {
        if (s.id === 'stroll' && s.umb) { b.push({ on: 'umbrella', x: x, w: 300, top: 520 }); }
        if (s.id === 'speech') { b.push({ on: 'umbrella', x: s.gx, w: 270, top: 500 }); }
        if (s.id === 'groom') { b.push({ on: 'bride', x: x + 235, w: 150, top: 640 }); }
        b.push({ on: 'target', head: 1, x: x, w: 120 + fat, top: 590 }, { on: 'target', x: x, w: 170 + fat, top: 710 });
      }
      return b;
    }
    /* where a drop let go now would be after each step, wind included */
    function path(x, dir, wind) {
      var p = [], d = { x: x, y: FLY_Y + 60, vx: dir * s.speed * KEEP, vy: 60 };
      while (d.y < GROUND) { move(d, 1 / 60, wind); p.push([d.x, d.y]); }
      return p;
    }
    function move(d, dt, wind) { d.vx += wind * dt; d.vy += G * dt; d.x += d.vx * dt; d.y += d.vy * dt; }
    function drop() {
      if (s.over || s.ammo < 1 || s.cool > 0 || s.bx < 40 || s.bx > 1880) { return false; }
      s.ammo--; s.used++; s.cool = 0.45;
      s.drops.push({ x: s.bx, y: FLY_Y + 60, vx: s.dir * s.speed * KEEP, vy: 60 });
      emit('drop', {}); return true;
    }
    function land(d) {
      var B = boxes(), i, b;
      for (i = 0; i < B.length; i++) {
        b = B[i];
        if (Math.abs(d.x - b.x) > b.w / 2 || d.y < b.top || d.y > b.top + 70) { continue; }
        if (b.on === 'umbrella' || b.on === 'bride') { emit('block', { x: d.x, y: b.top, on: b.on }); return true; }
        if (b.on === 'cleaner') { s.cstun = M.stun; s.cwipe = 0; emit('stun', { x: d.x, y: b.top }); return true; }
        s.need--; s.shock = 1.1; if (b.head) { s.heads++; }
        s.marks.push({ dx: d.x - s.tx, y: b.top + (b.head ? 18 : 40), head: !!b.head });
        emit('hit', { x: d.x, y: b.top, head: !!b.head, left: s.need });
        if (s.need <= 0) { s.over = 'won'; emit('won', {}); }
        return true;
      }
      if (d.y >= GROUND) { emit('splat', { x: d.x, y: GROUND }); return true; }
      return d.x < -80 || d.x > 2000;
    }
    function step(dt) {
      var i, d;
      s.t += dt; s.cool -= dt; s.shock -= dt;
      s.bx += s.dir * s.speed * dt;
      if (s.bx > 1920 + EDGE || s.bx < -EDGE) {
        s.dir = -s.dir; s.bx = s.dir > 0 ? -EDGE : 1920 + EDGE; s.speed += M.faster; s.passes++;
        if (!s.drops.length) { newWind(); }
        emit('turn', { wind: s.wind });
      }
      /* target; it stops for a moment in horror when hit */
      if (s.shock <= 0 && !s.over) {
        if (s.id === 'car') { s.tx += s.tdir * M.walk * ease * dt; if (s.tx < 330 || s.tx > 1590) { s.tdir = s.tx < 960 ? 1 : -1; } }
        if (s.id === 'groom') { s.tx = s.home + Math.sin(s.t * 0.9) * M.walk; }
        if (s.id === 'stroll' || s.id === 'speech') { s.tx += s.tdir * M.walk * ease * dt; if (s.tx < 420 || s.tx > 1500) { s.tdir = s.tx < 960 ? 1 : -1; } }
      }
      if (s.id === 'stroll') {
        s.umbT -= dt; s.peek = s.umb && s.umbT < M.peek;
        if (s.umbT <= 0) { s.umb = !s.umb; s.umbT = s.umb ? M.open : M.shut * (1 + 0.12 * e); emit(s.umb ? 'open' : 'shut', {}); }
      }
      if (s.id === 'cleaner' && !s.over) {
        if (s.cstun > 0) { s.cstun -= dt; }
        else if (s.cwipe > 0) { s.cwipe -= dt; if (s.cwipe <= 0 && s.marks.length) { s.marks.shift(); s.need++; emit('wipe', {}); } }
        else {
          var was = s.cx; s.cx += s.cdir * M.clean * ease * dt;
          if (s.marks.length && (was - s.tx) * (s.cx - s.tx) <= 0) { s.cwipe = M.wipe; }
          if (s.cx < 240 || s.cx > 1690) { s.cdir = s.cx < 960 ? 1 : -1; }
        }
      }
      if (s.id === 'speech') {
        s.gT -= dt; if (s.gT <= 0) { s.gaway = s.gaway ? 0 : 1; s.gT = s.gaway ? M.away * (1 + 0.12 * e) : M.look; emit('guard', { away: s.gaway }); }
        var to = s.gaway ? s.gx : s.tx + s.tdir * 30, g = to - s.gx, v = 300 * dt; if (s.gaway) { g = 0; }
        s.gx += Math.abs(g) < v ? g : (g > 0 ? v : -v);
      }
      for (i = s.drops.length - 1; i >= 0; i--) { d = s.drops[i]; move(d, dt, s.wind); if (!s.over && land(d)) { s.drops.splice(i, 1); } }
      if (!s.over && s.ammo < 1 && !s.drops.length) { s.over = 'lost'; emit('lost', {}); }
    }
    return { s: s, step: step, drop: drop, path: path, boxes: boxes };
  }
  var R = { create: create, MS: MS, GROUND: GROUND, FLY_Y: FLY_Y };
  if (typeof module !== 'undefined') { module.exports = R; } else { window.RULES = R; }
})();
