/* No ads in this version. The game still asks, and the answer is always "not now". */
(function () {
  'use strict';
  var PR = window.PR = window.PR || {}, no = function () { return false; }, zero = function () { return 0; };
  PR.ad = { everyN: 0, showAd: function (cb) { setTimeout(function () { cb('none'); }, 0); }, roundFinished: no, due: no, rounds: zero, active: no, visible: no, setProvider: no };
})();
