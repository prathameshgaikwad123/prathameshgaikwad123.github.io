/* The front page: the coins, heaped on the words. The letters are solid. How far it is to the nearest letter is worked out once, for
   every place on the screen, so a coin landing on the e of legal rolls off it as it should. */

import { IDS, makeCoins } from './coins.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), Q = 3;
/* what each is like to throw about: how heavy it falls, how much it bounces, how it sounds */
const FEEL = { inflation: { g: .30, bounce: .55, say: 'foil' }, 'ends-meet': { say: 'soft' }, cheque: { say: 'china' }, problem: { bounce: .2, say: 'soft', nerves: 1 }, corners: { bounce: .1, say: 'card' }, moonlighting: { g: .55, say: 'stone' }, happiness: { bounce: .12, say: 'soft' }, sound: { say: 'gong' }, pennies: { say: 'gold', walks: 1 }, drain: { say: 'china' }, time: { say: 'china' } };

export function makePile(g, { sound, calm, rand, onOpen, onName }) {
  const coins = makeCoins(g), list = IDS.map((id, i) => ({ id, i, x: 0, y: 0, px: 0, py: 0, a: rand(-.6, .6), w: 0, r: 60, turn: 0, vt: 0, lift: 0, hot: 0, alpha: 1, out: false, ...{ g: 1, bounce: .28, say: 'gold' }, ...FEEL[id] })); let W = 0, H = 0, far = null, fw = 0, fh = 0, hand = null, over = null, t = 0, look = [0, 0], idle = 0, quiet = 0, ready = false;

  /* how far from the letters: the exact distance, outside only, by two sweeps of parabolas (Felzenszwalb and Huttenlocher) */
  function letters(draw) {
    fw = Math.ceil(W / Q); fh = Math.ceil(H / Q); const c = document.createElement('canvas'); c.width = fw; c.height = fh; const k = c.getContext('2d', { willReadFrequently: true }); k.scale(1 / Q, 1 / Q); draw(k); const d = k.getImageData(0, 0, fw, fh).data, BIG = 1e9;
    const sweep = (on) => { const f = new Float64Array(fw * fh); for (let i = 0; i < fw * fh; i++) f[i] = (d[i * 4 + 3] > 127) === on ? 0 : BIG; const n = Math.max(fw, fh), v = new Int32Array(n), z = new Float64Array(n + 1), line = new Float64Array(n), out = new Float64Array(n); const one = (m) => { let q = 0; v[0] = 0; z[0] = -BIG; z[1] = BIG; for (let i = 1; i < m; i++) { let s; do { s = (line[i] + i * i - line[v[q]] - v[q] * v[q]) / (2 * i - 2 * v[q]); } while (s <= z[q] && --q >= 0); q++; v[q] = i; z[q] = s; z[q + 1] = BIG; } q = 0; for (let i = 0; i < m; i++) { while (z[q + 1] < i) q++; out[i] = (i - v[q]) ** 2 + line[v[q]]; } }; for (let x = 0; x < fw; x++) { for (let y = 0; y < fh; y++) line[y] = f[y * fw + x]; one(fh); for (let y = 0; y < fh; y++) f[y * fw + x] = out[y]; } for (let y = 0; y < fh; y++) { for (let x = 0; x < fw; x++) line[x] = f[y * fw + x]; one(fw); for (let x = 0; x < fw; x++) f[y * fw + x] = out[x]; } return f; };
    const a = sweep(true), b = sweep(false); far = new Float32Array(fw * fh); for (let i = 0; i < fw * fh; i++) far[i] = (Math.sqrt(a[i]) - Math.sqrt(b[i])) * Q;
  }
  const at = (x, y) => { const u = clamp(x / Q, 0, fw - 1.01), v = clamp(y / Q, 0, fh - 1.01), i = u | 0, j = v | 0, a = u - i, b = v - j, o = j * fw + i; return (far[o] * (1 - a) + far[o + 1] * a) * (1 - b) + (far[o + fw] * (1 - a) + far[o + fw + 1] * a) * b; };
  function knock(c, v, o = null) {
    if (v < 70 || quiet > 0) return; quiet = .035; const e = clamp(v / 900, 0, 1), pan = clamp(c.x / W * 2 - 1, -.7, .7), big = c.r / 50, how = o && rand() < .5 ? o.say : c.say;
    if (how === 'soft') sound.tone(170 / big, { to: 90, decay: .07, gain: .12 * e, pan }); else if (how === 'china') sound.bell(1500 / big, { gain: .06 * e, decay: .12, bright: .2, pan }); else if (how === 'foil') sound.hiss({ band: 2600, q: .8, decay: .09, gain: .14 * e, pan }); else if (how === 'card') sound.hiss({ band: 700, q: .7, decay: .05, gain: .2 * e, pan }); else if (how === 'stone') sound.tone(310, { to: 200, decay: .06, gain: .10 * e, type: 'triangle', pan }); else if (how === 'gong') sound.bell(420, { gain: .09 * e, decay: 1.2, bright: .8, pan }); else sound.clink(e, pan, big);
  }
  function step(dt) {
    t += dt; idle += dt; quiet -= dt; const N = 4, h = dt / N, live = list.filter((c) => !c.out);
    for (const c of live) { c.lift = ease(c.lift, hand && hand.c === c ? 1 : 0, 14, dt); c.hot = ease(c.hot, c === over || (hand && hand.c === c) ? 1 : 0, 9, dt); c.turn += c.vt * dt; if (c.vt) { c.vt *= 1 - 1.6 * dt; if (Math.abs(c.vt) < 5) { const to = Math.round(c.turn / Math.PI / 2) * Math.PI * 2; c.turn = ease(c.turn, to, 9, dt); c.vt = Math.abs(c.turn - to) < .02 ? 0 : c.vt * .9; if (!c.vt) c.turn = 0; } } }
    for (let q = 0; q < N; q++) {
      for (const c of live) {
        const vx = (c.x - c.px) * .9985, vy = (c.y - c.py) * .9985; c.px = c.x; c.py = c.y; if (hand && hand.c === c) { c.x += (hand.x - hand.dx - c.x) * Math.min(1, h * 26); c.y += (hand.y - hand.dy - c.y) * Math.min(1, h * 26); c.w = ease(c.w, vx * .02 / h * .02, 6, h); } else { c.x += vx; c.y += vy + 2500 * c.g * h * h; if (c.nerves && c === over && !calm) c.x += Math.sin(t * 90) * .16; if (c.walks && idle > 6 && !calm) c.w += Math.sin(t * .5) * 2.2 * h; } c.a += c.w * h; c.on = false;
      }
      for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) { const a = live[i], b = live[j], dx = b.x - a.x, dy = b.y - a.y, m = a.r + b.r, d2 = dx * dx + dy * dy; if (d2 >= m * m || !d2) continue; const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, f = (m - d) * .5, v = ((a.x - a.px - b.x + b.px) * nx + (a.y - a.py - b.y + b.py) * ny) / h, ka = hand && hand.c === a ? .15 : 1, kb = hand && hand.c === b ? .15 : 1; a.x -= nx * f * ka; a.y -= ny * f * ka; b.x += nx * f * kb; b.y += ny * f * kb; if (v > 60) { const e = Math.min(a.bounce, b.bounce) * v * h * .5; a.px += nx * e; a.py += ny * e; b.px -= nx * e; b.py -= ny * e; knock(a, v, b); } rub(a, b, nx, ny, h); a.on = b.on = true; }
      for (const c of live) {
        const wall = (nx, ny, deep) => { const v = -((c.x - c.px) * nx + (c.y - c.py) * ny) / h; c.x += nx * deep; c.y += ny * deep; if (v > 50) { const e = c.bounce * v * h; c.px -= nx * e; c.py -= ny * e; knock(c, v); } const tx = -ny, ty = nx, vt = ((c.x - c.px) * tx + (c.y - c.py) * ty), slip = vt / h + c.w * c.r * -1; c.px += tx * vt * .012; c.py += ty * vt * .012; c.w += slip / c.r * .22; c.on = true; };
        if (c.x < c.r) wall(1, 0, c.r - c.x); if (c.x > W - c.r) wall(-1, 0, c.x - W + c.r); if (c.y > H - c.r) wall(0, -1, c.y - H + c.r);
        if (far && c.y > 0) { const d = at(c.x, c.y); if (d < c.r) { let gx = at(c.x + Q, c.y) - at(c.x - Q, c.y), gy = at(c.x, c.y + Q) - at(c.x, c.y - Q); const l = Math.hypot(gx, gy); if (l < .3) { gx = 0; gy = -1; } else { gx /= l; gy /= l; } wall(gx, gy, Math.min(c.r - d, 12)); } }
        const s = Math.hypot(c.x - c.px, c.y - c.py) / h; if (c.on && s < 14 && !(hand && hand.c === c)) { c.x = c.px + (c.x - c.px) * .5; c.y = c.py + (c.y - c.py) * .5; c.w *= .94; } if (s > 4200) { c.px = c.x - (c.x - c.px) * 4200 / s; c.py = c.y - (c.y - c.py) * 4200 / s; }
      }
    }
  }
  function rub(a, b, nx, ny, h) { const tx = -ny, ty = nx, va = ((a.x - a.px) * tx + (a.y - a.py) * ty) / h + a.w * a.r, vb = ((b.x - b.px) * tx + (b.y - b.py) * ty) / h - b.w * b.r, s = (va - vb) * .06; a.w -= s / a.r; b.w -= s / b.r; }
  const pick = (x, y) => { for (let i = list.length - 1; i >= 0; i--) { const c = list[i]; if (!c.out && Math.hypot(c.x - x, c.y - y) < c.r * 1.04) return c; } return null; };
  const pile = {
    list, coins, get hand() { return hand; },
    size(w, h, draw) { const first = !W, kx = w / (W || w), ky = h / (H || h); W = w; H = h; const narrow = w < 700 && h > w, r = narrow ? Math.min(w * .118, h * .062) : Math.min(h * .098, w * .058); letters(draw); list.forEach((c, i) => { c.r = r * [1.12, 1.04, 1, .96, 1.06, 1.08, .98, 1, .94, 1.10, 1.08, 1.06, 1.04, .98, 1][i]; if (first) { c.x = clamp(w * (.10 + .8 * ((i * .381966) % 1)), c.r, w - c.r); c.y = -c.r - i * r * .95; c.px = c.x - rand(-1, 1); c.py = c.y; } else { c.x *= kx; c.y = Math.min(c.y * ky, h * .4); c.px = c.x; c.py = c.y; } }); ready = true; },
    settle(s) { for (let i = 0; i < s * 60; i++) step(1 / 60); }, step(dt) { if (ready) step(dt); },
    draw(light) { if (hand) look = [hand.x, hand.y]; const order = hand ? [...list.filter((c) => c !== hand.c), hand.c] : list; coins.draw(order.filter((c) => !c.out), { w: W, h: H, look, light, t }); },
    of: (id) => list.find((c) => c.id === id), focus(id) { over = id ? pile.of(id) : null; onName(over); },
    /* a coin comes back from its world, or from being lost: it drops in from where it is put */
    back(id, x, y, vx = 0, vy = -300) { const c = pile.of(id); if (!c) return; c.out = false; c.alpha = 1; c.x = x === undefined ? W * rand(.3, .8) : x; c.y = y === undefined ? -c.r : y; c.px = c.x - vx / 240; c.py = c.y - vy / 240; c.vt = 14; idle = 0; },
    toss(k = 1) { for (const c of list) { c.px = c.x - rand(-4, 4) * k; c.py = c.y + rand(3, 8) * k; c.vt = rand(8, 20); } sound.thud(.5); },
    down(x, y) { idle = 0; const c = pick(x, y); hand = c ? { c, x, y, dx: x - c.x, dy: y - c.y, far: 0, at: t } : null; if (c) { over = c; onName(c); sound.clink(.2); } return Boolean(c); },
    move(x, y) { idle = 0; look = [x, y]; if (hand) { hand.far += Math.hypot(x - hand.x, y - hand.y); hand.x = x; hand.y = y; onName(hand.c); return; } const c = pick(x, y); if (c !== over) { over = c; onName(c); if (c) sound.hiss({ band: 5200, q: 2, decay: .01, gain: .02 }); } }, leave() { if (!hand) { over = null; onName(null); } },
    up() { const q = hand; hand = null; if (!q) return; if (q.far < 9 && t - q.at < .45) onOpen(q.c); else { q.c.vt = clamp(Math.hypot(q.c.x - q.c.px, q.c.y - q.c.py) * 3, 0, 26); if (q.c.vt < 6) q.c.vt = 0; } },
  };
  return pile;
}
