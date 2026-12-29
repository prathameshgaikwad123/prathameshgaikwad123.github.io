/* Money down the drain. The spiral coin funnel every science museum has. A coin goes round and round and faster and faster and
   is gone, and nobody can stop at one. What you get for it: the path of every coin stays in the lacquer as a line of gold. */

import './drain.css';
import { ROOM, COIN, GRAIN } from '../glsl.js';

/* the funnel, in its own units: 1 is the rim; how deep it is at a distance r from the middle */
const HOLE = .062, DEEP = .052, POW = 1.05, SIDE = 1536;
const CAM = `uniform vec3 eye; uniform mat3 view; uniform vec2 shift; uniform float asp, zoom; float deep(float r){ return -${DEEP} / pow(max(r, .03), ${POW}); } vec4 see(vec3 p){ vec3 q = (p - eye) * view; return vec4(q.x * zoom / asp + shift.x * -q.z, q.y * zoom + shift.y * -q.z, (-q.z - 1.) * .5 , -q.z); }`;
const FUN_V = `in vec2 polar; out vec3 at; ${CAM} void main(){ at = vec3(cos(polar.y) * polar.x, deep(polar.x), sin(polar.y) * polar.x); gl_Position = see(at); }`;
const FUN_F = `in vec3 at; out vec4 c; uniform vec3 eye; uniform sampler2D lines; uniform float t; ${ROOM} ${GRAIN}
  void main(){ float r = length(at.xz), d = ${DEEP} * ${POW} / pow(max(r, .03), ${POW} + 1.); vec2 o = at.xz / r; vec3 N = normalize(vec3(-o.x * d, 1., -o.y * d));
    float k = -log(r) * 7.5, w = fwidth(k), ring = smoothstep(w * 1.3 + .015, 0., abs(fract(k) - .5)) * smoothstep(.8, .25, w); vec3 V = normalize(at - eye), R = reflect(V, N); vec2 u = at.xz * .30 + .5; vec4 ink = texture(lines, u); vec2 e = vec2(1.2 / ${SIDE}., 0.); vec2 up = vec2(texture(lines, u + e).a - texture(lines, u - e).a, texture(lines, u + e.yx).a - texture(lines, u - e.yx).a);
    float i = room(normalize(vec3(R.x, R.y * .75 + .05, -R.z * .8 + .25))); vec3 col = vec3(.075, .008, .020) + vec3(.50, .040, .095) * pow(min(i, 1.5), 1.5) * .34 + vec3(1., .70, .66) * pow(max(0., i - 1.25), 2.) * .22; col = mix(col, gold(i * .8 + .12) * .62, ring * .55); float dark = smoothstep(${HOLE} * 1.1, .30, r); col *= mix(.03, 1., pow(dark, .8)); col *= 1. - .45 * smoothstep(1., 3.2, r);
    float g = room(reflect(V, normalize(N + vec3(up.x, 0., up.y) * -1.4))); col = mix(col, gold(g * 1.2 + .22) * mix(.5, 1., dark), clamp(ink.a, 0., 1.) * smoothstep(${HOLE}, ${HOLE} * 2.2, r)); col += ink.rgb * mix(.4, 1., dark); c = vec4(col + grain(gl_FragCoord.xy), 1.); }`;
/* the coin: a short cylinder. axis: the way its face looks */
const COIN_V = `in vec3 p; in float part; uniform vec3 at, ax, up, side; uniform float r; out vec2 u; out float edge; out vec3 n, w; ${CAM} void main(){ vec3 q = at + (ax * p.z * .15 + side * p.x + up * p.y) * r; u = p.xy; edge = part; n = part > .5 ? side * p.x + up * p.y : ax * sign(p.z); w = q; gl_Position = see(q); }`;
const COIN_F = `in vec2 u; in float edge; in vec3 n, w; out vec4 c; uniform vec3 eye, up, side; uniform sampler2D struck; uniform float roll; ${ROOM} ${COIN} void main(){ vec3 N = normalize(n), V = normalize(w - eye); if (edge > .5) { float a = atan(u.y, u.x) + roll; N = normalize(N + cross(N, vec3(0., 1., 0.)) * sin(a * 60.) * .5); c = vec4(gold(room(vec3(reflect(V, N).xy, abs(reflect(V, N).z))) * 1.5), 1.); return; } float cr = cos(roll), sr = sin(roll); vec2 q = mat2(cr, -sr, sr, cr) * u; vec3 g = texture(struck, q * .5 + .5).rgb; vec2 k = (g.rg - .5) * vec2(-2.4, 2.4); k = mat2(cr, sr, -sr, cr) * k; N = normalize(N * (dot(N, V) > 0. ? -1. : 1.) + side * k.x + up * k.y); vec3 R = reflect(V, N); c = vec4(gold(room(vec3(R.xy, abs(R.z))) * clamp(g.b * 2., .2, 1.3) * 1.8), 1.); }`;
const PEN_V = 'in vec4 seg; in vec2 k; in vec2 look; out vec2 u; out float glow; void main(){ vec2 d = seg.zw - seg.xy; float l = max(length(d), 1e-6); d /= l; vec2 n = vec2(-d.y, d.x); u = k; glow = look.y; vec2 p = mix(seg.xy, seg.zw, k.y * .5 + .5) + d * k.y * look.x + n * k.x * look.x; gl_Position = vec4(p * .60, 0., 1.); }';
const PEN_F = 'in vec2 u; in float glow; out vec4 c; void main(){ float a = smoothstep(1., .25, abs(u.x)); c = vec4(vec3(1., .62, .22) * a * glow, a * (1. - glow)); }';
const COOL = 'in vec2 uv; out vec4 c; uniform sampler2D lines; uniform float keep; void main(){ vec4 s = texture(lines, uv); c = vec4(s.rgb * keep, s.a); }';

export default async function drain(host) {
  const { sound, clamp, ease, mix, rand } = host, g = host.gl({ depth: true, antialias: true }), flat = g ? null : host.flat(), sprite = g ? null : await host.coins();
  let going = [], ready = true, cam = 0, want = 0, rest = 0, gone = 0, idle = 0, segs = [], L = null, soft = 0, aim = null;
  const G = 15, home = () => { const a = host.narrow ? 1.35 : .62; return [Math.cos(a) * .93, Math.sin(a) * .93]; }, roll = sound.voice('noise', { q: 1.6, room: .3 }), whirr = sound.voice('triangle', { room: .4 }), R = () => (host.narrow ? .075 : .062);
  const P = g && { fun: g.program(FUN_F, FUN_V), coin: g.program(COIN_F, COIN_V), pen: g.program(PEN_F, PEN_V), cool: g.program(COOL) }, struck = g && g.load(host.art.heads, { mip: true }); if (struck) await struck.ready;
  let bowl, disc; if (g) {
    const A = 200, B = 110, v = [], ix = []; for (let j = 0; j <= B; j++) for (let i = 0; i <= A; i++) v.push(HOLE * .55 * (6 / (HOLE * .55)) ** (j / B), i / A * Math.PI * 2); for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) { const a = j * (A + 1) + i; ix.push(a, a + 1, a + A + 1, a + 1, a + A + 2, a + A + 1); } bowl = g.mesh({ polar: { size: 2, data: new Float32Array(v) } }, new Uint32Array(ix));
    const p = [], part = [], S = 72; for (let i = 0; i < S; i++) { const a = i / S * 6.28319, b = (i + 1) / S * 6.28319, c = [Math.cos(a), Math.sin(a)], d = [Math.cos(b), Math.sin(b)]; for (const z of [-1, 1]) { p.push(0, 0, z, ...c, z, ...d, z); part.push(0, 0, 0); } p.push(...c, -1, ...d, -1, ...c, 1, ...d, -1, ...d, 1, ...c, 1); part.push(1, 1, 1, 1, 1, 1); } disc = g.mesh({ p: { size: 3, data: new Float32Array(p) }, part: { size: 1, data: new Float32Array(part) } });
  }
  const MANY = 900, seg = new Float32Array(MANY * 4), look = new Float32Array(MANY * 2), pen = g && g.mesh({ k: { size: 2, data: new Float32Array([-1, -1, 1, -1, -1, 1, 1, -1, 1, 1, -1, 1]) }, seg: { size: 4, data: seg, each: 1, live: true }, look: { size: 2, data: look, each: 1, live: true } });
  function ink() { if (!segs.length || !g) { segs = []; return; } while (segs.length) { const n = Math.min(MANY, segs.length), some = segs.splice(0, n); some.forEach((s, i) => { seg.set(s.slice(0, 4), i * 4); look.set(s.slice(4), i * 2); }); pen.set('seg', seg); pen.set('look', look); g.draw(P.pen, {}, { to: L.now, mesh: pen, copies: n, blend: 'over' }); } }

  /* one coin on the wall of the funnel: gravity pulls it in, rolling loses a little, and it all goes faster as the wall gets steeper */
  function move(c, dt, silent) {
    const steps = silent ? 1 : 3, h = dt / steps; for (let q = 0; q < steps; q++) { const r = Math.hypot(c.x, c.y), s = DEEP * POW / r ** (POW + 1), pull = G * 4 * s / Math.sqrt(1 + s * s), k = Math.exp(-h * .125); c.vx = (c.vx - c.x / r * pull * h) * k; c.vy = (c.vy - c.y / r * pull * h) * k; const ox = c.x, oy = c.y; c.x += c.vx * h; c.y += c.vy * h; c.roll += Math.hypot(c.x - ox, c.y - oy) / R(); if (r < 1.62 && r > HOLE * 1.5) segs.push([ox, oy, c.x, c.y, .0019, 0], [c.x, c.y, c.x, c.y, .008, .05]); if (r > 1.25) { const o = (c.vx * c.x + c.vy * c.y) / r; if (o > 0) { c.vx -= c.x / r * o * 1.7; c.vy -= c.y / r * o * 1.7; } } if (r < HOLE) { c.done = true; return; } }
  }
  function launch(x, y, vx, vy) { if (going.length > 5) return; going.push({ x, y, vx, vy, roll: 0, born: host.t }); ready = false; want = 0; rest = 0; idle = 0; sound.clink(.5); const s = Math.hypot(vx, vy); if (Math.abs(vx * x + vy * y) / (s * Math.hypot(x, y) || 1) > .985 && vx * x + vy * y < 0) host.later(1, () => host.say('Straight in. Efficient.')); host.later(1.1, () => { ready = true; }); }
  const flick = (k = 1) => { const [x, y] = home(), v = rand(1.35, 1.95) * k, a = Math.atan2(y, x) - Math.PI / 2 - rand(-.1, .5); launch(x, y, Math.cos(a) * v, Math.sin(a) * v); };
  /* what was drawn before anyone came */
  function before() { for (const [a, v, b] of [[.7, 1.45, .1], [2.8, 1.95, .05], [4.6, 1.15, .1]]) { const c = { x: Math.cos(a) * .96, y: Math.sin(a) * .96, vx: Math.cos(a - Math.PI / 2 - b) * v, vy: Math.sin(a - Math.PI / 2 - b) * v, roll: 0 }; for (let i = 0; i < 3000 && !c.done; i++) { move(c, .009, true); if (segs.length > 800) ink(); } ink(); } }
  function camera() {                                                  // from in front and above, to straight overhead
    const e = cam * cam * (3 - 2 * cam), a = mix(host.narrow ? .92 : .80, 1.5707, e), d = mix(host.narrow ? 3.4 : 2.45, 3.1, e), eye = [0, Math.sin(a) * d, Math.cos(a) * d], f = [0, -Math.sin(a), -Math.cos(a)], up = [0, Math.cos(a), -Math.sin(a)]; return { eye, view: [1, 0, 0, ...up, -f[0], -f[1], -f[2]], shift: host.narrow ? [0, mix(.30, .24, e)] : [mix(.20, .22, e), mix(.12, 0, e)], asp: host.w / host.h, zoom: mix(host.narrow ? 1.62 : 1.75, host.narrow ? 1.35 : 2.65, e), a, d };
  }
  /* where on the flat of the funnel the hand is */
  function under(X, Y) { const c = camera(), nx = X / host.w * 2 - 1 - c.shift[0], ny = 1 - Y / host.h * 2 - c.shift[1], q = [nx * c.asp / c.zoom, ny / c.zoom, -1], v = c.view, d = [0, 1, 2].map((i) => v[i] * q[0] + v[3 + i] * q[1] + v[6 + i] * q[2]), t = (-.06 - c.eye[1]) / d[1]; return [c.eye[0] + d[0] * t, c.eye[2] + d[2] * t]; }
  host.button('Flick one in', () => flick()); host.button('Keep the drawing', () => keep(), { quiet: true });
  function keep() {
    const c = document.createElement('canvas'); c.width = c.height = 2000; const x = c.getContext('2d'); if (g) { const cv = g.canvas, was = [cv.width, cv.height], old = [cam, host.w, host.h]; cam = 1; cv.width = cv.height = 2000; paint({ ...camera(), asp: 1, shift: [0, 0], zoom: 2.72 }); x.drawImage(cv, 0, 0); [cv.width, cv.height] = was; cam = old[0]; paint(camera()); }
    x.fillStyle = '#ffd9d2'; x.font = "600 34px 'Google Sans', sans-serif"; x.fillText(`Money down the drain. ${gone + 3} coins, ${new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}.`, 70, 1930); c.toBlob((b) => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'down-the-drain.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); });
  }
  function paint(c) {
    const all = { eye: c.eye, view: c.view, shift: c.shift, asp: c.asp, zoom: c.zoom, lines: L.now, struck, t: host.t }; g.draw(P.fun, all, { mesh: bowl, depth: true, clear: [.03, .004, .01, 1] });
    const one = (x, y, vx, vy, spin) => { const r = Math.hypot(x, y), s = DEEP * POW / r ** (POW + 1), N = [-x / r * s, 1, -y / r * s], nl = Math.hypot(...N), n = N.map((v) => v / nl), v = Math.hypot(vx, vy) || 1, f = [vx / v, 0, vy / v], fd = f[0] * n[0] + f[1] * n[1] + f[2] * n[2], F = f.map((q, i) => q - n[i] * fd), fl = Math.hypot(...F), d = F.map((q) => q / fl), lean = clamp(v * v / r * .05, 0, .7) * Math.sign(x * vy - y * vx), side = [d[1] * n[2] - d[2] * n[1], d[2] * n[0] - d[0] * n[2], d[0] * n[1] - d[1] * n[0]], up = n.map((q, i) => q * Math.cos(lean) + side[i] * Math.sin(lean)), ax = side.map((q, i) => q * Math.cos(lean) - n[i] * Math.sin(lean)), h = -DEEP / r ** POW; g.draw(P.coin, { ...all, at: [x + up[0] * R(), h + up[1] * R(), y + up[2] * R()], ax, up, side: d, r: R(), roll: spin }, { mesh: disc, depth: true }); };
    for (const q of going) one(q.x, q.y, q.vx, q.vy, q.roll); if (ready && cam < .5) { const [x, y] = aim ? aim.at : home(); one(x, y, aim ? -aim.dx || .1 : .8, aim ? -aim.dy || .1 : .35, host.t * .1); }
  }
  return {
    size() { if (g && !L) { L = g.pair(SIDE, SIDE, { type: 'half' }); before(); } },
    step(dt) {
      idle += dt; let fast = 0, pan = 0; for (const c of going) { move(c, dt); const r = Math.hypot(c.x, c.y), v = Math.hypot(c.vx, c.vy); if (v / r > fast) { fast = v / r; pan = c.x; } if (c.done) { gone++; host.session.add('coins', 1); sound.thud(.35, { f: 150, to: 70, decay: .2, room: .5 }); host.later(1.15, () => { sound.bell(rand(1500, 1900), { gain: .025, decay: .5, room: 1 }); sound.bell(rand(1500, 1900), { at: .16, gain: .012, decay: .4, room: 1 }); }); const n = gone; host.later(.5, () => host.say(n === 1 ? 'That’s one.' : n === 2 ? 'Gone.' : n === 4 ? 'Worth watching, though.' : n === 6 ? 'Nobody has ever got one back.' : n === 10 ? 'You could have had lunch.' : `${n} so far.`)); if (going.length === 1 && !host.calm) { host.later(.9, () => { if (!going.length) { want = 1; rest = 3.4; } }); } } }
      going = going.filter((c) => !c.done); if (rest > 0) { rest -= dt; if (rest <= 0) want = 0; } soft = ease(soft, want, 2.4, dt); cam = clamp(soft); if (idle > 11 && !going.length && !host.calm && !aim) flick();
      roll.set({ gain: going.length ? clamp(.02 + fast * .004, 0, .13) : 0, cut: 500 + fast * 110, pan }, .05); whirr.set({ f: 40 + fast * 9, gain: fast > 10 ? clamp((fast - 10) * .003, 0, .06) : 0, cut: 900, pan }, .05);
    },
    draw() {
      if (g) { ink(); g.draw(P.cool, { lines: L.now, keep: .965 }, { to: L.next }); L.swap(); paint(camera()); return; }
      const { ctx } = flat; flat.clear(); segs = []; ctx.save(); ctx.translate(host.w * (host.narrow ? .5 : .6), host.h * .42); ctx.scale(host.unit * 48, host.unit * 30); ctx.lineWidth = .003; ctx.strokeStyle = '#c98f35'; for (let i = 1; i < 26; i++) { ctx.beginPath(); ctx.arc(0, 0, .06 * 1.12 ** i, 0, 7); ctx.stroke(); } ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(0, 0, .07, 0, 7); ctx.fill(); ctx.restore(); for (const c of going) sprite.draw(ctx, host.w * (host.narrow ? .5 : .6) + c.x * host.unit * 48, host.h * .42 + c.y * host.unit * 30, 18, c.roll);
    },
    down(p) { idle = 0; want = 0; rest = 0; const q = under(p.x, p.y); p.q = q; if (ready) { aim = { at: home(), dx: 0, dy: 0 }; if (Math.hypot(q[0], q[1]) > .3 && Math.hypot(q[0], q[1]) < 1.35) aim.at = q; aim.p = p; } },
    move(p) { if (aim && aim.p === p) { const q = under(p.x, p.y), r = Math.hypot(...q); if (r > .16 && r < 1.4) { aim.dx = aim.at[0] - q[0]; aim.dy = aim.at[1] - q[1]; aim.at = q; } } },
    up(p) { if (!aim || aim.p !== p) return; const a = under(p.x, p.y), b = under(p.x + p.vx * .02, p.y + p.vy * .02); let vx = (b[0] - a[0]) / .02 * .7, vy = (b[1] - a[1]) / .02 * .7; const s = Math.hypot(vx, vy), at = aim.at; aim = null; if (s < .2) { flick(); return; } const k = clamp(s, .7, 2.5) / s; vx *= k; vy *= k; launch(at[0], at[1], vx, vy); },
  };
}
