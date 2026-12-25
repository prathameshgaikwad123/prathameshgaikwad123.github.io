/* The Gravity Jar preloader.

   It is loaded on demand: when the home page is going to play it (the first
   visit, and never for reduced motion), when the menu opens, for the jar in
   it, and by Coin Jar. Until then no page pays for any of it: not Matter.js,
   not the sprites, not the sound.

   What it shows: coins drop from the top of the screen into a glass jar and
   pile up under real rigid-body physics (Matter.js); the fill is the progress
   bar. When the jar is full the curtain lifts onto the site.

   Layers, back to front:
     glow  →  jar (back)  →  coin canvas  →  rim glow  →  jar (front glass
     highlights)  →  glass reflections + label-free details (SVG)  →  light
     sweep  →  fx canvas (impact flashes, glints)  →  vignette
   The coins sit between the two jar layers, which is what puts them *inside*
   the glass.

   Progress is real: coins can only be released as fast as the page is
   actually becoming ready (fonts, the window load event), and never faster
   than the animation's own pace, so a fast load still gets the whole show
   and a slow one visibly waits. */

import gsap from 'gsap';
import Matter from 'matter-js';
import { SFX } from './sfx.js';
import { PILE } from './pile.js';
import { jarFoot, jarScale } from './size.js';

import jarUrl from './assets/jar.webp';
import frontUrl from './assets/front.webp';
import faceUrl from './assets/face.webp';
import tiltUrl from './assets/tilt.webp';
import angleUrl from './assets/angle.webp';
import edgeUrl from './assets/edge.webp';
import turnUrl from './assets/turn.webp';

/* ═════════════ constants — stage space is the 700×560 jar crop ═════════════ */
const SW = 700, SH = 560;
const CX = 350, RIM = 262;
const DURATION = 3.2;                // seconds the fill takes at its own pace (taps on a phone make it quicker)
const HC = 34;                       // coin draw height (stage px)
const RISE = 7;
const G = 2700, V0 = 380;            // gravity / initial speed (stage px)
const KINDS = ['face', 'tilt', 'angle', 'edge'];

const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);

/* ═════════════ state shared by the pieces below ═════════════ */
let N = 100;                         // coins that fill the jar (fewer on weak devices)
let lite = false;                    // TVs, 4K screens and weak CPUs: same picture, cheaper to produce
let PH = 180;                        // physics steps per second
let lowFx = false;                   // set on weak devices, or when frames start to slip
let DPRCAP = 2;
let host, ctx, fx, cv, cvfx, layer, cam, glow, glowGold, pulseEl, rimGlowEl, jarParts, numEl, hudEls;
let W = 0, H = 0, CW = 0, CX0 = 0, DPR = 1, S = 1, OX = 0, OY = 0;
let spriteH = 0, fine = 1;            // fine: how much light has to be drawn larger so that it still shows on a very small jar
const SRC = {}, SPR = {}, SPRD = {}, SPRB = {}, SHADES = [{}, {}, {}, {}];
let mounted = 0;                     // which mount is the current one: the menu can close and open again before the pictures are in
let play = null;                     // set only by mountJar(): the playable Coin Jar. Null for the preloader, which it must never change

function stageHTML() {
  return `
<div class="pre__cam" data-pre="cam"><div class="pre__layer" data-pre="layer" style="--pre-front:url(${frontUrl})">
  <div class="pre__glow" data-pre="glow"></div>
  <div class="pre__glow pre__glow--gold" data-pre="glowGold"></div>
  <div class="pre__pulse" data-pre="pulse"></div>
  <div class="pre__jar" data-pre="jar" style="background-image:url(${jarUrl})"></div>
  <canvas class="pre__cv" data-pre="cv"></canvas>
  <div class="pre__rimglow" data-pre="rimglow"></div>
  <div class="pre__front" data-pre="front" style="background-image:url(${frontUrl})"></div>
  <svg class="pre__glassfx" data-pre="glassfx" viewBox="0 0 700 560" aria-hidden="true">
    <defs><linearGradient id="pre-gv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".22" stop-color="#fff" stop-opacity=".6"/><stop offset=".78" stop-color="#cfe4ff" stop-opacity=".4"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
    <rect x="276" y="312" width="13" height="104" rx="6.5" fill="url(#pre-gv)" opacity=".85"/>
    <rect x="294" y="322" width="3.2" height="84" rx="1.6" fill="url(#pre-gv)" opacity=".55"/>
    <rect x="412" y="318" width="6" height="96" rx="3" fill="url(#pre-gv)" opacity=".5"/>
    <rect x="421" y="330" width="2.4" height="70" rx="1.2" fill="url(#pre-gv)" opacity=".4"/>
    <path d="M284 266 Q350 254 416 266" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.5" stroke-linecap="round"/>
    <path d="M296 270 Q350 262 404 270" fill="none" stroke="#9ec8ff" stroke-opacity=".45" stroke-width="1"/>
    <path d="M272 316 V404" stroke="#fff" stroke-opacity=".3" stroke-width="1"/><path d="M428 316 V404" stroke="#fff" stroke-opacity=".22" stroke-width="1"/>
    <g fill="#fff" fill-opacity=".55"><circle cx="268.5" cy="352" r="1.1"/><circle cx="267.6" cy="366" r=".7"/><circle cx="431.5" cy="338" r=".9"/><circle cx="432" cy="388" r="1.2"/><circle cx="270" cy="400" r=".6"/></g>
  </svg>
  <div class="pre__sweep" data-pre="sweep"><i></i></div>
  <canvas class="pre__cv" data-pre="cvfx"></canvas>
  </div></div>
<div class="pre__vig"></div>`;
}

/* ═════════════ sprites — resampled once to the size they are drawn at ═════════════ */
function buildSprites() {
  const th = play && play.box ? Math.round(HC * 1.41 * S * DPR * 1.25) : clamp(Math.round(HC * 1.12 * S * DPR * 1.5), 40, 300);      // the menu's coins are cut to the very size they are drawn at
  if (SPR.face && Math.abs(th - spriteH) < (play && play.box ? 1 : 8)) return;
  spriteH = th;
  for (const k of KINDS) {
    const src = SRC[k]; if (!src) continue;
    let cur = src, cw = src.naturalWidth, ch = src.naturalHeight;
    while (ch / 2 > th * 1.2) {                                // halve until close, then one clean final step
      const t = document.createElement('canvas'); cw = Math.round(cw / 2); ch = Math.round(ch / 2); t.width = cw; t.height = ch;
      const g = t.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(cur, 0, 0, cw, ch); cur = t;
    }
    const w = Math.max(2, Math.round(src.naturalWidth * th / src.naturalHeight));
    const c = document.createElement('canvas'); c.width = w; c.height = th;
    const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(cur, 0, 0, w, th);
    SPR[k] = c;
    SPRD[k] = [.72, .8, .9].map((b) => {                       // darker copies, so shading costs nothing per frame
      const d = document.createElement('canvas'); d.width = w; d.height = th;
      const dg = d.getContext('2d'); dg.drawImage(c, 0, 0); dg.globalCompositeOperation = 'source-atop';
      dg.fillStyle = `rgba(0,0,6,${1 - b})`; dg.fillRect(0, 0, w, th); return d;
    });
    SPRD[k][3] = c; SPRD[k].forEach((d, i) => { SHADES[i][k] = d; });
    if (play) {                                                 // the row of coins at the back of the jar, where less light reaches
      const d = document.createElement('canvas'); d.width = w; d.height = th; const dg = d.getContext('2d');
      dg.drawImage(c, 0, 0); dg.globalCompositeOperation = 'multiply'; dg.fillStyle = 'rgb(133,112,92)'; dg.fillRect(0, 0, w, th); dg.globalCompositeOperation = 'destination-in'; dg.drawImage(c, 0, 0); SPRB[k] = d;
    }
  }
}

/* ═════════════ layout ═════════════ */
function layout() {
  W = host.clientWidth || innerWidth; H = host.clientHeight || innerHeight;
  const portrait = W < H * 0.8;
  S = portrait ? Math.min(0.17 * W / 190, 0.15 * H / 150) : 0.095 * H / 150;       // a small jar in a big black space
  if (play) S = jarScale(W, H);                                     // Pour and Clock: the size Gravity Jar has
  if (play && play.box === true) S = Math.max(Math.min(.2 * H, .19 * W), 36) / 166;                 // small in a black space, as it is in the preloader
  OX = W / 2 - CX * S;
  /* the coin and effect canvases only cover a strip around the jar, not the whole screen, and their
     resolution is capped by total pixels — a big monitor must not mean a big per-frame clear */
  CW = Math.round(play && play.box ? Math.min(W, play.box === 'page' ? 1700 * S : W) : Math.min(W, (play ? 1000 : SW) * S)); CX0 = Math.round((W - CW) / 2);
  DPR = Math.max(1, Math.min(devicePixelRatio || 1, DPRCAP, Math.sqrt((lite ? 1.2e6 : 1.7e6) * (play ? 1.7 : 1) / (CW * H))));
  if (play && play.box) { const d = devicePixelRatio || 1; DPR = play.box === 'page' ? Math.min(Math.max(d, 1.5), play.lean ? 1.4 : 2, Math.sqrt(2.8e6 / (CW * H))) : Math.min(d < 2 ? d * 2 : d, 3); }      // small and close: drawn at twice what the screen has, so it is sharp on any of them
  if (play && play.box) { fx = ctx; cvfx.style.display = 'none'; }                    // one picture instead of two on top of each other: half the pixels to move
  for (const c of play && play.box ? [cv] : [cv, cvfx]) { c.width = Math.round(CW * DPR); c.height = Math.round(H * DPR); c.style.left = CX0 + 'px'; c.style.width = CW + 'px'; c.style.height = H + 'px'; }
  OY = (portrait ? H * 0.72 : H * 0.6) - 335 * S;                                  // lower on a phone, so the coins have a long way to fall
  const foot = jarFoot(W, H);
  if (play) OY = foot - FLOORY * S;
  if (play && play.box) OY = (play.box === 'page' ? foot : H * (W < 230 ? .67 : W < 260 ? .76 : H > 300 ? .81 : .85)) - FLOORY * S;                                 // in the menu's box the jar stands low, so its coin has a long way to fall
  fine = play && play.box ? Math.max(1, .5 / S) : 1;
  for (const el of jarParts) Object.assign(el.style, { left: OX + 'px', top: OY + 'px', width: SW * S + 'px', height: SH * S + 'px' });
  Object.assign(rimGlowEl.style, { left: OX + (CX - 98) * S + 'px', top: OY + (RIM - 20) * S + 'px', width: 196 * S + 'px', height: 44 * S + 'px' });
  const pw = 600 * S, ph = 420 * S;
  Object.assign(pulseEl.style, { width: pw + 'px', height: ph + 'px', left: W / 2 - pw / 2 + 'px', top: OY + 335 * S - ph / 2 + 'px' });
  cam.style.transformOrigin = `${W / 2}px ${OY + 335 * S}px`;
  const gw = 520 * S, gh = 340 * S;
  Object.assign(glow.style, { width: gw + 'px', height: gh + 'px', left: W / 2 - gw / 2 + 'px', top: OY + 335 * S - gh / 2 + 'px' });
  const g2 = 330 * S;
  Object.assign(glowGold.style, { width: g2 + 'px', height: g2 * .8 + 'px', left: W / 2 - g2 / 2 + 'px', top: OY + 305 * S - g2 * .4 + 'px' });
  buildSprites();
  if (play) { play.painted = -1; pileFor = ''; if (play.box) cutTurns(); }
  { const ty = Math.min(H * .42, OY + RIM * S - 130); tapY = (ty - OY) / S; if (tapEl) tapEl.style.top = ty + 'px'; }   // the ring sits above the jar; thrown coins start there
}

/* ═════════════ coin simulation: free-fall above the rim, real rigid-body physics (Matter.js) inside the jar ═════════════ */
const { Engine, Bodies, Body, Composite, Events } = Matter;
const LW = 271, RW = 429, FLOORY = 428;           // inner glass walls / inner floor (stage px)
const DIMS = { face: [40, 34], tilt: [44, 21], angle: [44, 12] };   // body size along / across the sprite
let glints, flares, dust, rimGlow = 0, pulseV = 0, shake = 0, engine, coins, sparks, ripples, spawned, landed, simT, lastEnter, fillFx;
function resetSim() {
  glints = []; flares = []; rimGlow = 0; pulseV = 0; shake = 0;
  dust = Array.from({ length: lowFx ? 0 : 46 }, () => ({ x: rand(140, 560), y: rand(110, 450), vx: rand(-4, 4), vy: rand(-16, -5), r: rand(.5, 1.3), ph: rand(0, 6.28), sp: rand(.8, 2.2), blue: Math.random() < .7 }));
  coins = []; sparks = []; ripples = []; spawned = 0; landed = 0; simT = 0; lastEnter = 0; fillFx = 0;
  engine = Engine.create({ enableSleeping: true });
  engine.gravity.y = 1; engine.gravity.scale = 0.0027;
  engine.positionIterations = 10; engine.velocityIterations = 8;
  const glass = { isStatic: true, friction: .7, restitution: .2, label: 'glass' }, wallOpt = { ...glass, label: 'wall' };
  Composite.add(engine.world, [
    Bodies.rectangle(CX, FLOORY + 40, 2400, 80, glass),                              // base / table
    Bodies.rectangle(LW - 6, (RIM + 4 + FLOORY) / 2, 12, FLOORY - RIM - 4, wallOpt),    // glass walls, open at the rim
    Bodies.rectangle(RW + 6, (RIM + 4 + FLOORY) / 2, 12, FLOORY - RIM - 4, wallOpt),
    Bodies.rectangle(LW + 9, FLOORY - 5, 30, 12, { ...glass, angle: -.6 }),      // softly rounded bottom corners
    Bodies.rectangle(RW - 9, FLOORY - 5, 30, 12, { ...glass, angle: .6 })
  ]);
  /* the toy's glass has the jar's own neck and shoulders, not just straight sides */
  if (play) for (const d of [-1, 1]) Composite.add(engine.world, [
    Bodies.rectangle(CX + d * 66, 272, 10, 18, wallOpt),
    Bodies.rectangle(CX + d * 75, 293, 9, 34, { ...wallOpt, angle: -d * .58 })
  ]);
  Events.on(engine, 'collisionStart', ev => {
    for (const p of ev.pairs) {
      const A = p.bodyA, B = p.bodyB, ca = A.coin, cb = B.coin; if (!ca && !cb) continue;
      if (play && !play.lifting) { if (ca) ca.flying = false; if (cb) cb.flying = false; }      // the first touch ends the turning
      const rv = Math.hypot(A.velocity.x - B.velocity.x, A.velocity.y - B.velocity.y) * 60 / 100;   // ~ units of 100 px/s
      if (rv < .9) continue;
      const gl = A.isStatic ? A : B.isStatic ? B : null;                    // coin hit the glass → light flashes through it
      if (gl && rv > 1.2) {
        const sp = (p.collision.supports && p.collision.supports[0]) || (ca || cb).body.position, e = clamp(rv / 9, .15, 1);
        flares.push({ x: sp.x, y: sp.y, t: 0, e, vert: gl.label === 'wall' });
        pulseV = Math.min(1, pulseV + e * .22); shake = Math.min(2.4, shake + e * 1.5);
      }
      if (gl && gl.position.y > 440) for (const c of [ca, cb]) if (c && c.spilled && rv > 1.3 && simT - (c.wobStart ?? -9) > .35) {
        c.wobStart = simT; c.wobA = clamp(rv * .05, .14, .5); SFX.rattle(clamp(rv / 9, .2, 1), c.body.position.x);
      }
      if (play && play.hero && !(gl && gl.label === 'wall')) for (const c of [ca, cb]) if (c && c === play.hero.coin) strike();
      for (const c of [ca, cb]) if (c && simT - (c.lastTink || -1) > .07) {
        c.lastTink = simT;
        const e = clamp(rv / 9, .12, 1), pos = (A.coin === c ? A : B).position;
        SFX.tink(e, pos.x, landed === 1 && !c.hit); c.hit = true;
        if (e > .4) for (let i = 0; i < 3; i++) sparks.push({ x: pos.x + rand(-8, 8), y: pos.y - 4, vx: rand(-80, 80), vy: rand(-170, -50), life: 0, max: rand(.2, .45), r: rand(.7, 1.6), blue: Math.random() < .3 });
      }
    }
  });
}
const viewOf = c => { const ac = Math.abs(Math.cos(c.ph)); return ac > .74 ? 'face' : ac > .5 ? 'tilt' : 'angle'; };

function pileTops() {                                // top of the pile per third of the jar
  const t = [FLOORY, FLOORY, FLOORY];
  for (const c of coins) if (c.body) { const i = clamp(Math.floor((c.body.position.x - LW) / ((RW - LW) / 3)), 0, 2); t[i] = Math.min(t[i], c.body.position.y - 8); }
  return t;
}
function spawn() {
  const t = pileTops(); let i = 0; for (let k = 1; k < 3; k++) if (t[k] > t[i]) i = k;   // aim for the emptiest third
  if (Math.random() < .25) i = Math.floor(Math.random() * 3);
  const ex = clamp(LW + (RW - LW) * (i + .5) / 3 + rand(-16, 16), 302, 398);
  const c = {
    state: 'fall', x: ex, y: -OY / S - 60 - rand(0, 50), vy: V0 + rand(0, 260), sc: rand(.92, 1.1),
    rot: rand(-.5, .5), spin: rand(-6, 6), ph: rand(0, 6.28), phs: rand(9, 19) * (Math.random() < .5 ? -1 : 1),
    st: [rand(-10, -5), rand(-2, 2), rand(5, 10)], crossed: false, body: null, flip: Math.random() < .5
  };
  if (spawned === N - 1) { c.last = true; c.x = CX + rand(-8, 8); c.vy = 650; c.spin *= .3; }   // the last coin: it comes down slower, in the middle, and gets a moment to itself
  coins.push(c); spawned++;
}
const laneOf = (n) => ({ group: 0, category: 2 << n, mask: (2 << n) | 1 });
function toBody(c) {
  c.kind = viewOf(c);
  if (play) { const r = Math.random(); c.kind = r < .5 ? 'angle' : r < .88 ? 'tilt' : 'face'; }      // the toy's coins come to rest lying down, as real ones do
  const [w, h] = DIMS[c.kind];
  const k = HC / 44 * c.sc, body = Bodies.rectangle(c.x, c.y, w * k, h * k, {
    chamfer: { radius: Math.min(h * k / 2.4, 5) }, restitution: .15, friction: .5, frictionStatic: .8, frictionAir: .012,
    density: .003, sleepThreshold: 45, angle: c.rot - Math.PI / 2
  });
  if (play) {
    c.lane = Math.random() < .46 ? 1 : 0;
    body.collisionFilter = laneOf(c.lane);      // two rows deep: front and back pass each other, so the jar has an inside
  }
  if (play) { body.friction = .12; body.frictionStatic = .16; body.restitution = .1; }      // polished gold slides over itself until it finds a flat place
  body.coin = c;
  Body.setVelocity(body, { x: rand(-.9, .9), y: Math.min(c.vy, 900) / 60 });
  Body.setAngularVelocity(body, rand(-.1, .1));
  Composite.add(engine.world, body);
  c.body = body; c.state = 'body'; landed++; lastEnter = simT;
  if (play) { c.flying = true; c.w = lerp(.225, .83, Math.pow(Math.abs(Math.cos(c.ph)), .9)); c.flip = Math.cos(c.ph) < 0; }      // its width is known before its first touch, which on a tall pile can be this same step
  if (play && Math.abs(c.x - CX) > 86) return;                       // dropped beside the jar: no light, no ripple at the rim
  if (c.last) {                                                      // the last coin lands: one clear glint and a small shower of light, then quiet
    glints.push({ x: c.x, y: RIM + 2, t: 0, life: .75, size: 38 });
    for (let i = 0; i < (lowFx ? 8 : 16); i++) sparks.push({ x: c.x + rand(-10, 10), y: RIM, vx: rand(-90, 90), vy: rand(-260, -90), life: 0, max: rand(.35, .7), r: rand(.8, 1.8), blue: Math.random() < .35 });
    SFX.glint();
  }
  ripples.push({ t: 0, x: c.x }); SFX.rim(c.x); rimGlow = Math.min(1, rimGlow + .55); pulseV = Math.min(1, pulseV + .08);
}

// a coin that slides off the jar becomes a thin flat disc so it lands and lies flat on the table, like a real coin
function spill(c) {
  const o = c.body, k = HC / 44 * c.sc;
  const nb = Bodies.rectangle(o.position.x, o.position.y, 44 * k, 12 * k, {
    chamfer: { radius: 3 }, restitution: .34, friction: .6, frictionStatic: .9, frictionAir: .01, density: .003, sleepThreshold: 45, angle: o.angle
  });
  if (play) { nb.collisionFilter = laneOf(0); nb.friction = .1; nb.frictionStatic = .12; }              // on the table there is only one row, and it is polished
  nb.coin = c; Body.setVelocity(nb, o.velocity); Body.setAngularVelocity(nb, o.angularVelocity + rand(-.05, .05));
  Composite.remove(engine.world, o); Composite.add(engine.world, nb);
  c.body = nb; c.spilled = true; c.kind = !play && Math.random() < .72 ? 'tilt' : 'angle'; c.squash = .8;
}

function update(dt) {
  simT += dt;
  rimGlow *= Math.exp(-dt * 4.5); pulseV *= Math.exp(-dt * 3.2); shake *= Math.exp(-dt * 10);
  for (let i = flares.length - 1; i >= 0; i--) { flares[i].t += dt; if (flares[i].t > .45) flares.splice(i, 1); }
  for (let i = glints.length - 1; i >= 0; i--) { glints[i].t += dt; if (glints[i].t > glints[i].life) glints.splice(i, 1); }
  if (!(play && play.box) && Math.random() < dt * (lowFx ? 2 : 4) && coins.length) {                         // a glint catches a coin that's resting in the light
    const c = coins[Math.floor(Math.random() * coins.length)];
    if (c.body && c.body.position.y < FLOORY + 4) { glints.push({ x: c.body.position.x + rand(-9, 9), y: c.body.position.y + rand(-5, 5), t: 0, life: rand(.35, .55), size: rand(9, 17) }); if (Math.random() < .35) SFX.glint(); }
  }
  for (const d of dust) { d.x += d.vx * dt; d.y += d.vy * dt; d.ph += d.sp * dt; if (d.y < 100) { d.y = 450; d.x = rand(140, 560); } }
  if (!(play && play.box)) for (const c of coins) if (c.body && !c.spilled && (c.body.position.x < LW - 3 || c.body.position.x > RW + 3) && c.body.position.y > RIM - 40) spill(c);
  if (play) for (const c of coins) if (c.flying && c.body) c.ph += c.phs * dt * (play.lifting ? .55 : 1);
  for (const c of coins) if (c.state === 'fall') {
    const ac0 = Math.abs(Math.cos(c.ph)); c.vy += (play && play.lifting ? -G : c.last ? G * .45 : G) * dt; c.y += c.vy * dt; c.ph += c.phs * dt; c.rot += c.spin * dt;
    if (ac0 < .72 && Math.abs(Math.cos(c.ph)) >= .72 && c.y > -OY / S + 30 && Math.random() < .55) { glints.push({ x: c.x + rand(-8, 8), y: c.y + rand(-10, 10), t: 0, life: rand(.28, .42), size: rand(11, 20) }); if (Math.random() < .3) SFX.glint(); }
    if (c.y > (play ? RIM - 50 : RIM + 6) && !(play && play.lifting)) toBody(c);     // the toy's coins can also catch the rim, so they turn solid above it
  }
  const steps = clamp(Math.round(dt * PH), 1, Math.ceil(PH / 30));
  for (let i = 0; i < steps; i++) {
    Engine.update(engine, 1000 / PH);
    for (const c of coins) if (c.body) { const v = c.body.velocity, sp = Math.hypot(v.x, v.y); if (sp > 15) Body.setVelocity(c.body, { x: v.x * 15 / sp, y: v.y * 15 / sp }); }
  }
  for (let i = sparks.length - 1; i >= 0; i--) {
    const p = sparks[i]; p.life += dt; p.vy += 620 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.life > p.max) sparks.splice(i, 1);
  }
  for (let i = ripples.length - 1; i >= 0; i--) { ripples[i].t += dt; if (ripples[i].t > .5) ripples.splice(i, 1); }
}
const settled = () => spawned >= N && simT - lastEnter > .5 && coins.every(c => c.body && (c.body.isSleeping || Math.hypot(c.body.velocity.x, c.body.velocity.y) < .12)) || (spawned >= N && simT - lastEnter > .6);

/* ═════════════ render ═════════════ */
function drawFalling(c) {
  const cs = Math.cos(c.ph), ac = Math.abs(cs);
  const img = ac > .74 ? SPR.face : ac > .5 ? SPR.tilt : ac > .26 ? SPR.angle : SPR.edge; if (!img) return;
  const hh = HC * c.sc * (play && play.box ? NARROW : 1), ww = img.width / img.height * hh;      // in the menu it is the same size in the air as in the jar
  ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.rot); if (cs < 0) ctx.scale(-1, 1);
  ctx.drawImage(img, -ww / 2, -hh / 2, ww, hh); ctx.restore();
}
const shadowSpr = (() => { const k = document.createElement('canvas'); k.width = k.height = 64; const g = k.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(0,0,10,.62)'); r.addColorStop(.55, 'rgba(0,0,10,.28)'); r.addColorStop(1, 'rgba(0,0,10,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return k; })();
function drawShadow(c) {                              // soft contact shadow: on the table and between stacked coins
  const p = c.body.position, hh = HC * c.sc, ww = SPR[c.kind].width / SPR[c.kind].height * hh * (c.squash || 1);
  const ground = c.spilled && p.y > FLOORY - 14;
  ctx.save(); ctx.translate(p.x + (ground ? 0 : 2), p.y + (ground ? 5 : 4)); ctx.rotate(ground ? 0 : c.body.angle);
  const L = (ground ? hh * 1.05 : hh * .95), T = (ground ? 8 : Math.min(ww, hh) + 9);
  ctx.globalAlpha = ground ? .9 : .7; ctx.drawImage(shadowSpr, -L * .62, -T * .62, L * 1.24, T * 1.24); ctx.restore();
}
function drawResting(c) {
  if (!SPR[c.kind]) return;
  if (play) {                                          // the toy: a coin in the air turns; once it has touched, its face closes until it lies flat
    const hh = HC * c.sc, rests = (c.kind === 'face' ? .8 : c.kind === 'tilt' ? .5 : .3) * (c.spilled ? .82 : 1);
    if (c.flying) { const cs = Math.cos(c.ph); c.w = lerp(.225, .83, Math.pow(Math.abs(cs), .9)); c.flip = cs < 0; } else c.w += (rests - c.w) * .16;
    const wd = c.w, set = c.lane && !c.spilled && c.body.position.y > RIM - 14 ? SPRB : c.flying || c.body.position.y < FLOORY - 60 ? SPR : { face: SPRD.face[2], tilt: SPRD.tilt[2], angle: SPRD.angle[2], edge: SPRD.edge[2] };
    const im = set[wd > .69 ? 'face' : wd > .4 ? 'tilt' : wd > .245 ? 'angle' : 'edge'], p = c.body.position; let wb = 0;
    if (c.wobStart !== undefined) { const t = simT - c.wobStart, d = Math.exp(-t * 3.4); if (d > .03) wb = c.wobA * d * Math.sin(12 * t + 46 * t * t); }
    if (!c.flying) drawShadow(c);
    ctx.save(); ctx.translate(p.x, p.y + Math.abs(wb) * 5); ctx.rotate(c.body.angle + Math.PI / 2 + wb); if (c.flip) ctx.scale(-1, 1);
    ctx.drawImage(im, -hh * wd / 2, -hh / 2, hh * wd, hh); ctx.restore(); return;
  }
  const b = clamp(.72 + .28 * (FLOORY - c.body.position.y) / 90, .72, 1);          // deeper coins sit in shadow
  const img = SPRD[c.kind][Math.round((b - .72) / .28 * 3)] || SPR[c.kind];
  drawShadow(c);
  let wob = 0, sq = 1;
  if (c.wobStart !== undefined) {                      // a coin rocking on the table: swings faster and faster as it dies away
    const t = simT - c.wobStart, ph = 12 * t + 46 * t * t, dec = Math.exp(-t * 3.4);
    if (dec > .03) { wob = c.wobA * dec * Math.sin(ph); sq = 1 + .5 * Math.abs(Math.sin(ph)) * dec * c.wobA * 2.2; }
  }
  const hh = HC * c.sc, ww = img.width / img.height * hh * (c.squash || 1) * sq, p = c.body.position;
  ctx.save();
  ctx.translate(p.x, p.y + (wob ? Math.abs(wob) * 5 : 0)); ctx.rotate(c.body.angle + Math.PI / 2 + wob); if (c.flip) ctx.scale(-1, 1);
  ctx.drawImage(img, -ww / 2, -hh / 2, ww, hh); ctx.restore();
}

// thin blue light streaks trailing a falling coin. Both pieces are painted once into small sprites and only
// stretched per frame — building gradients for every falling coin on every frame is what makes phones stutter.
const streakSpr = (() => {
  const k = document.createElement('canvas'); k.width = 12; k.height = 128; const g = k.getContext('2d');
  const grad = (a) => { const l = g.createLinearGradient(0, 0, 0, 128); l.addColorStop(0, 'rgba(70,140,255,0)'); l.addColorStop(.7, `rgba(110,170,255,${.55 * a})`); l.addColorStop(1, `rgba(200,225,255,${.95 * a})`); return l; };
  g.fillStyle = grad(.35); g.fillRect(2, 0, 8, 128);           // soft glow
  g.fillStyle = grad(1); g.fillRect(5, 0, 2, 128);              // bright core
  return k;
})();
const coinGlow = (() => {
  const k = document.createElement('canvas'); k.width = k.height = 68; const g = k.getContext('2d');
  const r = g.createRadialGradient(34, 34, 2, 34, 34, 34); r.addColorStop(0, 'rgba(90,160,255,.28)'); r.addColorStop(1, 'rgba(90,160,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 68, 68); return k;
})();
const goldGlow = (() => {
  const k = document.createElement('canvas'); k.width = k.height = 68; const g = k.getContext('2d');
  const r = g.createRadialGradient(34, 34, 2, 34, 34, 34); r.addColorStop(0, 'rgba(255,205,95,.5)'); r.addColorStop(.4, 'rgba(255,175,60,.16)'); r.addColorStop(1, 'rgba(255,170,50,0)');
  g.fillStyle = r; g.fillRect(0, 0, 68, 68); return k;
})();
function drawStreaks(c) {
  const len = clamp(c.vy * .085, 0, 200); if (len < 30) return;
  for (let i = lowFx ? 1 : 0; i < (lowFx ? 2 : 3); i++) {
    const L = len * (i === 1 ? 1 : .55 + .12 * i), x = c.x + c.st[i], y1 = c.y - 8 - i * 4;
    ctx.drawImage(streakSpr, x - (i === 1 ? 6 : 5), y1 - L, i === 1 ? 12 : 10, L);
  }
  ctx.drawImage(coinGlow, c.x - 34, c.y - 34);
}

// drifting light motes in the glow around the jar
function drawDust() {
  if (lowFx) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const d of dust) {
    const a = (play && play.box ? .5 : 1) * (.25 + .35 * Math.sin(d.ph)) * clamp((450 - d.y) / 120, 0, 1) * clamp((d.y - 100) / 60, 0, 1);
    if (a <= 0) continue;
    ctx.fillStyle = d.blue ? `rgba(140,190,255,${a})` : `rgba(255,222,150,${a})`;
    ctx.beginPath(); ctx.arc(d.x, d.y, d.r * fine, 0, 6.283); ctx.fill();
  }
  ctx.restore();
}
// coins mirrored in the glossy floor under the jar
const MIRROR = 438;
function drawReflections() {
  if (lowFx) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const c of coins) {
    if (!c.body) continue;
    const p = c.body.position, d = MIRROR - p.y; if (d < 0 || d > 125) continue;
    const img = SPR[c.kind]; if (!img) continue;
    const hh = HC * c.sc, ww = img.width / img.height * hh * (c.squash || 1);
    ctx.save(); ctx.globalAlpha = .17 * Math.pow(1 - d / 125, 1.4);
    ctx.translate(p.x, 2 * MIRROR - p.y); ctx.scale(1, -1); ctx.rotate(c.body.angle + Math.PI / 2); if (c.flip) ctx.scale(-1, 1);
    ctx.drawImage(img, -ww / 2, -hh / 2, ww, hh); ctx.restore();
  }
  ctx.restore();
}
// a star of light, painted once: gradients made anew for every glint of every frame are what a phone stumbles over
const starSpr = (() => {
  const k = document.createElement('canvas'); k.width = k.height = 168; const g = k.getContext('2d'), L = 80; g.translate(84, 84); g.globalCompositeOperation = 'lighter';
  const r = g.createRadialGradient(0, 0, 0, 0, 0, L * .55); r.addColorStop(0, 'rgba(255,250,225,.85)'); r.addColorStop(1, 'rgba(255,215,120,0)'); g.fillStyle = r; g.beginPath(); g.arc(0, 0, L * .55, 0, 6.283); g.fill();
  for (const [ang, len] of [[0, 1], [Math.PI / 2, 1], [Math.PI / 4, .55], [-Math.PI / 4, .55]]) {
    g.save(); g.rotate(ang); const l = g.createLinearGradient(-L * len, 0, L * len, 0); l.addColorStop(0, 'rgba(255,240,200,0)'); l.addColorStop(.5, 'rgba(255,252,235,1)'); l.addColorStop(1, 'rgba(255,240,200,0)');
    g.fillStyle = l; g.beginPath(); g.moveTo(-L * len, 0); g.lineTo(0, -2.6); g.lineTo(L * len, 0); g.lineTo(0, 2.6); g.fill(); g.restore();
  }
  return k;
})();
// flashes that run through the glass where a coin strikes it
function renderFx() {
  if (fx !== ctx) { fx.setTransform(DPR, 0, 0, DPR, 0, 0); fx.clearRect(0, 0, CW, H); }
  fx.setTransform(DPR * S, 0, 0, DPR * S, DPR * (OX - CX0), DPR * OY);
  fx.globalCompositeOperation = 'lighter';
  for (const f of flares) {
    const k = f.t / .45, a = (1 - k) * (.35 + .5 * f.e), rx = f.vert ? 5 + 5 * f.e : 22 + 22 * f.e, ry = f.vert ? 20 + 26 * f.e : 6 + 5 * f.e;
    const g = fx.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, `rgba(235,245,255,${a})`); g.addColorStop(.45, `rgba(110,170,255,${a * .55})`); g.addColorStop(1, 'rgba(60,120,255,0)');
    fx.save(); fx.translate(f.x, f.y); fx.scale(rx * (1 + k * .5), ry * (1 + k * .5)); fx.fillStyle = g;
    fx.beginPath(); fx.arc(0, 0, 1, 0, 6.283); fx.fill(); fx.restore();
  }
  for (const g0 of glints) {                                              // star-shaped glints on the gold; one that belongs to a coin moves with it
    const at = g0.on && (g0.on.body ? { x: inX(g0.on.body.position.x), y: inY(g0.on.body.position.y) } : g0.on), gl = at ? { ...g0, x: at.x + g0.x, y: at.y + g0.y } : g0;
    const k = gl.t / gl.life, sc = (k < .3 ? k / .3 : 1 - (k - .3) / .7), a = sc, L = gl.size * sc * fine;
    if (L <= .2) continue;
    fx.globalAlpha = a; const d = L * 2.1; fx.drawImage(starSpr, gl.x - d / 2, gl.y - d / 2, d, d); fx.globalAlpha = 1;
  }
  fx.globalCompositeOperation = 'source-over';
}

function render() {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.clearRect(0, 0, CW, H);
  ctx.setTransform(DPR * S, 0, 0, DPR * S, DPR * (OX - CX0), DPR * OY);
  if (play && play.box) {
    drawPile();
    for (const c of coins) if (c.body && c.flying) drawBoxCoin(c);
    drawDust();
  } else if (play) {
    const inside = (c) => c.body && !c.spilled && Math.abs(c.body.position.x - CX) < 96;
    for (const c of coins) if (c.lane && inside(c)) drawResting(c);
    for (const c of coins) if (!c.lane && inside(c)) drawResting(c);
    ctx.globalCompositeOperation = 'source-atop'; ctx.drawImage(glassImg, GLASS.x, GLASS.y, GLASS.w, GLASS.h); ctx.globalCompositeOperation = 'source-over';
    drawDust(); drawReflections();
    for (const c of coins) if (c.body && !inside(c)) drawResting(c);
  } else {
    drawDust(); drawReflections();
    for (const c of coins) if (c.body) drawResting(c);
  }
  ctx.globalCompositeOperation = 'lighter';
  for (const c of coins) if (c.state === 'fall') drawStreaks(c);
  ctx.globalCompositeOperation = 'source-over';
  for (const c of coins) if (c.state === 'fall') drawFalling(c);
  if (play && play.hero) drawHero(play.hero);
  if (play && play.air) { play.cold.forEach(drawCold); play.air.forEach(drawAir); }
  ctx.globalCompositeOperation = 'lighter';
  for (const p of sparks) {
    const a = 1 - p.life / p.max; ctx.fillStyle = p.blue ? `rgba(120,180,255,${a})` : `rgba(255,214,110,${a})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r * fine, 0, 6.283); ctx.fill();
  }
  if (play && play.wave < 1) {                                       // the landing runs out over the floor
    const k = 1 - Math.pow(1 - play.wave, 3), a = Math.pow(1 - play.wave, 1.6), rx = lerp(70, 330, k);
    for (const [w, col] of [[7, `rgba(80,150,255,${.22 * a})`], [1.6, `rgba(255,224,150,${.85 * a})`]]) { ctx.strokeStyle = col; ctx.lineWidth = w * fine; ctx.beginPath(); ctx.ellipse(CX, FLOORY + 4, rx, rx * .075, 0, 0, Math.PI); ctx.stroke(); }      // only the near half: it runs out in front of the jar, not across it
  }
  for (const r of ripples) {                                         // blue ring as a coin enters the jar
    const k = r.t / .5, rx = lerp(30, 82, 1 - Math.pow(1 - k, 2));
    ctx.strokeStyle = `rgba(110,170,255,${.55 * (1 - k)})`; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.ellipse(CX, RIM + 3, rx, rx * .13, 0, 0, 6.283); ctx.stroke();
  }
  ctx.globalCompositeOperation = 'source-over';
}


/* ═════════════ UI ═════════════ */
let shown = 0, shownInt = -1;

/* ═════════════ run / sequence ═════════════ */
const prog = { v: 0 };
/* touch screens only: tap to throw a few coins in, hold to pour a stream. Coins thrown this way count towards the fill,
   so a visitor who plays gets in sooner; one who doesn't still sees the whole show */
let tapY = 0, fillTw = null, tapEl = null, holding = false, holdT = 0, tapAcc = 0, tappedOnce = false, onTapDown, onTapUp;
function tapDrop(n) {
  let air = 0; for (const c of coins) if (c.state === 'fall' && c.y > tapY - 80) air++;      // only the coins in the lower part of the screen count, so the load stays bounded
  const room = (lowFx ? 12 : lite ? 16 : 24) - air;
  n = Math.min(n, room, Math.floor(loadCap * N) - spawned, N - spawned);
  for (let i = 0; i < n; i++) {
    spawn(); const c = coins[coins.length - 1];
    if (c.last) continue;
    c.y = tapY - 20 - i * 34 - rand(0, 14); c.vy = 900 + rand(0, 320);   // thrown from the ring, so a tap is answered at once
  }
  if (fillTw && n > 0) {                                           // the fill moves up to where the thrown coins have taken it
    const f = clamp(spawned / N, 0, 1), p = f < .5 ? Math.sqrt(f / 2) : 1 - Math.sqrt((1 - f) / 2);   // inverse of power1.inOut
    if (p > fillTw.progress()) fillTw.progress(p);
  }
}
let master, finishing = false, ticking = false, cb = {}, loadCap = 0, loadStart = 0, dead = false, opened = false;
const GESTURES = ['pointerup', 'touchend', 'click', 'keydown', 'mouseup'];
let frameAvg = 16.7, slowRun = 0, ro, onResize, onSndClick, onGesture, resizeT, lastW = 0, lastH = 0;

/* how much of the fill the page's real loading allows: fonts and the load event unlock it in steps,
   and a timeout guarantees it never waits on something that will not come */
function trackLoad() {
  loadCap = .25; loadStart = performance.now();
  const bump = (v) => { loadCap = Math.max(loadCap, v); };
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(() => bump(.65), () => bump(.65));
  if (document.readyState === 'complete') bump(1); else addEventListener('load', () => bump(1), { once: true });
  setTimeout(() => bump(1), 9000);
}

/* style writes only when the value has really moved: every write invalidates a layer, and on a TV that adds up */
function setOp(el, v) { if (Math.abs((el._o ?? -1) - v) > .004) { el._o = v; el.style.opacity = v.toFixed(3); } }

const tick = () => {
  if (dead) return;
  const raw = gsap.ticker.deltaRatio() / 60;
  const dt = Math.min(.05, raw);
  /* adaptive quality: if frames keep running long, drop the decorative layers (once) */
  frameAvg = lerp(frameAvg, raw * 1000, .05);
  if (!lowFx && simT > 1 && frameAvg > (lite ? 22 : 26)) { if (++slowRun > (lite ? 24 : 40)) { lowFx = true; PH = 100; dust = []; slowRun = 0; } } else slowRun = Math.max(0, slowRun - 1);

  if (holding && !finishing) {                                      // a held finger pours a stream that thickens the longer it stays down
    holdT += dt;
    if (holdT > .28) { tapAcc += (14 + 30 * clamp((holdT - .28) / 1.6, 0, 1)) * dt; const k = Math.floor(tapAcc); if (k) { tapAcc -= k; tapDrop(k); } }
  }
  const cap = Math.min(prog.v, loadCap);
  const want = Math.min(N, Math.floor(cap * N + .0001));
  let guard = 0; while (spawned < want && guard++ < 3) spawn();
  update(dt);

  const target = landed / N * 100;
  shown = lerp(shown, target, 1 - Math.exp(-dt * 14));
  const si = Math.round(shown);
  if (si !== shownInt) { shownInt = si; numEl.textContent = si; }
  const p = clamp(landed / N, 0, 1);
  if (landed < N) SFX.humSet(p); else SFX.humStop();               // the hum belongs to the filling: it ends the moment the last coin is in
  const ik = clamp((simT - .25) / .7, 0, 1);                       // the jar's light comes up just after the first coin
  if (!finishing) { setOp(glowGold, (.12 + .5 * p) * ik); setOp(pulseEl, (.16 + .2 * p + .55 * pulseV) * ik); }
  setOp(rimGlowEl, (.22 + .78 * rimGlow) * ik);
  if (shake > .02) {
    const sx = (Math.random() - .5) * 2 * shake * S, sy = (Math.random() - .5) * shake * S;
    for (const el of jarParts) el.style.transform = `translate3d(${sx.toFixed(2)}px,${sy.toFixed(2)}px,0)`;
  } else if (jarParts[0].style.transform) for (const el of jarParts) el.style.transform = '';
  render(); renderFx();
  if (!finishing && settled()) finish();
};

function finish() {
  finishing = true; holding = false; shown = 100;
  if (tapEl) gsap.to(tapEl, { opacity: 0, duration: .25, overwrite: true }); numEl.textContent = '100';
  SFX.humStop(); SFX.complete();
  const rm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  for (let i = 0; i < (lowFx ? 24 : 46); i++) sparks.push({ x: CX + rand(-50, 50), y: RIM + 4, vx: rand(-220, 220), vy: rand(-420, -120), life: 0, max: rand(.5, 1), r: rand(1, 2.6), blue: Math.random() < .45 });
  ripples.push({ t: 0, x: CX }); setTimeout(() => { if (!dead) ripples.push({ t: 0, x: CX }); }, 120);
  const t = gsap.timeline({ onComplete: () => { if (!dead) { gsap.ticker.remove(tick); ticking = false; cb.onDone && cb.onDone(); } } });
  t.to(glowGold, { opacity: 1, scale: 1.25, duration: .35, ease: 'power2.out' }, 0)
   .to(glow, { opacity: 1, scale: 1.3, duration: .35, ease: 'power2.out', overwrite: true }, 0)
   .to(layer, { scale: 1.035, duration: .5, ease: 'power2.out' }, 0)
   .to([glowGold, glow], { opacity: .55, duration: .6, ease: 'power1.inOut' }, .4)
   .addLabel('open', .95)
   .call(() => { SFX.whoosh(); opened = true; cb.onOpen && cb.onOpen(); }, null, 'open')
   .to(hudEls, { opacity: 0, duration: .35, ease: 'power1.in' }, 'open')
   .to(layer, { y: rm ? 0 : -H * .1, scale: rm ? 1 : 1.22, duration: 1.1, ease: 'power3.in' }, 'open')
   .to(host, { clipPath: 'inset(0% 0% 100% 0%)', duration: 1.05, ease: 'expo.inOut' }, 'open+=.05');
}


function sizeCheck() {
  const w = host.clientWidth, h = host.clientHeight;
  /* ignore tiny height changes: a phone's URL bar sliding in and out must not rebuild the scene */
  if (Math.abs(w - lastW) < 2 && Math.abs(h - lastH) < (play && play.box === true ? 2 : 90)) return;
  lastW = w; lastH = h; layout();
}

/* ═════════════ the playable Coin Jar (play/coin-jar.html) ═════════════
   The same coins, glass, light and sound as the preloader, without a finish line: the visitor drops the
   coins, the jar can overflow, and emptying it turns gravity over so everything floats out of the top. */
const inJar = (c) => c.body && !c.spilled && c.body.position.x > LW - 3 && c.body.position.x < RW + 3 && c.body.position.y > RIM - 12;
const toStageX = (px) => clamp((px - OX) / S, CX - CW / 2 / S + 24, CX + CW / 2 / S - 24);

/* px, py are in CSS pixels inside the host; a point below the rim drops from just above it */
export function dropCoins(px, py, n = 1) {
  if (!play || play.lifting || dead) return 0;
  let air = 0; for (const c of coins) if (c.state === 'fall') air++;
  n = Math.min(n, (lite ? 18 : 34) - air);
  const x = toStageX(px), y = Math.min((py - OY) / S, RIM - 90);
  for (let i = 0; i < n; i++) {
    coins.push({
      state: 'fall', x: x + (n > 1 || play.pouring ? rand(-13, 13) : rand(-2, 2)), y: y - i * 30, vy: rand(60, 200), sc: rand(.92, 1.1),
      rot: rand(-.5, .5), spin: rand(-6, 6), ph: rand(0, 6.28), phs: rand(9, 19) * (Math.random() < .5 ? -1 : 1),
      st: [rand(-10, -5), rand(-2, 2), rand(5, 10)], crossed: false, body: null, flip: Math.random() < .5
    });
    spawned++;
  }
  return Math.max(0, n);
}
export function pourAt(px, py) { if (play) play.pouring = px === null ? null : { px, py, t: play.pouring ? play.pouring.t : 0, acc: play.pouring ? play.pouring.acc : 0 }; }

export function emptyJar() {
  if (!play || play.lifting || !coins.length) return false;
  play.lifting = .001; play.pouring = null;
  engine.gravity.y = -1.15;
  for (const c of coins) if (c.body) {
    Matter.Sleeping.set(c.body, false);
    Body.setVelocity(c.body, { x: rand(-.4, .4), y: rand(-1.5, 0) }); Body.setAngularVelocity(c.body, rand(-.05, .05));
  }
  SFX.whoosh();
  return true;
}

function removeCoin(i) { const c = coins[i]; if (c.body) Composite.remove(engine.world, c.body); coins.splice(i, 1); }

function celebrate() {
  SFX.complete(); ripples.push({ t: 0, x: CX }); pulseV = 1;
  for (let i = 0; i < (lowFx ? 20 : 46); i++) sparks.push({ x: CX + rand(-50, 50), y: RIM + 4, vx: rand(-220, 220), vy: rand(-420, -120), life: 0, max: rand(.5, 1), r: rand(1, 2.6), blue: Math.random() < .45 });
}

const playTick = () => {
  if (dead || !play) return;
  const raw = gsap.ticker.deltaRatio() / 60, dt = Math.min(.05, raw);
  frameAvg = lerp(frameAvg, raw * 1000, .05);
  if (play.box === 'page' && !play.lean && simT > 1.5 && frameAvg > 20.5) { if (++slowRun > 30) { play.lean = true; slowRun = 0; layout(); } }      // this one is watched closely: fewer pixels before fewer frames
  else if (!lowFx && simT > 2 && frameAvg > 26) { if (++slowRun > 40) { lowFx = true; PH = 100; dust = []; slowRun = 0; } } else slowRun = Math.max(0, slowRun - 1);

  const po = play.pouring;
  if (po) {                                                          // held down: a stream that thickens the longer it lasts
    po.t += dt;
    if (po.t > .25) { po.acc += (9 + 19 * clamp((po.t - .25) / 1.8, 0, 1)) * dt; const k = Math.floor(po.acc); if (k) { po.acc -= k; dropCoins(po.px, po.py, k); } }
  }
  if (play.box) clockTick(dt);
  if (play.box && play.calm) { if (play.painted === play.n) return; play.painted = play.n; dust = []; }     // reduced motion: a new picture once a minute, and nothing between
  update(dt);
  if (play.calm) { shake = 0; sparks.length = 0; }

  /* a coin does not stay standing on its edge: a slow one that is nearly upright is tipped the way it already leans */
  if (!play.lifting) for (const c of coins) if (c.spilled && !c.flying && c.body.speed < .6) { const a = Math.sin(c.body.angle), up = Math.abs(a); if (up > .35) { Matter.Sleeping.set(c.body, false); Body.setAngularVelocity(c.body, c.body.angularVelocity - Math.sign(Math.cos(c.body.angle) * a || 1) * .006 * up); } }

  const top = -OY / S - 70, side = CW / 2 / S + 40;
  if (play.lifting) {
    play.lifting += dt;
    for (const c of coins) if (c.body && !c.flying && c.body.position.y < (c.spilled ? FLOORY - 50 : RIM - 14)) { c.flying = true; c.ph = c.kind === 'face' ? .4 : c.kind === 'tilt' ? 1 : 1.35; }      // out of the jar, they turn in the light
    if (play.lifting > 1.4) for (const c of coins) if (c.body) c.body.isSensor = true;     // nothing may stay wedged in the glass
  }
  for (let i = coins.length - 1; i >= 0; i--) {
    const c = coins[i], p = c.body ? c.body.position : c;
    if (Math.abs(p.x - CX) > side || p.y > 620 || (play.lifting && p.y < top)) removeCoin(i);
  }
  if (play.lifting && (!coins.length || play.lifting > 5)) {
    while (coins.length) removeCoin(coins.length - 1);
    play.lifting = 0; engine.gravity.y = 1; play.full = false; spawned = landed = 0; cb.onEmpty && cb.onEmpty();
  }
  while (coins.length > play.max) {                                  // a bounded scene: the oldest coin on the table makes room, then the oldest of all
    const i = coins.findIndex((c) => c.spilled); removeCoin(i < 0 ? 0 : i);
  }

  let n = 0, brim = 0;
  if (!play.lifting) for (const c of coins) if (inJar(c)) { n++; if (c.body.position.y < RIM + 16 && c.body.speed < .4) brim++; }
  if (!play.box && n !== play.count) { play.count = n; cb.onCount && cb.onCount(n); }
  if (!play.box && !play.full && n > 88 && brim > 1) { play.full = true; celebrate(); cb.onFull && cb.onFull(n); }

  const p = play.box ? play.n / 60 : clamp(n / 105, 0, 1);                                     // about what the jar holds, two rows deep, level with its rim
  shown = lerp(shown, p, 1 - Math.exp(-dt * 5));
  const lit = (1 - .6 * play.dim) * (1 - .93 * (play.night || 0));                                      // in the menu, the room goes a little darker while its coin falls
  setOp(glow, (.42 + .1 * Math.sin(simT * 1.1)) * lit + .7 * play.bloom); setOp(glowGold, (.12 + .6 * shown) * lit + .8 * play.bloom); setOp(pulseEl, (.16 + .2 * shown) * lit + .55 * pulseV); setOp(rimGlowEl, .22 * lit + .78 * rimGlow);
  if (shake > .02) {
    const sx = (Math.random() - .5) * 1.2 * shake, sy = (Math.random() - .5) * .6 * shake;
    for (const el of jarParts) el.style.transform = `translate3d(${sx.toFixed(2)}px,${sy.toFixed(2)}px,0)`;
  } else if (jarParts[0].style.transform) for (const el of jarParts) el.style.transform = '';
  render(); renderFx();
};

/* What the near side of the jar lays over the coins behind it: the lip, the bright bands, the thick foot. It is
   cut from the jar picture itself, and painted only where there are coins, so an empty jar is the picture, untouched. */
const GLASS = { x: 265, y: 250, w: 170, h: 190 };      // where it sits, stage px
let glassImg = null;
export function mountJar(hostEl, callbacks = {}, box = false) {
  const mine = play = { box, n: 0, hero: null, bloom: 0, dim: 0, plan: null, air: [], score: 0, fan: 1, hands: new Map(), level: 1, live: false, lives: LIVES, over: false, knocks: 0, next: [], cold: [], rain: 0, rainAt: 0, top: 0, lean: false, fast: 0, wind: 0, gust: 0, dark: 0, night: 0, nightly: false, named: '', stir: 0, lastWay: '', total: 0, loose: 0, tidy: null, tidyAt: 0, ready: false, fullAt: 0, welcomeAt: 0, wave: 1, count: 0, full: false, lifting: 0, pouring: null, max: 0, calm: matchMedia('(prefers-reduced-motion: reduce)').matches };
  return import('./assets/glass.webp').then((m) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = m.default; }))
    .then((i) => { glassImg = i; return play === mine ? mountPreloader(hostEl, callbacks) : null; });
}

/* ═════════════ the clock in the menu ═════════════
   Beside the time, the jar holds one coin for every minute the clock has turned while the visitor was here
   (cb.spent: those minutes, and how far the clock is into this one, in ms). It is empty when they come; when the
   clock next turns the first coin lands, and then one more each time. The sixtieth fills the jar, everything floats
   out, and it starts again.
   The drop is the moment: it comes in from the top without stopping and lands as the clock turns. If minutes went
   by with the menu closed, those coins are lying there already, and the last one they have not seen yet falls when
   the menu opens (cb.seen). */
const MINUTE = 60000;
const minutes = () => Math.floor(cb.spent() / MINUTE);

/* ── its coins are the intro's own, and so is the glass: they are drawn between the back of the jar and its front,
   whose bright sides, lip and thick foot pass over them. That is what puts them inside. The pile is drawn a little
   narrower than the glass and standing on the inside of its foot. */
const NARROW = .9, FOOT = 27;
const inX = (x) => CX + (x - CX) * NARROW, inY = (y) => FLOORY - FOOT + (y - FLOORY) * .85;
const shade = (y, lane) => coins.length < 12 ? 3 : clamp(Math.round((.72 + .28 * (FLOORY - y) / 90 - .72) / .28 * 3) + 1 - lane, 0, 3);       // the intro's own: deeper is darker, and so is further back
const facing = (rest) => rest * .95 + .22;       // they lie more open to the eye than they are thick to each other, as in the intro: gold faces first, edges second
function photo(set, open) { return open > .66 ? set.face : open > .32 ? set.tilt : open > .17 ? set.angle : set.edge; }
function drawBoxCoin(c) {
  const p = c.body.position, x = inX(p.x), y = inY(p.y), h = HC * c.sc * NARROW;
  if (c.flying) { c.w = Math.max(.2, Math.abs(Math.cos(c.ph)) * .82); c.flip = Math.cos(c.ph) < 0; }
  else { c.w += (facing(c.rest) - c.w) * .14; c.flip = Math.cos(c.body.angle) > 0; }                                  // once it lies, its edge is on the side it lies on
  if (c.flying) { drawTurning(c, x, y, h, c.body.angle + Math.PI / 2); return; }
  const im = photo(SHADES[shade(p.y, c.lane)], c.w);
  { const a = ctx.globalAlpha; ctx.globalAlpha = a * .6; ctx.drawImage(shadowSpr, x - h * .58, y - h * .22, h * 1.16, h * .72); ctx.globalAlpha = a; }
  ctx.save(); ctx.translate(x, y); ctx.rotate(c.body.angle + Math.PI / 2); if (c.flip) ctx.scale(-1, 1);
  ctx.drawImage(im, -h * c.w / 2, -h / 2, h * c.w, h); ctx.restore();
}
/* While nothing in the jar moves it is painted once and kept: sixty coins with their shadows are most of the work of a
   frame, and it is wanted for the ones in the air. */
let pileCv = null, pileFor = '';
const PILE_BOX = { x: 240, y: 225, w: 220, h: 225 };
function paintPile() { for (let lane = 2; lane >= 0; lane--) for (const c of coins) if (c.body && c.lane === lane && !c.flying) drawBoxCoin(c); }
function drawPile() {
  const dark = 1 - .86 * play.night; ctx.globalAlpha = dark;
  const lying = coins.filter((c) => c.body && !c.flying), still = lying.every((c) => c.body.isSleeping && Math.abs(c.w - facing(c.rest)) < .004) && !play.tidy;
  if (!still || !lying.length) { pileFor = ''; paintPile(); ctx.globalAlpha = 1; return; }
  const k = DPR * S, id = `${lying.length}/${k.toFixed(3)}/${play.stir}`;
  if (pileFor !== id) {
    pileCv = pileCv || document.createElement('canvas'); pileCv.width = Math.ceil(PILE_BOX.w * k); pileCv.height = Math.ceil(PILE_BOX.h * k);
    const real = ctx; ctx = pileCv.getContext('2d'); ctx.imageSmoothingQuality = 'high'; ctx.setTransform(k, 0, 0, k, -PILE_BOX.x * k, -PILE_BOX.y * k); paintPile(); ctx = real; pileFor = id;
  }
  ctx.drawImage(pileCv, PILE_BOX.x, PILE_BOX.y, pileCv.width / k, pileCv.height / k); ctx.globalAlpha = 1;
}
function solid(c, x, y, angle) {
  const k = HC / 44 * c.sc, h = 44 * (c.rest * .7 + .1);
  c.body = Bodies.rectangle(x, y, 44 * k, h * k, { chamfer: { radius: Math.min(h * k / 2.4, 5) }, restitution: .1, friction: .12, frictionStatic: .16, frictionAir: .012, density: .003, sleepThreshold: 45, angle });
  c.body.collisionFilter = laneOf(c.lane); c.body.coin = c; c.state = 'body';
  if (!(c.w >= 0)) c.w = Math.max(.2, Math.abs(Math.cos(c.ph)) * .82);      // how open it is as it goes in: on a full jar it may touch before it is ever drawn
  Composite.add(engine.world, c.body); play.stir++;
}

/* the jar as it stands with n coins in it */
function lay(n) {
  resetSim();
  for (const [x, y, angle, rest, lane, sc] of PILE.slice(0, n)) {
    const c = { lane, sc, rest, w: facing(rest), x, y, rot: 0, ph: 0, phs: rand(9, 14), st: [-7, 0, 7], flying: false, hit: true };
    solid(c, x, y, angle); Matter.Sleeping.set(c.body, true); coins.push(c);
  }
  spawned = landed = n;
  play.hero = null; play.next = []; play.cold = []; play.over = false; if (play.air.length || play.live) { play.air = []; endRound(); } play.plan = null; play.tidy = null; play.loose = 0; play.ready = true; play.lifting = 0; play.fullAt = 0; engine.gravity.y = 1;
  tell(n);
}
function tell(n, struck) { play.n = n; cb.onCount && cb.onCount(n, !!struck, play.total); }
function settle(total) { play.total = total; lay(total % 60); }

function startClock() {
  const m = minutes(), due = (m + 1) * MINUTE - cb.spent();
  if (play.calm || m <= cb.seen() || due < 7000) { settle(m); return; }
  play.total = m - 1; lay((m - 1) % 60);
  play.welcomeAt = Date.now() + 450;
}

/* ── how it falls. A visitor's first coin comes straight down. After that every kind has its turn before any comes
   round again, from the left or the right and never at quite the same angle:

   straight  straight down                              high   off the rim, high into the air, and in
   tilt      in at an angle                             twice  two knocks on the same side, then in
   wide      in from far out at the side                roll   onto the rim, along it, and in
   knock     on the rim, then in                        leaf   swinging from side to side
   cross     on one side, over to the other, then in

   The whole way is worked out beforehand, so that whichever it is, it lands as the minute turns. */
const RIMX = 70, LIP = RIM - 15;                 // where a coin's middle is when its edge knocks on the rim
const KIND = ['straight', 'tilt', 'wide', 'knock', 'cross', 'high', 'twice', 'roll', 'leaf'];
let bag = [];
function pick() {
  if (!cb.seen()) return 'straight';                        // the first one they ever watch
  if (!bag.length) { bag = [...KIND].sort(() => Math.random() - .5); if (bag[bag.length - 1] === play.lastWay) bag.reverse(); }
  return bag.pop();
}
function plan(way = pick(), side = Math.random() < .5 ? -1 : 1) {
  const top = -OY / S - 34, d = LIP - top;
  play.lastWay = way;
  const T = .5 + d * S * .0014, g = 1.6 * d / (T * T), steps = [];
  const hop = (a, b, h) => {                                         // up by h from a, and down to b
    const vy = -Math.sqrt(2 * g * Math.max(h, a.y - b.y + 4)), t = (-vy + Math.sqrt(vy * vy + 2 * g * (b.y - a.y))) / g;
    steps.push({ x: a.x, y: a.y, vx: (b.x - a.x) / t, vy, g, t });
  };
  const rim = (k) => ({ x: CX + k * rand(RIMX - 5, RIMX + 5), y: LIP }), inside = (x) => ({ x: CX + x, y: LIP + 14 });
  const first = way === 'straight' || way === 'leaf' ? inside(0) : way === 'tilt' ? inside(rand(-34, 34)) : way === 'wide' ? inside(-side * rand(8, 26)) : way === 'roll' ? { x: CX + side * RIMX, y: LIP } : rim(side);
  if (way === 'leaf') {                                         // it swings wide at the top and less and less, and drops the last of the way
    const t = T * 1.45, wide = Math.min(d * .16, CW * .3 / S);
    steps.push({ t, at: (n) => { const q = n / t; return [CX + side * wide * Math.sin(q * 9.42) * Math.pow(1 - q, .8), lerp(top, first.y, .62 * q + .38 * q * q * q) - 16 * Math.sin(q * 18.85) * (1 - q)]; }, phs: side * 3.2 });
  } else {
    const reach = way === 'straight' ? 0 : way === 'wide' ? Math.min(d * .72, CW * .46 / S) * rand(.8, 1) : Math.min(d * .3, CW * .36 / S) * rand(.35, 1);
    const x = first.x + side * reach;
    steps.push({ x, y: top, vx: (first.x - x) / T, vy: .2 * d / T, g, t: T });
  }
  if (way === 'knock') hop(first, inside(-side * rand(0, 30)), rand(16, 34));
  if (way === 'high') hop(first, inside(-side * rand(0, 22)), Math.min(d * .34, rand(120, 170)));
  if (way === 'twice') { const again = { x: first.x - side * 3, y: LIP }; hop(first, again, rand(34, 48)); hop(again, inside(-side * rand(4, 26)), rand(12, 20)); }
  if (way === 'cross') { const over = rim(-side); hop(first, over, rand(24, 42)); hop(over, inside(side * rand(0, 24)), rand(10, 18)); }
  if (way === 'roll') {                                              // along the near side of the ring, slower and slower
    const t = .95, far = rand(.72, .84) * Math.PI, along = (n) => { const k = far * (1 - Math.pow(1 - n / t, 1.7)); return [CX + side * RIMX * Math.cos(k), LIP + 11 * Math.sin(k)]; };
    const [x, y] = along(t);
    steps.push({ t, at: along, x: first.x, roll: -side }); hop({ x, y }, inside(-side * 18), 7);
  }
  const end = steps[steps.length - 1], v = Math.min(whereOn(end, end.t).vy, 850);
  const n = [0, 0, 0]; for (const c of coins) if (c.body) n[c.lane]++;
  const lane = n[0] > n[1] + 2 ? 1 : 0;                              // in front, where it can be seen
  let pile = FLOORY - 12; for (const c of coins) if (c.body && c.lane === lane && Math.abs(c.body.position.x - CX) < 50) pile = Math.min(pile, c.body.position.y);
  const deep = Math.max(0, pile - 20 - LIP - 14);
  return { steps, lane, time: steps.reduce((n, e) => n + e.t, 0) + (-v + Math.sqrt(v * v + 5400 * deep)) / 2700 };
}

/* a place on one leg of the way, and how fast it is going there */
function whereOn(e, t) {
  if (!e.at) return { x: e.x + e.vx * t, y: e.y + e.vy * t + e.g * t * t / 2, vx: e.vx, vy: e.vy + e.g * t };
  const n = Math.max(t, .004), [x, y] = e.at(n), [x0, y0] = e.at(n - .004);
  return { x, y, vx: (x - x0) / .004, vy: (y - y0) / .004 };
}

function send(way, start) {
  const c = { sc: 1.41, st: [-7, 0, 7], ph: rand(0, 6), rest: rand(.36, .58) };
  Object.assign(c, { state: 'hero', body: null, flying: false, wobStart: undefined, hit: false, phs: rand(8, 13) * (Math.random() < .5 ? -1 : 1), spin: rand(.8, 2.4) * (Math.random() < .5 ? -1 : 1) });
  c.rot = rand(-.6, .6); const p = whereOn(way.steps[0], 0); c.x = p.x; c.y = p.y; coins.push(c);
  c.lane = way.lane;
  play.hero = { coin: c, steps: way.steps, at: 0, since: start, due: start + way.time * 1000, mouth: start + way.steps.reduce((n, e) => n + e.t, 0) * 1000, down: whereOn(way.steps[way.steps.length - 1], way.steps[way.steps.length - 1].t).vy, sparkle: .2 };
}

function heroStep(dt, now) {
  const h = play.hero, c = h.coin;
  if (c.state !== 'hero') { if (now - h.due > 350) strike(); return; }      // it is in the jar; the first touch is the strike, and this only a net under it
  let t = (now - h.since) / 1000, e = h.steps[h.at];
  while (t >= e.t) {
    const end = whereOn(e, e.t); t -= e.t; h.since += e.t * 1000; h.at++;
    if (h.at === h.steps.length) {                                   // through the mouth: from here it is the jar's own physics
      c.x = end.x; c.y = end.y;      // where the way ends, however long the last frame was
      c.flying = true; solid(c, c.x, c.y, c.rot);
      Body.setVelocity(c.body, { x: clamp(end.vx, -260, 260) / 60, y: Math.min(end.vy, 850) / 60 }); Body.setAngularVelocity(c.body, c.spin / 60);
      ripples.push({ t: 0, x: CX }); rimGlow = Math.max(rimGlow, .7); SFX.rim(c.x);
      return;
    }
    knock(c, h.steps[h.at]); e = h.steps[h.at];
  }
  Object.assign(c, whereOn(e, t));
  if (e.roll) {                                                      // on its edge along the ring, its face to us, turning as far as it goes
    c.ph = lerp(c.ph, Math.round(c.ph / Math.PI) * Math.PI + .3, 1 - Math.exp(-dt * 16)); c.rot += c.vx / (HC * c.sc * .45) * dt;
  } else { c.ph += (e.phs || c.phs) * dt; c.rot += (e.phs ? 0 : c.spin) * dt; if (e.phs) c.rot = lerp(c.rot, clamp(c.vx / 420, -.7, .7), 1 - Math.exp(-dt * 8)); }
  play.dim = lerp(play.dim, 1, 1 - Math.exp(-dt * 5));
  h.sparkle -= dt; if (h.sparkle <= 0 && Math.abs(Math.cos(c.ph)) > .8) { h.sparkle = .2; glints.push({ on: c, x: rand(-9, 9), y: rand(-9, 9), t: 0, life: .3, size: rand(18, 25) }); if (Math.random() < .5) SFX.glint(); }      // gold catches the light as its face comes round
}

/* Coins that fall one by one lie looser than the laid pile, and in most of an hour with the menu open they would
   heap over the rim. So every few coins they settle: each slides the little way to its place in the pile. */
const astray = (c) => c.body && (c.body.position.x < LW - 3 || c.body.position.x > RW + 3 || c.body.position.y < RIM - 6);
function tidy() {
  const free = PILE.slice(0, coins.length), moves = [];
  for (const c of [...coins].sort((a, b) => b.body.position.y - a.body.position.y)) {
    const at = c.body.position; let best = 0, least = Infinity;
    free.forEach(([x, y, , , lane], i) => { const d = Math.hypot(x - at.x, y - at.y) + (lane === c.lane ? 0 : 12); if (d < least) { least = d; best = i; } });
    const [x, y, angle, rest, lane, sc] = free.splice(best, 1)[0], a0 = c.body.angle;
    Composite.remove(engine.world, c.body);
    const m = { c, x0: at.x, y0: at.y, a0, x, y, a: angle + Math.round((a0 - angle) / Math.PI) * Math.PI, s0: c.sc, sc };
    Object.assign(c, { rest, lane, flying: false, spilled: false, tip: 0 }); solid(c, at.x, at.y, a0); c.body.collisionFilter = { group: 0, category: 2, mask: 0 };
    moves.push(m);
  }
  play.tidy = { t: 0, moves }; play.loose = 0; play.plan = null;
}
function slide(dt) {
  const w = play.tidy; w.t = Math.min(1, w.t + dt / .9); const k = smooth(w.t);
  for (const { c, x0, y0, a0, x, y, a, s0, sc } of w.moves) {
    c.sc = lerp(s0, sc, k); Body.setPosition(c.body, { x: lerp(x0, x, k), y: lerp(y0, y, k) }); Body.setAngle(c.body, lerp(a0, a, k));
    Body.setVelocity(c.body, { x: 0, y: 0 }); Body.setAngularVelocity(c.body, 0);
  }
  if (w.t < 1) return;
  for (const { c, x, y, a, sc } of w.moves) { Composite.remove(engine.world, c.body); c.sc = sc; solid(c, x, y, a); Matter.Sleeping.set(c.body, true); }
  play.tidy = null;
}

/* its edge on the glass of the rim */
function knock(c, to) {
  const on = whereOn(to, 0).x, x = on + Math.sign(on - CX) * 8;
  flares.push({ x, y: RIM - 2, t: 0, e: .75, vert: false }); rimGlow = 1; pulseV = Math.min(1, pulseV + .35);
  glints.push({ x, y: RIM - 4, t: 0, life: .32, size: 26 });
  for (let i = 0; i < 7; i++) sparks.push({ x, y: RIM - 4, vx: rand(-110, 110), vy: rand(-210, -60), life: 0, max: rand(.2, .45), r: rand(.7, 1.5), blue: Math.random() < .5 });
  c.phs *= -rand(.7, 1.25); c.spin = -Math.sign(to.vx || 1) * -rand(3, 6);
  SFX.tink(.8, x);
}

/* the coin has touched: this is the minute turning */
function strike() {
  const c = play.hero.coin; play.hero = null;
  const x = inX(c.body.position.x), y = inY(c.body.position.y);
  c.tip = 1.6;
  play.bloom = 1; rimGlow = 1; pulseV = 1;
  glints.push({ on: c, x: 0, y: -5, t: 0, life: .45, size: 30 });
  play.wave = 0; play.plan = null; play.loose++; play.tidyAt = simT + 1.3;
  for (let i = 0; i < (lowFx ? 10 : 22); i++) sparks.push({ x: x + rand(-10, 10), y: y - 6, vx: rand(-130, 130), vy: rand(-330, -90), life: 0, max: rand(.35, .8), r: rand(.8, 2), blue: Math.random() < .35 });
  SFX.tink(1, x, true); c.hit = true; c.lastTink = simT;
  play.total++; tell(play.n + 1, true);
  if (play.n >= 60) { play.fullAt = simT; celebrate(); }
}

function clockTick(dt) {
  const now = Date.now(), dueIn = () => (play.total + 1) * MINUTE - cb.spent();
  if (play.calm) { if (dueIn() <= 0) settle(minutes()); return; }
  play.night = lerp(play.night, play.dark, 1 - Math.exp(-dt * 2.4)); if (play.night < .002) play.night = 0;
  play.gust = play.wind * Math.sin(simT * 1.05) * (.75 + .25 * Math.sin(simT * 2.7)) * 210 / S;      // it swings from one side to the other, and the dust goes with it
  if (play.wind) for (const d of dust) { d.x += play.gust * .35 * dt; if (d.x < 60) d.x = 640; else if (d.x > 640) d.x = 60; }
  if (play.night || play.nightly) { play.nightly = play.night > 0; const k = 1 - .9 * play.night; [1, .78, 1, 1].forEach((o, i) => setOp(jarParts[i], o * k)); }
  play.bloom *= Math.exp(-dt * 2.2); if (play.wave < 1) play.wave = Math.min(1, play.wave + dt / 1.1);
  if (!play.hero) play.dim *= Math.exp(-dt * 7);
  if (play.hero) heroStep(dt, now);
  if (play.air.length) {                                             // in small steps, so that two fast coins cannot jump over each other
    const n = Math.ceil(dt / .011);
    for (let i = 0; i < n; i++) { for (const a of [...play.air]) airStep(a, dt / n); for (const a of play.cold) coldStep(a, dt / n); clash(now); }
  } else for (const a of play.cold) coldStep(a, dt);
  if (play.next.length || play.rain || play.cold.length) roundStep(dt);
  if (play.tidy) { slide(dt); return; }
  const left = dueIn(), idle = !play.hero && !play.lifting && !play.fullAt;      // asked after the coin has moved: it may just have landed
  if (idle && play.welcomeAt) { if (now >= play.welcomeAt) { play.welcomeAt = 0; send(plan(), now); } }
  else if (idle && left < -1500) { settle(minutes()); return; }      // it was asleep: be right first
  else if (idle && left < 3400) {                                   // the longest way there is takes just under three seconds
    const way = play.plan || (play.plan = plan());
    if (left <= way.time * 1000) send(way, Math.max(now - 34, now + left - way.time * 1000));      // opened too late for the whole fall: it still comes from the top
  }
  for (const c of coins) if (c.tip > 0 && c.body) {                  // it does not stay standing on its edge: it goes over the way it leans
    c.tip -= dt; const a = Math.sin(c.body.angle), up = Math.abs(a);
    if (up > .5 && c.body.speed < 1.2) { Matter.Sleeping.set(c.body, false); Body.setAngularVelocity(c.body, c.body.angularVelocity - Math.sign(Math.cos(c.body.angle) * a || 1) * .012 * up); }
  }
  if (idle && !play.air.length && !play.live && play.loose && simT > play.tidyAt && left > 4600 && (play.loose >= 6 || coins.some(astray))) tidy();
  if (play.fullAt && simT - play.fullAt > 2.6) { play.fullAt = 0; emptyJar(); }
  if (play.lifting) { let k = 0; for (const c of coins) if (inJar(c)) k++; if (k < play.n) tell(k); }
}

/* ── coins in the visitor's hands ──
   A tap on the jar, or a flick upwards from it, throws the top coin out, and the next throws another: as many as the
   minutes have brought, up to MOST at once. In the air each can be knocked up again, or caught, carried and thrown.
   It is a real throw, with real gravity; only on the way down is each drawn a little towards the mouth of the jar, so
   they always come home, and now and then one knocks on the rim first. The minutes are untouched by any of this: the
   coins were theirs already and still are.

   On the page it is a game. A coin counts only on its way down (ripe): one cannot be held at the top by drumming on it,
   and a touch too soon costs a moment in which it cannot be touched. A knock is worth as many points as there are coins
   in the air, and two more when it comes just above the jar. A coin that gets home costs one of three lives and is
   thrown again by itself; with the third the round is over. */
const MOST = 5, LIVES = 3, CLOSE = .24, HOLD = .9;
const pull = () => clamp(H * 1.02, 250, 960) / S * (play.box === 'page' ? 1.12 : 1) * (1 + play.fast + Math.min(.4, play.knocks * .003));                    // gravity up there: slow enough to play with, in the small box too
const ceiling = () => (play.top ? (play.top + 20 - OY) / S : play.box === 'page' ? ((W < 768 ? Math.max(H * .19, 168) : Math.max(H * .15, 112)) - OY) / S : -OY / S + 20);      // under the names of the games, so a tap meant for the coin is never one of them
const wall = () => CW / 2 / S * (play.box === 'page' ? .9 : 1) - 26;                      // on the page they turn back before the sides get dark
const toScene = (px, py) => ({ x: (px - OX) / S, y: (py - OY) / S });
const aimFor = () => { const r = Math.random(), k = Math.random() < .5 ? -1 : 1; return r < .35 ? { x: CX + k * RIMX, rim: k } : { x: CX + rand(-24, 24), rim: 0 }; };
const reach = () => RIM - ceiling();
/* it has had its rise and is coming down: far enough from the top of it, or low enough for there to be no time to lose */
const ripe = (a) => a.out && a.held === null && a.c.vy > 0 && simT > a.shut && !play.over && (a.c.y - a.apex > reach() * .26 || a.c.y > RIM - reach() * .42);
const tellRound = (over) => {
  const now = levelAt(play.level).at, next = levelAt(play.level + 1).at;
  if (cb.onRound) cb.onRound({ score: play.score, up: play.air.length, over, lives: play.lives, level: play.level, name: play.named, way: (play.score - now) / (next - now) });
};
/* told at once; the coins still up there come down by themselves, and until they have, nothing can be thrown */
function endRound() {
  play.live = false; play.next = []; play.over = play.air.length > 0; for (const k of play.cold) k.gone = true;
  tellRound(true); calmRoom();
}
/* one of them is home again */
function dropped() {
  if (!play.live) { if (!play.air.length) play.over = false; return; }
  if (play.box !== 'page' || !play.score || play.lifting || play.fullAt) { if (!play.air.length && !play.next.length) endRound(); return; }      // not one touched yet: nothing is lost
  if (!loseLife(CX, RIM)) play.next.push(simT + .55);
}
/* true if it was the last */
function loseLife(x, y) {
  play.lives--; SFX.twang(.3, x); ripples.push({ t: 0, x: CX }); glints.push({ x, y, t: 0, life: .3, size: 26 });
  if (play.lives > 0) { tellRound(false); return false; }
  endRound(); return true;
}
/* what the round itself brings: coins thrown again or added, and the blue ones */
function roundStep(dt) {
  if (play.next.length && simT >= play.next[0]) {
    if (play.lifting || play.fullAt) { play.next = []; if (play.live && !play.air.length) endRound(); }
    else if (play.air.length >= MOST) play.next.shift();
    else if (throwCoin(.8)) play.next.shift();
  }
  if (play.live && play.rain && !play.lifting && simT > play.rainAt) {
    play.rainAt = simT + rand(2.3, 3.6) / play.rain; const side = wall() * .72;
    play.cold.push({ held: null, spin: rand(5, 8) * (Math.random() < .5 ? -1 : 1), aim: null, loose: 0, cold: true, gone: false, c: { x: CX + rand(-side, side), y: -OY / S - 40, vx: rand(-30, 30), vy: 40, ph: rand(0, 3), rot: Math.PI / 2 + rand(-.3, .3), sc: 1, rest: 0 } });
  }
  for (const a of play.cold) { const { c } = a; if (a.gone || c.y > (Math.abs(c.x - CX) < 74 ? LIP - 6 : FLOORY - 8)) { a.gone = true; shatter(c); } }
  if (play.cold.some((a) => a.gone)) play.cold = play.cold.filter((a) => !a.gone);
}
function coldStep({ c, spin }, dt) {
  const side = wall(); c.vy = Math.min(c.vy + pull() * .34 * dt, 420 / S * (1 + play.fast)); c.x += c.vx * dt; c.y += c.vy * dt; c.ph += spin * dt; c.vx *= Math.exp(-dt * .6);
  if (Math.abs(c.x - CX) > side) { c.x = CX + Math.sign(c.x - CX) * side; c.vx *= -.6; }
}
/* it is not one of the visitor's minutes: it goes to pieces on the first thing it touches */
function shatter(c) {
  glints.push({ x: c.x, y: c.y, t: 0, life: .3, size: 26 }); SFX.tink(.22, c.x);
  for (let i = 0; i < (lowFx ? 8 : 18); i++) { const s = rand(40, 210), t = rand(0, 6.28); sparks.push({ x: c.x, y: c.y, vx: Math.cos(t) * s, vy: Math.sin(t) * s - 60, life: 0, max: rand(.25, .7), r: rand(.8, 2), blue: true }); }
}
function drawCold({ c }) {
  const r = 34 * Math.min(fine, 1.3); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .9; ctx.drawImage(coinGlow, c.x - r, c.y - r, r * 2, r * 2); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  drawTurning(c, c.x, c.y, HC * c.sc * NARROW, c.rot, coldSheet);
}

/* power: 0 a tap .. 1 as hard as it goes */
export function throwCoin(power = .35, lean = 0) {
  if (!play || !play.box || !play.ready || play.calm || play.tidy || play.lifting || play.fullAt || play.over || play.air.length >= MOST) return false;
  let c = null; for (const k of coins) if (k.body && !k.flying && (!c || k.body.position.y < c.body.position.y)) c = k;
  if (!c) { if (!play.air.length) { rimGlow = 1; pulseV = Math.max(pulseV, .5); ripples.push({ t: 0, x: CX }); } return false; }      // still empty: the glass answers
  const p = c.body.position; c.x = inX(p.x); c.y = inY(p.y); c.rot = c.body.angle + Math.PI / 2; c.ph = Math.acos(clamp(c.w / .82, 0, 1));
  Composite.remove(engine.world, c.body); c.body = null; c.state = 'air'; c.tip = 0;
  for (const k of coins) if (k.body) Matter.Sleeping.set(k.body, false);
  if (!play.live) { play.live = true; play.score = 0; play.knocks = 0; play.lives = LIVES; calmRoom(); if (cb.top) play.top = cb.top(); }
  const g = pull(), up = c.y - lerp(RIM - (RIM - ceiling()) * .5, ceiling(), clamp(power, 0, 1));
  c.vy = -Math.sqrt(2 * g * up);
  const out = (c.y - RIM) / -c.vy;                                   // it has to leave by the mouth
  c.vx = (CX + rand(-22, 22) - c.x) / Math.max(out, .05) * .9;
  play.fan = -play.fan;                                              // one to the left, the next to the right: there is room between them
  play.air.push({ c, held: null, hits: 0, spin: rand(9, 12), lean: lean || (play.air.length ? play.fan * rand(60, 130) : rand(-40, 40)), out: false, aim: aimFor(), said: 0, plus: 0, side: play.fan, apex: c.y, shut: 0, since: simT, word: '' });
  play.plan = null;
  rimGlow = Math.max(rimGlow, .8); SFX.twang(.35 + .4 * power, CX);
  tellRound(false);
  return true;
}

/* A finger that comes down on a coin knocks it up at that instant, away from the side it was touched on. A finger that
   stays down is a hand: a coin that comes to it is caught, goes where it goes, and is thrown when it lets go. */
const sizeOf = () => (play.box === 'page' ? Math.max(34, 47 - 1.5 * play.level) / S : Math.max(52, 58 / S));
export function touchCoin(px, py, id = 0) {
  if (!play || !play.ready || play.calm) return false;
  const q = toScene(px, py), page = play.box === 'page'; let near = Infinity, a = null;
  const far = ({ c }) => {                                           // the eye and the finger are a moment behind the coin: where it has just been counts as well
    const bx = c.vx * .06, by = c.vy * .06, t = clamp(((c.x - q.x) * bx + (c.y - q.y) * by) / (bx * bx + by * by || 1), 0, 1);
    return Math.hypot(c.x - bx * t - q.x, c.y - by * t - q.y);
  };
  for (const k of play.air) if (k.out && k.held === null) { const d = far(k), as = d + (ripe(k) ? 0 : 1000); if (d < sizeOf() && as < near) { near = as; a = k; } }      // one that can be knocked before one that cannot
  if (play.live) for (const k of play.cold) { const d = far(k); if (!k.gone && d < 30 / S && d < near - 8 / S) { k.gone = true; loseLife(k.c.x, k.c.y); return true; } }
  play.hands.set(id, { id, x: q.x, y: q.y, since: simT + (a ? .17 : .09) });
  if (!a) return false;
  if (ripe(a)) knockUp(a, clamp(a.c.x - q.x, -40, 40));
  else if (page && !play.over && simT - a.since > .24) {                       // and drumming on it keeps it shut
    if (simT > a.shut) SFX.tink(.12, a.c.x);
    a.shut = simT + .25; a.word = 'Too early'; a.said = 1;
  }
  return true;
}
function knockUp(a, dx) {
  const { c } = a, page = play.box === 'page', low = page && c.y > RIM - reach() * CLOSE; play.knocks++;
  const g = pull(); for (const k of play.air) k.said = 0;
  a.hits++; a.said = 1; a.plus = play.air.length + (low ? 2 : 0); a.word = low ? `Close +${a.plus}` : a.plus > 1 ? `+${a.plus}` : ''; a.aim = aimFor(); a.loose = simT + .12; a.since = simT; a.apex = c.y; play.score += a.plus;
  const room = Math.max(8, c.y - ceiling()), rise = page ? Math.min(room, reach() * rand(.62, .96)) : Math.min(room, Math.max(reach() * .42, 90));
  c.vy = -Math.sqrt(2 * g * rise);
  if (page) {                                                        // away from the finger, and further aside with every level, but never into the wall: the top of its way is chosen, and it is sent there
    const side = wall() * .74, wide = Math.min(side, (50 + 16 * play.level) / Math.min(1, S * 1.6)), to = clamp(c.x + dx * 2.2 + (play.air.length > 1 ? a.side * rand(.3, 1) : rand(-1, 1)) * wide, CX - side, CX + side);
    c.vx = (to - c.x) / (-c.vy / g);
  } else c.vx = clamp(c.vx * .3 + dx * 7 + (play.air.length > 1 ? a.side * rand(90, 190) : 0), -420, 420);      // with others up, each keeps to its own side
  a.spin = rand(8.5, 11.5) * (dx < 0 ? -1 : 1);
  burst(c.x, c.y + 14, (low ? 18 : 9) + Math.min(play.score, 10)); SFX.tink(.7 + Math.min(play.air.length, 5) * .06, c.x); SFX.glint();
  levelUp(); tellRound(false);
}
export function moveCoin(px, py, id = 0) { const h = play && play.hands.get(id); if (h) Object.assign(h, toScene(px, py)); }
/* let go, at vx, vy px per second. True if there was a coin in it */
export function freeCoin(vx = 0, vy = 0, id = 0) {
  if (!play) return false;
  play.hands.delete(id); const a = play.air.find((k) => k.held === id); if (!a) return false;
  const { c } = a, most = Math.sqrt(2 * pull() * Math.max(8, c.y - ceiling())); a.held = null; a.aim = aimFor(); a.apex = c.y;
  c.vx = clamp(vx / S, -1100, 1100); c.vy = clamp(vy / S, -most, 900);
  a.spin = clamp(Math.hypot(c.vx, c.vy) / 90, 4, 13) * (c.vx < 0 ? -1 : 1); SFX.twang(clamp(Math.hypot(c.vx, c.vy) / 1400, .15, .8), c.x);
  return true;
}

/* A tap or a flick that found no coin. While a round is on, only the jar itself gives another: a miss up in the air is a miss. */
export function askCoin(py, power, lean) {
  if (play && play.box === 'page' && play.live && (py - OY) / S < RIM + 40) return false;
  return throwCoin(power === undefined && play && play.box === 'page' ? .85 : power, lean);
}

/* ── levels. Each asks something new of the same two hands. A level that brings a coin throws it by itself, out of the
   ones the minutes have given; when there is none left to throw, it is faster instead. */
const LEVELS = [
  { at: 0, name: '' }, { at: 6, name: 'Another coin', coin: 1 }, { at: 18, name: 'Don’t touch blue', rain: 1 }, { at: 35, name: 'Another coin', coin: 1 }, { at: 56, name: 'Wind', wind: 1 },
  { at: 82, name: 'Faster', fast: .16, rain: 1 }, { at: 112, name: 'Lights out', night: 1 }, { at: 150, name: 'Another coin', coin: 1, rain: 1.3 }, { at: 195, name: 'Wind in the dark', wind: 1.25, night: 1 },
];
const levelAt = (n) => LEVELS[n - 1] || { at: 195 + (n - 9) * 55, name: n % 2 ? 'Blue in the dark' : 'Faster', fast: .08, wind: n % 2 ? 0 : 1.3, night: n % 2 ? 1 : 0, rain: n % 2 ? 1.6 : 0 };
function levelUp() {
  if (play.box !== 'page') return;
  while (play.score >= levelAt(play.level + 1).at) {
    play.level++; const l = levelAt(play.level); let name = l.name;
    play.fast += .05 + (l.fast || 0); play.wind = l.wind || 0; play.dark = l.night || 0; if (l.rain && !play.rain) play.rainAt = simT + .7; play.rain = l.rain || 0;
    if (l.coin) { if (play.air.length + play.next.length < MOST && coins.some((c) => c.body && !c.flying)) play.next.push(simT + .26); else { play.fast += .14; name = 'Faster'; } }
    play.named = name; play.wave = 0; play.bloom = Math.max(play.bloom, .8); rimGlow = 1; SFX.complete();
  }
}
const calmRoom = () => { play.level = 1; play.fast = 0; play.wind = 0; play.dark = 0; play.rain = 0; play.named = ''; };

/* the same from a key: the lowest one up again, or one out of the jar if none is in the air */
export function keyCoin() {
  if (!play || !play.air) return;
  const a = play.air.filter(ripe).sort((x, y) => y.c.y - x.c.y)[0];
  if (a) knockUp(a, rand(-12, 12)); else if (!play.air.length) throwCoin();
}
/* a new best: the jar is glad of it */
export function cheer() { if (play && play.box && !play.calm) { play.bloom = 1; play.wave = 0; celebrate(); } }
function burst(x, y, n) {
  glints.push({ x, y: y - 14, t: 0, life: .34, size: 30 });
  for (let i = 0; i < (lowFx ? n / 2 : n); i++) sparks.push({ x: x + rand(-8, 8), y, vx: rand(-150, 150), vy: rand(-90, 170), life: 0, max: rand(.25, .6), r: rand(.8, 1.9), blue: Math.random() < .3 });
}

/* ── coins that meet in the air ──
   They are discs, turning: how far one reaches towards the other depends on how it is held at that moment. They part
   as two equal weights do, with a little lost to the ring of it. One in a hand gives nothing and knocks the other
   away. The minute's own coin takes the knock like any other, and is then on a new way to the jar, which still ends
   as the minute turns. */
function extent(c, nx, ny) {
  const R = HC * c.sc * NARROW / 2, open = Math.max(.34, Math.abs(Math.cos(c.ph))), along = ny * Math.cos(c.rot) - nx * Math.sin(c.rot);
  return R * Math.sqrt(along * along + (1 - along * along) * open * open);
}
function clash(now) {
  const h = play.hero && play.hero.coin.state === 'hero' ? play.hero : null, all = play.air.map((a) => ({ a, c: a.c, w: a.held !== null ? 0 : 1 }));
  for (const a of play.cold) if (!a.gone) all.push({ a, c: a.c, w: 1 });
  if (h) { const c = h.coin; all.push({ h, c, w: (h.mouth - now) / 1000 > .14 && c.y < LIP - 40 ? 1 : 0 }); }      // in the last moment before the jar it is not turned aside any more
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
    const A = all[i], B = all[j], a = A.c, b = B.c, w = A.w + B.w; if (!w) continue;
    let nx = b.x - a.x, ny = b.y - a.y; const d = Math.hypot(nx, ny) || .01; if (d > 60) continue;
    nx /= d; ny /= d;
    const deep = extent(a, nx, ny) + extent(b, nx, ny) - d; if (deep <= 0) continue;
    a.x -= nx * deep * A.w / w; a.y -= ny * deep * A.w / w; b.x += nx * deep * B.w / w; b.y += ny * deep * B.w / w;
    const into = ((b.vx || 0) - (a.vx || 0)) * nx + ((b.vy || 0) - (a.vy || 0)) * ny; if (into >= 0) continue;      // already on their way apart
    const push = -(1 + (into < -140 ? .84 : .35)) * into / w, hard = clamp(-into / 900, .12, 1);
    a.vx -= push * A.w * nx; a.vy -= push * A.w * ny; b.vx += push * B.w * nx; b.vy += push * B.w * ny;
    for (const [o, k] of [[A, -1], [B, 1]]) {
      if (o.a) { o.a.spin = clamp(-o.a.spin * .6 + k * nx * push * .02 + rand(-2, 2), -14, 14); o.a.loose = simT + .3; if (o.a.held === null) o.a.aim = aimFor(); if (o.a.apex) o.a.apex = o.c.y; }
      else if (o.w) turnAside(o.h, now);
    }
    if (simT - (play.rang || -1) > .05) {
      play.rang = simT; const x = (a.x + b.x) / 2, y = (a.y + b.y) / 2;
      SFX.tink(.45 + .55 * hard, x); if (hard > .3) glints.push({ x, y, t: 0, life: .3, size: 22 + 18 * hard });
      for (let n = 0; n < (lowFx ? 4 : 5 + 9 * hard); n++) { const s = rand(40, 230) * (.5 + hard), t = rand(0, 6.28); sparks.push({ x, y, vx: Math.cos(t) * s, vy: Math.sin(t) * s, life: 0, max: rand(.18, .5), r: rand(.7, 1.7), blue: Math.random() < .35 }); }
    }
  }
}
/* the minute's coin, knocked: from where it is, going as it now goes, to the mouth of the jar at the same moment as before */
function turnAside(h, now) {
  const c = h.coin, t = (h.mouth - now) / 1000, x0 = c.x, y0 = c.y, x1 = CX + rand(-18, 18), y1 = LIP + 14;
  const vx = clamp(c.vx, -620, 620) * t, vy = clamp(c.vy, -520, 2.6 * (y1 - y0) / t) * t, end = Math.min(h.down, 2.6 * (y1 - y0) / t) * t;
  const curve = (s, a, va, b, vb) => { const u = s * s, k = u * s; return (2 * k - 3 * u + 1) * a + (k - 2 * u + s) * va + (3 * u - 2 * k) * b + (k - u) * vb; };
  h.steps = [{ t, at: (n) => [curve(n / t, x0, vx, x1, 0), curve(n / t, y0, vy, y1, end)] }]; h.at = 0; h.since = now;
  c.spin = -c.spin * rand(.8, 1.6); c.phs = -c.phs * rand(.8, 1.4);
}

function airStep(a, dt) {
  const c = a.c, g = pull(), side = wall(), home = () => { play.air.splice(play.air.indexOf(a), 1); dropped(); };
  if (!coins.includes(c)) { home(); return; }
  a.said *= Math.exp(-dt * 1.5);
  if (play.lifting) { c.vy -= G * .6 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.ph += a.spin * dt; if (c.y < -OY / S - 60) { coins.splice(coins.indexOf(c), 1); home(); } return; }      // the hour is full: it goes up with the rest
  if (c.vy < 0) a.apex = c.y;
  if (a.out && a.held === null && !play.over) for (const h of play.hands.values()) if (simT > h.since && Math.hypot(c.x - h.x, c.y - h.y) < 34 + 12 / S && !play.air.some((k) => k.held === h.id)) { a.held = h.id; a.caught = simT; SFX.tink(.25, c.x); break; }
  if (a.held !== null) {                                             // it swings after the finger, face to the eye
    const h = play.hands.get(a.held); if (!h) { a.held = null; return; }
    if (play.box === 'page' && (play.over || simT - a.caught > HOLD)) { play.hands.delete(a.held); a.held = null; a.apex = c.y; a.aim = aimFor(); c.vx *= .3; c.vy = Math.max(c.vy * .3, -120); return; }      // a hand is a moment's rest, not a place to stay
    const k = 1 - Math.exp(-dt * 26), x = clamp(h.x, CX - side, CX + side), y = clamp(h.y, ceiling(), RIM - 40);
    c.vx = (x - c.x) * k / dt; c.vy = (y - c.y) * k / dt; c.x += (x - c.x) * k; c.y += (y - c.y) * k;
    c.ph += (Math.round(c.ph / Math.PI) * Math.PI + .28 - c.ph) * (1 - Math.exp(-dt * 12)); c.rot += (Math.round(c.rot / Math.PI) * Math.PI + clamp(c.vx / 900, -.6, .6) - c.rot) * (1 - Math.exp(-dt * 9));
    play.dim = lerp(play.dim, .8, 1 - Math.exp(-dt * 6));
    return;
  }
  c.vy += g * dt; if (a.out) c.vx += play.gust * dt;
  if (c.y < ceiling() && c.vy < 0) c.vy *= Math.exp(-dt * 16);      // never up out of reach
  if (!a.out && c.y < RIM - 34) { a.out = true; c.vx = c.vx * .4 + a.lean; }
  if (!a.out) c.x = clamp(c.x, CX - 48, CX + 48);                    // still between the walls of the neck
  if (a.out && c.vy > -g * .12) {                                    // from the top of the throw on, a hand under it: just enough sideways to come down over the jar
    const down = LIP - c.y, t = down <= 0 ? .02 : (-c.vy + Math.sqrt(c.vy * c.vy + 2 * g * down)) / g;
    if (simT > (a.loose || 0) || t < .34) c.vx += ((a.aim.x - c.x) / Math.max(t, .02) - c.vx) * (1 - Math.exp(-dt * (1 + 3 / Math.max(t, .08))));
  }
  c.x += c.vx * dt; c.y += c.vy * dt; c.ph += a.spin * dt;
  c.rot = lerp(c.rot, Math.PI / 2 + clamp(c.vx / 900, -.5, .5), 1 - Math.exp(-dt * 7));      // turning over and over, as a coin tossed off a thumb does
  if (Math.abs(c.x - CX) > side) { c.x = CX + Math.sign(c.x - CX) * side; c.vx *= -.62; SFX.tink(.3, c.x); flares.push({ x: c.x, y: c.y, t: 0, e: .35, vert: true }); }
  if (Math.abs(Math.cos(c.ph)) > .97 && simT - (a.lit || -1) > .2) { a.lit = simT; glints.push({ on: c, x: rand(-6, 6), y: rand(-8, 2), t: 0, life: .3, size: 20 }); }
  if (c.vy <= 0 || c.y < LIP) return;
  if (a.aim.rim && Math.abs(c.x - a.aim.x) < 26) {                   // the rim
    const k = a.aim.rim, h = rand(16, 44), to = CX - k * rand(0, 22), v = Math.sqrt(2 * g * h);
    c.y = LIP; c.vy = -v; c.vx = (to - c.x) / (2 * v / g); a.aim = { x: to, rim: 0 };
    knock(c, { x: c.x, y: LIP, vx: c.vx, vy: 0, g, t: 1 }); a.spin = -a.spin * .8;
    return;
  }
  if (Math.abs(c.x - CX) > 50 && a.out) {                            // knocked aside at the last moment: off the shoulder of the jar and up again
    const v = Math.sqrt(2 * g * rand(40, 80)); c.y = LIP; c.vy = -v; a.aim = { x: CX + rand(-20, 20), rim: 0 }; c.vx = (a.aim.x - c.x) / (2 * v / g);
    SFX.tink(.5, c.x); return;
  }
  if (c.y < LIP + 12) return;
  home(); c.lane = 0; { const n = [0, 0, 0]; for (const k of coins) if (k.body) n[k.lane]++; c.lane = n[0] > n[1] + 2 ? 1 : 0; }
  c.x = clamp(c.x, CX - 40, CX + 40); c.flying = true; c.phs = a.spin; c.hit = false; c.tip = 1.6; solid(c, c.x, c.y, rand(-.4, .4));
  Body.setVelocity(c.body, { x: clamp(c.vx, -260, 260) / 60, y: Math.min(c.vy, 850) / 60 }); Body.setAngularVelocity(c.body, rand(-.05, .05));
  ripples.push({ t: 0, x: CX }); rimGlow = 1; pulseV = Math.max(pulseV, .5); play.bloom = Math.max(play.bloom, .45 + Math.min(a.hits, 6) * .09); SFX.rim(c.x);
  play.loose++; play.tidyAt = simT + 1.3;
}

function drawAir(a) {
  const { c, held, said, word } = a;
  if (play.box === 'page' && held === null) {                         // it can be knocked now: a warm light comes up round it
    a.warm = lerp(a.warm || 0, ripe(a) ? 1 : 0, .22);
    if (a.warm > .02) { const r = 58 * Math.min(fine, 1.4); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a.warm; ctx.drawImage(goldGlow, c.x - r, c.y - r, r * 2, r * 2); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
  }
  if (held !== null) { const r = 52 * Math.min(fine, 1.4); ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(goldGlow, c.x - r, c.y - r, r * 2, r * 2); ctx.globalCompositeOperation = 'source-over'; drawFlying(c); } else flight(c);
  const words = play.box === 'page' ? word : play.score > 1 ? `×${play.score}` : '';      // the page has the score in large; the menu only here
  if (words && said > .04) {
    ctx.globalAlpha = clamp(said * 1.6, 0, 1); ctx.fillStyle = '#ffd98a'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.font = `300 ${Math.max(20, 17 / S)}px 'Google Sans', system-ui, sans-serif`; ctx.fillText(words, c.x + 30 * Math.min(fine, 1.4), c.y - 10); ctx.globalAlpha = 1;
  }
}
/* ── the turn. The intro shows a falling coin in four pictures, which is enough for a rain of them; one that is being
   watched has to turn without a step. This is the same coin (Coin Arch's, which is made of the same artwork), pictured
   at sixty-four places through half a turn; the other half is the same again. */
const TURNS = 64, ACROSS = 8;
let turnSheet = null, coldSheet = null, turnSize = 0;
function cutTurns() {
  const src = SRC.turn; if (!src) return;
  const one = clamp(Math.ceil(HC * 1.41 * NARROW * S * DPR * 1.12), 24, 128); if (one === turnSize) return;
  let cur = src, w = src.width;
  while (w / 2 > one * ACROSS) { const t = document.createElement('canvas'); w = Math.round(w / 2); t.width = t.height = w; const g = t.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(cur, 0, 0, w, w); cur = t; }
  const c = document.createElement('canvas'); c.width = c.height = one * ACROSS; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(cur, 0, 0, c.width, c.height);
  turnSheet = c; turnSize = one;
  const k = document.createElement('canvas'); k.width = k.height = c.width; const b = k.getContext('2d'); b.drawImage(c, 0, 0);      // the same coin in the jar's blue
  b.globalCompositeOperation = 'multiply'; b.drawImage(c, 0, 0); b.drawImage(c, 0, 0);                                                   // darker first, or the relief is lost
  for (const [how, tone] of [['color', '#1f63ff'], ['soft-light', '#9cc4ff']]) { b.globalCompositeOperation = how; b.fillStyle = tone; b.fillRect(0, 0, k.width, k.height); }
  b.globalCompositeOperation = 'destination-in'; b.drawImage(c, 0, 0); coldSheet = k;
}
function drawTurning(c, x, y, h, rot, sheet = turnSheet) {
  if (!turnSheet) { drawFalling(c); return; }
  const at = c.ph / Math.PI, k = Math.floor((at - Math.floor(at)) * TURNS) % TURNS, z = turnSize, d = h * 1.04;
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.drawImage(sheet, (k % ACROSS) * z, (k >> 3) * z, z, z, -d / 2, -d / 2, d, d); ctx.restore();
}
const drawFlying = (c) => drawTurning(c, c.x, c.y, HC * c.sc * NARROW, c.rot);

function drawHero({ coin: c }) { if (c.state === 'hero') flight(c); }
/* a coin on its way: gold about it, and the blue light trail behind */
function flight(c) {
  ctx.globalCompositeOperation = 'lighter';
  const speed = Math.hypot(c.vx || 0, c.vy || 0) * (play.box === 'page' ? 1.7 : 1), fast = clamp(speed / 900, 0, 1), g = 34 * Math.min(fine, 1.3), b = 36 * Math.min(fine, 1.25);
  ctx.globalAlpha = .75 * (1 - .6 * fast); ctx.drawImage(goldGlow, c.x - g, c.y - g, g * 2, g * 2);
  ctx.globalAlpha = fast; ctx.drawImage(coinGlow, c.x - b, c.y - b, b * 2, b * 2);
  if (speed > 120) {                                                // the intro's blue light trail, along the way it came
    const len = clamp(speed * .17, 20, 230) * (c.vy < 0 ? .35 : 1), w = 12 * Math.min(fine, 1.7);
    ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(-Math.atan2(c.vx, c.vy));
    for (const [x, l, k] of [[0, 1, 1.3], [0, .8, 1], [-9, .62, .8], [9, .74, .8]]) ctx.drawImage(streakSpr, x - w * k / 2, -8 - len * l, w * k, len * l);
    ctx.restore();
  }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; drawFlying(c);
}
export function setJarSound(on) { if (on) SFX.init(); SFX.setMuted(!on); if (on) SFX.resume(); }
/* the picture stays, nothing moves: the game is being slid off the screen */
export function pauseJar(on) { if (!play || !ticking) return; gsap.ticker.remove(playTick); if (on) play.pouring = null; else gsap.ticker.add(playTick); }
export function jarRim() { return { x: W / 2, y: OY + RIM * S, w: (RW - LW) * S }; }

/* ═════════════ public: mount / destroy ═════════════ */
export function mountPreloader(hostEl, callbacks = {}) {
  const id = ++mounted;
  host = hostEl; cb = callbacks; dead = false; opened = false; finishing = false;
  const stage = host.querySelector('.pre__stage');
  stage.innerHTML = stageHTML();
  const q = (k) => host.querySelector(`[data-pre="${k}"]`);
  cam = q('cam'); layer = q('layer'); glow = q('glow'); glowGold = q('glowGold'); pulseEl = q('pulse'); rimGlowEl = q('rimglow');
  cv = q('cv'); cvfx = q('cvfx'); ctx = cv.getContext('2d'); fx = cvfx.getContext('2d');
  jarParts = [q('jar'), q('front'), q('glassfx'), q('sweep')];
  numEl = play ? null : q('num');
  hudEls = host.querySelectorAll('.pre__hud');

  const weak = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 3;
  const touch = matchMedia('(pointer: coarse)').matches || innerWidth < 700;
  const tv = /web0s|webos|tizen|smart-?tv|netcast|bravia|hbbtv|viera|aquos|crkey|googletv|appletv/i.test(navigator.userAgent);
  const big = innerWidth * innerHeight * Math.pow(devicePixelRatio || 1, 2) > 6e6;      // 4K-class output
  lowFx = touch && weak; lite = tv || big || weak || touch;
  DPRCAP = lite ? 1.5 : 2; N = 100; PH = lowFx ? 100 : lite ? 120 : 180;
  SFX.setCap(lite ? 11 : 22);
  frameAvg = 16.7; slowRun = 0; shown = 0; shownInt = -1;


  const imgs = { face: faceUrl, tilt: tiltUrl, angle: angleUrl, edge: edgeUrl };
  const load = (src) => new Promise((res, rej) => { const i = new Image(); i.decoding = 'async'; i.onload = () => res(i); i.onerror = rej; i.src = src; });
  const jarLoad = Promise.all([load(jarUrl), load(frontUrl)]);
  const sprLoad = Promise.all([...KINDS.map((k) => load(imgs[k]).then((i) => { SRC[k] = i; })), ...(play && play.box ? [load(turnUrl).then((i) => { SRC.turn = i; })] : [])]);

  return Promise.all([jarLoad, sprLoad]).then(() => {
    if (dead || id !== mounted) return null;
    lastW = host.clientWidth; lastH = host.clientHeight;
    tapEl = null; holding = false; tappedOnce = false;
    if (!play && matchMedia('(pointer: coarse)').matches && !tv) {
      tapEl = document.createElement('div'); tapEl.className = 'pre__tap'; tapEl.setAttribute('aria-hidden', 'true'); tapEl.innerHTML = '<i></i><i></i><b></b>';
      host.appendChild(tapEl);
      onTapDown = () => {
        if (finishing || dead) return;
        holding = true; holdT = 0; tapAcc = 0;
        tapDrop(3 + Math.floor(Math.random() * 3));
        try { navigator.vibrate && navigator.vibrate(8); } catch (e) { /* no haptics */ }
        if (!tappedOnce) { tappedOnce = true; gsap.to(tapEl, { opacity: 0, duration: .3, overwrite: true }); }
      };
      onTapUp = () => { holding = false; };
      host.style.touchAction = 'none';
      host.addEventListener('pointerdown', onTapDown); host.addEventListener('pointerup', onTapUp); host.addEventListener('pointercancel', onTapUp); host.addEventListener('pointerleave', onTapUp);
    }
    if (play) { PH = lowFx ? 90 : 120; play.max = play.box ? 140 : lowFx ? 140 : lite ? 180 : 250; if (play.box) DPRCAP = 2; }
    layout(); resetSim(); if (!play) trackLoad(); else if (play.box) startClock();
    host.style.clipPath = 'inset(0% 0% 0% 0%)';

    /* sound is on from the start. A browser only lets audio make noise after the first touch or key press,
       so it is armed now and wakes on that first gesture */
    const quiet = play && play.box;                                 // the menu makes no sound of its own: only a tap on the jar does (setJarSound)
    if (!quiet) try { SFX.init(); SFX.setMuted(false); if (!play) SFX.humStart(); } catch (e) { /* no audio */ }
    /* browsers count a touch as a real tap only when the finger lifts, so listen for the events that count
       (lift, click, key press) and keep listening until the audio really is running */
    onGesture = () => {
      Promise.resolve(SFX.resume()).then(() => { if (SFX.running) GESTURES.forEach((n) => removeEventListener(n, onGesture, true)); });
    };
    if (!quiet) { GESTURES.forEach((n) => addEventListener(n, onGesture, true)); SFX.resume(); }

    ro = new ResizeObserver(() => { clearTimeout(resizeT); resizeT = setTimeout(sizeCheck, 120); });
    ro.observe(host);

    if (play) {
      gsap.ticker.add(playTick); ticking = true;
      stage.style.visibility = 'visible';
      gsap.fromTo(jarParts, { opacity: 0 }, { opacity: (i) => (play.box ? [1, .78, 1, 1][i] : i === 1 || i === 2 ? 0 : 1), duration: .7, ease: 'power2.out' });
      master = gsap.timeline();
      if (!play.box) for (let i = 0; i < 14; i++) master.call(() => dropCoins(W / 2 + rand(-34, 34) * S, 0, 1), null, .35 + i * .09);    // a first handful, so the page explains itself
      return true;
    }
    gsap.ticker.add(tick); ticking = true;
    /* the first thing on screen is motion, not a picture: a coin is already falling at frame one, and the jar,
       its light and the counter ease in a moment later */
    prog.v = .03; spawn(); { const f = coins[0]; f.y = f.y0 = -OY / S - 14; f.vy = 1700; }
    gsap.set([jarParts[0], jarParts[1], jarParts[2], jarParts[3]], { opacity: 0 });
    stage.style.visibility = 'visible';
    master = gsap.timeline(); fillTw = null;
    /* the front glass is meant to stay a little see-through (78%) so the coins read as inside the jar; fading it
       to a full 1 is what made them look as if they were behind it */
    master.to([jarParts[0], jarParts[2], jarParts[3]], { opacity: 1, duration: .6, ease: 'power2.out' }, .25)
          .to(jarParts[1], { opacity: .78, duration: .6, ease: 'power2.out' }, .25)
          .fromTo(hudEls, { opacity: 0, y: -8 }, { opacity: 1, y: 0, duration: .6, ease: 'power2.out' }, .35)
          .fromTo(glow, { opacity: 0, scale: 1 }, { opacity: .3, duration: .8, ease: 'power2.out' }, .2)
          .fromTo(glow, { opacity: .3, scale: 1 }, { opacity: .5, scale: 1.06, duration: 1.6, yoyo: true, repeat: -1, ease: 'sine.inOut' }, 1.0)
          .to(prog, { v: 1, duration: DURATION, ease: 'power1.inOut' }, .3);
    fillTw = master.getChildren(false, true, false).find((t) => t.targets && t.targets()[0] === prog) || null;
    if (tapEl) master.fromTo(tapEl, { opacity: 0, scale: .85 }, { opacity: 1, scale: 1, duration: .5, ease: 'power2.out' }, 1.0);
    if (!lowFx) master.to(cam, { scale: 1.1, duration: DURATION + 1.6, ease: 'power1.inOut' }, .2);   // slow push-in (skipped on phones: it re-rasters every layer)
    return true;
  });
}

export function destroyPreloader() {
  dead = true;
  try { master && master.kill(); gsap.killTweensOf([layer, glow, glowGold, host, hudEls, cam, prog]); } catch (e) { /* ok */ }
  if (ticking) { gsap.ticker.remove(tick); gsap.ticker.remove(playTick); ticking = false; }
  play = null;
  ro && ro.disconnect(); clearTimeout(resizeT);
  GESTURES.forEach((n) => removeEventListener(n, onGesture, true));
  if (tapEl) { host.removeEventListener('pointerdown', onTapDown); host.removeEventListener('pointerup', onTapUp); host.removeEventListener('pointercancel', onTapUp); host.removeEventListener('pointerleave', onTapUp); tapEl.remove(); tapEl = null; }
  SFX.dispose();
  if (host) { const s = host.querySelector('.pre__stage'); if (s) s.innerHTML = ''; }
  engine && Matter.Engine.clear(engine); engine = null; coins = []; sparks = []; ripples = [];
}
