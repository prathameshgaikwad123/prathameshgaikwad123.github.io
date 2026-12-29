/* Blank cheque. You sign it, and the pen is a coin rolling on its edge. What it leaves is a broad-nib stroke made
   solid: the nib is a short line held at one slant, so the ribbon goes thick and thin as it turns, and where the
   stroke runs the other way across the nib we see its back, which is gold. */

import './cheque.css';
import { ROOM, GRAIN } from '../glsl.js';

const DESK = `in vec2 uv; out vec4 c; uniform vec2 size, mid, half_; uniform float tilt, lift; uniform sampler2D paper, dark; ${GRAIN}
  float box(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
  void main(){ vec2 p = vec2(uv.x, 1. - uv.y) * size, d = p - mid; float a = cos(tilt), s = sin(tilt); mat2 m = mat2(a, -s, s, a); vec2 q = m * d;
    float glow = 1. - smoothstep(0., 1.15, length((p / size - vec2(.3, .2)) * vec2(1., .9))); vec3 col = mix(vec3(.60, .035, .115), vec3(.86, .10, .20), glow);
    col *= 1. - .42 * (1. - smoothstep(-20., 60., box(m * (d - vec2(16., 26.)), half_, 8.))) - .25 * (1. - smoothstep(-4., 14., box(m * (d - vec2(3., 5.)), half_, 6.)));
    float e = box(q, half_, 5.), f = fwidth(e); vec4 t = texture(paper, vec2(.5, .5) + vec2(q.x, -q.y) / half_ * .5); vec3 sheet = t.rgb * mix(.93, 1.02, glow);
    col = mix(col, sheet, smoothstep(f, -f, e)); col *= 1. - texture(dark, uv).r * mix(.46, .32, lift) * vec3(.80, 1., .96); c = vec4(col + grain(gl_FragCoord.xy), 0.); }`;
/* k: which edge, -1 or 1. mid, nib: where the pen is and half its nib. way: which way it is going. run: how far along, when */
/* shadows on the paper are gathered first, keeping the darkest, or a tight turn would shade itself twice; those a stroke casts on
   older strokes are put on afterwards, told apart by when they were made */
const LIFT = `uniform vec2 size, sway; uniform float lift, t, deep; vec2 float_(vec2 p, float run){ return p + lift * (sway + vec2(sin(run * .006 + t * 1.1) * 3., -16. + cos(run * .008 - t * .9) * 5.)); }
  vec4 put(vec2 p, float z){ return vec4(p.x / size.x * 2. - 1., 1. - p.y / size.y * 2., z, 1.); }`;
const RIB_V = `in float k; in vec2 mid, nib, way; in float run, when; out float u, side, r; out vec2 w; ${LIFT}
  void main(){ float s = way.x * nib.y - way.y * nib.x; vec2 n = vec2(-way.y, way.x); u = k * .5 + .5; r = run; w = way; side = s / max(length(nib), .01); gl_Position = put(float_(mid + nib * k + n * k * sign(s) * 2.2, run), 1. - when * 2.); }`;
const RIB_F = `in float u, side, r; in vec2 w; out vec4 c; uniform float t, lift, len; ${ROOM}
  void main(){ vec2 d = normalize(w), n = vec2(-d.y, d.x); n.y = -n.y; float s = abs(side), front = step(0., side), rim = min(u, 1. - u), wide = fwidth(u);
    float x = (u - .075) / .85 * 7., p = fract(x) * 2. - 1., show = smoothstep(.75, .22, fwidth(x)); float slope = rim > .075 ? p * .85 * show : (u < .5 ? -1. : 1.) * (rim / .075 * 2. - 1.) * -.9;
    /* it leans further from us the more nearly the pen goes along its own nib */
    vec3 N = normalize(vec3(n * (slope * side / max(s, .2) + (1. - s) * 1.1 * (front * 2. - 1.)), .55 + .6 * s)); float i = room(reflect(vec3(0., 0., -1.), N));
    float bend = .5 + .5 * sin(r * .009 + atan(w.y, w.x) * 1.5), flow = exp(-pow((r - mod(t * 620., len + 2200.)) / 130., 2.)) * lift;
    i = i * .82 + .20 * bend + flow * .55; if (rim > .075) i *= mix(1., .55, smoothstep(.62, 1., abs(p)) * show);
    vec3 col = front > .5 ? red(i * .95) : gold(i * 1.15); col = mix(col, gold(i * 1.05 + .12), smoothstep(.075 + wide, .075 - wide, rim)); float a = smoothstep(0., wide * 1.4, rim); c = vec4(col * a, a); }`;
const SHADE_V = `in float k; in vec2 mid, nib, way; in float run, when; out float u, body; ${LIFT}
  void main(){ vec2 n = vec2(-way.y, way.x); float h = abs(dot(nib, n)), soft = (7. + 20. * lift) * deep; body = h / (h + soft); u = k; gl_Position = put(float_(mid, run) * 1. + n * k * (h + soft) + (vec2(5., 8.) + lift * vec2(20., 44.)) * deep, min(.9999, 1. - (when - .018) * 2.)); }`;
const SHADE_F = `in float u, body; out vec4 c; uniform float lift; void main(){ float a = 1. - smoothstep(body * .55, 1., abs(u)); c = vec4(vec3(a), 1.); }`;
const SOLID = 'out vec4 c; void main(){ c = vec4(0., 0., 0., 1.); }';

const MOST = 5200, NIB = -.66;

export default async function cheque(host) {
  const { sound, clamp, ease } = host, g = host.gl({ alpha: true, antialias: true, depth: true }), top = host.flat({ above: true }), coins = await host.coins(); host.name.classList.add('visually-hidden');
  const strokes = []; let points = 0, pen = null, dark = null, lift = 0, want = 0, quiet = 0, owner = 'coin', swayX = 0, swayY = 0, mid = [0, 0], half = [1, 1], tilt = -.07, paper = null, scale = 1, demo = null, back = 0, roll = 0, coin = { x: 0, y: 0, a: 0, v: 0 };
  const tick = sound.voice('noise', { q: 1.4, room: .1 });

  /* ---------- the cheque ---------- */
  function print() {
    const [W, H] = [half[0] * 2, half[1] * 2], c = document.createElement('canvas'), z = host.px; c.width = W * z; c.height = H * z; const k = c.getContext('2d'); k.scale(z, z);
    const gr = k.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#fffaf2'); gr.addColorStop(1, '#f5e9dc'); k.fillStyle = gr; k.fillRect(0, 0, W, H);
    const u = host.narrow ? W / 60 : W / 100, ink = '#8f1226', word = (s, x, y, size, weight = 600, al = 'left', tr = -.03) => { k.font = `${weight} ${size}px 'Google Sans', sans-serif`; if ('letterSpacing' in k) k.letterSpacing = `${tr * size}px`; k.textAlign = al; k.fillStyle = ink; k.fillText(s, x, y); };
    k.fillStyle = 'rgba(143,18,38,.28)'; for (let y = u; y < H; y += u * 1.1) { k.beginPath(); k.arc(u * 2, y, u * .16, 0, 7); k.fill(); }
    const L = u * 5, R = W - u * 4, big = host.narrow ? u * 9.6 : u * 9.2, day = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
    word('Blank', L - u * .4, u * 3 + big * .72, big, 700, 'left', -.055); word('cheque', L - u * .4, u * 3 + big * 1.58, big, 700, 'left', -.055); const s = host.narrow ? u * 2.5 : u * 1.45;
    if (host.narrow) word(day, L, big * 2.15 + u * 3, s, 500); else word(day, R, u * 5, s, 500, 'right');
    const y = host.narrow ? H * .40 : H * .56, a = host.narrow ? u * 4.4 : u * 3.1; word('Pay', L, y, s, 500); word('whoever is holding this', L, y + a, a * .92, 600); word('The sum of', L, y + a * 2.5, s, 500); word('as much as it takes', L, y + a * 3.5, a * .92, 600);
    const ax = host.narrow ? L : R - u * 27, ay = host.narrow ? H - u * 17 : H - u * 7.5; k.fillStyle = ink; k.fillRect(ax, ay, R - ax, 1.5); word('Sign here', ax, ay + s * 1.5, s, 500); word('Not negotiable. Everything else is.', host.narrow ? L : R, H - u * 3, s * .82, 500, host.narrow ? 'left' : 'right');
    if (paper) paper.set(c); else paper = g ? g.texture(c, { mip: true }) : c; if (!g) paper = c;
  }

  /* ---------- a stroke ---------- */
  const lead = Array.from({ length: MOST }, (_, i) => i);
  function start(x, y) { const s = { p: [], n: 0, m: null, d: null, dirty: true, len: 0 }; if (g) { s.d = { k: new Float32Array(MOST * 2), mid: new Float32Array(MOST * 4), nib: new Float32Array(MOST * 4), way: new Float32Array(MOST * 4), run: new Float32Array(MOST * 2), when: new Float32Array(MOST * 2) }; lead.forEach((i) => { s.d.k[i * 2] = -1; s.d.k[i * 2 + 1] = 1; }); s.m = g.mesh({ k: { size: 1, data: s.d.k }, mid: { size: 2, data: s.d.mid, live: true }, nib: { size: 2, data: s.d.nib, live: true }, way: { size: 2, data: s.d.way, live: true }, run: { size: 1, data: s.d.run, live: true }, when: { size: 1, data: s.d.when, live: true } }); } strokes.push(s); add(s, x, y, 1); return s; }
  function add(s, x, y, w) { if (points >= MOST - 2) return; const q = s.p[s.p.length - 1], from = strokes.reduce((m, o) => m + (o === s ? 0 : o.len), 0); if (q) s.len += Math.hypot(x - q[0], y - q[1]); s.p.push([x, y, w, from + s.len, points++]); s.dirty = true; }
  function build(s) {
    const n = s.p.length, d = s.d, W = 25 * scale, cx = Math.cos(NIB), cy = Math.sin(NIB);
    for (let i = Math.max(0, s.n - 26); i < n; i++) {
      const a = s.p[Math.max(0, i - 4)], b = s.p[Math.min(n - 1, i + 4)], c = s.p[i]; let dx = b[0] - a[0], dy = b[1] - a[1]; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l; if (n < 3) { dx = 1; dy = 0; }
      const near = Math.min(1, .1 + i / 22), end = s === pen ? 1 : Math.min(1, .1 + (n - 1 - i) / 22), w = W * c[2] * near * end;
      for (let j = 0; j < 2; j++) { const o = (i * 2 + j) * 2; d.mid[o] = c[0]; d.mid[o + 1] = c[1]; d.nib[o] = cx * w; d.nib[o + 1] = cy * w; d.way[o] = dx; d.way[o + 1] = dy; d.run[i * 2 + j] = c[3]; d.when[i * 2 + j] = .03 + c[4] / MOST * .95; }
    }
    s.n = n; s.dirty = false; for (const k of ['mid', 'nib', 'way', 'run', 'when']) s.m.set(k, d[k]);
  }
  const wipe = () => { strokes.splice(0).forEach((s) => s.m && s.m.free()); points = 0; pen = null; lift = want = 0; };
  const total = () => strokes.reduce((m, s) => m + s.len, 0);

  /* what the coin writes when nobody has: a tall loop, running loops that get smaller, and a long line back under it */
  function flourish() {
    const { w, h, narrow } = host, out = [], X0 = narrow ? w * .22 : w * .43, X1 = narrow ? w * .84 : w * .84, Y = narrow ? h * .60 : h * .46, A = narrow ? w * .30 : h * .27, N = 420;
    for (let i = 0; i <= N; i++) { const u = i / N, a = -2.3 + u * Math.PI * 2 * 4.6, f = A * (1 - .72 * Math.sqrt(u)) * (1 + .18 * Math.sin(u * 9)); out.push([X0 + (X1 - X0) * u ** 1.08 + Math.cos(a) * f * .62 - f * .1, Y + Math.sin(a) * f - f * .15]); }
    const [ex, ey] = out[N], [px, py] = out[N - 1], k = 60, v = Math.hypot(ex - px, ey - py) || 1, c1 = [ex + (ex - px) / v * w * .16, ey + (ey - py) / v * w * .16], c2 = [w * .84, h * (narrow ? .80 : .92)], to = [narrow ? w * .10 : w * .30, h * (narrow ? .745 : .80)];
    for (let i = 1; i <= k; i++) { const t = i / k, m = 1 - t; out.push([m ** 3 * ex + 3 * m * m * t * c1[0] + 3 * m * t * t * c2[0] + t ** 3 * to[0], m ** 3 * ey + 3 * m * m * t * c1[1] + 3 * m * t * t * c2[1] + t ** 3 * to[1]]); }
    const last = out[out.length - 1]; for (let i = 1; i <= 40; i++) { const t = i / 40, a = Math.PI * 1.02 * t; out.push([last[0] - Math.sin(a) * A * .16 + (t ** 2) * (narrow ? w * .74 : w * .48), last[1] + (1 - Math.cos(a)) * A * .09 - t * t * A * .10]); }
    const even = [out[0]]; let left = 0; for (let i = 1; i < out.length; i++) { let [ax, ay] = out[i - 1]; const [bx, by] = out[i]; let l = Math.hypot(bx - ax, by - ay); while (left + l >= 5) { const t = (5 - left) / l; ax += (bx - ax) * t; ay += (by - ay) * t; even.push([ax, ay]); l = Math.hypot(bx - ax, by - ay); left = 0; } left += l; } return even;
  }
  const sign = () => { wipe(); owner = 'coin'; demo = { path: flourish(), at: 0 }; back = 0; const s = start(...demo.path[0]); pen = s; if (host.calm) { demo.path.forEach(([x, y]) => add(s, x, y, 1)); demo.at = demo.path.length; } };

  const save = () => {
    const c = document.createElement('canvas'), k = 2400 / host.w; c.width = 2400; c.height = Math.round(host.h * k); const cv = g ? g.canvas : null, was = cv && [cv.width, cv.height]; if (cv) { cv.width = c.width; cv.height = c.height; paint(host.t); }
    const x = c.getContext('2d'); if (cv) { x.drawImage(cv, 0, 0); [cv.width, cv.height] = was; paint(host.t); } else x.drawImage(top.canvas, 0, 0, c.width, c.height); c.toBlob((b) => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'blank-cheque.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }, 'image/png');
  };
  host.button('Again', () => { if (owner === 'you') { wipe(); owner = 'you'; host.say('Sign it. Go big.'); quiet = 0; } else sign(); }, { quiet: true }); const keep = host.button('Save', save, { quiet: true });

  const desk = g && g.program(DESK), ribbon = g && g.program(RIB_F, RIB_V), shade = g && g.program(SHADE_F, SHADE_V), shadeOn = g && g.program(SHADE_F.replace('vec4(vec3(a), 1.)', 'vec4(vec3(.34, .23, .08) * a, 1.)'), SHADE_V), solid = g && g.program(SOLID);
  function paint(t) {
    const size = [host.w, host.h], sway = [swayX, swayY], len = total(), all = { size, sway, lift, t, len, deep: scale }, on = strokes.filter((s) => s.p.length > 2), strip = (s) => ({ mesh: s.m, mode: 'strip', count: s.p.length * 2 });
    on.forEach((s) => s.dirty && build(s)); g.draw(solid, {}, { to: dark, clear: [0, 0, 0, 1], box: [0, 0, 1, 1] }); on.forEach((s) => g.draw(shade, all, { ...strip(s), to: dark, blend: 'max' }));
    g.draw(desk, { size, mid, half_: half, tilt, lift, paper, dark }, { clear: [0, 0, 0, 0] });
    on.forEach((s) => g.draw(ribbon, all, { ...strip(s), depth: true, blend: 'over' })); on.forEach((s) => g.draw(shadeOn, all, { ...strip(s), depth: true, write: false, blend: 'shade' }));
    g.draw(solid, {}, { blend: 'add' });
  }

  return {
    size() {
      const { w, h, narrow } = host; half = narrow ? [w * .46, h * .335] : [Math.min(w * .39, h * .92), Math.min(w * .39, h * .92) * .50]; mid = narrow ? [w * .5, h * .43] : [w * .5, h * .455]; tilt = narrow ? -.035 : -.06; scale = narrow ? .68 : clamp(h / 900, .7, 1.25); print(); if (g) { if (dark) dark.free(); dark = g.target(w * .6, h * .6, { type: 'byte' }); } if (owner === 'coin') sign(); if (!keep.isConnected) host.acts.append(keep);
    },
    step(dt, t) {
      const h = host.hand; let v = 0;
      if (demo && owner === 'coin') {
        if (demo.at < demo.path.length) { const go = Math.min(demo.path.length, demo.at + Math.max(1, Math.round(dt * demo.path.length / 2.3 * (.55 + .9 * Math.sin(demo.at / demo.path.length * Math.PI))))); while (demo.at < go) add(pen, ...demo.path[demo.at++], 1); const [x, y] = demo.path[demo.at - 1]; v = Math.hypot(x - coin.x, y - coin.y) / dt; coin.x = x; coin.y = y; if (demo.at >= demo.path.length) { pen = null; strokes[0].dirty = true; strokes[0].n = 0; want = 1; quiet = 0; } }
        else { quiet += dt; if (quiet > 9 && !host.calm) { want = 0; if (lift < .06) { const s = strokes[0], k = Math.max(1, Math.round(dt * 520)); if (s && s.p.length > 3) { s.p.length = Math.max(3, s.p.length - k); points = s.p.length; s.len = s.p[s.p.length - 1][3]; s.dirty = true; s.n = 0; [coin.x, coin.y] = s.p[s.p.length - 1]; v = 900; } else { back += dt; if (back > 1.6) sign(); } } } }
      } else if (pen) {
        const nx = ease(coin.x, h.x, 26, dt), ny = ease(coin.y, h.y, 26, dt), l = Math.hypot(nx - coin.x, ny - coin.y); v = l / dt; coin.w = ease(coin.w, clamp(1.18 - v / 5200, .62, 1.18), 5, dt); const last = pen.p[pen.p.length - 1], d = Math.hypot(nx - last[0], ny - last[1]), k = Math.floor(d / 4); for (let i = 1; i <= k; i++) add(pen, last[0] + (nx - last[0]) * i / k, last[1] + (ny - last[1]) * i / k, coin.w); coin.x = nx; coin.y = ny;
      } else if (strokes.length && owner === 'you') {
        quiet += dt; if (quiet > .85 && !want) { want = 1; const m = total() / 1000; [0, 2, 4].forEach((n, i) => sound.pluck(sound.note(n), .5, 0, { at: i * .09 })); sound.hiss({ band: 700, to: 2600, attack: .2, decay: .5, gain: .05 }); host.say(m < .03 ? 'That’s a full stop.' : m > 12 ? 'That’s a novel.' : `Signed. That’s ${m.toFixed(1)} metres of you.`); }
      }
      if (v > 5) { roll += v * dt / (16 * scale); const l = strokes[strokes.length - 1], q = l && l.p; if (q && q.length > 6) { const a = q[q.length - 1], b = q[Math.max(0, q.length - 7)]; coin.a = Math.atan2(a[1] - b[1], a[0] - b[0]); } }
      coin.v = ease(coin.v, v, 14, dt); tick.set({ gain: pen && owner === 'you' ? clamp(coin.v / 2200) * .16 : 0, cut: 1500 + coin.v * 1.1, pan: host.pan(coin.x) }, .03);
      lift = ease(lift, want, want ? 2.2 : 9, dt); if (!host.calm) { swayX = ease(swayX, h.over ? (h.x / host.w - .5) * -26 : Math.sin(t * .5) * 6, 2.5, dt); swayY = ease(swayY, h.over ? (h.y / host.h - .5) * -16 : 0, 2.5, dt); }
    },
    draw(t) {
      top.clear(); const { ctx } = top; if (g) paint(t); else { ctx.save(); ctx.translate(...mid); ctx.rotate(tilt); ctx.drawImage(paper, -half[0], -half[1], half[0] * 2, half[1] * 2); ctx.restore(); ctx.lineCap = ctx.lineJoin = 'round'; for (const [c, w] of [['#6d0a1c', 30], ['#cb132f', 24], ['#ff8d80', 5]]) for (const s of strokes) { ctx.strokeStyle = c; ctx.lineWidth = w * scale; ctx.beginPath(); s.p.forEach((q, i) => ctx[i ? 'lineTo' : 'moveTo'](q[0], q[1])); ctx.stroke(); } }
      /* the coin stands on its edge at the tip, facing along its way */
      if (pen || (demo && owner === 'coin' && demo.at < demo.path.length) || back) { const r = 40 * scale; coins.draw(ctx, coin.x, coin.y - r * .55, r, .95 + .35 * Math.sin(coin.a), Math.sin(coin.a) * .25); }
    },
    down(p) { if (owner === 'coin') { wipe(); owner = 'you'; demo = null; back = 0; host.say('Bigger.'); } want = 0; quiet = 0; coin.x = p.x; coin.y = p.y; coin.w = 1; pen = start(p.x, p.y); host.buzz(6); },
    up() { if (!pen) return; const s = pen; pen = null; if (s.p.length < 3) for (let i = 1; i < 8; i++) add(s, s.p[0][0] + i * 1.4, s.p[0][1] + i * .9, 1); s.dirty = true; s.n = 0; quiet = 0; },
  };
}
