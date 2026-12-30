/* view_bomb.js - Bomb Remote, hand-drawn. Reads tension, fuse and blockLeftMs; never a time. */
(function () {
  'use strict';
  var PR = window.PR = window.PR || {};
  PR.views = PR.views || {};
  var A = PR.art;

  var STAGES = 12, QUEUE = [[1700, 850], [1565, 850], [1430, 850], [1295, 850]];
  var root = null, bomb = null, flame = null, fuses = [], men = [], ok = null;
  var kick = 0, dir = 1, stageNo = -1, okDim = null, still = true, over = false;

  function setFuse(f) {
    var k = Math.max(0, Math.min(STAGES - 1, Math.floor(f * (STAGES - 0.01))));
    if (k === stageNo) { return; }
    if (stageNo >= 0) { fuses[stageNo].style.visibility = 'hidden'; }
    fuses[k].style.visibility = 'visible';
    stageNo = k;
    flame.style.transform = 'translate(' + PR.TIPS[k][0] / 100 + 'rem,' + PR.TIPS[k][1] / 100 + 'rem)';
  }

  /* big = has the remote now, middle = next, small = after that */
  function setHolder(h) {
    var n = men.length, i, d, q;
    for (i = 0; i < n; i++) {
      d = (i - h + n) % n;
      men[i].className = 'man d' + (d > 2 ? 2 : d);
      q = d >= 2 ? QUEUE[d - 2] : [0, 0];
      men[i].lastChild.style.transform = 'translate(' + q[0] / 100 + 'rem,' + q[1] / 100 + 'rem)';
    }
  }

  function dimOk(on) {
    if (on !== okDim) { okDim = on; ok.className = 'okbox' + (on ? ' dim' : ''); }
  }

  /* where bits of paper and brass fly: x, y, turn, picture */
  var BITS = [[-520, -300, -200, 0], [-420, 90, 150, 1], [-250, -430, 260, 2], [-60, -520, -170, 0], [190, -470, 220, 1],
    [420, -330, -240, 2], [520, -60, 190, 0], [380, 190, -150, 1], [-560, -90, 240, 2]];

  function blast() {
    var h = '<div class="blast">' + A.mid('splatbig', 640, 560, 'ink'), i;
    var S = [[360, 420, 'sm1'], [900, 400, 'sm2'], [640, 250, 'sm3'], [430, 760, 'sm4'], [860, 760, 'sm5']];
    for (i = 0; i < S.length; i++) { h += A.mid('smoke' + i % 3, S[i][0], S[i][1], 'smoke ' + S[i][2]); }
    for (i = 0; i < BITS.length; i++) {
      h += '<span class="bit" style="--x:' + BITS[i][0] / 100 + 'rem;--y:' + BITS[i][1] / 100 + 'rem;--r:' + BITS[i][2] + 'deg">' +
        A.mid('scrap' + BITS[i][3], 640, 600) + '</span>';
    }
    return h + A.mid('w_boom', 640, 560, 'word') + '</div>';
  }

  PR.views.bomb = {
    enter: function (el, d) {
      var h, i, n = d.view.players;
      root = el;
      h = '<div class="rig">' + A.at('shadow', 330, 880, 'shade') + '<div class="bomb">';
      for (i = 0; i < STAGES; i++) { h += A.at('fuse' + i, 740, 130, 'fuse'); }
      h += A.at('cap', 615, 215) + A.at('body', 325, 340) +
        '<div class="tip">' + A.at('flame', -125, -175) + '</div></div></div>';
      h += A.at('arrow', 1418, 375, 'arrow');
      for (i = 0; i < n; i++) {
        h += '<div class="man">' + A.mid('man' + i, 1265, 420, 'big') + A.mid('manm' + i, 1715, 420, 'med') +
          A.mid('mans' + i, 0, 0, 'small') + '</div>';
      }
      h += '<div class="okbox">' + A.mid('ok', 1513, 575) + A.mid('t_light', 1513, 710, 'w-light') + A.mid('t_pass', 1513, 710, 'w-pass') + '</div>';
      el.innerHTML = h + blast();
      bomb = el.querySelector('.bomb');
      flame = el.querySelector('.tip');
      fuses = el.querySelectorAll('.fuse');
      men = el.querySelectorAll('.man');
      ok = el.querySelector('.okbox');
      kick = 0; dir = 1; stageNo = -1; okDim = null; still = true; over = false;
      setFuse(d.view.fuse || 0);
      setHolder(d.view.holder);
    },

    on: function (ev, d) {
      if (!root) { return; }
      if (ev === 'start') {
        root.classList.add('lit');
      } else if (ev === 'pass') {
        setHolder(d.to);
        dir = -dir;
        kick = Math.max(kick, 0.8);
      } else if (ev === 'beat') {
        kick = 1;
      } else if (ev === 'hush') {
        over = true;
        kick = 0;
        bomb.style.transform = '';
        setFuse(1);
        root.classList.add('hush');
      } else if (ev === 'boom') {
        over = true;
        root.classList.remove('hush');
        root.classList.add('boom');
      }
    },

    frame: function (t, game) {
      if (!bomb || !game || over) { return; }
      var v = game.view(t), x = v.tension;
      setFuse(v.fuse);
      dimOk(v.blockLeftMs > 0 && v.passes > 0);
      if (kick > 0.03) {
        /* heavy: rocks on the point where it touches the floor */
        bomb.style.transform = 'rotate(' + (dir * Math.sin(t * 0.03) * kick * (0.7 + 3.2 * x)).toFixed(2) + 'deg) scale(' + (1 + kick * 0.035 * x).toFixed(3) + ')';
        kick *= 0.93;
        still = false;
      } else if (!still) {
        bomb.style.transform = '';
        still = true;
      }
    }
  };
})();
