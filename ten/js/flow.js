/* flow.js - which screen is up, what a key does, when rounds start and end.
   It owns the rules objects, plays sounds, and tells the view what happened.
   It never touches the DOM.

   Screens: title -> players -> (safety, once per launch) -> the game (PR.APP.game)
            -> result -> again | players.   Quit from a pause goes to the title.
            'ready' (a "next round" screen) appears only when an ad is due: between a
            result and the next round. Every key and click is ignored on it. After
            AD_BLOCK_MS the ad is asked for; it draws itself on top. Whatever the ad
            answers (done, none, failed, late), the round then starts from 'ready'.
   Dialogs: pause (in a game), exit (on title).

   Events sent to PR.view.on(name, data):
     screen  {name, ...}   title | players {count} | games {index} | safety
                           | ready {game, players}
                           | bomb/ten/pick {game, players, view}  (view = rules.view())
                           | result {result, index, reveal:{firstMs, stepMs, steps, holdMs}}
     focus   {screen, index}  or  {screen:'players', count}
     overlay {name:'pause'|'exit'|null, index}
     lock    {locked}                       OK is being ignored for a moment
     round:end {game, holdMs}               the round is decided; the result screen comes
                                            in holdMs. Time for the aftermath to play out.
     result:reveal {step, player, last}     show the next line of the result
     bomb:start|pass|blocked|beat|hush|boom, ten:turn|start|hide|blocked|stop|reveal|done,
     pick:cursor|press|safe|trap            the rules events, data unchanged
   result: {game:'bomb'|'pick', loser, passes?}  or  {game:'ten', results, order, winners}

   All waiting is done on the injected clock (PR.env.now) inside tick(), so tests can
   drive time by hand. This file starts no browser timers.                         */
(function () {
  'use strict';
  var PR = window.PR = window.PR || {};

  var GAMES = [PR.APP.game];   /* one game per app */
  var KEY = { 37: 'left', 38: 'up', 39: 'right', 40: 'down', 13: 'ok', 461: 'back', 27: 'back', 8: 'back' };

  var SCREEN_LOCK_MS = 300;    /* OK ignored right after any screen or dialog change */
  var SAFETY_LOCK_MS = 1200;
  var BOOM_HOLD_MS = 2200;     /* explosion plays, every key ignored */
  var TRAP_HOLD_MS = 1800;
  var REVEAL_FIRST_MS = 400;
  var REVEAL_STEP_MS = 450;
  var RESULT_HOLD_MS = 900;    /* after the last line appears, before OK works */
  var MASH_QUIET_MS = 500;     /* OK pressed while locked: OK must rest this long first */
  var AD_BLOCK_MS = 1500;      /* all input dead before an ad may appear */
  var AFTER_AD_LOCK_MS = 900;  /* OK ignored when the round starts after the ready screen */

  function realNow() {
    return (window.performance && performance.now) ? performance.now() : Date.now();
  }

  var env = PR.env = { now: realNow, rand: Math.random, realNow: realNow };
  function now() { return env.now(); }
  function rand() { return env.rand(); }

  var S = {
    screen: 'boot', overlay: null, focus: 0, overlayFocus: 0,
    gameIndex: 0, game: null, rules: null, ending: false,
    safetyShown: false, lockUntil: 0, locked: false,
    lastLoser: -1, result: null, blocked: false, lastAd: null
  };

  /* ---- small helpers ---- */

  function V(name, data) {
    try { PR.view.on(name, data || {}); } catch (e) { if (window.console) { console.error(e); } }
  }

  var timers = [];
  function after(ms, fn) { timers.push({ at: now() + ms, fn: fn }); }
  function runTimers(t) {
    var i = 0, f;
    while (i < timers.length) {
      if (timers[i].at <= t) {
        f = timers[i].fn;
        timers.splice(i, 1);
        f(t);
        i = 0;
      } else {
        i++;
      }
    }
  }

  function setLock(ms) {
    S.lockUntil = now() + ms;
    if (!S.locked) { S.locked = true; V('lock', { locked: true }); }
  }

  function isGame(name) { return name === 'bomb' || name === 'ten' || name === 'pick'; }

  function go(name, data) {
    timers.length = 0;
    S.screen = name;
    S.overlay = null;
    data = data || {};
    data.name = name;
    setLock(SCREEN_LOCK_MS);
    V('screen', data);
  }

  function openOverlay(name) {
    S.overlay = name;
    S.overlayFocus = 0;
    setLock(SCREEN_LOCK_MS);
    V('overlay', { name: name, index: 0 });
  }

  function closeOverlay() {
    S.overlay = null;
    setLock(SCREEN_LOCK_MS);
    V('overlay', { name: null, index: 0 });
  }

  /* ---- rounds ---- */

  function dropRules() {
    PR.sound.fuseStop();
    S.rules = null;
    S.ending = false;
  }

  function toTitle() {
    dropRules();
    go('title', {});
  }

  function toPlayers() {
    dropRules();
    go('players', { count: PR.players.count() });
  }

  /* The only place an ad can start: after a result, before the next round. */
  function startRound() {
    if (!PR.ad.due()) { beginGame(SCREEN_LOCK_MS); return; }
    S.blocked = true;
    go('ready', { game: GAMES[S.gameIndex], players: PR.players.count() });
    after(AD_BLOCK_MS, function () {
      try {
        PR.ad.showAd(function (r) { S.lastAd = r; afterAd(); });
      } catch (e) {
        S.lastAd = 'failed';
        afterAd();
      }
    });
  }

  function afterAd() {
    if (!S.blocked) { return; }
    S.blocked = false;
    beginGame(AFTER_AD_LOCK_MS);
  }

  function beginGame(lockMs) {
    var name = GAMES[S.gameIndex];
    var n = PR.players.count();
    S.game = name;
    S.ending = false;
    S.result = null;
    S.rules = PR.rules[name].create({
      players: n,
      first: (S.lastLoser >= 0 && S.lastLoser < n) ? S.lastLoser : 0,
      now: now,
      rand: rand,
      emit: function (ev, d) { onRule(name, ev, d); }
    });
    go(name, { game: name, players: n, view: S.rules.view(now()) });
    setLock(lockMs);
  }

  function endRound(result, holdMs) {
    S.ending = true;
    S.result = result;
    if (result.game !== 'ten') { S.lastLoser = result.loser; }
    V('round:end', { game: result.game, holdMs: holdMs });
    after(holdMs, showResult);
  }

  function scheduleReveal(i, steps, r) {
    after(REVEAL_FIRST_MS + i * REVEAL_STEP_MS, function () {
      var last = i === steps - 1;
      var player = r.game === 'ten' ? r.order[steps - 1 - i] : r.loser;
      PR.sound.reveal(last);
      V('result:reveal', { step: i, player: player, last: last });
    });
  }

  function showResult() {
    var r = S.result, i;
    var steps = r.game === 'ten' ? r.order.length : 1;
    S.rules = null;
    S.ending = false;
    S.focus = 0;
    PR.ad.roundFinished();
    go('result', {
      result: r, index: 0,
      reveal: { firstMs: REVEAL_FIRST_MS, stepMs: REVEAL_STEP_MS, steps: steps, holdMs: RESULT_HOLD_MS }
    });
    for (i = 0; i < steps; i++) { scheduleReveal(i, steps, r); }
    setLock(REVEAL_FIRST_MS + (steps - 1) * REVEAL_STEP_MS + RESULT_HOLD_MS);
  }

  function onRule(game, ev, d) {
    var snd = PR.sound;
    if (game === 'bomb') {
      if (ev === 'start') { snd.ok(); snd.fuseStart(); }
      else if (ev === 'pass') { snd.pass(); }
      else if (ev === 'blocked') { snd.blocked(); }
      else if (ev === 'beat') { snd.tick(d.tension); snd.fuseLevel(d.tension); }
      else if (ev === 'hush') { snd.fuseStop(); }   /* sudden silence before the blast */
      else if (ev === 'boom') { snd.fuseStop(); snd.boom(); }
    } else if (game === 'ten') {
      if (ev === 'start') { snd.tenStart(); }
      else if (ev === 'stop') { snd.tenStop(); }
      else if (ev === 'reveal') { snd.reveal(false); }
      else if (ev === 'blocked') { snd.blocked(); }
    } else if (game === 'pick') {
      if (ev === 'cursor') { snd.nav(); }
      else if (ev === 'press') { snd.pickPress(); }
      else if (ev === 'safe') { snd.pickSafe(); }
      else if (ev === 'trap') { snd.pickTrap(); }
    }
    V(game + ':' + ev, d);
    if (game === 'bomb' && ev === 'boom') { endRound({ game: 'bomb', loser: d.loser, passes: d.passes }, BOOM_HOLD_MS); }
    else if (game === 'pick' && ev === 'trap') { endRound({ game: 'pick', loser: d.loser }, TRAP_HOLD_MS); }
    else if (game === 'ten' && ev === 'done') {
      endRound({ game: 'ten', results: d.results, order: d.order, winners: d.winners }, 0);
    }
  }

  /* ---- pause ---- */

  function pauseGame(t) {
    if (!isGame(S.screen) || !S.rules || S.ending || S.overlay) { return; }
    S.rules.pause(t);
    PR.sound.fuseStop();
    openOverlay('pause');
  }

  function resumeGame(t) {
    closeOverlay();
    if (S.rules) {
      S.rules.resume(t);
      if (S.game === 'bomb' && S.rules.view(t).phase === 'live') { PR.sound.fuseStart(); }
    }
  }

  /* ---- keys ---- */

  function setFocus(i, max) {
    if (i < 0 || i > max || i === S.focus) { return; }
    S.focus = i;
    PR.sound.nav();
    V('focus', { screen: S.screen, index: i });
  }

  function setCount(n) {
    if (n < PR.players.MIN || n > PR.players.MAX || n === PR.players.count()) { return; }
    PR.players.setCount(n);
    S.lastLoser = -1;
    PR.sound.nav();
    V('focus', { screen: 'players', count: n });
  }

  function setOverlayFocus(i) {
    if (i < 0 || i > 1 || i === S.overlayFocus) { return; }
    S.overlayFocus = i;
    PR.sound.nav();
    V('overlay', { name: S.overlay, index: i });
  }

  function overlayKey(k, t) {
    if (k === 'left') { setOverlayFocus(0); return; }
    if (k === 'right') { setOverlayFocus(1); return; }
    if (k === 'back') {
      if (S.overlay === 'pause') { resumeGame(t); } else { closeOverlay(); }
      return;
    }
    if (k !== 'ok' || t < S.lockUntil) { return; }
    PR.sound.ok();
    if (S.overlay === 'pause') {
      if (S.overlayFocus === 0) { resumeGame(t); } else { toTitle(); }
    } else if (S.overlay === 'exit') {
      var leave = S.overlayFocus === 1;
      closeOverlay();
      if (leave) { try { window.close(); } catch (e) { /* ignore */ } }
    }
  }

  function startGame() {
    if (!S.safetyShown) {
      S.safetyShown = true;
      go('safety', {});
      setLock(SAFETY_LOCK_MS);
    } else {
      startRound();
    }
  }

  function okPress(t) {
    if (t < S.lockUntil) {
      /* OK mashed into a result, or into a round after an ad, must not act there
         (menus only have the short lock, so quick presses feel quick):
         it has to rest for a moment before it counts again */
      if (S.screen === 'result' || isGame(S.screen)) { S.lockUntil = Math.max(S.lockUntil, t + MASH_QUIET_MS); }
      return;
    }
    switch (S.screen) {
      case 'title': PR.sound.ok(); go('players', { count: PR.players.count() }); break;
      case 'players': PR.sound.ok(); startGame(); break;
      case 'safety': PR.sound.ok(); startRound(); break;
      case 'result':
        PR.sound.ok();
        if (S.focus === 0) { startRound(); } else { toPlayers(); }
        break;
      default:
        if (isGame(S.screen) && S.rules && !S.ending) { S.rules.press(t); }
    }
  }

  function key(code, t, repeat) {
    var k = KEY[code];
    if (!k) { return false; }
    if (t === undefined) { t = now(); }
    if (S.blocked) { return true; }              /* ready screen and ad: nothing gets through */
    PR.sound.unlock();
    if (k === 'ok' && repeat) { return true; }   /* a held OK counts once */
    if (S.overlay) { overlayKey(k, t); return true; }
    if (k === 'ok') { okPress(t); return true; }

    switch (S.screen) {
      case 'title':
        if (k === 'back') { openOverlay('exit'); }
        break;
      case 'players':
        if (k === 'left') { setCount(PR.players.count() - 1); }
        else if (k === 'right') { setCount(PR.players.count() + 1); }
        else if (k === 'back') { go('title', {}); }
        break;
      case 'safety':
        if (k === 'back') { S.safetyShown = false; toPlayers(); }
        break;
      case 'result':
        if (k === 'left') { setFocus(0, 1); }
        else if (k === 'right') { setFocus(1, 1); }
        else if (k === 'back') { toPlayers(); }
        break;
      default:
        if (isGame(S.screen) && S.rules && !S.ending) {
          if (k === 'back') { pauseGame(t); }
          else if (S.screen === 'pick' && k === 'left') { S.rules.move(-1); }
          else if (S.screen === 'pick' && k === 'right') { S.rules.move(1); }
        }
    }
    return true;
  }

  /* ---- pointer (from the view) ---- */

  function hover(scope, i) {
    if (S.blocked) { return; }
    if (scope === 'overlay') {
      if (S.overlay) { setOverlayFocus(i); }
      return;
    }
    if (S.overlay) { return; }
    if (S.screen === 'players') { setCount(i); }
    else if (S.screen === 'result') { setFocus(i, 1); }
    else if (S.screen === 'pick' && S.rules && !S.ending) { S.rules.select(i); }
  }

  function click(scope, i) {
    if (S.blocked) { return; }
    var hasIndex = i !== null && i !== undefined && i === i;
    if (scope === 'overlay') {
      if (!S.overlay || !hasIndex) { return; }
      setOverlayFocus(i);
      key(13, now(), false);
      return;
    }
    if (S.overlay) { return; }
    if (hasIndex) {
      hover(scope, i);
      if (S.screen === 'pick' && S.rules && S.rules.view().cursor !== i) { return; }
    } else if (S.screen === 'players' || S.screen === 'result' || S.screen === 'pick') {
      return; /* on these screens a click must land on something */
    }
    key(13, now(), false);
  }

  /* ---- time ---- */

  function tick(t) {
    if (t === undefined) { t = now(); }
    runTimers(t);
    if (S.locked && t >= S.lockUntil) {
      S.locked = false;
      V('lock', { locked: false });
    }
    if (S.rules && !S.overlay && !S.ending) { S.rules.tick(t); }
    try { PR.view.frame(t, S.overlay ? null : S.rules); } catch (e) { if (window.console) { console.error(e); } }
  }

  function hidden() {
    pauseGame(now());
    PR.sound.hold();
  }

  function shown() {
    PR.sound.release();
  }

  /* 'ad' is reported only while an ad is really on screen */
  function screenName() {
    if (S.overlay) { return S.overlay; }
    if (S.screen === 'ready' && PR.ad.visible()) { return 'ad'; }
    return S.screen;
  }

  function snapshot() {
    var t = now();
    return {
      screen: screenName(), base: S.screen, overlay: S.overlay,
      focus: S.focus, overlayFocus: S.overlayFocus,
      players: PR.players.count(), game: S.game, gameIndex: S.gameIndex,
      ending: S.ending, locked: t < S.lockUntil, blocked: S.blocked, safetyShown: S.safetyShown,
      round: S.rules ? S.rules.state(t) : null,
      result: S.result,
      ad: {
        rounds: PR.ad.rounds(), everyN: PR.ad.everyN, busy: PR.ad.active(),
        visible: PR.ad.visible(), last: S.lastAd
      }
    };
  }

  PR.flow = {
    GAMES: GAMES,
    start: function () { go('title', {}); },
    key: key,
    hover: hover,
    click: click,
    tick: tick,
    hidden: hidden,
    shown: shown,
    screenName: screenName,
    snapshot: snapshot,
    clearLock: function () { S.lockUntil = 0; }
  };
})();
