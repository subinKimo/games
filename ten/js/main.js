/* main.js - start-up wiring: size, keys, visibility, frame loop, test hooks. */
(function () {
  'use strict';
  var PR = window.PR;
  var RES = window.APP_RES || { w: 1920, h: 1080 };

  /* On a TV the window is the whole screen (1920x1080 or 1280x720). In a browser window of any
     other shape the 16:9 stage is fitted inside, top left. */
  function fit() {
    var w = window.innerWidth || RES.w, h = window.innerHeight || RES.h;
    document.documentElement.style.fontSize = Math.min(w / 19.2, h / 10.8) + 'px';
  }
  fit();
  window.addEventListener('resize', fit);

  PR.view.init();
  PR.flow.start();

  /* One keydown handler. The clock is read first, so game times are the key event's time. */
  document.addEventListener('keydown', function (e) {
    var t = PR.env.now();
    if (PR.flow.key(e.keyCode, t, e.repeat === true)) { e.preventDefault(); }
  });

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { PR.flow.hidden(); } else { PR.flow.shown(); }
  });

  function loop() {
    PR.flow.tick();
    window.requestAnimationFrame(loop);
  }
  window.requestAnimationFrame(loop);

  /* Test hooks.
     screen()      current screen name; a dialog name ('pause', 'exit') wins while one is open.
                   'ready' = next-round screen while an ad is due, 'ad' = an ad is on screen
     state()       flow state + full state of the running game (round), result, ad counters
     setRand(fn)   replace randomness (null = Math.random); takes effect for the next round
     setClock(fn)  replace the clock in ms (null = performance.now); do this between rounds
     tick()        run one step by hand (useful with a replaced clock)
     key(code)     same as a keydown                                                       */
  window.__app = {
    screen: function () { return PR.flow.screenName(); },
    state: function () { return PR.flow.snapshot(); },
    setRand: function (fn) { PR.env.rand = fn || Math.random; },
    setClock: function (fn) { PR.env.now = fn || PR.env.realNow; PR.flow.clearLock(); },
    tick: function () { PR.flow.tick(); },
    key: function (code) { return PR.flow.key(code, PR.env.now(), false); },
    ad: PR.ad
  };
})();
