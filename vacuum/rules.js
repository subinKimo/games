/* DUST YOURSELF - rules only. No drawing, no clock, no sound.
   RULES.create({room, lost, rand, emit}) -> { s, step(dt, {left,right,up,down}) } */
(function (root) {
  'use strict';

  /* ------------------------------------------------------------------ */
  /* TUNING: every knob lives here                                       */
  /* ------------------------------------------------------------------ */
  var T = {
    R: 55,                 // robot radius (110px on a 1920 screen)
    FX0: 130, FY0: 180, FX1: 1790, FY1: 1000,   // floor rectangle
    ACC: 850,              // push while a key is held (px/s^2)
    DRAG: 2.2,             // slide drag (1/s). top speed = ACC/DRAG = 386
    STOP: 8,               // below this speed with no key: stand still
    BOUNCE: 0.55,          // how much speed survives a bump
    SUB: 1 / 120,          // physics sub step (s) -> under 4px per step

    CORD_R: 38,            // closer than this to a cord: snagged
    CORD_FREE: 120,        // farther than this: cord lets go
    CORD_DRAG: 7,          // drag while snagged
    CORD_ACC: 0.9,         // push factor while snagged (top speed about 109)

    SILL_V: 220,           // speed needed across a door bump (about 55px of run-up from a stop)
    SILL_KEEP: 0.7,        // speed kept after hopping it
    SILL_BACK: 0.6,        // bounce back factor when too slow
    SILL_MINBACK: 300,     // thrown back at least this fast: holding the key gives a real second run
    SILL_SOFT: 0.85,       // every failed hit makes the bumps of this try this much easier
    SILL_SOFT_MIN: 0.6,

    SEE_RANGE: 520,        // how far the owner sees
    SEE_HALF: 0.5,         // half angle of the view cone (rad)
    NOTICE_T: 0.6,       // seconds in view before caught
    NOTICE_COOL: 0.8,      // seconds for the meter to cool down
    OWNER_R: 60,
    OWNER_SPEED: 140,
    OWNER_TURN: 2.6,       // rad/s
    CAUGHT_T: 1.6,         // length of the carried-back moment
    SAFE_T: 1.2,           // can not be seen right after being put back

    PRESS_WARN: 1.6,       // warning before CLEAN starts
    CLEAN_T: 3.0,          // seconds of forced cleaning
    CLEAN_GRACE: 0.9,      // owner ignores you right after cleaning
    CLEAN_ACC: 0.85,

    DUST_PICK: 50,
    EXIT_DEPTH: 80,
    MAT_IN: 44,            // the door mat reaches this far past the exit rect, into the room
    MAT_PAD: 8,            // and sits this far inside it on the other three sides

    EASE_AFTER: 2,         // losses in one room before it gets easier
    EASE_MAX: 3,
    EASE_BATT: 0.3,        // + battery per ease step
    EASE_SILL: 0.12,       // - bump speed per ease step
    EASE_RANGE: 0.1,       // - view range per ease step
    EASE_NOTICE: 0.3       // + notice time per ease step
  };

  /* ------------------------------------------------------------------ */
  /* ROOMS (grid: 10 x 5 cells of 166 x 164 on the floor rectangle)      */
  /* ------------------------------------------------------------------ */
  function C(c) { return 130 + 166 * c; }
  function Y(r) { return 180 + 164 * r; }
  function B(c, r, w, h, kind) {
    return { x: C(c) + 8, y: Y(r) + 8, w: 166 * w - 16, h: 164 * h - 16, kind: kind };
  }
  function P(x, y, w, h, kind, low) {
    return { x: x, y: y, w: w, h: h, kind: kind, low: !!low };
  }
  var PI = Math.PI, LEFT = PI, UP = -PI / 2, DOWN = PI / 2, RIGHT = 0;

  /* route: for sim.js only. [x, y, flag]
     'h' = safe hiding spot (wait here), 'r' = start of a run-up, 'x' = charge at this (no braking) */
  var ROOMS = [
    { // 0: just slide to the door
      name: 'LIVING ROOM', tip: 0, battery: 40, start: [213, 918],
      exit: { x: 1710, y: 200, w: 80, h: 124, side: 'R' },
      solids: [B(2, 2, 2, 3, 'sofa'), B(5, 0, 2, 3, 'shelf'), B(8, 2, 1, 3, 'piano')],
      covers: [], cords: [], sills: [], owner: null, press: null,
      dust: [[213, 600], [300, 300], [600, 290], [620, 430], [877, 600], [1100, 800],
             [1375, 520], [1560, 300], [1707, 700], [1707, 900]],
      route: [[213, 918], [240, 400], [400, 290], [820, 290], [877, 430], [877, 760],
              [1375, 760], [1375, 300], [1735, 262]]
    },
    { // 1: cords
      name: 'STUDY', tip: 1, battery: 23, start: [213, 590],
      exit: { x: 1710, y: 528, w: 80, h: 124, side: 'R' },
      solids: [B(2, 1, 1, 2, 'desk'), B(4, 2, 2, 2, 'tv'), B(7, 0, 1, 3, 'shelf'),
               P(1540, 730, 80, 80, 'lamp')],
      covers: [],
      cords: [[[545, 186], [545, 352]], [[960, 994], [960, 828]], [[1450, 640], [1545, 740]]],
      sills: [], owner: null, press: null,
      dust: [[379, 262], [711, 262], [1043, 300], [880, 918], [1043, 918], [1560, 500],
             [1209, 590], [545, 900], [1375, 820], [1680, 300]],
      route: [[213, 590], [400, 760], [711, 760], [711, 420], [1209, 420], [1209, 790],
              [1400, 900], [1620, 900], [1720, 780], [1735, 590]]
    },
    { // 2: door bumps
      name: 'HALLWAY', tip: 2, battery: 26, start: [213, 262],
      sillV: 180,            // the room that teaches bumps: the most forgiving ones
      exit: { x: 1710, y: 810, w: 80, h: 124, side: 'R' },
      solids: [
        P(613, 180, 30, 434, 'wall'), P(613, 894, 30, 106, 'wall'),
        P(1111, 180, 30, 106, 'wall'), P(1111, 566, 30, 434, 'wall'),
        P(1141, 657, 260, 30, 'wall'), P(1681, 657, 109, 30, 'wall'),
        P(304, 352, 309, 148, 'box'), P(643, 188, 143, 320, 'wardrobe'),
        P(968, 680, 143, 312, 'shelf'), B(8, 0, 1, 1, 'plant')
      ],
      covers: [], cords: [],
      sills: [{ axis: 'x', p: 628, a: 614, b: 894 }, { axis: 'x', p: 1126, a: 286, b: 566 },
              { axis: 'y', p: 672, a: 1401, b: 1681 }],
      owner: null, press: null,
      dust: [[213, 600], [450, 754], [420, 262], [500, 918], [720, 918], [900, 300],
             [1040, 262], [1300, 262], [1700, 262], [1700, 540], [1250, 850], [1420, 920]],
      route: [[213, 262], [213, 700], [250, 754, 'r'], [800, 754, 'x'], [900, 560],
              [880, 426, 'r'], [1300, 426, 'x'], [1541, 420, 'r'], [1541, 850, 'x'], [1735, 872]]
    },
    { // 3: the owner
      name: 'BEDROOM', tip: 3, battery: 54, start: [213, 918],
      exit: { x: 1710, y: 200, w: 80, h: 124, side: 'R' },
      solids: [B(0, 0, 2, 2, 'wardrobe'), B(7, 0, 1, 1, 'stand')],
      covers: [B(2, 3, 2, 2, 'table'), B(4, 0, 3, 2, 'bed')],
      cords: [], sills: [],
      owner: { x: 1043, y: 700, a: LEFT, script: [
        ['look', LEFT, 1.6], ['look', UP, 1.4], ['go', 1541, 700],
        ['look', UP, 1.5], ['look', RIGHT, 1.0], ['look', DOWN, 1.0], ['go', 1043, 700]
      ] },
      press: null,
      dust: [[379, 754], [628, 836], [628, 590], [960, 300], [1130, 400], [877, 860],
             [1209, 900], [1500, 880], [1700, 600], [1375, 560], [1620, 262]],
      route: [[213, 918], [420, 900], [700, 770, 'h'], [800, 590], [900, 440], [1200, 420, 'h'],
              [1375, 426], [1520, 420], [1600, 300], [1735, 262]]
    },
    { // 4: the CLEAN button
      name: 'KITCHEN', tip: 4, battery: 35, start: [213, 262],
      exit: { x: 1710, y: 856, w: 80, h: 124, side: 'R' },
      solids: [B(3, 0, 5, 1, 'counter'), B(9, 0, 1, 1, 'fridge'), B(6, 2, 2, 1, 'island')],
      covers: [B(2, 2, 2, 2, 'table')],
      cords: [], sills: [],
      owner: { x: 1043, y: 440, a: UP, script: [
        ['look', UP, 2.2], ['look', DOWN, 1.6], ['look', LEFT, 1.2], ['look', DOWN, 1.2]
      ] },
      press: { first: 5, every: 8 },
      dust: [[560, 600], [700, 740], [379, 426], [300, 800], [900, 600], [1000, 800],
             [900, 918], [1300, 800], [1500, 918], [1560, 420], [1700, 600], [1300, 426], [520, 262]],
      route: [[213, 262], [260, 600], [700, 780, 'h'], [860, 918], [1300, 918], [1735, 918]]
    },
    { // 5: everything, and the front door
      name: 'FRONT DOOR', tip: -1, battery: 28, start: [213, 918],
      exit: { x: 1520, y: 180, w: 220, h: 80, side: 'T' },
      solids: [
        P(1443, 180, 30, 434, 'wall'), P(1443, 894, 30, 106, 'wall'),
        B(2, 0, 2, 2, 'wardrobe'), P(380, 700, 80, 80, 'lamp'), P(1110, 850, 80, 80, 'lamp'),
        P(1490, 580, 100, 60, 'shoe', true), P(1650, 380, 100, 60, 'shoe', true)
      ],
      covers: [B(3, 3, 2, 2, 'table')],
      cords: [[[420, 994], [420, 780]], [[1150, 994], [1150, 930]]],
      sills: [{ axis: 'x', p: 1458, a: 614, b: 894 }],
      /* jitter: this owner lingers 35% longer or shorter each look, so the rhythm must be watched, not counted */
      owner: { x: 1043, y: 400, a: LEFT, jitter: 0.35, script: [
        ['look', LEFT, 1.3], ['look', DOWN, 1.5], ['go', 1300, 400],
        ['look', DOWN, 1.6], ['look', RIGHT, 0.9], ['go', 1043, 400]
      ] },
      press: { first: 7, every: 9 },
      dust: [[700, 800], [860, 900], [300, 400], [213, 640], [900, 590], [1100, 640],
             [1320, 620], [620, 590], [1600, 900], [1730, 600], [1550, 400]],
      route: [[213, 918], [290, 620], [530, 620], [610, 770], [800, 750, 'h'],
              [1570, 750, 'x'], [1690, 700], [1690, 560], [1545, 470], [1630, 235]]
    }
  ];

  /* ------------------------------------------------------------------ */
  /* geometry helpers                                                    */
  /* ------------------------------------------------------------------ */
  function angDiff(a, b) {
    var d = (b - a) % (2 * PI);
    if (d > PI) d -= 2 * PI;
    if (d < -PI) d += 2 * PI;
    return d;
  }
  function segDist(px, py, ax, ay, bx, by) {
    var dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy, t = 0;
    if (l2 > 0) {
      t = ((px - ax) * dx + (py - ay) * dy) / l2;
      if (t < 0) t = 0; else if (t > 1) t = 1;
    }
    var qx = ax + dx * t - px, qy = ay + dy * t - py;
    return Math.sqrt(qx * qx + qy * qy);
  }
  function cordDist(cord, x, y) {
    var j, d, best = 1e9;
    for (j = 0; j < cord.length - 1; j++) {
      d = segDist(x, y, cord[j][0], cord[j][1], cord[j + 1][0], cord[j + 1][1]);
      if (d < best) best = d;
    }
    return best;
  }
  function rayRect(ox, oy, dx, dy, r) {
    var t0 = 0, t1 = 1e9, a, b, tmp;
    if (Math.abs(dx) < 1e-9) {
      if (ox < r.x || ox > r.x + r.w) return -1;
    } else {
      a = (r.x - ox) / dx; b = (r.x + r.w - ox) / dx;
      if (a > b) { tmp = a; a = b; b = tmp; }
      if (a > t0) t0 = a;
      if (b < t1) t1 = b;
    }
    if (Math.abs(dy) < 1e-9) {
      if (oy < r.y || oy > r.y + r.h) return -1;
    } else {
      a = (r.y - oy) / dy; b = (r.y + r.h - oy) / dy;
      if (a > b) { tmp = a; a = b; b = tmp; }
      if (a > t0) t0 = a;
      if (b < t1) t1 = b;
    }
    if (t0 > t1) return -1;
    return t0;
  }
  /* distance a look travels from (ox,oy) along ang before a wall or tall furniture stops it */
  function castRay(room, ox, oy, ang, maxd) {
    var dx = Math.cos(ang), dy = Math.sin(ang), t = maxd, i, h, so = room.solids;
    if (dx > 1e-9) t = Math.min(t, (T.FX1 - ox) / dx);
    else if (dx < -1e-9) t = Math.min(t, (T.FX0 - ox) / dx);
    if (dy > 1e-9) t = Math.min(t, (T.FY1 - oy) / dy);
    else if (dy < -1e-9) t = Math.min(t, (T.FY0 - oy) / dy);
    for (i = 0; i < so.length; i++) {
      if (so[i].low) continue;
      h = rayRect(ox, oy, dx, dy, so[i]);
      if (h >= 0 && h < t) t = h;
    }
    return t < 0 ? 0 : t;
  }
  /* does the straight line from (x0,y0) to (x1,y1) go over a door bump? */
  function sillBetween(room, x0, y0, x1, y1) {
    var j, sl, t, c;
    for (j = 0; j < room.sills.length; j++) {
      sl = room.sills[j];
      if (sl.axis === 'x') {
        if ((x0 < sl.p) !== (x1 < sl.p)) {
          t = (sl.p - x0) / (x1 - x0); c = y0 + t * (y1 - y0);
          if (c > sl.a - T.R && c < sl.b + T.R) return true;
        }
      } else if ((y0 < sl.p) !== (y1 < sl.p)) {
        t = (sl.p - y0) / (y1 - y0); c = x0 + t * (x1 - x0);
        if (c > sl.a - T.R && c < sl.b + T.R) return true;
      }
    }
    return false;
  }
  function inCover(room, x, y) {
    var i, c, m = 15;
    for (i = 0; i < room.covers.length; i++) {
      c = room.covers[i];
      if (x > c.x + m && x < c.x + c.w - m && y > c.y + m && y < c.y + c.h - m) return true;
    }
    return false;
  }
  function sightRange(s) { return T.SEE_RANGE * (1 - T.EASE_RANGE * s.se); }
  /* pure line of sight from the owner to a point (ignores hiding) */
  function seeFrom(room, o, range, x, y) {
    var dx = x - o.x, dy = y - o.y, d = Math.sqrt(dx * dx + dy * dy);
    if (d > range) return false;
    var a = Math.atan2(dy, dx);
    if (Math.abs(angDiff(o.a, a)) > T.SEE_HALF) return false;
    return castRay(room, o.x, o.y, a, d) >= d - 1;
  }
  function canSee(s, x, y) {
    if (!s.owner) return false;
    return seeFrom(s.room, s.owner, sightRange(s), x, y);
  }
  /* view cone as a flat polygon [ox,oy,x0,y0,x1,y1,...] */
  function cone(s, n) {
    var o = s.owner, out = [], i, a, d, rg;
    if (!o) return out;
    rg = sightRange(s);
    out.push(o.x, o.y);
    for (i = 0; i <= n; i++) {
      a = o.a - T.SEE_HALF + 2 * T.SEE_HALF * i / n;
      d = castRay(s.room, o.x, o.y, a, rg);
      out.push(o.x + Math.cos(a) * d, o.y + Math.sin(a) * d);
    }
    return out;
  }

  /* ------------------------------------------------------------------ */
  /* one game of one room                                                */
  /* ------------------------------------------------------------------ */
  function create(o) {
    o = o || {};
    var room = (typeof o.room === 'number') ? ROOMS[o.room] : o.room;
    var lost = o.lost || 0;
    var rand = o.rand || Math.random;
    var emit = o.emit || function () {};
    var ease = Math.min(T.EASE_MAX, Math.max(0, lost - T.EASE_AFTER));
    var R = T.R, i;

    var s = {
      room: room, ease: ease, se: ease,
      x: room.start[0], y: room.start[1], vx: 0, vy: 0, heading: 0,
      phase: 'play',            // play | caught | asleep | won
      t: 0,
      battMax: room.battery * (1 + T.EASE_BATT * ease), batt: 0,
      dust: [], dustN: 0,
      snag: -1, hidden: false, seen: false, notice: 0, grace: 0, hop: 0,
      caught: 0, pt: 0, cx: 0, cy: 0, auto: false, sillK: 1,
      owner: null, clean: null
    };
    s.batt = s.battMax;
    for (i = 0; i < room.dust.length; i++) s.dust.push(false);
    if (room.owner) s.owner = { x: room.owner.x, y: room.owner.y, a: room.owner.a, i: 0, t: 0, dur: 0, walk: 0 };
    if (room.press) s.clean = { mode: 'idle', t: room.press.first + rand() * 1.5 };

    function resetOwner() {
      var ow = s.owner;
      if (!ow) return;
      ow.x = room.owner.x; ow.y = room.owner.y; ow.a = room.owner.a; ow.i = 0; ow.t = 0; ow.dur = 0;
    }
    function caught() {
      s.phase = 'caught'; s.pt = T.CAUGHT_T; s.cx = s.x; s.cy = s.y;
      s.vx = 0; s.vy = 0; s.snag = -1; s.notice = 1; s.caught++;
      s.se = Math.min(T.EASE_MAX, s.ease + Math.floor(s.caught / 3));
      emit('caught');
    }
    function putBack() {
      s.x = room.start[0]; s.y = room.start[1]; s.vx = 0; s.vy = 0;
      s.phase = 'play'; s.notice = 0; s.seen = false; s.hidden = false; s.grace = T.SAFE_T;
      resetOwner();
      emit('return');
    }

    function hitRect(r) {
      var nx = s.x < r.x ? r.x : (s.x > r.x + r.w ? r.x + r.w : s.x);
      var ny = s.y < r.y ? r.y : (s.y > r.y + r.h ? r.y + r.h : s.y);
      var dx = s.x - nx, dy = s.y - ny, d2 = dx * dx + dy * dy;
      if (d2 >= R * R) return 0;
      var d = Math.sqrt(d2), ux, uy, pen;
      if (d > 0.0001) {
        ux = dx / d; uy = dy / d; pen = R - d;
      } else {
        var l = s.x - r.x, rt = r.x + r.w - s.x, tp = s.y - r.y, bt = r.y + r.h - s.y;
        var m = Math.min(l, rt, tp, bt);
        if (m === l) { ux = -1; uy = 0; }
        else if (m === rt) { ux = 1; uy = 0; }
        else if (m === tp) { ux = 0; uy = -1; }
        else { ux = 0; uy = 1; }
        pen = R + m;
      }
      s.x += ux * pen; s.y += uy * pen;
      var vn = s.vx * ux + s.vy * uy;
      if (vn < 0) {
        s.vx -= (1 + T.BOUNCE) * vn * ux;
        s.vy -= (1 + T.BOUNCE) * vn * uy;
        return -vn;
      }
      return 0;
    }

    function straightTo(x, y) {
      var dx = x - s.x, dy = y - s.y, d = Math.sqrt(dx * dx + dy * dy);
      if (sillBetween(room, s.x, s.y, x, y)) return false;
      if (d < 1) return true;
      return castRay(room, s.x, s.y, Math.atan2(dy, dx), d) >= d - 1;
    }

    /* next step of the owner's script. In rooms with owner.jitter the real owner lingers a
       little longer or shorter each time (pure = a forecast: use the plain script times) */
    function ownerNext(ow, pure) {
      var sc = room.owner.script, jit = room.owner.jitter || 0, op;
      ow.i = (ow.i + 1) % sc.length; ow.t = 0; ow.dur = 0;
      op = sc[ow.i];
      if (op[0] === 'look' && jit > 0 && !pure) ow.dur = op[2] * (1 + jit * (2 * rand() - 1));
    }
    function ownerStep(ow, h, pure) {
      var sc = room.owner.script, op = sc[ow.i], ta, dx, dy, d, m, df, mx;
      if (op[0] === 'go') {
        dx = op[1] - ow.x; dy = op[2] - ow.y; d = Math.sqrt(dx * dx + dy * dy);
        if (d < 4) { ownerNext(ow, pure); return; }
        ta = Math.atan2(dy, dx);
      } else {
        ta = op[1];
      }
      df = angDiff(ow.a, ta); mx = T.OWNER_TURN * h;
      if (df > mx) df = mx; else if (df < -mx) df = -mx;
      ow.a += df;
      if (ow.a > PI) ow.a -= 2 * PI; else if (ow.a < -PI) ow.a += 2 * PI;
      df = Math.abs(angDiff(ow.a, ta));
      if (op[0] === 'go') {
        if (df < 0.5) {
          m = Math.min(d, T.OWNER_SPEED * h);
          ow.x += dx / d * m; ow.y += dy / d * m; ow.walk += m;
        }
      } else if (df < 0.06) {
        ow.t += h;
        if (ow.t >= (ow.dur > 0 ? ow.dur : op[2])) ownerNext(ow, pure);
      }
    }

    function sub(h, inp) {
      var j, imp = 0, v, d, dx, dy, cl = s.clean, ow = s.owner;
      s.t += h; s.batt -= h;
      if (s.hop > 0) s.hop -= h;
      if (s.grace > 0) s.grace -= h;

      /* the CLEAN button cycle */
      if (cl) {
        cl.t -= h;
        if (cl.t <= 0) {
          if (cl.mode === 'idle') { cl.mode = 'warn'; cl.t = T.PRESS_WARN; emit('warn'); }
          else if (cl.mode === 'warn') { cl.mode = 'on'; cl.t = T.CLEAN_T; s.notice = 0; emit('clean'); }
          else { cl.mode = 'idle'; cl.t = room.press.every; s.grace = T.CLEAN_GRACE; emit('cleanend'); }
        }
      }
      var auto = !!(cl && cl.mode === 'on');
      s.auto = auto;

      /* who is steering */
      var ix = 0, iy = 0, accK = 1;
      if (auto) {
        var best = -1, bd = 1e18;
        for (j = 0; j < room.dust.length; j++) {
          if (s.dust[j]) continue;
          dx = room.dust[j][0] - s.x; dy = room.dust[j][1] - s.y; d = dx * dx + dy * dy;
          /* only dust it can drive straight to: no rubbing on walls, no hammering door bumps */
          if (d < bd && straightTo(room.dust[j][0], room.dust[j][1])) { bd = d; best = j; }
        }
        if (best >= 0) { ix = room.dust[best][0] - s.x; iy = room.dust[best][1] - s.y; }
        else { ix = Math.cos(s.t * 3); iy = Math.sin(s.t * 3); }
        accK = T.CLEAN_ACC;
      } else {
        ix = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
        iy = (inp.down ? 1 : 0) - (inp.up ? 1 : 0);
      }
      var il = Math.sqrt(ix * ix + iy * iy);
      if (il > 0) { ix /= il; iy /= il; }

      /* slide */
      var sn = s.snag >= 0;
      var acc = T.ACC * accK * (sn ? T.CORD_ACC : 1);
      var f = Math.exp(-(sn ? T.CORD_DRAG : T.DRAG) * h);
      s.vx = (s.vx + ix * acc * h) * f;
      s.vy = (s.vy + iy * acc * h) * f;
      v = Math.sqrt(s.vx * s.vx + s.vy * s.vy);
      if (il === 0 && v < T.STOP) { s.vx = 0; s.vy = 0; v = 0; }
      if (v > 20) s.heading = Math.atan2(s.vy, s.vx);
      var px = s.x, py = s.y;
      s.x += s.vx * h; s.y += s.vy * h;

      /* furniture and walls */
      for (j = 0; j < room.solids.length; j++) {
        d = hitRect(room.solids[j]);
        if (d > imp) imp = d;
      }
      if (s.x < T.FX0 + R) { s.x = T.FX0 + R; if (s.vx < 0) { if (-s.vx > imp) imp = -s.vx; s.vx = -s.vx * T.BOUNCE; } }
      if (s.x > T.FX1 - R) { s.x = T.FX1 - R; if (s.vx > 0) { if (s.vx > imp) imp = s.vx; s.vx = -s.vx * T.BOUNCE; } }
      if (s.y < T.FY0 + R) { s.y = T.FY0 + R; if (s.vy < 0) { if (-s.vy > imp) imp = -s.vy; s.vy = -s.vy * T.BOUNCE; } }
      if (s.y > T.FY1 - R) { s.y = T.FY1 - R; if (s.vy > 0) { if (s.vy > imp) imp = s.vy; s.vy = -s.vy * T.BOUNCE; } }

      /* the owner is in the way too */
      var touch = false;
      if (ow) {
        dx = s.x - ow.x; dy = s.y - ow.y; d = Math.sqrt(dx * dx + dy * dy);
        if (d < R + T.OWNER_R) {
          touch = true;
          if (d < 0.001) { dx = 1; dy = 0; d = 1; }
          var ux = dx / d, uy = dy / d, pen = R + T.OWNER_R - d;
          s.x += ux * pen; s.y += uy * pen;
          var vn = s.vx * ux + s.vy * uy;
          if (vn < 0) { s.vx -= (1 + T.BOUNCE) * vn * ux; s.vy -= (1 + T.BOUNCE) * vn * uy; if (-vn > imp) imp = -vn; }
        }
      }
      if (imp > 0) emit('bump', imp);

      /* door bumps: need speed straight across. Easier in the room that teaches them (room.sillV),
         easier after each failed hit (s.sillK), easier after losing the room a few times (ease) */
      var need = (room.sillV || T.SILL_V) * s.sillK * (1 - T.EASE_SILL * ease);
      for (j = 0; j < room.sills.length; j++) {
        var sl = room.sills[j];
        if (sl.axis === 'x') {
          if (((px < sl.p) !== (s.x < sl.p)) && s.y > sl.a && s.y < sl.b) {
            if (Math.abs(s.vx) >= need) { s.vx *= T.SILL_KEEP; s.hop = 0.3; emit('hop'); }
            else {
              s.sillK = Math.max(T.SILL_SOFT_MIN, s.sillK * T.SILL_SOFT);
              s.x = px;
              s.vx = -s.vx * T.SILL_BACK;
              if (Math.abs(s.vx) < T.SILL_MINBACK) s.vx = (px < sl.p ? -1 : 1) * T.SILL_MINBACK;
              emit('thud');
            }
          }
        } else {
          if (((py < sl.p) !== (s.y < sl.p)) && s.x > sl.a && s.x < sl.b) {
            if (Math.abs(s.vy) >= need) { s.vy *= T.SILL_KEEP; s.hop = 0.3; emit('hop'); }
            else {
              s.sillK = Math.max(T.SILL_SOFT_MIN, s.sillK * T.SILL_SOFT);
              s.y = py;
              s.vy = -s.vy * T.SILL_BACK;
              if (Math.abs(s.vy) < T.SILL_MINBACK) s.vy = (py < sl.p ? -1 : 1) * T.SILL_MINBACK;
              emit('thud');
            }
          }
        }
      }

      /* cords */
      if (s.snag < 0) {
        for (j = 0; j < room.cords.length; j++) {
          if (cordDist(room.cords[j], s.x, s.y) < T.CORD_R) { s.snag = j; emit('snag'); break; }
        }
      } else if (cordDist(room.cords[s.snag], s.x, s.y) > T.CORD_FREE) {
        s.snag = -1; emit('unsnag');
      }

      /* dust */
      for (j = 0; j < room.dust.length; j++) {
        if (s.dust[j]) continue;
        dx = room.dust[j][0] - s.x; dy = room.dust[j][1] - s.y;
        if (dx * dx + dy * dy < T.DUST_PICK * T.DUST_PICK) { s.dust[j] = true; s.dustN++; emit('dust', j); }
      }

      /* the door */
      var e = room.exit, em = matRect(room);
      if ((s.x >= e.x && s.x <= e.x + e.w && s.y >= e.y && s.y <= e.y + e.h) ||
          (s.x >= em.x && s.x <= em.x + em.w && s.y >= em.y && s.y <= em.y + em.h)) {
        s.phase = 'won'; emit('win'); return;
      }

      /* the owner looks around */
      s.hidden = inCover(room, s.x, s.y);
      if (ow) {
        if (!cl || cl.mode === 'idle') ownerStep(ow, h);
        var was = s.seen;
        s.seen = !auto && !s.hidden && s.grace <= 0 && canSee(s, s.x, s.y);
        if (s.seen) {
          if (!was) emit('spot');
          s.notice += h / (T.NOTICE_T * (1 + T.EASE_NOTICE * s.se));
        } else {
          s.notice -= h / T.NOTICE_COOL;
          if (s.notice < 0) s.notice = 0;
        }
        if (s.notice >= 1 || (touch && !auto && s.grace <= 0)) { caught(); return; }
      }

      /* battery */
      if (s.batt <= 0) {
        s.batt = 0; s.phase = 'asleep'; s.vx = 0; s.vy = 0; s.snag = -1; emit('sleep');
      }
    }

    function step(dt, inp) {
      inp = inp || {};
      if (!(dt > 0)) return;
      if (s.phase === 'won' || s.phase === 'asleep') return;
      if (s.phase === 'caught') {
        s.pt -= dt;
        if (s.pt <= 0) putBack();
        return;
      }
      var n = Math.ceil(dt / T.SUB), h = dt / n, k;
      for (k = 0; k < n; k++) {
        sub(h, inp);
        if (s.phase !== 'play') break;
      }
    }

    /* where the owner will be over the next dur seconds (for pretend players who have learned the rhythm) */
    function forecast(dur, dtf) {
      var out = [], ow = s.owner, c, t;
      if (!ow) return out;
      dtf = dtf || 0.1;
      c = { x: ow.x, y: ow.y, a: ow.a, i: ow.i, t: ow.t, dur: 0, walk: 0 };   /* dur 0: a watcher does not know today's linger */
      for (t = 0; t <= dur + 1e-6; t += dtf) {
        out.push({ x: c.x, y: c.y, a: c.a });
        ownerStep(c, dtf, true);
      }
      return out;
    }

    return { s: s, step: step, forecast: forecast };
  }

  /* the door mat: the one rect both the picture and the win test use */
  function matRect(room) {
    var e = room.exit, p = T.MAT_PAD, n = T.MAT_IN;
    if (e.side === 'R') return { x: e.x - n, y: e.y + p, w: e.w + n - p, h: e.h - 2 * p };
    if (e.side === 'T') return { x: e.x + p, y: e.y + p, w: e.w - 2 * p, h: e.h + n - p };
    return { x: e.x + p, y: e.y - n, w: e.w - 2 * p, h: e.h + n - p };
  }

  var RULES = {
    T: T, ROOMS: ROOMS, create: create, matRect: matRect,
    castRay: castRay, canSee: canSee, seeFrom: seeFrom, sillBetween: sillBetween, cone: cone, inCover: inCover,
    segDist: segDist, cordDist: cordDist, angDiff: angDiff, sightRange: sightRange
  };
  root.RULES = RULES;
  if (typeof module !== 'undefined' && module.exports) module.exports = RULES;
})(typeof window !== 'undefined' ? window : (typeof global !== 'undefined' ? global : this));
