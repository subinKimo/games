/* DUST YOURSELF - sound, all made in code. Starts after the first key. */
(function (root) {
  'use strict';
  var ac = null, master = null, mOsc = null, mGain = null, mFilt = null, noiseBuf = null;

  function init() {
    if (ac) { resume(); return; }
    var AC = root.AudioContext || root.webkitAudioContext;
    if (!AC) return;
    try {
      ac = new AC();
      master = ac.createGain(); master.gain.value = 0.5; master.connect(ac.destination);
      mOsc = ac.createOscillator(); mOsc.type = 'sawtooth'; mOsc.frequency.value = 55;
      mFilt = ac.createBiquadFilter(); mFilt.type = 'lowpass'; mFilt.frequency.value = 420;
      mGain = ac.createGain(); mGain.gain.value = 0;
      mOsc.connect(mFilt); mFilt.connect(mGain); mGain.connect(master);
      mOsc.start();
      var n = Math.floor(ac.sampleRate * 0.4), i, d;
      noiseBuf = ac.createBuffer(1, n, ac.sampleRate);
      d = noiseBuf.getChannelData(0);
      for (i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) { ac = null; }
  }
  function suspend() { try { if (ac && ac.state === 'running') ac.suspend(); } catch (e) {} }
  function resume() { try { if (ac && ac.state === 'suspended') ac.resume(); } catch (e) {} }

  function tone(f, dur, type, vol, slide, delay) {
    if (!ac) return;
    try {
      var t = ac.currentTime + (delay || 0), o = ac.createOscillator(), g = ac.createGain();
      o.type = type || 'square';
      o.frequency.setValueAtTime(f, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, slide), t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol || 0.15, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(master);
      o.start(t); o.stop(t + dur + 0.03);
    } catch (e) {}
  }
  function noise(dur, vol, freq, delay) {
    if (!ac || !noiseBuf) return;
    try {
      var t = ac.currentTime + (delay || 0), src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
      src.buffer = noiseBuf;
      f.type = 'bandpass'; f.frequency.value = freq || 800; f.Q.value = 0.8;
      g.gain.setValueAtTime(vol || 0.2, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(f); f.connect(g); g.connect(master);
      src.start(t); src.stop(t + dur + 0.03);
    } catch (e) {}
  }

  /* v: 0..1 speed, cleaning: happy high whirr */
  function motor(v, cleaning) {
    if (!ac) return;
    try {
      var t = ac.currentTime;
      if (v < 0) v = 0; if (v > 1.2) v = 1.2;
      mGain.gain.setTargetAtTime(v > 0.02 ? 0.03 + 0.07 * v : 0, t, 0.06);
      mOsc.frequency.setTargetAtTime((cleaning ? 110 : 55) + 85 * v, t, 0.06);
      mFilt.frequency.setTargetAtTime(cleaning ? 1200 : 380 + 500 * v, t, 0.06);
    } catch (e) {}
  }

  function play(name, val) {
    if (!ac) return;
    switch (name) {
      case 'tick': tone(660, 0.06, 'square', 0.08); break;
      case 'ok': tone(520, 0.08, 'square', 0.1); tone(780, 0.12, 'square', 0.1, 0, 0.08); break;
      case 'back': tone(400, 0.1, 'square', 0.1, 260); break;
      case 'bump': tone(130, 0.12, 'sine', Math.min(0.4, 0.12 + (val || 0) / 1500), 60); noise(0.06, 0.12, 300); break;
      case 'snag': noise(0.25, 0.22, 500); tone(180, 0.25, 'sawtooth', 0.08, 90); break;
      case 'unsnag': tone(300, 0.12, 'triangle', 0.14, 700); break;
      case 'hop': tone(240, 0.16, 'triangle', 0.18, 520); noise(0.08, 0.1, 1200); break;
      case 'thud': tone(110, 0.2, 'sine', 0.35, 55); noise(0.1, 0.15, 220); break;
      case 'dust': noise(0.09, 0.1, 2400); tone(1200, 0.05, 'sine', 0.05, 1700); break;
      case 'spot': tone(880, 0.09, 'square', 0.1); break;
      case 'caught': tone(700, 0.12, 'square', 0.14); tone(520, 0.12, 'square', 0.14, 0, 0.13); tone(300, 0.3, 'square', 0.14, 180, 0.26); break;
      case 'return': tone(160, 0.1, 'sine', 0.25, 90); break;
      case 'warn': tone(990, 0.09, 'square', 0.13); tone(990, 0.09, 'square', 0.13, 0, 0.22); tone(990, 0.09, 'square', 0.13, 0, 0.44); break;
      case 'clean': tone(523, 0.1, 'square', 0.12); tone(659, 0.1, 'square', 0.12, 0, 0.1); tone(784, 0.18, 'square', 0.12, 0, 0.2); break;
      case 'cleanend': tone(500, 0.2, 'triangle', 0.12, 250); break;
      case 'sleep': tone(420, 0.9, 'sawtooth', 0.12, 50); break;
      case 'pinch': tone(300, 0.08, 'triangle', 0.14, 500); break;
      case 'drop': tone(120, 0.15, 'sine', 0.3, 60); noise(0.05, 0.1, 300); break;
      case 'win': tone(523, 0.1, 'square', 0.12); tone(784, 0.1, 'square', 0.12, 0, 0.1); tone(1047, 0.22, 'square', 0.12, 0, 0.2); break;
      case 'fwip': noise(0.3, 0.25, 1800); tone(300, 0.3, 'sawtooth', 0.08, 900); break;
      case 'end': tone(392, 0.18, 'square', 0.1); tone(330, 0.18, 'square', 0.1, 0, 0.2); tone(262, 0.5, 'square', 0.1, 0, 0.4); break;
    }
  }

  root.SND = { init: init, suspend: suspend, resume: resume, play: play, motor: motor, tone: tone };
})(window);
