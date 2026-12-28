/* Coin Arch (play/coin-arch.html): the scene.

   A loop of identical gold coins drifts along an arch, each floating and
   turning. Every coin hangs from its own place by its own elastic: pull one
   and it stretches, let go and it springs back, and no other coin moves.

   Three.js draws them (coin.js), and is loaded on demand from CoinArch.jsx, so no other
   page pays for it. The motion is worked out here rather than by a physics
   engine: a spring per coin is all it is, and it stays smooth at any frame
   rate. Units are CSS pixels, with the origin in the middle and y upwards. */

import * as T from 'three';
import { SFX } from '../preloader/sfx.js';
import { MAX, makeCoins } from './coin.js';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const rand = (a, b) => a + Math.random() * (b - a);

/* ---------- Feel: every number worth tuning is here ---------- */
const FEEL = {
  travel: 34,          // px per second along the arch
  spin: 0.85,          // radians per second, each coin's idle turn
  phase: Math.PI / 6,  // how far each coin's turn is ahead of its neighbour's
  hold: 9.5,           // strength of each coin's own elastic (rad/s): higher snaps back faster
  coinDamp: 0.4,       // lower bounces longer
  follow: 44,          // how closely a held coin tracks the hand
  letGo: 0.13,         // seconds for the elastic to take over after release, so it never jerks
  wind: 6.5,           // most extra spin a fast coin picks up (rad/s)
  slack: 240,          // px of stretch after which the elastic stops getting stronger
  gravity: 1900,
};

/* the coin sounds Coin Jar uses; pan runs from -0.5 at the left edge to 0.5 at the right */
const at = (pan) => 350 + pan * 160;
const sound = {
  wake() { try { SFX.init(); SFX.resume(); } catch (e) { /* silent is fine */ } },
  tink(v, pan) { SFX.tink(v, at(pan)); },
  twang(v, pan) { SFX.twang(v, at(pan)); SFX.tink(v, at(pan)); },
};

/* ---------- Layouts: where each coin's place is ----------
   Given the stage and the size of a coin: how many coins, and for s from 0 to 1
   where that place is and how far the line leans there. Coins travel along a
   line that has a length; without one they stay where they are. */
const LAYOUTS = {
  arch(W, H, D, { bow, gap }) {
    const c = W / 2 + D * 1.3, S = bow ? H * bow.drop : Math.min(c * (W < H ? .62 : .5), H * .4);
    const R = (c * c + S * S) / (2 * S), TH = Math.asin(Math.min(1, c / R)), top = H * (bow ? bow.top : W < H ? .16 : .19), len = R * 2 * TH;
    const lean = (s) => (s * 2 - 1) * TH;
    return { n: clamp(Math.round(len / (D * gap)), 6, MAX), len, lean, x: (s) => R * Math.sin(lean(s)), y: (s) => top - R * (1 - Math.cos(lean(s))) };
  },
  single: () => ({ n: 1, len: 0, lean: () => 0, x: () => 0, y: () => 0 }),
  row: (W, H, D, { count, span }) => ({ n: clamp(count, 1, MAX), len: 0, lean: () => 0, x: (s) => (s - .5) * W * span, y: () => 0 }),
};

/* Resolves to the arch, or to null if it was taken away while loading. Rejects when WebGL is not available.

   layout  'arch', 'single' (one coin, in the middle) or 'row' (evenly spaced, side by side)
   count   how many coins a row has, and span how much of the stage's width it takes
   gap     from one coin of the arch to the next, in coins
   size    a coin's diameter as a share of the stage's width; left out, it suits a whole page
   crop    { scale, x, y }: the finished picture enlarged about its middle, then moved right
           and down by a share of the stage's width and height
   bow     { top, drop }: how far above the middle the arch reaches, and how far its ends hang
           below that, as shares of the stage's height
   pose    { lean, tilt, turn, sway, roll, rush, follow }: a coin that keeps one attitude, in radians,
           rather than spinning. It sways by so much, its ridges roll at so much a second
           (and arrive rolling that many times faster), and
           it turns up to so much towards the pointer
   spin    'chart': each coin a fixed step further round than the last, all turning together.
           'once': with a pose, one slow turn, then still for a few seconds
   float   how much the coins bob: 1 is Coin Arch's, 0 is not at all
   through a selector: the scene is seen only through these parts of the stage, so a coin can
           only be taken hold of there. The page cuts the canvas to match
   panel   { x, y, w, h, deep }: a flat panel standing among the coins, its middle and size as
           shares of the stage. The line weaves through it by so much of the stage's width:
           before it in two places, behind it in its middle and at its sides
   enter   how the coins arrive: 'drop' (from above, the middle ones first), 'roll' (in from
           the right), 'spin' (up from below, turning twice), 'run' (along the line, from its
           start), 'both' (along it from both ends), 'grow' (one by one, turning up in place)
           or 'bounce' (dropped: it bounces once and stops)
   fine, struck, light, shade    see coin.js */
export async function mountArch(stage, { onPull = () => {}, signal, layout = 'arch', count = 6, size, bow, gap = 1.36, span = 1, pose, spin, float = 1, through, panel, enter, fine, struck, light, shade, crop: { scale = 1, x: cropX = 0, y: cropY = 0 } = {} } = {}) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const undo = [], gone = () => signal && signal.aborted;
  const on = (el, type, fn, opt) => { el.addEventListener(type, fn, opt); undo.push(() => el.removeEventListener(type, fn, opt)); };
  const canvas = document.createElement('canvas'); canvas.className = 'arch__coins'; canvas.setAttribute('aria-hidden', 'true');
  const clear = () => { undo.splice(0).reverse().forEach((f) => f()); canvas.remove(); };
  if (signal) signal.addEventListener('abort', clear, { once: true });
  if (gone()) return null;
  stage.appendChild(canvas);
  try { return await build(); } catch (e) { clear(); throw e; }

  async function build() {
    /* ---------- Renderer ---------- */
    const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
    undo.push(() => { renderer.dispose(); renderer.forceContextLoss(); });
    renderer.setClearColor(0, 0);
    const scene = new T.Scene(), camera = new T.PerspectiveCamera(30, 1, 100, 6000);

    let CAM = 2600;          // how far away the eye is

    const coins = await makeCoins(renderer, scene, gone, { fine, struck, light, shade, panel: !!panel });
    if (!coins) return null;

    /* ---------- The line the coins hang from ----------
       A fixed curve. Each coin hangs from its own place on it by its own elastic,
       and nothing joins one coin to another: pulling one cannot move the rest. */
    let W = 1, H = 1, D = 60, Z0 = 60, line = null, N = 0, travel = 0, time = 0, pace = 1, B = 60;
    const list = [];
    const archX = (s) => line.x(s), archY = (s) => line.y(s);
    const placeOf = (k) => (line.len ? (k.i / N + travel) % 1 : (k.i + .5) / N);
    function resize() {
      const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return;
      const ratio = Math.min(devicePixelRatio || 1, 2);
      if (w === W && h === H && ratio === renderer.getPixelRatio()) return;
      const was = list.map((k) => [k.x - archX(k.s), k.y - archY(k.s)]);
      if (held) drop();
      W = w; H = h;
      renderer.setPixelRatio(ratio); renderer.setSize(W, H, false);
      D = size ? W * size : clamp(Math.min(W * .064, H * .125), 50, 116); Z0 = D * (panel ? 1.75 : .95); pace = FEEL.travel * (size ? W / 1440 : 1);      // a small card is the large one, smaller
      if (size) { CAM = 2600 * W / 1440; camera.near = CAM / 26; camera.far = CAM * 2.4; }
      camera.aspect = W / H; camera.fov = 2 * Math.atan(H / 2 / CAM) * 180 / Math.PI; camera.position.z = CAM + Z0;
      camera.zoom = scale; if (cropX || cropY) camera.setViewOffset(W, H, -cropX * W, -cropY * H, W, H);
      camera.updateProjectionMatrix();
      B = size ? Math.min(D, W * .08) * float : D;       // what it floats and lifts by: a very large coin moves no further than a small one
      line = LAYOUTS[layout](W, H, D, { count, bow, gap, span });
      if (panel) coins.setPanel(panel.x * W, -panel.y * H, panel.w * W, panel.h * H, Z0);
      const n = line.n;
      const fresh = n !== N;
      if (fresh) {
        N = n; list.length = 0;
        for (let i = 0; i < N; i++) list.push({ i, s: 0, x: 0, y: 0, z: Z0, vx: 0, vy: 0, vz: 0, turn: 0, w: 0, lx: 0, ly: 0, lvx: 0, lvy: 0, lift: 0, seed: Math.random() * TAU, late: false, glint: 0, layer: 0, grip: 1, roll: 0, grow: 1, hidden: false, dull: false, wait: 0, age: 9, q: new T.Quaternion() });
      }
      list.forEach((k, i) => { if (fresh) { k.s = placeOf(k); seat(k); } else { k.x = archX(k.s) + was[i][0]; k.y = archY(k.s) + was[i][1]; } });
      coins.count = N;
    }
    function seat(k) { k.late = false; k.grip = 1; k.layer = 0; k.x = archX(k.s); k.y = archY(k.s) + (calm.matches ? 0 : B * .075 * Math.sin(time * 1.25 - k.i * .85)); k.z = Z0; k.lift = 0; k.vx = k.vy = k.vz = 0; }

    /* how far before the panel (or behind it, less than nothing) the line passes at x */
    function weave(x) {
      const a = Math.abs(x - panel.x * W) / (panel.w * W * .54);
      return panel.deep * W * (a > 1 ? -1 : -Math.cos(a * TAU));
    }

    /* ---------- Arriving ---------- */
    let lag = 0;             // how much of the line the coins still have to run
    const ARRIVE = 1.5;      // seconds a coin is steadied for, so it lands rather than swings
    function arrive() {
      if (enter === 'run' || enter === 'both') lag = 1;
      for (const k of list) {
        k.age = 0;
        if (enter === 'drop') { k.wait = Math.round(Math.abs(k.i - (N - 1) / 2)) * .04; k.y = H * .5 / scale + D; }
        if (enter === 'roll') { k.wait = .28; k.x += Math.max(W * .62, (W + D) * .56 - cropX * W); }
        if (enter === 'grow') { k.wait = .1 + k.i * .11; k.grow = 0; }
        if (enter === 'bounce') { k.wait = .1; k.y += H; }
        if (enter === 'spin') { k.wait = .05; k.y -= H * .5 + D * .6; }
      }
    }

    /* ---------- Hand ---------- */
    let held = null, over = null, moved = 0, pid = null, mouse = null;
    const hand = { x: 0, y: 0, ox: 0, oy: 0, hx: 0, hy: 0 };
    const toWorld = (e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left - W / 2 - cropX * W) / scale, (H / 2 - (e.clientY - r.top) + cropY * H) / scale]; };
    const open = (e) => !through || !!e.target.closest(through);
    function coinAt(x, y, touch) {
      if (lag) return null;
      let best = null, bd = Math.max(D * .62, (touch ? 38 : 30) / scale);
      for (const k of list) { if (k.hidden) continue; const f = CAM / (CAM + Z0 - k.z), d = Math.hypot(k.x * f - x, k.y * f - y); if (d < bd) { bd = d; best = k; } }
      return best;
    }
    on(stage, 'pointerdown', (e) => {
      sound.wake();
      if (held || e.button || !open(e)) return;
      const [x, y] = toWorld(e), k = coinAt(x, y, e.pointerType !== 'mouse'); if (!k) return;
      e.preventDefault(); stage.setPointerCapture(e.pointerId); pid = e.pointerId;
      k.layer = 0; k.layer = 1 + Math.max(...list.map((o) => o.layer)); if (k.layer > 60) k.layer = 60;
      held = k; moved = 0; hand.x = x; hand.y = y; hand.ox = k.x - x; hand.oy = k.y - y;
      hand.hx = archX(k.s); hand.hy = archY(k.s);
      stage.classList.add('is-held'); onPull();
    }, true);
    on(stage, 'pointermove', (e) => {
      const [x, y] = toWorld(e);
      if (held && e.pointerId === pid) { moved += Math.hypot(x - hand.x, y - hand.y); hand.x = x; hand.y = y; return; }
      if (e.pointerType === 'mouse') { mouse = open(e) ? [x, y] : null; if (!mouse) { over = null; stage.classList.remove('is-over'); } }
    });
    on(stage, 'pointerleave', () => { mouse = over = null; stage.classList.remove('is-over'); });
    on(stage, 'contextmenu', (e) => e.preventDefault());
    for (const t of ['pointerup', 'click', 'keydown']) on(window, t, () => sound.wake(), true);    // phones only allow sound from these
    let eatClick = false;
    function drop() {
      if (!held) return; const k = held; held = null; stage.classList.remove('is-held');
      const sp = Math.hypot(k.vx, k.vy); if (sp > 2600) { k.vx *= 2600 / sp; k.vy *= 2600 / sp; }
      const pull = Math.hypot(k.x - archX(k.s), k.y - archY(k.s));
      if (moved < 6) { k.grip = 1; k.vy -= 420; k.w += 4; sound.tink(.6, k.x / W); }
      else { sound.twang(clamp(pull / 260, .1, 1), k.x / W); }
      eatClick = true; setTimeout(() => { eatClick = false; }, 0);
    }
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) on(stage, t, (e) => { if (e.pointerId === pid) drop(); });

    /* ---------- One physics step ---------- */
    function step(dt) {
      time += dt;
    
      if (!calm.matches && line.len) travel = (travel + dt * pace / line.len) % 1;      // the loop never waits for the hand
      if (lag) lag = (1 - clamp((time - .35) / 1.35, 0, 1)) ** 3;
      else for (const k of list) {
        const s = placeOf(k);
        if (s < k.s - .5 && !k.late) {
          // its place has gone round to the start; a coin still out on its elastic leaves by the near side first
          k.s = s; if (k === held || Math.hypot(k.x - archX(1), k.y - archY(1)) > D) k.late = true; else seat(k);
        }
        if (k.late) { k.s = 1.02; if (k !== held && k.x > W / 2 + D * .7) { k.s = s; seat(k); } } else k.s = s;
      }

      if (held) {
        const k = held, w = FEEL.follow, f = (CAM + Z0 - k.z) / CAM;
        const dx = (hand.x + hand.ox) * f - hand.hx, dy = (hand.y + hand.oy) * f - hand.hy;
        const d = Math.hypot(dx, dy) || 1, max = H * .95, g = max * (1 - Math.exp(-d / max)) / d;   // stiffer the further it goes
        k.grip = 0;
        k.vx += dt * (w * w * (hand.hx + dx * g - k.x) - 2 * w * k.vx); k.vy += dt * (w * w * (hand.hy + dy * g - k.y) - 2 * w * k.vy);
        k.x += dt * k.vx; k.y += dt * k.vy;
      }

      const slack = Math.max(FEEL.slack, D * 2), wind = FEEL.wind * Math.min(1, 200 / D);      // a very large coin is a heavy one
      const hold = FEEL.hold ** 2, drag = 2 * FEEL.coinDamp * FEEL.hold * (calm.matches ? 2.5 : 1), live = calm.matches ? 0 : 1, high = B * .9;
      for (const k of list) {
        if (k.wait > 0) { k.wait -= dt; if (enter === 'drop') k.x = archX(k.s); continue; }
        if (lag) {                             // still on its way along the line
          const s = placeOf(k), side = Math.sign(s - .5) || 1; k.s = enter === 'run' ? s - lag * 1.08 : s + side * lag * .66;
          k.x = archX(k.s); k.y = archY(k.s) + B * .075 * Math.sin(time * 1.25 - k.i * .85); k.vx = pace; k.vy = k.vz = 0; k.z = Z0 + (panel ? weave(k.x) : 0); continue;
        }
        if (k === held) k.age = 9;
        k.age += dt; const landing = k.age < ARRIVE && k !== held;
        if (enter === 'grow' && k.grow < 1) k.grow = k.age > .6 ? 1 : 1 - (1 - k.age / .6) ** 3;
        if (enter === 'bounce' && k.age < .84) {
          const a = k.age / .44, b = (k.age - .44) / .4; k.y = archY(k.s) + (a < 1 ? (H * .5 + D) * (1 - a * a) : H * .13 * 4 * b * (1 - b)); k.vy = 0; continue;
        }
        // size of the swing, which fades evenly: distance alone drops to zero each time a coin passes its place
        const sp = Math.hypot(k.vx, k.vy), swing = Math.hypot(k.x - archX(k.s), k.y - archY(k.s), sp / FEEL.hold), away = clamp((swing / D - .25) / .9, 0, 1);
        if (k !== held && swing < D * .25) k.layer = 0;
        const lift = k === held ? high : Math.max(high * away * away * (3 - 2 * away), k === over && !held ? B * .28 : 0);
        k.lift += (lift - k.lift) * (1 - Math.exp(-dt * 9));
        if (k !== held) {
          k.grip = Math.min(1, k.grip + dt / FEEL.letGo); const grip = k.grip * k.grip * (3 - 2 * k.grip);
          const bob = live * B * .075, t = time * 1.25 - k.i * .85;
          const dx = archX(k.s) + bob * .35 * Math.cos(t * .8 + k.seed) - k.x, dy = archY(k.s) + bob * Math.sin(t) + FEEL.gravity / hold - k.y;
          const m = 1 / Math.sqrt(1 + (dx * dx + dy * dy) / (slack * slack));    // a hard pull flies back rather than snapping
          const c = drag * (.25 + .75 * m) * (landing ? (enter === 'drop' ? 1.5 : 2.4) : 1);
          const th = line.lean(k.s), go = calm.matches || k.late || !line.len ? 0 : pace;       // drag is against its moving place, so it never trails behind
          k.vx += dt * grip * (hold * m * dx - c * (k.vx - go * Math.cos(th))); k.vy += dt * grip * (hold * m * dy - c * (k.vy + go * Math.sin(th)) - FEEL.gravity);
          k.x += dt * k.vx; k.y += dt * k.vy;
        }
        const zt = Z0 + (panel ? (k === held || away > .4 ? panel.deep * W : weave(k.x)) : 0) + k.lift + live * B * .06 * Math.sin(time * .9 + k.seed);
        k.vz += dt * (220 * (zt - k.z) - 28 * k.vz); k.z += dt * k.vz;

        // turning: moving fast winds a coin up; afterwards it eases back into step with the rest
        const push = Math.sign(k.w || k.vx || 1) * (landing && pose ? 0 : wind) * Math.tanh(Math.max(0, sp - 90) * .0011);
        if (Math.abs(push) > Math.abs(k.w)) k.w += (push - k.w) * (1 - Math.exp(-dt * 7));
        const slow = Math.exp(-Math.abs(k.w) / 2.2);
        k.w += dt * (-(1.5 + 3.2 * slow) * k.w + 3.5 * slow * -Math.sin(2 * k.turn)); k.turn += dt * k.w;

        if (pose) k.roll += dt * (live * (pose.roll || 0) * (1 + (pose.rush || 0) * Math.exp(-k.age * 2.4)) + k.vx / (D / 2));
        // leaning into its own speed
        const kx = -.42 * Math.tanh(k.vy * .0009), ky = .42 * Math.tanh(k.vx * .0009);
        k.lvx += dt * (190 * (kx - k.lx) - 24 * k.lvx); k.lvy += dt * (190 * (ky - k.ly) - 24 * k.lvy); k.lx += dt * k.lvx; k.ly += dt * k.lvy;
      }

    }

    /* ---------- Draw ---------- */
    const X = new T.Vector3(1, 0, 0), Y = new T.Vector3(0, 1, 0), Zv = new T.Vector3(0, 0, 1), q1 = new T.Quaternion(), q2 = new T.Quaternion();
    const aim = [0, 0];
    /* 'chart': they stand at their own angles while they arrive, then all begin to turn */
    const turned = () => { const t = Math.max(0, time - 1.4); return calm.matches ? 0 : FEEL.spin * .6 * t * t / (t + .8); };
    /* 'once': a turn of four seconds in every eight */
    const once = () => { if (calm.matches || time < 2) return 0; const t = Math.min(1, ((time - 2) % 8) / 4); return TAU * t * t * (3 - 2 * t); };
    /* pose: the coin keeps its attitude */
    function hang(k, dt) {
      const { lean = 0, tilt = 0, turn = 0, sway = 0, follow = 0 } = pose, live = calm.matches ? 0 : 1, ease = 1 - Math.exp(-dt * 7);
      const to = live && mouse && !held ? [clamp((mouse[0] - k.x) / (W / 2), -1, 1), clamp((mouse[1] - k.y) / (H / 2), -1, 1)] : [0, 0];
      aim[0] += (to[0] - aim[0]) * ease; aim[1] += (to[1] - aim[1]) * ease;
      const spun = enter === 'spin' ? -4 * Math.PI * (1 - Math.min(1, k.age / 1.35)) ** 3 : 0;
      k.q.multiply(q1.setFromAxisAngle(X, -aim[1] * follow)); k.q.multiply(q1.setFromAxisAngle(Y, aim[0] * follow));
      k.q.multiply(q1.setFromAxisAngle(Zv, lean)); k.q.multiply(q1.setFromAxisAngle(X, tilt + live * sway * .35 * Math.sin(time * .5 + 1)));
      k.q.multiply(q1.setFromAxisAngle(Y, turn + live * sway * Math.sin(time * .7) + spun + k.turn + (spin === 'once' ? once() : 0) + (enter === 'bounce' ? 3 * (1 - Math.min(1, k.age / .84)) ** 2 : 0)));
    }
    function draw(dt = 0) {
      for (const k of list) {
        if (panel) {
          const back = k.z < Z0, dx = Math.abs(k.x - panel.x * W) - panel.w * W / 2, dy = Math.abs(k.y + panel.y * H) - panel.h * H / 2;
          k.hidden = back && dx < 0 && dy < 0; k.dull = back && dx < D && dy < D;       // no hand can reach it, and no star shines through the paper
        }
        const roll = clamp(-line.lean(k.s), -1.1, 1.1) * .85;
        k.q.setFromAxisAngle(X, k.lx); k.q.multiply(q1.setFromAxisAngle(Y, k.ly)); if (pose) { hang(k, dt); coins.place(k, D, dt, B || W * .06); continue; }
        if (spin === 'chart') { k.q.multiply(q1.setFromAxisAngle(X, .05)); k.q.multiply(q1.setFromAxisAngle(Y, -k.i * FEEL.phase - turned() + k.turn + (1 - k.grow) * 1.6)); coins.place(k, D, dt, W * .06); continue; }
        k.q.multiply(q1.setFromAxisAngle(Zv, roll));
        k.q.multiply(q2.setFromAxisAngle(X, .2 + (size && calm.matches ? 0 : .07) * Math.sin(time * .7 + k.seed)));
        k.q.multiply(q2.setFromAxisAngle(Y, k.i * FEEL.phase + time * FEEL.spin * (calm.matches ? 0 : 1) + k.turn));
        coins.place(k, D, dt);
      }
      coins.placed();
      renderer.render(scene, camera);
    }

    /* ---------- Run ---------- */
    let then = 0, raf = 0;
    function frame(now) {
      raf = requestAnimationFrame(frame);
      const dt = clamp((now - then) / 1000, 0, .05); then = now; if (!dt) return;
      if (mouse && !held) { over = coinAt(mouse[0], mouse[1]); stage.classList.toggle('is-over', !!over); }
      const n = Math.ceil(dt * 240); for (let i = 0; i < n; i++) step(dt / n);     // exactly the time that passed, on any refresh rate
      draw(dt);
    }
    const refit = () => { resize(); draw(); };      // redrawn at once: resizing a canvas blanks it
    resize(); if (enter && !calm.matches) arrive();
    if (size && calm.matches) { for (let i = 0; i < 480; i++) step(1 / 120); draw(1); } else draw();      // with motion reduced a card is settled before it is seen
    on(window, 'resize', refit);
    const ro = new ResizeObserver(refit); ro.observe(stage); undo.push(() => ro.disconnect(), () => cancelAnimationFrame(raf));
    raf = requestAnimationFrame((t) => { then = t; raf = requestAnimationFrame(frame); });
    return {
      /* the word pressed: the whole arch hops, most in the middle */
      bounce() { for (const k of list) k.vy += (calm.matches ? 120 : 760) * Math.exp(-(((k.s - .5) / .3) ** 2)); if (pose) for (const k of list) k.w += 7; sound.twang(.5, 0); },
      destroy: clear,
      /* "Play" can sit under a coin: a pull that ends over it is not a press */
      get busy() { return !!(eatClick || held); },
    };
  }
}
