/* puppets.js - the jointed grandson and the guard. Each piece is one picture, hinged at its own 0,0;
   only transform and opacity ever change.                                                       */
(function () {
  'use strict';
  var PR = window.PR, D = Math.PI / 180, FLOOR = 905;
  var UA = 95, FA = 90, TH = 112, SH = 111, TOR = 150, FOOT = 59, STEP = 92, SC = 0.84;

  function piece(name, parent) {
    var b = PR.PARTS[name], w = document.createElement('div'), i = document.createElement('img');
    w.className = 'part';
    i.src = 'img/' + name + '.webp';
    i.style.cssText = 'left:' + b[0] * b[4] + 'px;top:' + b[1] * b[4] + 'px;width:' + b[2] * b[4] + 'px;height:' + b[3] * b[4] + 'px';
    w.appendChild(i); parent.appendChild(w);
    return w;
  }
  function put(e, x, y, a, s) {
    e.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) rotate(' + (a || 0).toFixed(2) + 'deg)' + (s !== undefined ? ' scale(' + s.toFixed(3) + ')' : '');
  }
  function show(e, on) { e.style.opacity = on ? 1 : 0; }
  function mix(a, b, u) { return a + (b - a) * u; }

  function thief(parent) {
    var root = document.createElement('div'), P = {};
    root.className = 'part'; parent.appendChild(root);
    ['ua', 'fa2', 'shin', 'thigh', 'ftip', 'fflat', 'torso', 'sack', 'head', 'head2'].forEach(function (k) { P[k] = piece(k, root); });
    ['ftip', 'fflat', 'shin', 'thigh', 'ua', 'fa1'].forEach(function (k) { P[k + 'F'] = piece(k, root); });

    function arm(U, F, x, y, a, b) {
      put(U, x, y, a);
      put(F, x + Math.cos(a * D) * UA, y + Math.sin(a * D) * UA, b);
    }
    function leg(T, S, TIP, FLAT, hx, hy, ax, ay, lift, tilt) {
      /* two-bone reach, knee forward */
      var dx = ax - hx, dy = ay - hy, d = Math.min(TH + SH - 1, Math.max(40, Math.sqrt(dx * dx + dy * dy)));
      var base = Math.atan2(dy, dx), k = Math.acos((TH * TH + d * d - SH * SH) / (2 * TH * d));
      var a = base - k, kx = hx + Math.cos(a) * TH, ky = hy + Math.sin(a) * TH, b = Math.atan2(ay - ky, ax - kx);
      put(T, hx, hy, a / D); put(S, kx, ky, b / D);
      var fx = kx + Math.cos(b) * SH, fy = ky + Math.sin(b) * SH, up = lift > 26;
      put(TIP, fx, fy, tilt); put(FLAT, fx, fy, tilt - 12);
      show(TIP, !up); show(FLAT, up);
    }
    /* o: px (stage), gone (px walked), dir, run 0..1, load 0..4, reach 0..1, dangle 0..1, lift px, t, scared */
    return { root: root, draw: function (o) {
      var ph = o.gone / (2 * STEP), R = o.run || 0, dg = o.dangle || 0, i;
      var bob = Math.cos(ph * 4 * Math.PI) * 7, hy = -(FOOT + 199 - 8 * R - 5 * Math.max(0, o.load - 1)) + bob;
      var lean = -101 + 17 * R + 3 * Math.sin(ph * 2 * Math.PI) + 3 * Math.max(0, o.load - 1);
      if (dg) { lean = -90 + 5 * Math.sin(o.t / 160); hy = -258; }
      var nx = Math.cos(lean * D) * TOR, ny = hy + Math.sin(lean * D) * TOR;
      for (i = 0; i < 2; i++) {
        var u = (ph + i / 2 + 0.31) % 1, fx, up = 0, v, s = i ? '' : 'F';
        if (u < 0.5) { fx = STEP / 2 - u * 2 * STEP; }
        else { v = (u - 0.5) * 2; fx = mix(-STEP / 2, STEP / 2, v * v * (3 - 2 * v)) + Math.sin(v * Math.PI) * 26; up = Math.sin(v * Math.PI) * (112 - 30 * R); }
        if (dg) { fx = (i ? -30 : 34) + 34 * Math.sin(o.t / 95 + i * 3.1); up = 30 + 26 * Math.cos(o.t / 95 + i * 3.1); }
        leg(P['thigh' + s], P['shin' + s], P['ftip' + s], P['fflat' + s], i ? -4 : 5, hy, fx, -FOOT - up, dg ? 99 : up, up * (dg ? 0.3 : -0.12));
      }
      put(P.torso, 0, hy, lean);
      var sw = Math.sin(ph * 2 * Math.PI), r = o.reach || 0;
      var fa = mix(24 + 13 * sw, -6, r), fb = mix(-34 + 16 * sw, 14, r), ba = -146 + 9 * sw, bb = -124 - 12 * sw;
      if (o.load) { ba = 158; bb = -112; }
      if (dg) { fa = -48 + 14 * Math.sin(o.t / 80); fb = -76 + 22 * Math.sin(o.t / 80 + 1); ba = -132 + 14 * Math.sin(o.t / 85); bb = -104 + 22 * Math.sin(o.t / 85 + 1); }
      arm(P.ua, P.fa2, nx - 9, ny + 22, ba, bb);
      arm(P.uaF, P.fa1F, nx + 13, ny + 20, fa, fb);
      var sc = o.load ? 0.5 + 0.13 * o.load : 0.01;
      show(P.sack, o.load > 0);
      put(P.sack, nx - 58 - 26 * sc, ny + 26 + 76 * sc, 14 + 7 * sw * (0.4 + R), sc);
      put(P.head, nx, ny, 4 - 6 * R + (o.look || 0)); put(P.head2, nx, ny, -8);
      show(P.head, !o.scared); show(P.head2, !!o.scared);
      put(root, o.px, FLOOR - (o.lift || 0), 0);
      root.style.transform += ' scale(' + (o.dir < 0 ? -SC : SC) + ',' + SC + ')';
    } };
  }

  /* The guard was drawn once, facing left, in a 1920x1080 picture; he turns by being flipped, as a real cut-out is. */
  function guard(parent) {
    var root = document.createElement('div'), P = {}, G = 0.85, CX = 1300;
    root.className = 'part'; parent.appendChild(root);
    ['gleg', 'grear', 'gbody', 'ghead', 'garm'].forEach(function (k) { P[k] = piece(k, root); });
    function about(e, x, y, a) { e.style.transform = 'translate(' + x + 'px,' + y + 'px) rotate(' + a.toFixed(2) + 'deg) translate(' + (-x) + 'px,' + (-y) + 'px)'; }
    /* face: -1 away .. 1 toward the player; arm 0 down .. 1 torch up; hum = seconds of humming sway; tense 0..1 */
    return { root: root, HEAD: [1560, 420], draw: function (o) {
      var sway = o.hum ? Math.sin(o.t / 330) : 0;
      about(P.garm, 1184, 430, mix(-58, 0, o.arm) + sway * 2);
      about(P.grear, 1392, 418, mix(o.tense ? 24 : 70, 0, o.arm) + sway * 4);
      about(P.ghead, 1254, 378, sway * 5 + (o.tense ? -14 : 0) + (o.nod || 0));
      var f = Math.abs(o.face) < 0.12 ? 0.12 * (o.face < 0 ? -1 : 1) : o.face;
      /* the warning, readable without sound: he jumps, then stands with his shoulders up to his ears */
      var j = o.jolt >= 0 ? o.jolt : 1e9, hop = j < 260 ? Math.sin(j / 260 * Math.PI) * 46 : 0;
      var sy = 1 + (o.tense ? 0.07 : 0) + sway * 0.006, jx = o.tense ? Math.sin(o.t / 14) * 4 : 0;
      root.style.transform = 'translate3d(' + (1560 + jx) + 'px,' + (FLOOR - hop) + 'px,0) scale(' + (G * f).toFixed(3) + ',' + (G * sy).toFixed(3) + ') translate(' + (-CX) + 'px,' + (-FLOOR) + 'px)';
    } };
  }
  PR.puppets = { thief: thief, guard: guard, piece: piece, put: put, show: show, STEP: STEP, SC: SC };
})();
