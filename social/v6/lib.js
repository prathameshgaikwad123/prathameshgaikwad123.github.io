/* v5 shared helpers: coins, glints, glow, neon extrusion, glass.  Loaded by poster.html and assets.html */
const A = 'assets/';
const CSS = `
@font-face{font-family:'Google Sans';font-weight:400 700;src:url('${A}google-sans-normal-latin.woff2') format('woff2');unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215}
@font-face{font-family:'Google Sans';font-weight:400 700;src:url('${A}google-sans-normal-latin-ext.woff2') format('woff2');unicode-range:U+0100-02BA,U+20A0-20AB,U+20AD-20C0,U+2113}
*{box-sizing:border-box;margin:0;padding:0}
html,body{background:#000;overflow:hidden}
body{font-family:'Google Sans',system-ui,sans-serif;-webkit-font-smoothing:antialiased}
#p{position:relative;overflow:hidden}
#p div,#p img,#p svg,#p span{position:absolute}
.scr{mix-blend-mode:screen}
.gl{mix-blend-mode:screen;pointer-events:none}
.gl i{position:absolute;left:50%;top:50%;display:block}
.gl .gc{width:34%;height:34%;margin:-17% 0 0 -17%;border-radius:50%;background:radial-gradient(circle,#fff 0,rgba(255,247,215,.95) 28%,rgba(255,215,120,.35) 55%,rgba(255,200,90,0) 72%)}
.gl .gh{width:100%;height:3px;margin:-1.5px 0 0 -50%;background:linear-gradient(90deg,transparent,#fff 50%,transparent)}
.gl .gv2{width:3px;height:100%;margin:-50% 0 0 -1.5px;background:linear-gradient(180deg,transparent,#fff 50%,transparent)}
.gl .gd{width:56%;height:2px;margin:-1px 0 0 -28%;background:linear-gradient(90deg,transparent,rgba(255,250,225,.85) 50%,transparent)}
.gl.blue .gc{background:radial-gradient(circle,#fff 0,rgba(210,235,255,.95) 26%,rgba(90,160,255,.4) 55%,rgba(60,130,255,0) 72%)}
.h{font-weight:500;letter-spacing:-.055em;line-height:.94}
.k{font-size:15px;font-weight:500;letter-spacing:.2em;text-transform:uppercase}
.t{font-weight:400;line-height:1.45;letter-spacing:-.005em}
.btn{display:flex;align-items:center;justify-content:center;border-radius:99px;font-weight:500;white-space:nowrap}
`;
document.head.insertAdjacentHTML('beforeend', `<style>${CSS}</style>`);

const P = document.getElementById('p');
const add = (html, css = '', par = P) => { const t = document.createElement('div'); t.innerHTML = html.trim(); const e = t.firstElementChild; if (css) e.style.cssText += ';' + css; par.appendChild(e); return e; };
const AR = { hero: 1678 / 2060, angle: 972 / 1750, edge: 513 / 2151, small: 419 / 515 };

const glintHTML = (x, y, s, o = 1, r = 0, blue = false) => `<div class="gl${blue ? ' blue' : ''}" style="left:${x - s}px;top:${y - s}px;width:${2 * s}px;height:${2 * s}px;opacity:${o};transform:rotate(${r}deg)"><i class="gc"></i><i class="gh"></i><i class="gv2"></i><i class="gd" style="transform:rotate(45deg)"></i><i class="gd" style="transform:rotate(-45deg)"></i></div>`;
const glint = (par, x, y, s, o = 1, r = 0, blue = false) => par.insertAdjacentHTML('beforeend', glintHTML(x, y, s, o, r, blue));

/* specular peaks measured on the cut-outs (x,y as fractions of the coin box) */
const PEAKS = { hero: [[.293, .071, 1, 1], [.029, .426, .5, .8]], angle: [[.047, .406, .45, 1]], edge: [[.901, .318, .45, 1]], small: [] };

/* a coin placed by its centre. glints ride on the metal (they rotate/flip with it) */
function coin(par, kind, { cx, cy, h, rot = 0, op = 1, flip = false, blur = 0, g = 0, bright = 1, sh = 0 }) {
  const w = h * AR[kind];
  const f = [blur ? `blur(${blur}px)` : '', bright !== 1 ? `brightness(${bright})` : '', sh ? `drop-shadow(0 ${sh}px ${sh * 1.3}px rgba(0,0,0,.45))` : ''].filter(Boolean).join(' ');
  const el = add(`<div style="left:${cx - w / 2}px;top:${cy - h / 2}px;width:${w}px;height:${h}px;transform:rotate(${rot}deg)${flip ? ' scaleX(-1)' : ''};opacity:${op};${f ? `filter:${f};` : ''}"><img src="${A}coin-${kind}-a.png" style="left:0;top:0;width:100%;height:100%;max-width:none"></div>`, '', par);
  if (g) for (const [fx, fy, k, o] of PEAKS[kind]) glint(el, fx * w, fy * h, g * k, o);
  return el;
}
const glow = (par, x, y, w, h, rgba, blend = true) => add(`<div class="${blend ? 'scr' : ''}" style="border-radius:50%"></div>`, `left:${x - w / 2}px;top:${y - h / 2}px;width:${w}px;height:${h}px;background:radial-gradient(closest-side,${rgba},transparent 100%);pointer-events:none`, par);

let seedv = 11; const seed = (s) => { seedv = s; }; const rn = () => (seedv = (seedv * 16807) % 2147483647) / 2147483647;
const lerp = (a, b, t) => a + (b - a) * t;
const mixc = (a, b, t) => a.map((v, i) => Math.round(lerp(v, b[i], t)));

/* ── jar scene: coins heaped inside the glass, a few dropping in. 1400×1120 canvas, jar-a.png geometry ── */
function jarScene(par, { fill = 1, drops = 3, g = 38 } = {}) {
  seed(23);
  /* interior of the glass (measured): x 548–852, y 596–846 */
  const inner = add('<div></div>', 'left:0;top:0;width:1400px;height:1120px;clip-path:inset(584px 546px 276px 548px round 8px 8px 46px 46px)', par);
  const kinds = ['small', 'angle', 'small', 'hero', 'small', 'edge', 'small', 'angle'];
  const coins = [];
  for (let i = 0; i < 74 * fill; i++) {
    const x = 572 + rn() * 256;
    const ceil = 640 + Math.pow(Math.abs(x - 700) / 140, 2) * 70;
    const y = ceil + Math.pow(rn(), .7) * (840 - ceil);
    const k = kinds[Math.floor(rn() * kinds.length)];
    const h = (k === 'edge' ? 128 : 100) + rn() * 26;
    coins.push({ k, cx: x, cy: y, h, rot: (rn() - .5) * 160, flip: rn() < .5 });
  }
  coins.sort((a, b) => a.cy - b.cy);
  for (const c of coins) coin(inner, c.k, { ...c, bright: .5 + .42 * (c.cy - 640) / 200, g: 0 });
  add('<img src="' + A + 'jar.webp">', 'left:0;top:0;width:1400px;height:1120px;mix-blend-mode:screen', par);
  /* coins above, dropping towards the mouth */
  const D = [['hero', 700, 330, 210, -18, 0], ['angle', 590, 150, 150, 24, 1], ['small', 825, 70, 120, -34, 1], ['edge', 470, 380, 120, 12, 0], ['small', 905, 300, 90, 40, 1]].slice(0, drops);
  for (const [k, cx, cy, h, rot, flip] of D) coin(par, k, { cx, cy, h, rot, flip: !!flip, g: k === 'hero' ? g * 1.5 : g, sh: 8 });
  /* glints on the glass rim and shoulder */
  glint(par, 566, 524, g * .9, .9, 0, true); glint(par, 838, 530, g * .6, .7, 0, true); glint(par, 536, 700, g * .5, .6, 0, true);
  return par;
}

/* ── ring of coins ── */
function ringScene(par, { cx, cy, R, n = 9, h, g = 36, spin = 0 }) {
  seed(5);
  const items = [];
  for (let i = 0; i < n; i++) {
    const a = spin + (i / n) * Math.PI * 2;
    const k = i % 3 === 0 ? 'hero' : i % 3 === 1 ? 'angle' : 'hero';
    const rot = a * 180 / Math.PI + 90 + 18;
    items.push({ k, a, cx: cx + Math.cos(a) * R, cy: cy + Math.sin(a) * R * .96, rot, flip: i % 2 === 1, z: Math.sin(a) });
  }
  items.sort((p, q) => p.z - q.z);
  for (const c of items) coin(par, c.k, { cx: c.cx, cy: c.cy, h: h * (.92 + .1 * (c.z + 1) / 2), rot: c.rot, flip: c.flip, g: g, sh: 10 });
}

/* ── extruded rounded stack (abstract layered neon) ── */
function neonStack(par, { cx, cy, w, hh, r, depth = 46, step = 4.2, dx = 0, dy = -1, c0 = [92, 40, 255], c1 = [20, 190, 255], rot = 0, label = '' }) {
  const g = add('<div></div>', `left:${cx - w / 2}px;top:${cy - hh / 2}px;width:${w}px;height:${hh}px;transform:rotate(${rot}deg)`, par);
  for (let i = depth; i >= 0; i--) {
    const t = i / depth;
    const c = mixc(c1, c0, t);
    add('<div></div>', `left:${dx * i * step}px;top:${-dy * i * step * -1}px;width:${w}px;height:${hh}px;border-radius:${r}px;background:linear-gradient(135deg,rgb(${c}) 0%,rgb(${mixc(c, [10, 12, 60], .55)}) 100%);box-shadow:inset 0 0 0 1px rgba(255,255,255,${.04 + .1 * (1 - t)})`, g);
  }
  /* top face: glass */
  add('<div></div>', `left:0;top:0;width:${w}px;height:${hh}px;border-radius:${r}px;background:linear-gradient(145deg,rgba(255,255,255,.55) 0%,rgba(120,200,255,.28) 28%,rgba(70,60,255,.35) 100%);box-shadow:inset 0 0 0 2px rgba(255,255,255,.55),inset 0 0 60px rgba(255,255,255,.18),0 0 90px rgba(60,120,255,.55)`, g);
  add('<div></div>', `left:${w * .08}px;top:${hh * .08}px;width:${w * .84}px;height:${hh * .22}px;border-radius:${r}px ${r}px 200px 200px/${r}px ${r}px 80px 80px;background:linear-gradient(180deg,rgba(255,255,255,.55),rgba(255,255,255,0))`, g);
  return g;
}

/* ── coin spiral: coins stacked edge-on along a curve (face normal follows the path) ── */
function spiralScene(par, { w, h, n = 34, h0 = 400, h1 = 250, amp = .3, turns = 1.55, g = 34, x0 = .5, flipDir = 1 }) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1);
    const x = w * x0 + flipDir * w * amp * Math.sin(u * Math.PI * turns * 2 * .5 * 2 / 2 + .4) * (1 - .35 * u);
    const y = h * (.9 - .78 * u);
    pts.push({ u, x, y });
  }
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
    pts[i].th = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
  }
  pts.forEach((p, i) => coin(par, 'angle', { cx: p.x, cy: p.y, h: lerp(h0, h1, p.u), rot: p.th, flip: false, g: i % 6 === 0 ? g : 0, sh: 6, bright: .8 + .22 * Math.sin(i * .9) }));
}
