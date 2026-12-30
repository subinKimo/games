/* art.js - hand-drawn pictures. Everything is baked beforehand into img/*.webp; nothing is
   computed with a pen while playing. Coordinates are px on the 1920x1080 stage (100px = 1rem).
   at(name, x, y, cls)   picture with its top left corner at x,y
   mid(name, x, y, cls)  picture centred on x,y
   Names with 3 frames become a small stack; css shows one of them, see beat() ("line boil"). */
(function () {
  'use strict';
  var PR = window.PR = window.PR || {};
  var SPR = PR.SPR, keep = [];

  function img(file, w, h) {
    return '<img src="img/' + file + '.webp" alt="" draggable="false" style="width:' + w / 100 + 'rem;height:' + h / 100 + 'rem">';
  }
  function inner(name, k) {
    var s = SPR[name], f, h = '';
    k = k || 1;
    if (s[2] === 1) { return img(name, s[0] * k, s[1] * k); }
    for (f = 0; f < s[2]; f++) { h += img(name + '_' + f, s[0] * k, s[1] * k).replace('<img', '<img class="f' + f + '"'); }
    return h;
  }
  function at(name, x, y, cls) {
    var s = SPR[name];
    return '<span class="sp ' + (cls || '') + '" style="left:' + x / 100 + 'rem;top:' + y / 100 + 'rem;width:' +
      s[0] / 100 + 'rem;height:' + s[1] / 100 + 'rem">' + inner(name) + '</span>';
  }
  function mid(name, x, y, cls) { return at(name, x - SPR[name][0] / 2, y - SPR[name][1] / 2, cls); }

  /* in the text flow; k scales (used only where the line stays close to the others) */
  function flow(name, cls, k) {
    var s = SPR[name];
    k = k || 1;
    return '<span class="fl ' + (cls || '') + '" style="width:' + s[0] * k / 100 + 'rem;height:' + s[1] * k / 100 + 'rem">' + inner(name, k) + '</span>';
  }

  var FILE = { '.': 'dot', '+': 'plus', '-': 'minus' };
  function digits(text, px) {
    var h = '', i, c, n, k = px / 250;
    for (i = 0; i < text.length; i++) {
      c = text.charAt(i);
      n = 'd_' + (FILE[c] || c);
      h += '<span class="dg" style="width:' + (c === '.' ? 90 : 190) * k / 100 + 'rem;height:' + SPR[n][1] * k / 100 + 'rem">' +
        img(n, SPR[n][0] * k, SPR[n][1] * k) + '</span>';
    }
    return h;
  }

  function preload() {
    var k, f, i;
    for (k in SPR) {
      for (f = 0; f < SPR[k][2]; f++) {
        i = new Image();
        i.src = 'img/' + k + (SPR[k][2] === 1 ? '' : '_' + f) + '.webp';
        keep.push(i);
      }
    }
  }

  PR.art = { at: at, mid: mid, flow: flow, digits: digits, preload: preload, size: function (n) { return SPR[n]; } };
})();
