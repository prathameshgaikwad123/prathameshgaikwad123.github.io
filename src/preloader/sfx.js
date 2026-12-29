/* The preloader's sound. Everything is synthesised with the Web Audio API,
   so there is no audio file to download: inharmonic sine partials for the
   metallic coin tinks, a glassy ting, a
   chime when the jar is full and a whoosh as the curtain lifts.

   Browsers will not start audio before the visitor has done something on
   the page, so nothing here creates the AudioContext until it is asked to,
   which the engine only does after a tap, a key press or the sound button. */

const CX = 350, TAU = Math.PI * 2;
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export const SFX = (() => {
  let ac = null, master, wet, hum = null, muted = false, voices = 0, noiseBuf, cap = 22;
  function init() {
    if (ac) return;
    ac = new (window.AudioContext || window.webkitAudioContext)();
    master = ac.createGain(); master.gain.value = muted ? 0 : 0.9;
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -16; comp.ratio.value = 6; comp.attack.value = 0.003; comp.release.value = 0.15;
    master.connect(comp); comp.connect(ac.destination);
    // small bright "room" reverb from generated noise
    const len = ac.sampleRate * 1.3, ir = ac.createBuffer(2, len, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
    const conv = ac.createConvolver(); conv.buffer = ir;
    wet = ac.createGain(); wet.gain.value = 0.55; wet.connect(conv); conv.connect(master);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 1.5, ac.sampleRate);
    const nd = noiseBuf.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  }
  const live = () => !!ac && ac.state === 'running';      // a suspended context would queue every sound and fire them all at the first tap
  const out = (node, pan = 0, send = 0.25) => {
    let n = node;
    if (ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); n.connect(p); n = p; }
    n.connect(master);
    const s = ac.createGain(); s.gain.value = send; n.connect(s); s.connect(wet);
  };
  // bell-ish inharmonic partial stack
  function bell(t, f, { gain = .2, decay = .25, ratios = [1, 2.32, 4.25, 6.63], amps = [1, .5, .28, .14], pan = 0, send = .25, attack = .0015 }) {
    ratios.forEach((r, i) => {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = 'sine'; o.frequency.value = f * r;
      const d = decay / (1 + i * .55);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(gain * amps[i], t + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g); out(g, pan, send);
      o.start(t); o.stop(t + d + .05);
    });
  }
  function click(t, f = 5200, gain = .12, dur = .012, pan = 0) {
    const s = ac.createBufferSource(); s.buffer = noiseBuf;
    const b = ac.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = 1.2;
    const g = ac.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(b); b.connect(g); out(g, pan, .1); s.start(t, Math.random()); s.stop(t + dur + .02);
  }
  /* A coin rolling on its edge: a second and a half of its ridges ticking by over a low hiss, looped.
     How fast it is played is how fast the coin goes. */
  let rollBuf = null, rolling = null;
  function rollSound() {
    const sr = ac.sampleRate, n = Math.floor(sr * 1.5), b = ac.createBuffer(1, n, sr), d = b.getChannelData(0); let low = 0;
    for (let i = 0; i < n; i++) { low += ((Math.random() * 2 - 1) - low) * .06; d[i] = low * .34; }
    const ticks = 63; for (let k = 0; k < ticks; k++) {
      const from = Math.floor((k + rand(-.12, .12) + .2) / ticks * n), v = rand(.35, 1), f = rand(3300, 3700), len = Math.floor(sr * .022);
      for (let i = 0; i < len; i++) { const t = i / sr, e = Math.exp(-t * 260) * v; d[(from + i + n) % n] += e * (.20 * Math.sin(TAU * f * t) + .11 * Math.sin(TAU * f * 1.72 * t) + .07 * (Math.random() * 2 - 1)); }
    }
    return b;
  }
  /* a struck string: a burst of noise going round a loop as long as the note, losing its edge each time */
  const strings = new Map();
  function string(f) {
    if (strings.has(f)) return strings.get(f);
    const sr = ac.sampleRate, n = Math.floor(sr * 1.7), b = ac.createBuffer(1, n, sr), d = b.getChannelData(0), len = Math.max(2, Math.round(sr / f)), keep = f > 1200 ? .990 : .9965;
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * .8;
    for (let i = len; i < n; i++) d[i] = keep * (.62 * d[i - len] + .38 * d[i - len + 1]);
    for (let i = 0; i < 400; i++) d[n - 1 - i] *= i / 400;
    strings.set(f, b); return b;
  }
  return {
    pluck(f, v = .6, pan = 0) {
      if (!live() || voices > cap) return; voices++; setTimeout(() => voices--, 160);
      const t = ac.currentTime, s = ac.createBufferSource(), g = ac.createGain(); s.buffer = string(f); g.gain.value = .10 + .26 * v; s.connect(g); out(g, clamp(pan, -.8, .8), .3); s.start(t);
      bell(t, f * 2, { gain: .018 * v, decay: .5, ratios: [1, 2.01], amps: [1, .3], pan, send: .4 });
    },
    // speed 0..1; call it again as the speed changes, and with 0 to stop
    roll(speed, pan = 0) {
      if (!live()) return; const t = ac.currentTime;
      if (speed <= 0) { if (rolling) { const r = rolling; rolling = null; r.g.gain.setTargetAtTime(0, t, .03); r.s.stop(t + .25); } return; }
      if (!rolling) {
        rollBuf = rollBuf || rollSound(); const s = ac.createBufferSource(), g = ac.createGain(), p = ac.createStereoPanner ? ac.createStereoPanner() : null; s.buffer = rollBuf; s.loop = true; g.gain.value = 0;
        s.connect(g); if (p) { g.connect(p); out(p, 0, .12); } else out(g, 0, .12); s.start(t, Math.random()); rolling = { s, g, p };
      }
      rolling.s.playbackRate.setTargetAtTime(.45 + .75 * speed, t, .05); rolling.g.gain.setTargetAtTime(.2 + .9 * speed, t, .04); if (rolling.p) rolling.p.pan.setTargetAtTime(clamp(pan, -.8, .8), t, .05);
    },
    setCap(n) { cap = n; },
    init, get on() { return !!ac; }, get running() { return live(); },
    resume() { return ac && ac.state !== 'running' ? ac.resume().catch(() => { /* closed before anyone let it speak */ }) : Promise.resolve(); },
    setMuted(m) { muted = m; if (ac) master.gain.setTargetAtTime(m ? 0 : .9, ac.currentTime, .05); },
    get muted() { return muted; },
    // coin hits the pile / glass — v 0..1 energy, x stage x for panning
    tink(v = 1, x = CX, first = false) {
      if (!live() || voices > cap) return;
      voices++; setTimeout(() => voices--, 220);
      const t = ac.currentTime, pan = (x - CX) / 120;
      const f = first ? 1500 : rand(1900, 3000);
      bell(t, f, { gain: (.045 + .045 * v) * (first ? 1.4 : 1), decay: first ? .7 : rand(.09, .18), pan, send: first ? .4 : .16,
                   ratios: first ? [1, 2.0, 2.76] : [1, 2.32, 4.25], amps: first ? [1, .4, .15] : [1, .3, .1] });
      click(t, rand(3200, 5200), .03 + .03 * v, .008, pan);
    },
    // an elastic let go: a soft low note that sinks
    twang(v = .5, x = CX) {
      if (!live()) return; const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
      o.frequency.setValueAtTime(190 + 60 * v, t); o.frequency.exponentialRampToValueAtTime(120, t + .32);
      g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.05 + .08 * v, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + .32);
      o.connect(g); out(g, (x - CX) / 160, .12); o.start(t); o.stop(t + .36);
    },
    // coin passes the glass rim — soft airy tick
    rim(x = CX) { if (!live()) return; const t = ac.currentTime; bell(t, rand(4600, 5600), { gain: .02, decay: .09, ratios: [1, 2.9], amps: [1, .4], pan: (x - CX) / 120, send: .3 }); },
    // a coin that lands flat on the table rocks to a stop: ticks that speed up and fade
    rattle(e = .6, x = CX) {
      if (!live()) return; const t0 = ac.currentTime, pan = (x - CX) / 220; let t = t0 + .05, gap = .1;
      for (let i = 0; i < 6; i++) { bell(t, rand(3200, 4600), { gain: (.03 + .03 * e) * (1 - i * .13), decay: .05, ratios: [1, 2.4], amps: [1, .45], pan, send: .15 }); t += gap; gap *= .72; }
    },
    glint() { if (!live() || voices > cap - 4) return; const t = ac.currentTime; bell(t, rand(6800, 9200), { gain: .022, decay: .18, ratios: [1, 1.5], amps: [1, .5], pan: rand(-.5, .5), send: .5 }); },
    // a coin knocked up once more: each time a note higher
    charge(n = 1, x = CX) {
      if (!live()) return; const t = ac.currentTime, f = 587.3 * 2 ** ([0, 2, 4, 7, 9, 12, 14][clamp(n, 1, 7) - 1] / 12), pan = (x - CX) / 260;
      bell(t, f, { gain: .09 + .008 * n, decay: .42, ratios: [1, 2.01, 3.02, 5.1], amps: [1, .4, .2, .08], pan, send: .3 }); click(t, 4200, .05, .008, pan);
    },
    // and home, with what it was worth
    bank(n = 1, clean = false) {
      if (!live()) return; const t = ac.currentTime, up = clean ? [0, 4, 7, 12, 16] : [0, 4, 7];
      up.slice(0, 2 + Math.min(3, Math.ceil(n / 2))).forEach((k, i) => bell(t + i * .055, 784 * 2 ** (k / 12), { gain: .08 + .01 * n, decay: .6 + .08 * n, ratios: [1, 2.01, 3], amps: [1, .3, .12], pan: (i - 1) * .2, send: .5 }));
    },
    // rising loading hum that follows progress
    humStart() {
      if (!ac || hum) return;
      /* a very quiet, soft tone: a plain sine pair with the low end filtered away, so it can never sound like an engine or a motor */
      const t = ac.currentTime, g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(.006, t + 1.2);
      const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; lp.Q.value = .5;
      const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 160;
      const o1 = ac.createOscillator(), o2 = ac.createOscillator();
      o1.type = 'sine'; o2.type = 'sine'; o2.detune.value = 6;
      o1.connect(hp); o2.connect(hp); hp.connect(lp); lp.connect(g); out(g, 0, .45);
      [o1, o2].forEach(n => n.start(t));
      hum = { o1, o2, g };
      this.humSet(0);
    },
    humSet(p) {
      if (!hum) return; const t = ac.currentTime, f = 220 + 110 * p;
      hum.o1.frequency.setTargetAtTime(f, t, .2); hum.o2.frequency.setTargetAtTime(f * 1.5, t, .2);
      hum.g.gain.setTargetAtTime(.006 + .007 * p, t, .2);
    },
    humStop() {
      if (!hum) return; const t = ac.currentTime, h = hum; hum = null;
      for (const gn of [h.g]) { gn.gain.cancelScheduledValues(t); gn.gain.setValueAtTime(gn.gain.value, t); gn.gain.linearRampToValueAtTime(0.0001, t + .18); }   // a short, clean fade: no tail left to ring on
      setTimeout(() => [h.o1, h.o2].forEach(n => { try { n.stop(); n.disconnect(); } catch (e) {} }), 320);
    },
    // jar is full: thump + glassy arpeggio
    complete() {
      if (!live()) return; const t = ac.currentTime;
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(42, t + .4);
      g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.5, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + .55);
      o.connect(g); out(g, 0, .08); o.start(t); o.stop(t + .6);
      [1046.5, 1318.5, 1568, 2093, 2637].forEach((f, i) =>
        bell(t + .04 + i * .075, f, { gain: .13, decay: 1.5, ratios: [1, 2.01, 3.0, 4.2], amps: [1, .35, .18, .08], pan: (i - 2) * .25, send: .55 }));
      click(t, 3000, .18, .05);
    },
    // hand the audio device back once the tails have rung out
    dispose() {
      this.humStop(); rolling = rollBuf = null; strings.clear(); const a = ac; if (!a) return; ac = null;
      setTimeout(() => { try { a.close(); } catch (e) { /* already closed */ } }, 3200);
    },
    // curtain lifts
    whoosh() {
      if (!live()) return; const t = ac.currentTime;
      const s = ac.createBufferSource(); s.buffer = noiseBuf;
      const b = ac.createBiquadFilter(); b.type = 'bandpass'; b.Q.value = .9;
      b.frequency.setValueAtTime(260, t); b.frequency.exponentialRampToValueAtTime(5200, t + .95);
      const g = ac.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.34, t + .45); g.gain.exponentialRampToValueAtTime(.0001, t + 1.15);
      s.connect(b); b.connect(g); out(g, 0, .3); s.start(t, 0); s.stop(t + 1.25);
    }
  };
})();
