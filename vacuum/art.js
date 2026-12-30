/* DUST YOURSELF - art. Black ink, paper, stipple dots and ONE accent colour.
   Everything heavy is baked to canvases once and only blitted afterwards. */
(function (root) {
  'use strict';
  var INK = '#171513', PAPER = '#F2EDE1', ACC = '#E5462A';
  var LW = 6;
  var k = 1, cache = {}, pctx = null;
  var TWO_PI = Math.PI * 2;

  function setScale(v) { k = v; cache = {}; }

  function mk(w, h) {
    var c = document.createElement('canvas');
    c.width = Math.max(1, Math.ceil(w * k));
    c.height = Math.max(1, Math.ceil(h * k));
    var g = c.getContext('2d');
    g.scale(k, k);
    return { c: c, g: g, w: w, h: h };
  }

  /* stipple tile: darkness = how big and crowded the dots are. level 0..1 */
  function pat(level, color) {
    color = color || INK;
    var key = 'p' + level + color;
    if (cache[key]) return cache[key];
    var S = 96, sp = 8, c = document.createElement('canvas');
    c.width = S; c.height = S;
    var g = c.getContext('2d');
    var r = sp * Math.sqrt(level / Math.PI);
    var seed = 7 + Math.round(level * 1000);
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    var row, col, x, y, rr0, ox, oy;
    g.fillStyle = color;
    for (row = 0; row < 12; row++) {
      for (col = 0; col < 12; col++) {
        x = col * sp + (row % 2 ? sp / 2 : 0) + (rnd() - 0.5) * 2.6 + 2;
        y = row * sp + (rnd() - 0.5) * 2.6 + 2;
        rr0 = r * (0.78 + 0.44 * rnd());
        for (ox = -S; ox <= S; ox += S) {
          for (oy = -S; oy <= S; oy += S) {
            if (x + ox > -rr0 - 1 && x + ox < S + rr0 + 1 && y + oy > -rr0 - 1 && y + oy < S + rr0 + 1) {
              g.beginPath(); g.arc(x + ox, y + oy, rr0, 0, TWO_PI); g.fill();
            }
          }
        }
      }
    }
    if (!pctx) pctx = document.createElement('canvas').getContext('2d');
    cache[key] = pctx.createPattern(c, 'repeat');
    return cache[key];
  }

  function rr(g, x, y, w, h, r) {
    if (r > w / 2) r = w / 2;
    if (r > h / 2) r = h / 2;
    g.beginPath();
    g.moveTo(x + r, y);
    g.lineTo(x + w - r, y); g.arcTo(x + w, y, x + w, y + r, r);
    g.lineTo(x + w, y + h - r); g.arcTo(x + w, y + h, x + w - r, y + h, r);
    g.lineTo(x + r, y + h); g.arcTo(x, y + h, x, y + h - r, r);
    g.lineTo(x, y + r); g.arcTo(x, y, x + r, y, r);
    g.closePath();
  }
  function circ(g, x, y, r) { g.beginPath(); g.arc(x, y, r, 0, TWO_PI); }
  function ell(g, x, y, rx, ry) { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TWO_PI); }
  function line(g, x0, y0, x1, y1) { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }
  function ink(g) { g.strokeStyle = INK; g.lineWidth = LW; g.lineCap = 'round'; g.lineJoin = 'round'; }
  function paperLine(g) { g.strokeStyle = PAPER; g.lineWidth = LW; g.lineCap = 'round'; g.lineJoin = 'round'; }

  /* ---------------- furniture you can NOT pass: dark, heavy, hard shadow ---------------- */
  function drawSolid(g, o) {
    var x = o.x, y = o.y, w = o.w, h = o.h, kd = o.kind, i, n, cx = x + w / 2, cy = y + h / 2;
    var wide = w >= h;
    if (kd === 'wall') { g.fillStyle = INK; g.fillRect(x, y, w, h); return; }
    if (kd === 'shoe') {
      g.fillStyle = INK; rr(g, x, y, w, h, 26); g.fill();
      g.fillStyle = PAPER; ell(g, x + w * 0.3, cy, w * 0.17, h * 0.26); g.fill();
      return;
    }
    if (kd === 'lamp') {
      g.fillStyle = INK; circ(g, cx + 6, cy + 8, w / 2); g.fill();
      circ(g, cx, cy, w / 2 - 3); g.fillStyle = PAPER; g.fill(); g.fillStyle = pat(0.3); g.fill();
      ink(g); g.stroke();
      circ(g, cx, cy, w / 5); g.fillStyle = INK; g.fill();
      return;
    }
    g.fillStyle = INK; rr(g, x + 6, y + 8, w, h, 14); g.fill();
    rr(g, x, y, w, h, 14);
    g.fillStyle = PAPER; g.fill();
    g.fillStyle = (kd === 'piano') ? INK : pat(0.62); g.fill();
    ink(g); g.stroke();

    if (kd === 'sofa') {
      rr(g, x + 40, y + 24, w - 64, h - 48, 18);
      g.fillStyle = PAPER; g.fill(); g.fillStyle = pat(0.22); g.fill(); ink(g); g.stroke();
      n = wide ? Math.max(2, Math.round(w / 170)) : Math.max(2, Math.round(h / 170));
      for (i = 1; i < n; i++) {
        if (wide) line(g, x + 40 + (w - 64) * i / n, y + 24, x + 40 + (w - 64) * i / n, y + h - 24);
        else line(g, x + 40, y + 24 + (h - 48) * i / n, x + w - 24, y + 24 + (h - 48) * i / n);
      }
    } else if (kd === 'shelf') {
      paperLine(g);
      if (wide) { for (i = x + 34; i < x + w - 20; i += 34) line(g, i, y + 22, i, y + h - 22); }
      else { for (i = y + 34; i < y + h - 20; i += 34) line(g, x + 22, i, x + w - 22, i); }
    } else if (kd === 'piano') {
      g.fillStyle = PAPER;
      if (wide) {
        g.fillRect(x + 14, y + h - 50, w - 28, 36);
        ink(g); for (i = x + 36; i < x + w - 20; i += 22) line(g, i, y + h - 50, i, y + h - 14);
      } else {
        g.fillRect(x + 14, y + 14, 36, h - 28);
        ink(g); for (i = y + 36; i < y + h - 20; i += 22) line(g, x + 14, i, x + 50, i);
      }
    } else if (kd === 'desk') {
      rr(g, cx - 44, y + 26, 88, 60, 8); g.fillStyle = PAPER; g.fill(); ink(g); g.stroke();
      rr(g, cx - 50, y + 110, 100, 34, 8); g.fillStyle = PAPER; g.fill(); ink(g); g.stroke();
      paperLine(g); line(g, x + 26, y + h - 40, x + w - 26, y + h - 40);
    } else if (kd === 'tv') {
      g.fillStyle = INK; rr(g, x + 30, y + 26, w - 60, 40, 8); g.fill();
      paperLine(g); line(g, x + 30, y + h - 40, x + w - 30, y + h - 40);
      circ(g, cx, cy + 10, 26); g.fillStyle = PAPER; g.fill(); ink(g); g.stroke();
    } else if (kd === 'wardrobe') {
      paperLine(g);
      if (wide) line(g, cx, y + 20, cx, y + h - 20); else line(g, x + 20, cy, x + w - 20, cy);
      g.fillStyle = PAPER;
      if (wide) { circ(g, cx - 26, cy, 9); g.fill(); circ(g, cx + 26, cy, 9); g.fill(); }
      else { circ(g, cx, cy - 26, 9); g.fill(); circ(g, cx, cy + 26, 9); g.fill(); }
    } else if (kd === 'stand') {
      circ(g, cx, cy, 34); g.fillStyle = PAPER; g.fill(); ink(g); g.stroke();
      line(g, cx, cy, cx, cy - 18); line(g, cx, cy, cx + 14, cy + 6);
    } else if (kd === 'counter') {
      rr(g, x + 40, y + 30, 150, h - 60, 14); g.fillStyle = PAPER; g.fill(); ink(g); g.stroke();
      circ(g, x + 115, cy, 9); g.fillStyle = INK; g.fill();
      g.fillStyle = PAPER;
      for (i = 0; i < 4; i++) {
        circ(g, x + w - 250 + (i % 2) * 90, y + 44 + Math.floor(i / 2) * 58, 22);
        g.fill(); ink(g); g.stroke();
      }
      paperLine(g); line(g, x + 250, y + 30, x + 250, y + h - 30);
    } else if (kd === 'fridge') {
      paperLine(g); line(g, x + 24, y + 50, x + w - 24, y + 50);
      line(g, x + w - 36, y + 70, x + w - 36, y + h - 30);
    } else if (kd === 'island') {
      circ(g, cx, cy, 44); g.fillStyle = PAPER; g.fill(); ink(g); g.stroke();
      g.fillStyle = INK;
      circ(g, cx - 14, cy - 6, 11); g.fill(); circ(g, cx + 12, cy - 10, 11); g.fill(); circ(g, cx + 2, cy + 14, 11); g.fill();
    } else if (kd === 'box') {
      paperLine(g); line(g, x + 16, cy, x + w - 16, cy); line(g, cx, y + 16, cx, y + h - 16);
    } else if (kd === 'plant') {
      circ(g, cx, cy, Math.min(w, h) / 2 - 22); g.fillStyle = PAPER; g.fill(); ink(g); g.stroke();
      g.fillStyle = INK;
      ell(g, cx - 20, cy - 14, 26, 16); g.fill();
      ell(g, cx + 20, cy - 4, 18, 28); g.fill();
      ell(g, cx - 6, cy + 22, 28, 15); g.fill();
    }
  }

  /* ---------------- furniture you CAN hide under: light, see-through, on legs ---------------- */
  function cover(o) {
    var key = 'cv' + o.w + 'x' + o.h + o.kind;
    if (cache[key]) return cache[key];
    var m = mk(o.w + 24, o.h + 24), g = m.g, w = o.w, h = o.h, L = 28;
    g.translate(12, 12);
    rr(g, 0, 0, w, h, 20);
    g.fillStyle = pat(0.13); g.fill();
    ink(g); g.stroke();
    g.fillStyle = INK;
    g.fillRect(12, 12, L, L); g.fillRect(w - 12 - L, 12, L, L);
    g.fillRect(12, h - 12 - L, L, L); g.fillRect(w - 12 - L, h - 12 - L, L, L);
    if (o.kind === 'bed') {
      rr(g, 56, 40, 100, h - 80, 22); ink(g); g.stroke();
      line(g, w * 0.42, 3, w * 0.42, h - 3);
      g.setLineDash([2, 22]);
      line(g, w * 0.42 + 34, 30, w * 0.42 + 34, h - 30);
      g.setLineDash([]);
    } else {
      circ(g, w * 0.72, h * 0.32, 24); ink(g); g.stroke();
      circ(g, w * 0.72, h * 0.32, 7); g.fillStyle = INK; g.fill();
    }
    cache[key] = { c: m.c, w: m.w, h: m.h, ox: -12, oy: -12 };
    return cache[key];
  }

  function chevrons(g, cx, cy, dx, dy, sz) {
    var i, px = -dy, py = dx, bx, by;
    g.strokeStyle = ACC; g.lineWidth = 12; g.lineCap = 'round'; g.lineJoin = 'round';
    for (i = -1; i <= 1; i += 2) {
      bx = cx + dx * i * sz * 0.5; by = cy + dy * i * sz * 0.5;
      g.beginPath();
      g.moveTo(bx - dx * sz * 0.3 + px * sz * 0.8, by - dy * sz * 0.3 + py * sz * 0.8);
      g.lineTo(bx + dx * sz * 0.3, by + dy * sz * 0.3);
      g.lineTo(bx - dx * sz * 0.3 - px * sz * 0.8, by - dy * sz * 0.3 - py * sz * 0.8);
      g.stroke();
    }
  }
  function doorMat(g, x, y, w, h, dx, dy) {
    rr(g, x, y, w, h, 12);
    g.fillStyle = PAPER; g.fill();
    g.fillStyle = pat(0.3, ACC); g.fill();
    g.strokeStyle = ACC; g.lineWidth = LW; g.stroke();
    chevrons(g, x + w / 2, y + h / 2, dx, dy, 34);
  }

  /* ---------------- one whole room, baked ---------------- */
  var roomKey = -1, roomCanvas = null;
  function room(idx) {
    if (roomKey === idx && roomCanvas && cache.roomOk) return roomCanvas;
    var R = root.RULES, T = R.T, rm = R.ROOMS[idx], m = mk(1920, 1080), g = m.g, i, e = rm.exit, o, c;
    var fw = T.FX1 - T.FX0, fh = T.FY1 - T.FY0;
    g.fillStyle = PAPER; g.fillRect(0, 0, 1920, 1080);
    g.fillStyle = pat(0.1); g.fillRect(0, 0, 1920, 1080);
    /* walls: solid ink */
    g.fillStyle = INK; g.fillRect(T.FX0 - 30, T.FY0 - 30, fw + 60, fh + 60);
    /* floor: almost blank paper */
    g.fillStyle = PAPER; g.fillRect(T.FX0, T.FY0, fw, fh);
    g.fillStyle = pat(0.035); g.fillRect(T.FX0, T.FY0, fw, fh);
    /* the door: the only accent in the room */
    var mt = R.matRect(rm);   /* same rect the win test uses */
    if (e.side === 'R') {
      g.fillStyle = ACC; g.fillRect(T.FX1, e.y, 30, e.h);
      doorMat(g, mt.x, mt.y, mt.w, mt.h, 1, 0);
    } else if (e.side === 'T') {
      g.fillStyle = ACC; g.fillRect(e.x, T.FY0 - 30, e.w, 30);
      doorMat(g, mt.x, mt.y, mt.w, mt.h, 0, -1);
    } else {
      g.fillStyle = ACC; g.fillRect(e.x, T.FY1, e.w, 30);
      doorMat(g, mt.x, mt.y, mt.w, mt.h, 0, 1);
    }
    /* charging dock */
    g.fillStyle = INK; rr(g, T.FX0, rm.start[1] - 42, 30, 84, 8); g.fill();
    ink(g); g.setLineDash([10, 14]);
    circ(g, rm.start[0], rm.start[1], 68); g.stroke();
    g.setLineDash([]);
    /* shade under hide-able furniture */
    for (i = 0; i < rm.covers.length; i++) {
      c = rm.covers[i];
      rr(g, c.x + 6, c.y + 8, c.w, c.h, 20); g.fillStyle = pat(0.12); g.fill();
    }
    /* door bumps */
    for (i = 0; i < rm.sills.length; i++) {
      o = rm.sills[i];
      if (o.axis === 'x') rr(g, o.p - 15, o.a, 30, o.b - o.a, 6); else rr(g, o.a, o.p - 15, o.b - o.a, 30, 6);
      g.fillStyle = PAPER; g.fill(); g.fillStyle = pat(0.34); g.fill(); ink(g); g.stroke();
    }
    /* wall sockets for cords */
    g.fillStyle = INK;
    for (i = 0; i < rm.cords.length; i++) {
      o = rm.cords[i][0];
      rr(g, o[0] - 15, o[1] - 15, 30, 30, 6); g.fill();
    }
    for (i = 0; i < rm.solids.length; i++) drawSolid(g, rm.solids[i]);
    roomKey = idx; roomCanvas = m.c; cache.roomOk = true;
    return roomCanvas;
  }

  /* ---------------- the hero ---------------- */
  function robot(scale) {
    var key = 'rb' + scale;
    if (cache[key]) return cache[key];
    var m = mk(150 * scale, 150 * scale), g = m.g;
    g.scale(scale, scale); g.translate(75, 75);
    circ(g, 0, 0, 52); g.fillStyle = PAPER; g.fill();
    g.save();
    circ(g, 0, 0, 52); g.clip();
    g.fillStyle = pat(0.5);
    if (scale > 1.3) {
      /* big hero: keep the dots print-sized and crisp instead of blowing them up */
      g.save(); g.setTransform(k, 0, 0, k, 0, 0); g.fillRect(0, 0, 150 * scale, 150 * scale); g.restore();
    } else g.fillRect(-60, -60, 120, 120);
    circ(g, -11, -14, 48); g.fillStyle = PAPER; g.fill();
    g.restore();
    ink(g); circ(g, 0, 0, 52); g.stroke();
    circ(g, 0, 3, 31); g.fillStyle = PAPER; g.fill(); ink(g); g.stroke();
    circ(g, 0, -41, 5.5); g.fillStyle = ACC; g.fill();
    cache[key] = m.c;
    return m.c;
  }
  /* deadpan: two small eyes and a flat mouth. Never changes (except asleep). */
  function face(g, x, y, s, mode) {
    g.fillStyle = INK; g.strokeStyle = INK; g.lineCap = 'round'; g.lineWidth = 4.5 * s;
    if (mode === 'sleep') {
      line(g, x - 17 * s, y - 3 * s, x - 7 * s, y - 3 * s);
      line(g, x + 7 * s, y - 3 * s, x + 17 * s, y - 3 * s);
    } else {
      circ(g, x - 12 * s, y - 4 * s, 4.5 * s); g.fill();
      circ(g, x + 12 * s, y - 4 * s, 4.5 * s); g.fill();
    }
    line(g, x - 9 * s, y + 12 * s, x + 9 * s, y + 12 * s);
  }

  /* ---------------- the owner, seen from above, facing +x ---------------- */
  function owner() {
    if (cache.owner) return cache.owner;
    var m = mk(260, 260), g = m.g;
    g.translate(130, 130);
    g.fillStyle = INK; ell(g, 7, 9, 48, 84); g.fill();
    ell(g, 0, 0, 46, 82); g.fillStyle = PAPER; g.fill(); g.fillStyle = pat(0.62); g.fill(); ink(g); g.stroke();
    circ(g, 34, -64, 15); g.fillStyle = PAPER; g.fill(); ink(g); g.stroke();
    circ(g, 34, 64, 15); g.fillStyle = PAPER; g.fill(); ink(g); g.stroke();
    circ(g, 8, 0, 42); g.fillStyle = PAPER; g.fill();
    g.beginPath(); g.arc(8, 0, 42, Math.PI * 0.42, Math.PI * 1.58); g.closePath(); g.fillStyle = INK; g.fill();
    ink(g); circ(g, 8, 0, 42); g.stroke();
    circ(g, -44, 0, 17); g.fillStyle = INK; g.fill();
    g.beginPath(); g.moveTo(47, -8); g.lineTo(62, 0); g.lineTo(47, 8); g.closePath();
    g.fillStyle = PAPER; g.fill(); ink(g); g.stroke();
    cache.owner = m.c;
    return m.c;
  }

  function dust() {
    if (cache.dust) return cache.dust;
    var m = mk(44, 44), g = m.g, i;
    var d = [[22, 22, 6], [12, 16, 4], [31, 14, 3.5], [14, 30, 3.5], [30, 30, 4.5], [22, 9, 2.5], [36, 22, 2.5], [8, 23, 2.5]];
    g.fillStyle = INK;
    for (i = 0; i < d.length; i++) { circ(g, d[i][0], d[i][1], d[i][2]); g.fill(); }
    cache.dust = m.c;
    return m.c;
  }

  /* two fingers, pinky out. Drawn live (a few shapes). (x,y) = centre of the thing pinched */
  function finger(g, x0, y0, x1, y1) {
    g.lineCap = 'round';
    g.strokeStyle = INK; g.lineWidth = 32; line(g, x0, y0, x1, y1);
    g.strokeStyle = PAPER; g.lineWidth = 20; line(g, x0, y0, x1, y1);
  }
  function pinch(g, x, y) {
    var top = -60, h = (y - 170) - top;
    if (h > 0) {
      g.fillStyle = PAPER; g.fillRect(x - 46, top, 92, h);
      g.fillStyle = pat(0.62); g.fillRect(x - 46, top, 92, h);
      ink(g); g.strokeRect(x - 46, top, 92, h);
    }
    finger(g, x + 34, y - 126, x + 80, y - 152);
    finger(g, x - 22, y - 100, x - 10, y - 46);
    finger(g, x + 22, y - 100, x + 10, y - 46);
    circ(g, x, y - 122, 46); g.fillStyle = PAPER; g.fill(); ink(g); g.stroke();
    rr(g, x - 56, y - 196, 112, 36, 10); g.fillStyle = PAPER; g.fill(); ink(g); g.stroke();
  }

  /* ---------------- full-screen backdrops, baked once each ---------------- */
  function bg(name) {
    var key = 'bg' + name;
    if (cache[key]) return cache[key];
    var m = mk(1920, 1080), g = m.g;
    g.fillStyle = PAPER; g.fillRect(0, 0, 1920, 1080);
    if (name === 'cover') {
      g.fillStyle = pat(0.07); g.fillRect(0, 0, 1920, 590);
      g.fillStyle = pat(0.36); g.fillRect(0, 590, 1920, 490);
      g.fillStyle = INK; g.fillRect(0, 587, 1920, LW);
      /* the one clean stripe it leaves behind */
      g.fillStyle = PAPER; g.fillRect(0, 660, 1400, 320);
      g.fillStyle = INK; g.fillRect(0, 657, 1400, LW); g.fillRect(0, 977, 1400, LW);
    } else if (name === 'card') {
      g.fillStyle = pat(0.07); g.fillRect(0, 0, 1920, 1080);
      g.fillStyle = PAPER; g.fillRect(96, 54, 1728, 972);
      ink(g); g.strokeRect(96, 54, 1728, 972);
    } else if (name === 'dusty') {
      g.fillStyle = pat(0.3); g.fillRect(0, 0, 1920, 1080);
    } else if (name === 'veil') {
      g.clearRect(0, 0, 1920, 1080);
      g.fillStyle = pat(0.5); g.fillRect(0, 0, 1920, 1080);
    }
    cache[key] = m.c;
    return m.c;
  }

  root.ART = {
    INK: INK, PAPER: PAPER, ACC: ACC, LW: LW,
    setScale: setScale, pat: pat, rr: rr, circ: circ, ell: ell, line: line,
    room: room, cover: cover, robot: robot, face: face, owner: owner, dust: dust,
    pinch: pinch, bg: bg, doorMat: doorMat, drawSolid: drawSolid
  };
})(window);
