/* The sound box every world plays from. Nothing is recorded: it is all worked out by the browser.
   A browser will not make a sound before the visitor has touched the page, so until wake() is called from
   a tap or a key (the app does that) every call here does nothing, quietly.

   Everything goes through one limiter and one small room, so many things can sound at once without shouting.
   pan is -1 (left) to 1. room is how much of the echo it gets, 0 to 1. at is seconds from now. */

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const rand = (a, b) => a + Math.random() * (b - a);

let ac = null, master, wet, ear, noise, muted = false, busy = 0;
const strings = new Map(), held = new Set();

function init() {
  if (ac) return;
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ac = new AC();
  master = ac.createGain(); master.gain.value = muted ? 0 : .9;
  const limit = ac.createDynamicsCompressor(); limit.threshold.value = -14; limit.ratio.value = 7; limit.attack.value = .003; limit.release.value = .16;
  ear = ac.createAnalyser(); ear.fftSize = 512; ear.smoothingTimeConstant = .6;
  master.connect(limit); limit.connect(ear); ear.connect(ac.destination);
  const n = Math.floor(ac.sampleRate * 1.5), air = ac.createBuffer(2, n, ac.sampleRate);
  for (let c = 0; c < 2; c++) { const d = air.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3.2; }
  const echo = ac.createConvolver(); echo.buffer = air; wet = ac.createGain(); wet.gain.value = .55; wet.connect(echo); echo.connect(master);
  noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
const live = () => Boolean(ac) && ac.state === 'running' && !muted;
function out(node, pan = 0, room = .2) {
  let n = node; if (ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); n.connect(p); n = p; }
  n.connect(master); if (room > 0) { const s = ac.createGain(); s.gain.value = room; n.connect(s); s.connect(wet); } return n;
}
/* one short sound counts against a limit, so a hundred collisions in a frame are not a hundred oscillators */
const spare = (ms = 120, most = 26) => { if (busy > most) return false; busy++; setTimeout(() => { busy--; }, ms); return true; };

export const sound = {
  wake() { try { init(); if (ac && ac.state !== 'running') ac.resume().catch(() => {}); } catch (e) { /* silent is fine */ } },
  get on() { return live(); },
  get muted() { return muted; },
  mute(m) { muted = m; if (ac) master.gain.setTargetAtTime(m ? 0 : .9, ac.currentTime, .05); },
  hush(yes) { if (ac && !muted) master.gain.setTargetAtTime(yes ? 0 : .9, ac.currentTime, .12); },          // the tab was left

  /* a plain tone. to: glides to that pitch over its length. type: sine, triangle, square, sawtooth */
  tone(f, { type = 'sine', at = 0, attack = .005, hold = 0, decay = .3, gain = .15, to = null, pan = 0, room = .2, cut = null } = {}) {
    if (!live() || !spare()) return; const t = ac.currentTime + at, end = t + attack + hold + decay, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(Math.max(1, to), end);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(gain, t + attack); g.gain.setValueAtTime(gain, t + attack + hold); g.gain.exponentialRampToValueAtTime(.0001, end);
    let n = o; if (cut) { const b = ac.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = cut; o.connect(b); n = b; } n.connect(g); out(g, pan, room); o.start(t); o.stop(end + .03);
  },
  /* struck metal: partials that do not quite agree. bright: 0 to 1 */
  bell(f, { at = 0, gain = .12, decay = .4, pan = 0, room = .3, bright = .5 } = {}) {
    if (!live() || !spare()) return; const t = ac.currentTime + at;
    [[1, 1], [2.32, .2 + .5 * bright], [4.25, .06 + .36 * bright], [6.63, .22 * bright]].forEach(([r, a], i) => {
      const o = ac.createOscillator(), g = ac.createGain(), d = decay / (1 + i * .55); o.frequency.value = f * r;
      g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(gain * a, t + .0015); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); out(g, pan, room); o.start(t); o.stop(t + d + .04);
    });
  },
  /* a coin hits something. v: how hard, 0 to 1. size: 1 is this site's coin, 2 is twice as big and lower */
  clink(v = .6, pan = 0, size = 1) {
    if (!live() || !spare(150, 18)) return; const f = rand(1900, 3000) / size;
    this.bell(f, { gain: .035 + .06 * v, decay: rand(.09, .2) * size, pan, room: .16, bright: .4 }); this.hiss({ band: rand(3200, 5200) / size, q: 1.2, decay: .01, gain: .03 + .05 * v, pan, room: .05 });
  },
  /* something heavy: a low note that drops. Felt more than heard */
  thud(v = 1, { f = 130, to = 40, decay = .45, pan = 0, room = .06, click = .4 } = {}) {
    if (!live()) return; const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + decay * .7);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.62 * v, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + decay); o.connect(g); out(g, pan, room); o.start(t); o.stop(t + decay + .05);
    if (click) this.hiss({ band: 900, q: .6, decay: .03, gain: .2 * v * click, pan, room: .1 });
  },
  /* air, breath, cloth, sand, sparks. band slides to `to` if given */
  hiss({ band = 2000, q = 1, at = 0, attack = .002, decay = .2, gain = .1, to = null, pan = 0, room = .15, kind = 'bandpass' } = {}) {
    if (!live()) return; const t = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; b.type = kind; b.frequency.setValueAtTime(band, t); b.Q.value = q;
    if (to) b.frequency.exponentialRampToValueAtTime(to, t + attack + decay); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + attack + decay);
    s.connect(b); b.connect(g); out(g, pan, room); s.start(t, Math.random()); s.stop(t + attack + decay + .03);
  },
  /* a plucked string */
  pluck(f, v = .6, pan = 0, { at = 0, room = .3 } = {}) {
    if (!live() || !spare(160)) return;
    let b = strings.get(f); if (!b) {
      const sr = ac.sampleRate, n = Math.floor(sr * 1.7), len = Math.max(2, Math.round(sr / f)), keep = f > 1200 ? .990 : .9965; b = ac.createBuffer(1, n, sr); const d = b.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * .8; for (let i = len; i < n; i++) d[i] = keep * (.62 * d[i - len] + .38 * d[i - len + 1]); for (let i = 0; i < 400; i++) d[n - 1 - i] *= i / 400; strings.set(f, b);
    }
    const t = ac.currentTime + at, s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; g.gain.value = .10 + .26 * v; s.connect(g); out(g, clamp(pan, -.8, .8), room); s.start(t);
  },
  /* a sound that is held and steered, for as long as something goes on: const v = sound.voice('bow'); v.set({ f, gain, cut, pan }, seconds); v.stop().
     kinds: sine, triangle, square, sawtooth, noise (cut is the middle of its band, q its width), bow (a wine glass, or a bowed plate).
     It can be asked for before there is any sound: it starts when it can. Always stop it; the host stops any you forget. */
  voice(kind = 'sine', { room = .25, q = 1 } = {}) {
    let on = null, last = { f: 220, gain: 0, cut: null, pan: 0 }, over = false;
    const begin = () => {
      const t = ac.currentTime, g = ac.createGain(); g.gain.value = 0; const lp = ac.createBiquadFilter(); lp.type = kind === 'noise' ? 'bandpass' : 'lowpass'; lp.frequency.value = last.cut || (kind === 'noise' ? 1200 : 9000); lp.Q.value = kind === 'noise' ? q : .7; lp.connect(g);
      const pan = ac.createStereoPanner ? ac.createStereoPanner() : null; let n = g; if (pan) { g.connect(pan); n = pan; } n.connect(master); const s = ac.createGain(); s.gain.value = room; n.connect(s); s.connect(wet);
      let src; if (kind === 'noise') { const b = ac.createBufferSource(); b.buffer = noise; b.loop = true; b.connect(lp); b.start(t, Math.random()); src = [{ o: b, r: 0 }]; }
      else src = (kind === 'bow' ? [[1, 1, 0], [2, .32, 3], [3.01, .12, -4], [1, .6, 5]] : [[1, 1, 0]]).map(([r, a, cents]) => { const o = ac.createOscillator(), v = ac.createGain(); o.type = kind === 'bow' ? 'sine' : kind; o.detune.value = cents; o.frequency.value = last.f * r; v.gain.value = a; o.connect(v); v.connect(lp); o.start(t); return { o, r }; });
      on = { g, lp, pan, src };
    };
    const it = {
      set(to, glide = .05) {
        last = { ...last, ...to }; if (over || !ac || ac.state !== 'running') return it; if (!on) { if (!last.gain) return it; begin(); }
        const t = ac.currentTime; if (to.f) on.src.forEach(({ o, r }) => r && o.frequency.setTargetAtTime(to.f * r, t, glide)); on.g.gain.setTargetAtTime(last.gain, t, glide); if (to.cut) on.lp.frequency.setTargetAtTime(to.cut, t, glide); if (on.pan && to.pan !== undefined) on.pan.pan.setTargetAtTime(clamp(to.pan, -1, 1), t, glide); return it;
      },
      stop(fade = .15) { if (over) return; over = true; held.delete(it); if (!on) return; const t = ac.currentTime, x = on; x.g.gain.cancelScheduledValues(t); x.g.gain.setTargetAtTime(0, t, fade / 3); setTimeout(() => { x.src.forEach(({ o }) => { try { o.stop(); } catch (e) { /* already */ } }); x.g.disconnect(); }, fade * 1000 + 200); },
    };
    held.add(it); return it;
  },
  quiet() { [...held].forEach((v) => v.stop(.2)); },          // a world was left

  /* raag Bhupali, which the rest of the site is tuned to: five notes, and none of them clash. 0 is middle C (sa); 5 is an octave up */
  note(i) { const n = Math.round(i), o = Math.floor(n / 5); return 261.63 * 2 ** (o + [0, 2, 4, 7, 9][n - o * 5] / 12); },
  /* how loud it all is at this moment, 0 to 1; and bass alone */
  level() { if (!live()) return 0; const d = new Uint8Array(ear.fftSize); ear.getByteTimeDomainData(d); let s = 0; for (const v of d) s += ((v - 128) / 128) ** 2; return Math.min(1, Math.sqrt(s / d.length) * 3); },
  bass() { if (!live()) return 0; const d = new Uint8Array(ear.frequencyBinCount); ear.getByteFrequencyData(d); return Math.min(1, (d[0] + d[1] + d[2]) / 3 / 230); },
};
