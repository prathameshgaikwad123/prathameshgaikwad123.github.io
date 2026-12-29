/* A sound investment. A brass plate with sand on it. Rub it and it sings, and the sand runs to the places that are standing still
   and draws the note. These are Chladni’s figures, and this is really how they come about: each grain is thrown about by however
   much the plate is moving where it stands, so it wanders until it finds somewhere quiet. */

import './sound.css';
import { ROOM, GRAIN } from '../glsl.js';

const S = 256;
/* pairs of ways a round plate can shake: spokes, rings, and the same again, and how much of the second */
const FIGURES = [[2, 5.1, 0, 7.0, .55], [3, 6.4, 0, 3.8, -.45], [4, 7.6, 0, 7.0, .5], [6, 9.9, 0, 5.5, .42], [5, 8.8, 5, 13.2, .6], [6, 9.6, 6, 14.8, -.7], [8, 12.2, 0, 10.2, .5], [4, 11.1, 8, 12.2, .8], [6, 13.6, 12, 16.7, .8], [10, 14.5, 0, 13.3, .45], [8, 16.2, 16, 21., .8], [12, 16.7, 0, 16.5, .45], [6, 20.3, 12, 20.5, .9], [0, 0, 0, 0, 0]];
/* a Bessel function, by adding up what it is the average of */
const J = (n, x) => { let s = 0; for (let i = 0; i < 40; i++) { const a = (i + .5) / 40 * Math.PI; s += Math.cos(n * a - x * Math.sin(a)); } return s / 40; };

const PLATE = `in vec2 uv; out vec4 c; uniform vec2 size, mid; uniform float r, t, amp; ${ROOM} ${GRAIN}
  void main(){ vec2 p = (vec2(uv.x, 1. - uv.y) * size - mid) / r; p.y = -p.y; float q = length(p), f = fwidth(q); vec3 bg = vec3(.043, .031, .031) + vec3(.16, .07, .03) * exp(-max(0., q - 1.) * 2.4) * (.55 + .5 * amp); if (q > 1.04) { c = vec4(bg + grain(gl_FragCoord.xy), 1.); return; }
    vec2 o = p / max(q, 1e-3); float a = atan(p.y, p.x) + amp * .012 * sin(q * 60. - t * 50.); float fan = pow(abs(cos(a - 2.25)), 5.) * .85 + pow(abs(cos(a - .75)), 14.) * .30; float turn = (fract(sin(floor(q * r * .55) * 12.9898) * 43758.5) - .5) * smoothstep(2.5, .8, fwidth(q * r * .55)); float i = .10 + fan * (.80 + turn * .30) * smoothstep(.0, .25, q) + turn * .035 + amp * .06; vec3 col = mix(vec3(.050, .028, .012), vec3(.52, .30, .10), i); col = mix(col, gold(i * 1.1) * .52, .55);
    float e = smoothstep(.945, .965, q), z = (q - .982) / .036; if (e > 0.) { vec3 N = normalize(vec3(o * z * 1.2, 1.)); col = mix(col, gold(room(reflect(vec3(0., 0., -1.), N)) * 1.35), e); } col *= 1. - .55 * smoothstep(.02, .0, abs(q - .945));
    float b = length(p); if (b < .042) { vec3 N = normalize(vec3(p / .042 * .9, 1.)); col = gold(room(reflect(vec3(0., 0., -1.), N)) * 1.3); } else col *= 1. - .5 * smoothstep(.07, .042, b); c = vec4(mix(bg, col, smoothstep(1.0, 1. - f * 1.6, q - .018)) + grain(gl_FragCoord.xy), 1.); }`;
const SAND_V = `in vec3 at; uniform vec2 size, mid; uniform float r, dot_, dark; out float lift; void main(){ lift = at.z; vec2 p = mid + at.xy * r + vec2(1.4, 1.9) * dark * (1. + at.z * 9.) - vec2(0., at.z * r * .16) * (1. - dark); gl_Position = vec4(p.x / size.x * 2. - 1., 1. - p.y / size.y * 2., 0., 1.); gl_PointSize = dot_ * (1. + at.z * .9 * (1. - dark)); }`;
const SAND_F = `in float lift; out vec4 c; uniform float dark; void main(){ vec2 q = gl_PointCoord * 2. - 1.; float d = dot(q, q); if (d > 1.) discard; float a = 1. - smoothstep(.55, 1., d); if (dark > .5) { c = vec4(0., 0., 0., a * .55); return; } vec3 s = mix(vec3(.80, .62, .36), vec3(1., .95, .82), .5 - q.y * .35 - q.x * .25 + lift * .4); c = vec4(s * a, a); }`;

export default async function soundWorld(host) {
  const { sound, clamp, ease, rand } = host, g = host.gl(), flat = g ? null : host.flat(), N = host.coarse ? 9000 : 15000, at = new Float32Array(N * 3), vz = new Float32Array(N), grids = [];
  let R = 100, mid = [0, 0], now, amp = 0, place = 5.0, want = 5, idle = 0, f = 110, near = 0, was = 0, spoke = 0, settle = 2.2, ring = 0;
  /* how much the plate moves, at every place, for one figure; the last is not a figure */
  const grid = (k) => {
    if (grids[k]) return grids[k]; const [n, a, m, b, w] = FIGURES[k], G = new Float32Array(S * S); if (k === FIGURES.length - 1) { const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, S, S); x.filter = 'blur(5px)'; x.fillStyle = '#000'; x.font = "700 118px 'Google Sans', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('PG', S / 2, S / 2 + 6); x.lineWidth = 9; x.strokeStyle = '#000'; x.beginPath(); x.arc(S / 2, S / 2, S * .415, 0, 7); x.stroke(); const d = x.getImageData(0, 0, S, S).data; for (let i = 0; i < S * S; i++) G[i] = d[i * 4] / 255 * .9; return (grids[k] = G); }
    const A = new Float32Array(512), B = new Float32Array(512); let ma = 0, mb = 0; for (let i = 0; i < 512; i++) { A[i] = J(n, a * i / 360); B[i] = J(m, b * i / 360); if (i < 340) { ma = Math.max(ma, Math.abs(A[i])); mb = Math.max(mb, Math.abs(B[i])); } }
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const X = (x + .5) / S * 2 - 1, Y = (y + .5) / S * 2 - 1, r = Math.hypot(X, Y), q = Math.min(511, Math.floor(r * 360)), t = Math.atan2(Y, X); G[y * S + x] = clamp(Math.abs(A[q] / ma * Math.cos(n * t) + w * B[q] / mb * Math.cos(m * t)) * 1.15, 0, 1); } return (grids[k] = G);
  };
  const again = (i) => { const r = Math.sqrt(rand()) * .93, a = rand(0, 6.2832); at[i * 3] = Math.cos(a) * r; at[i * 3 + 1] = Math.sin(a) * r; }; for (let i = 0; i < N; i++) again(i);
  const bow = sound.voice('bow', { room: .35 }), sub = sound.voice('sine', { room: .05 });
  const say = (s) => { if (host.t - spoke < 1.8) return; spoke = host.t; host.say(s); };
  const strike = () => { amp = 1; ring = 1; sound.thud(1, { f: 110, to: 52, decay: 1.1, room: .4 }); [1, 1.52, 2.3].forEach((k, i) => sound.bell(110 * k, { gain: .10 / (i + 1), decay: 2.8, bright: .35, room: .6 })); for (let i = 0; i < N; i++) vz[i] = rand(1.2, 4.2); host.shake(.5); host.buzz(30); want = (Math.round(want) + 1) % (FIGURES.length - 1); idle = 0; }; host.button('Strike it', strike);
  const P = g && { plate: g.program(PLATE), sand: g.program(SAND_F, SAND_V) }, mesh = g && g.mesh({ at: { size: 3, data: at, live: true } });
  /* enough of them settled already that there is something to see at once */
  for (let q = 0; q < 170; q++) shuffle(grid(5), 1, 1 / 60);
  function shuffle(G, much, dt) {
    const k = .052 * much * Math.sqrt(dt * 60), slide = .036 * much * dt * 60; for (let i = 0; i < N; i++) { const j = i * 3; let x = at[j], y = at[j + 1]; const ix = ((x + 1) * .5 * S) | 0, iy = ((y + 1) * .5 * S) | 0, o = iy * S + ix, v = G[o]; if (v > .05) { const s = v * k, gx = G[o + 1] - G[o - 1], gy = G[o + S] - G[o - S]; seedling = (seedling * 1664525 + 1013904223) | 0; const a = (seedling & 0xffff) / 65536 - .5, b = ((seedling >>> 16) & 0x7fff) / 32768 - .5; x += a * s - gx * slide; y += b * s - gy * slide; if (x * x + y * y > .885) { const l = Math.sqrt(x * x + y * y); x *= .94 / l * .97; y *= .94 / l * .97; } at[j] = x; at[j + 1] = y; if (v * much > .35 && vz[i] === 0 && at[j + 2] === 0 && (seedling & 15) === 0) vz[i] = v * much * 2.4; } }
  }
  return {
    size() { const { w, h, narrow } = host; R = narrow ? w * .56 : Math.min(h * .47, w * .36); mid = narrow ? [w * .56, h * .36] : [w * .67, h * .47]; },
    step(dt, t) {
      idle += dt; const h = host.hand; let rub = 0; if (h.down && Math.hypot(h.x - mid[0], h.y - mid[1]) < R * 1.15) { idle = 0; const sp = Math.hypot(h.vx, h.vy); rub = clamp(.35 + sp / 900); const a = Math.atan2(h.x - mid[0], -(h.y - mid[1])) / 6.2832 + .5; want = clamp(a * FIGURES.length, 0, FIGURES.length - .51); }
      if (!h.down) { if (Math.abs(want - Math.round(want)) > .01) want = Math.round(want); if (idle > 6 && !host.calm) { idle = 0; want = (Math.round(want) + 1) % (FIGURES.length - 1); settle = 2.4; } }
      place = ease(place, want, h.down ? 9 : 6, dt); const k = Math.round(place), off = Math.abs(place - k); near = ease(near, off < .16 ? 1 : 0, 9, dt); if (k !== was) { was = k; settle = Math.max(settle, 2.2); if (h.down && host.t - spoke > 2.4) say(k === FIGURES.length - 1 ? 'You found it.' : rub ? ['There.', 'Lower.', 'That’s a good one.', 'The neighbours have noticed.'][k % 4] : 'Again.'); }
      settle = Math.max(0, settle - dt); ring = Math.max(0, ring - dt * .5); amp = ease(amp, Math.max(rub * (.55 + .45 * near), ring * .8), rub ? 7 : 1.6, dt); const live = Math.max(amp, settle > 0 ? .42 * clamp(settle) : 0); now = grid(clamp(k, 0, FIGURES.length - 1)); if (live > .015) { if (off > .22 && h.down) for (let i = 0; i < N; i += 2) { at[i * 3] = clamp(at[i * 3] + rand(-.5, .5) * .035 * amp, -.9, .9); at[i * 3 + 1] = clamp(at[i * 3 + 1] + rand(-.5, .5) * .035 * amp, -.9, .9); } shuffle(now, live, dt); }
      for (let i = 0; i < N; i++) if (vz[i] || at[i * 3 + 2]) { vz[i] -= 16 * dt; let z = at[i * 3 + 2] + vz[i] * dt; if (z <= 0) { z = 0; vz[i] = 0; } at[i * 3 + 2] = z; }
      f = 73.4 * 2 ** (place / FIGURES.length * 2.2); bow.set({ f, gain: amp * (h.down ? .10 : .06) * (.6 + .4 * near), cut: 700 + 2400 * near * amp, pan: .2 }, .06); sub.set({ f: f / 2, gain: amp * .30 * (.4 + .6 * near) }, .08);
      const j = host.calm ? 0 : amp * near * 2.4; host.name.style.transform = j > .1 ? `translate(${(Math.sin(t * 171) * j).toFixed(2)}px, ${(Math.cos(t * 143) * j).toFixed(2)}px)` : '';
    },
    draw(t) {
      if (g) { const size = [host.w, host.h]; g.draw(P.plate, { size, mid, r: R, t, amp }); mesh.set('at', at); const d = Math.max(1.6, R / (host.narrow ? 155 : 205)) * host.fine, all = { size, mid, r: R, dot_: d }; g.draw(P.sand, { ...all, dark: 1 }, { mesh, mode: 'points', blend: 'over' }); g.draw(P.sand, { ...all, dark: 0 }, { mesh, mode: 'points', blend: 'over' }); return; }
      const { ctx } = flat; flat.clear(); ctx.fillStyle = '#6b4312'; ctx.beginPath(); ctx.arc(mid[0], mid[1], R, 0, 7); ctx.fill(); ctx.fillStyle = '#f3dfb0'; for (let i = 0; i < N; i += 3) ctx.fillRect(mid[0] + at[i * 3] * R, mid[1] + at[i * 3 + 1] * R, 1.6, 1.6);
    },
    up(p) { if (p.far < 8 && p.since < .3 && Math.hypot(p.x - mid[0], p.y - mid[1]) < R) strike(); },
  };
}
let seedling = 12345;
