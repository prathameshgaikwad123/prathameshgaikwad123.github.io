/* Making ends meet. One strap, which is a coin's edge unrolled, and its two ends do not want to meet. Bring one near and the
   other shies away, a little less each time, so it can be done. When they touch it is a coin, for about four seconds. */

import './ends-meet.css';
import { ROOM, COIN, GRAIN } from '../glsl.js';

const N = 60, FINE = 5, M = (N - 1) * FINE + 1;
const PUT = 'uniform vec2 size; vec4 put(vec2 p, float z){ return vec4(p.x / size.x * 2. - 1., 1. - p.y / size.y * 2., z, 1.); }';
const STRAP_V = `in float k, along; in vec2 mid, way; uniform float half_; out float u, s; out vec2 w; ${PUT} void main(){ u = k; s = along; w = way; gl_Position = put(mid + vec2(-way.y, way.x) * k * half_, .9 - along * 1.7); }`;
const STRAP_F = `in float u, s; in vec2 w; out vec4 c; uniform float len, half_, gild; ${ROOM}
  void main(){ vec2 d = normalize(w), n = vec2(-d.y, d.x); d.y = -d.y; n.y = -n.y; float px = s * len, tip = min(px, len - px), cut = 1. - tip / half_, round_ = cut > 0. ? length(vec2(u, cut)) : abs(u), f = fwidth(u) * 1.3; if (round_ > 1.) discard;
    float every = half_ * .30, q = fract(px / every) * 2. - 1., band = smoothstep(.90, .80, abs(u)), show = smoothstep(.9, .3, fwidth(px / every)); float ridge = q * band * show;
    float prof = u * .72 + (abs(u) > .84 ? sign(u) * .55 * sin((abs(u) - .84) / .16 * 3.14) : 0.); vec3 m = normalize(vec3(n * prof + d * ridge * .62, .82)); float i = room(reflect(vec3(0., 0., -1.), m)); i *= mix(1., .55, smoothstep(.70, 1., abs(q)) * band * show); i *= 1. - .45 * smoothstep(.72, 1., abs(u));
    float gold_ = max(max(smoothstep(half_ * 1.62, half_ * 1.58, tip), smoothstep(.845, .87, abs(u))), gild); vec3 col = mix(red(i * 1.05), gold(i * 1.5 + .05), gold_); col *= 1. - .5 * smoothstep(3., 0., abs(tip - half_ * 1.62)); float a = smoothstep(1., 1. - f, round_); c = vec4(col * a, a); }`;
const SHADE_V = `in float k, along; in vec2 mid, way; uniform float half_, high; out float u, body; ${PUT} void main(){ float soft = 12. + high * 26.; u = k; body = half_ / (half_ + soft); gl_Position = put(mid + vec2(-way.y, way.x) * k * (half_ + soft) + vec2(7., 13.) * (1. + high * 1.6), min(.99, .9 - (along - .06) * 1.7)); }`;
const shade = (tint) => `in float u, body; out vec4 c; void main(){ float a = 1. - smoothstep(body * .45, 1., abs(u)); c = vec4(${tint} * a, 1.); }`;
const FLOOR = `in vec2 uv; out vec4 c; uniform sampler2D dark; uniform vec2 size, mid; uniform float r, high; ${GRAIN} void main(){ vec2 p = vec2(uv.x, 1. - uv.y); vec3 col = mix(vec3(.985, .965, .935), vec3(.93, .89, .84), smoothstep(.1, 1.2, length((p - vec2(.35, .2)) * vec2(1., .9))));
    float s = texture(dark, uv).r; if (r > 1.) s = max(s, 1. - smoothstep(r - 24., r + 46., length(p * size - mid - vec2(14., 30.)))); col *= 1. - s * vec3(.30, .37, .40); c = vec4(col + grain(gl_FragCoord.xy), 0.); }`;
const FACE = `in vec2 uv; out vec4 c; uniform sampler2D struck; uniform vec2 size, mid, lean; uniform float r, fill, turned; ${ROOM} ${COIN} void main(){ vec2 p = (vec2(uv.x, 1. - uv.y) * size - mid) / r; p.y = -p.y; float q = length(p), f = fwidth(q); if (q > 1.02) discard; float a = smoothstep(1., 1. - f, q) * smoothstep(fill - .05, fill, q); c = vec4(pgCoin(struck, p * .97, turned, lean) * a, a); }`;
const SOLID = 'out vec4 c; void main(){ c = vec4(0., 0., 0., 1.); }';

export default async function endsMeet(host) {
  const { sound, clamp, ease } = host, g = host.gl({ alpha: true, antialias: true, depth: true }), flat = g ? null : host.flat();
  const x = new Float32Array(N), y = new Float32Array(N), ox = new Float32Array(N), oy = new Float32Array(N), sx = new Float32Array(N), sy = new Float32Array(N);
  const d = { k: new Float32Array(M * 2), along: new Float32Array(M * 2), mid: new Float32Array(M * 4), way: new Float32Array(M * 4) }; for (let i = 0; i < M; i++) { d.k[i * 2] = -1; d.k[i * 2 + 1] = 1; d.along[i * 2] = d.along[i * 2 + 1] = i / (M - 1); }
  let L = 1500, half = 31, shorter = 1, months = 0, near = 0, close = false, tired = 0, state = 'open', since = 0, ring = 0, C = [0, 0], turned = 0, dark = null, fill = 1.1, spoke = -9, help = 0, first = true, pop = 0;
  const holds = [null, null], brain = { start: 0, dir: 1 }, rub = sound.voice('noise', { q: .7, room: .1 });
  const say = (s) => { if (host.t - spoke < 1.6) return; spoke = host.t; host.say(s); };
  const E = (e) => (e ? N - 1 : 0), tx = new Float32Array(N), ty = new Float32Array(N);
  /* how it lies when it is let be: a ring with a gap in it, this many radians wide */
  function arc(gap) { const span = Math.PI * 2 - gap, R = L / span; for (let i = 0; i < N; i++) { const a = -.62 + gap / 2 + span * i / (N - 1); tx[i] = C[0] + Math.cos(a) * R; ty[i] = C[1] + Math.sin(a) * R; } }

  function lay() {
    const { w, h, narrow } = host; half = narrow ? 19 : clamp(h * .034, 24, 36); L = (narrow ? Math.min(w * .355, h * .22) : Math.min(h * .315, w * .24)) * Math.PI * 2 * shorter; C = narrow ? [w * .5, h * .37] : [w * .635, h * .435];
arc(1.15); for (let i = 0; i < N; i++) { x[i] = ox[i] = tx[i]; y[i] = oy[i] = ty[i]; }
  }
  function open_() { state = 'open'; ring = 0; since = 0; near = 0; tired = 0; months++; shorter = Math.max(.72, shorter * .95); L *= .95; const e = Math.PI * .5; for (let i = 0; i < N; i++) { const u = i / (N - 1) - .5, k = Math.abs(u) ** 1.5 * 78 * (host.narrow ? .5 : 1); ox[i] = x[i] - Math.sign(u) * Math.cos(e) * k - Math.sign(u) * k; oy[i] = y[i] + k * .55; } pop = 1; sound.tone(300, { to: 90, decay: .5, gain: .12, type: 'triangle' }); sound.tone(760, { to: 150, decay: .3, gain: .05 }); host.shake(.5); host.later(1.5, () => host.say(months === 1 ? 'It’s shorter this month.' : `Month ${months + 1}. Shorter again.`)); first = false; }
  function meet(two) {
    state = 'met'; since = 0; holds[0] = holds[1] = null; help = 0; for (let i = 0; i < N; i++) { sx[i] = x[i]; sy[i] = y[i]; } const a0 = Math.atan2((y[0] + y[N - 1]) / 2 - C[1], (x[0] + x[N - 1]) / 2 - C[0]); let area = 0; for (let i = 0; i < N; i++) { const j = (i + 1) % N; area += x[i] * y[j] - x[j] * y[i]; } brain.start = a0; brain.dir = area >= 0 ? 1 : -1; fill = 1.05;
    sound.clink(1, 0, 1.3); sound.hiss({ band: 3600, decay: .03, gain: .3 }); sound.thud(.35, { f: 180 }); [0, 2, 4, 5].forEach((n, i) => sound.bell(sound.note(n), { at: .12 + i * .08, gain: .07, decay: 1.8, bright: .15 })); host.shake(.3); host.buzz(30); spoke = host.t; host.say(two ? 'Two incomes. That helps.' : 'There. Made it.');
  }
  host.button('Do it for me', () => { if (state === 'open') { help = .01; host.say('That’s ₹500 for the help.'); session_(); } }, { quiet: true }); const session_ = () => host.session.add('coins', 500);

  function build() {
    let n = 0; const cat = (a, b, c, e, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - e) * t * t + (3 * b - a - 3 * c + e) * t * t * t), wrap = ring > .98;
    for (let i = 0; i < N; i++) for (let j = 0; j < (i === N - 1 ? 1 : FINE); j++) { const t = j / FINE, a = Math.max(0, i - 1), b = Math.min(N - 1, i + 1), c = Math.min(N - 1, i + 2), X = cat(x[a], x[i], x[b], x[c], t), Y = cat(y[a], y[i], y[b], y[c], t); d.mid[n * 4] = d.mid[n * 4 + 2] = X; d.mid[n * 4 + 1] = d.mid[n * 4 + 3] = Y; n++; }
    for (let i = 0; i < M; i++) { let a = i - 3, b = i + 3; if (wrap) { a = (a + M - 1) % (M - 1); b %= M - 1; } else { a = Math.max(0, a); b = Math.min(M - 1, b); } let dx = d.mid[b * 4] - d.mid[a * 4], dy = d.mid[b * 4 + 1] - d.mid[a * 4 + 1]; const l = Math.hypot(dx, dy) || 1; d.way[i * 4] = d.way[i * 4 + 2] = dx / l; d.way[i * 4 + 1] = d.way[i * 4 + 3] = dy / l; }
  }
  const mesh = g && g.mesh({ k: { size: 1, data: d.k }, along: { size: 1, data: d.along }, mid: { size: 2, data: d.mid, live: true }, way: { size: 2, data: d.way, live: true } }), struck = g && g.load(host.art.heads, { mip: true });
  const P = g && { floor: g.program(FLOOR), strap: g.program(STRAP_F, STRAP_V), dark: g.program(shade('vec3(1.)'), SHADE_V), on: g.program(shade('vec3(.34, .17, .07)'), SHADE_V), face: g.program(FACE), solid: g.program(SOLID) }; if (struck) await struck.ready;

  return {
    size() { lay(); for (let i = 0; i < 60; i++) relax(1 / 60, true); if (g) { if (dark) dark.free(); dark = g.target(host.w / 2, host.h / 2, { type: 'byte' }); } },
    step(dt, t) {
      since += dt; pop = Math.max(0, pop - dt * 1.5);
      if (state === 'met') {
        ring = clamp(since / .42); const e = 1 - (1 - ring) ** 3, R = L / Math.PI / 2 + half * .1, wob = Math.exp(-since * 5) * Math.sin(since * 26) * .06, shiver = since > 3.7 ? Math.sin(since * 95) * 3 * (since - 3.7) : 0, q = brain.start + (since > .5 && !host.calm ? (since - .5) * .22 : 0); turned = q - brain.start;
        for (let i = 0; i < N; i++) { const a = q + brain.dir * i / (N - 1) * Math.PI * 2, X = C[0] + Math.cos(a) * R * (1 + wob) + shiver, Y = C[1] + Math.sin(a) * R * (1 - wob); x[i] = sx[i] + (X - sx[i]) * e; y[i] = sy[i] + (Y - sy[i]) * e; ox[i] = x[i]; oy[i] = y[i]; }
        if (since > .3) fill = ease(fill, -.1, 4.5, dt); if (since > 3.6 && since - dt <= 3.6) { host.say('Rent’s due.'); sound.tone(120, { type: 'sawtooth', cut: 500, decay: .5, gain: .05 }); } if (since > 4.3) { open_(); fill = 1.1; } rub.set({ gain: 0 }); return;
      }
      let speed = 0; const two = holds[0] && holds[1];
      for (let e = 0; e < 2; e++) {
        const i = E(e), o = E(1 - e), p = holds[e];
        if (p) { const nx = ease(x[i], p.x + p.gx, 24, dt), ny = ease(y[i], p.y + p.gy, 24, dt); speed += Math.hypot(nx - x[i], ny - y[i]) / dt; x[i] = ox[i] = nx; y[i] = oy[i] = ny; p.gx *= 1 - dt * 5; p.gy *= 1 - dt * 5; }
        else if (holds[1 - e]) {                                       // the other one is coming
          const dx = x[i] - x[o], dy = y[i] - y[o], l = Math.hypot(dx, dy) || 1, far = 250 * (host.narrow ? .62 : 1), go = clamp(1 - l / far) ** .6 * (1 - tired * .90) * (host.narrow ? 620 : 1050), m = half + 14; let vx = dx / l * go, vy = dy / l * go;
          const left = x[i] < m + 30, right = x[i] > host.w - m - 30, up = y[i] < m + 30, down = y[i] > host.h * .8; if (left || right) { vx = left ? Math.max(0, vx) : Math.min(0, vx); vy += Math.sign(dy || 1) * go * .55; } if (up || down) { vy = up ? Math.max(0, vy) : Math.min(0, vy); vx += Math.sign(dx || 1) * go * .55; }
          x[i] = clamp(x[i] + vx * dt, m, host.w - m); y[i] = clamp(y[i] + vy * dt, m, host.h * .84); ox[i] = x[i]; oy[i] = y[i]; if (l < far) tired = Math.min(1, tired + dt * .10);
        }
      }
      if (!holds[0] && !holds[1]) {                                       // let be, the two ends lean towards each other, very nearly, and think better of it
        if (help) help += dt; const shy = host.calm ? 1.1 : .92 + .55 * Math.sin(t * .8) + .16 * Math.sin(t * 2.1), k = 1 - Math.exp(-(help ? 3.4 : since < 1 && !first ? 0 : 2.1) * dt); arc(help ? Math.max(.02, 1.1 - help * .62) : shy);
        for (let i = 0; i < N; i++) { const dx = (tx[i] - x[i]) * k, dy = (ty[i] - y[i]) * k; x[i] += dx; y[i] += dy; ox[i] += dx; oy[i] += dy; }
      }
      relax(dt, false);
      if (holds[0] || holds[1] || help) {
        const now = Math.hypot(x[0] - x[N - 1], y[0] - y[N - 1]), tight = half * (host.narrow ? 2.4 : 1.9); if (now < tight) { if (help) meet(false); else meet(two); return; }
        if (now < half * 5) { if (!close) { close = true; near++; tired = Math.min(1, tired + .16); say(['Nearly.', 'So close.', 'It was right there.', 'Every month.', 'It’s getting tired.'][(near - 1) % 5]); sound.tone(500, { to: 700, decay: .08, gain: .03 }); } } else if (now > half * 8) close = false;
      }
      rub.set({ gain: clamp(speed / 2600) * .10, cut: 500 + speed * .5, pan: host.pan(x[0]) }, .04);
    },
    draw() {
      build(); const size = [host.w, host.h], R = L / Math.PI / 2;
      if (!g) { const { ctx } = flat; flat.clear(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; for (const [c, w] of [['#7a0a1d', half * 2], ['#cb132f', half * 1.7], ['#ff8d80', half * .25]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); for (let i = 0; i < M; i++) ctx[i ? 'lineTo' : 'moveTo'](d.mid[i * 4], d.mid[i * 4 + 1]); ctx.stroke(); } return; }
      mesh.set('mid', d.mid); mesh.set('way', d.way); const high = state === 'met' ? ring * .5 : pop * .8, all = { size, half_: half, len: L, high, gild: 0 }, how = { mesh, mode: 'strip' };
      g.draw(P.solid, {}, { to: dark, clear: [0, 0, 0, 1], box: [0, 0, 1, 1] }); g.draw(P.dark, all, { ...how, to: dark, blend: 'max' }); g.draw(P.floor, { dark, size, mid: C, r: fill < .5 ? R : 0, high }, { clear: [0, 0, 0, 0] });
      if (fill < 1) g.draw(P.face, { struck, size, mid: C, r: R - half * .7, fill, turned: -turned * brain.dir, lean: [Math.sin(since * 1.3) * .10, Math.cos(since * 1.1) * .08] }, { blend: 'over' });
      g.draw(P.strap, all, { ...how, depth: true, blend: 'over' }); if (ring < .9) g.draw(P.on, all, { ...how, depth: true, write: false, blend: 'shade' }); g.draw(P.solid, {}, { blend: 'add' });
    },
    down(p) { if (state !== 'open') return; let e = Math.hypot(p.x - x[0], p.y - y[0]) < Math.hypot(p.x - x[N - 1], p.y - y[N - 1]) ? 0 : 1; if (holds[e]) e = 1 - e; const i = E(e); if (Math.hypot(p.x - x[i], p.y - y[i]) > Math.max(110, half * 4)) { say('By the end.'); return; } p.gx = x[i] - p.x; p.gy = y[i] - p.y; p.end = e; holds[e] = p; help = 0; if (first && near === 0) host.say('Now take it to the other one.'); host.buzz(8); },
    up(p) { if (p.end === undefined || holds[p.end] !== p) return; const i = E(p.end); ox[i] = x[i] - p.vx / 60 * .6; oy[i] = y[i] - p.vy / 60 * .6; holds[p.end] = null; sound.tone(210, { to: 120, decay: .25, gain: .05 }); },
  };

  /* the strap: it keeps its length, does not like to bend, and drags on the table */
  function relax(dt, calm) {
    const seg = L / (N - 1), keep = calm ? .6 : Math.exp(-3.4 * dt), pin = (i) => (i === 0 || i === N - 1) && (holds[0] || holds[1]);
    for (let i = 0; i < N; i++) { if (pin(i)) continue; const vx = (x[i] - ox[i]) * keep, vy = (y[i] - oy[i]) * keep; ox[i] = x[i]; oy[i] = y[i]; x[i] += vx; y[i] += vy; }
    for (let q = 0; q < 14; q++) {
      for (let s = 0; s < N - 1; s++) { const i = q % 2 ? N - 2 - s : s, dx = x[i + 1] - x[i], dy = y[i + 1] - y[i], l = Math.hypot(dx, dy) || 1, a = pin(i) ? 0 : 1, b = pin(i + 1) ? 0 : 1; if (!(a + b)) continue; const f = (l - seg) / l / (a + b); x[i] += dx * f * a; y[i] += dy * f * a; x[i + 1] -= dx * f * b; y[i + 1] -= dy * f * b; }
      /* it never bends tighter than the coin it is going to be: any two places on it stay about as far apart as they would be on that ring */
      for (const k of [2, 5, 11, 20]) { const least = L / Math.PI * Math.sin(Math.PI * k / N) * .86; for (let i = 0; i + k < N; i++) { const j = i + k, dx = x[j] - x[i], dy = y[j] - y[i], l = Math.hypot(dx, dy) || 1; if (l >= least) continue; const f = (l - least) / l * .36; if (!pin(i)) { x[i] += dx * f; y[i] += dy * f; } if (!pin(j)) { x[j] -= dx * f; y[j] -= dy * f; } } }
    }
    for (let i = 1; i < N - 1; i++) { sx[i] = (x[i - 1] + x[i] * 6 + x[i + 1]) / 8; sy[i] = (y[i - 1] + y[i] * 6 + y[i + 1]) / 8; } for (let i = 1; i < N - 1; i++) { x[i] = sx[i]; y[i] = sy[i]; const m = half; x[i] = clamp(x[i], -m, host.w + m); y[i] = clamp(y[i], m, host.h - m); }
  }
}
