/* One large struck coin, and one thing a hand does to it (play/coin-cards.html).

   lamp   the coin lies in the dark, and the hand is the light
   toss   the coin is flicked up, turning, and comes down heads or tails
   scratch  the card is a scratch card with a year on it, and the coin is what to scratch it
            with. The foil grows back until the year on it is over
   shove  the coin lies loose on the card. It slides where it is thrown, and the
          letters it meets are pushed out of its way and come back

   The coin is coin.js; the motion is worked out here, as in arch.js. Units are CSS
   pixels, with the origin in the middle and y upwards. */

import * as T from 'three';
import { SFX } from '../preloader/sfx.js';
import { makeCoins } from './coin.js';
import { makeFoil } from './foil.js';

const TAU = Math.PI * 2;
const SPARKS = 80, SHELL = 20;       // the small coins of the fireworks, and how many go up together
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
const tink = (v, pan = 0) => SFX.tink(v, 350 + clamp(pan, -.5, .5) * 160);
const wake = () => { try { SFX.init(); SFX.resume(); } catch (e) { /* silent is fine */ } };

/* act      'lamp', 'toss' or 'shove'
   size     the coin's diameter, and at [x, y] its middle, right and down, as shares of the
            stage's width and height
   medal    see coin.js
   letters  shove: a selector for the letters it can push
   enter    whether it arrives, or is there from the start
   onSay    toss: told 'up' as it leaves, then 'heads' or 'tails'.
            scratch: 'new' when the foil is off, 'back' when it has grown again
   left     scratch: how many ms are left of the old one

   Resolves to the coin, or to null if it was taken away while loading. */
export async function mountCoin(stage, { act, size, at = [.5, .5], medal, shade = true, letters, enter, signal, onSay = () => {}, left = () => 1 }) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const undo = [], gone = () => signal && signal.aborted;
  const on = (el, type, fn, opt) => { el.addEventListener(type, fn, opt); undo.push(() => el.removeEventListener(type, fn, opt)); };
  const canvas = document.createElement('canvas'); canvas.className = 'arch__coins'; canvas.setAttribute('aria-hidden', 'true');
  const clear = () => { undo.splice(0).reverse().forEach((f) => f()); canvas.remove(); };
  if (signal) signal.addEventListener('abort', clear, { once: true });
  if (gone()) return null;
  stage.appendChild(canvas);
  try { return await build(); } catch (e) { clear(); throw e; }

  async function build() {
    const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
    undo.push(() => { renderer.dispose(); renderer.forceContextLoss(); });
    renderer.setClearColor(0, 0);
    const scene = new T.Scene(), camera = new T.PerspectiveCamera(30, 1, 100, 6000);
    const coins = await makeCoins(renderer, scene, gone, { medal, shade, most: act === 'scratch' ? 1 + SPARKS : 1 });
    const foil = act === 'scratch' ? await makeFoil(renderer, scene) : null;
    if (!coins || gone()) return null;
    coins.count = act === 'scratch' ? 1 + SPARKS : 1;

    let W = 1, H = 1, D = 1, CAM = 2600, Z0 = 60, time = 0, held = false, pid = null, mouse = null;
    const home = { x: 0, y: 0 };
    const k = { i: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, q: new T.Quaternion(), layer: 0, glint: 0, roll: 0, grow: 1, dull: true, spin: 0, w: 0 };
    const hand = { x: 0, y: 0, ox: 0, oy: 0, moved: 0, since: 0, trail: [] };
    const X = new T.Vector3(1, 0, 0), Y = new T.Vector3(0, 1, 0), Zv = new T.Vector3(0, 0, 1), q1 = new T.Quaternion();
    const turn = (axis, a) => k.q.multiply(q1.setFromAxisAngle(axis, a));

    /* ---------- lamp ---------- */
    const lamp = { x: 0, y: 0, tx: 0, ty: 0, flare: 0, last: -9 };
    const Lamp = {
      place() { k.x = home.x; k.y = home.y; if (!time) { lamp.x = (enter && !calm ? -.75 : -.2) * W; lamp.y = .12 * H; } },
      step(dt) {
        const to = held || mouse ? [hand.x, hand.y] : null;
        if (to) { [lamp.tx, lamp.ty] = to; lamp.last = time; }
        else if (time - lamp.last > 1.4 && !calm) {                 // nobody is holding it: it wanders along the words
          lamp.tx = W * .34 * Math.sin(time * .55 - .9); lamp.ty = H * .15 * Math.sin(time * .83 + .4);
        } else if (calm && lamp.last < 0) { lamp.tx = -.2 * W; lamp.ty = .12 * H; }
        const ease = calm ? 1 : 1 - Math.exp(-dt * (to ? 9 : 2.2)); lamp.x += (lamp.tx - lamp.x) * ease; lamp.y += (lamp.ty - lamp.y) * ease;
        lamp.flare += ((held ? 1 : 0) - lamp.flare) * (1 - Math.exp(-dt * 6));
      },
      pose() {
        const up = calm ? 1 : enter ? smooth(.1, .9, time) : 1, f = lamp.flare;
        coins.light.lamp.value.set(lamp.x, lamp.y, Z0 + W * (.15 + .22 * f), medal.lamp * up * (1 + .5 * f)); coins.light.reach.value = W * (.235 + .3 * f);
        turn(X, -lamp.y / H * .10); turn(Y, lamp.x / W * .12);
      },
      grab: () => true,
      drop() { tink(.25, lamp.x / W); },
      press() { held = true; setTimeout(() => { held = false; }, 700); },
    };

    /* ---------- toss ---------- */
    const fly = { on: false, t: 0, long: 1.5, from: 0, by: 0, high: 1, side: 0, knock: 9, first: false };
    const Toss = {
      place() { if (!fly.on && !held) { k.x = home.x; k.y = home.y; } },
      toss(power = .7) {
        if (fly.on) return;
        const heads = Math.random() < .5, now = Math.round(k.spin / Math.PI), turns = 5 + Math.round(power * 3);      // half turns
        let by = turns; if (((now + by) % 2 === 0) !== heads) by++;
        Object.assign(fly, { on: true, t: 0, from: now * Math.PI, by: by * Math.PI, long: 1.15 + .5 * power, high: .24 + .2 * power, side: clamp(k.vx / W, -.5, .5) * .25, x: k.x, y: k.y });
        onSay('up'); tink(1); SFX.whoosh();
        if (calm) { fly.t = fly.long; }
      },
      step(dt) {
        fly.knock += dt;
        if (fly.on) {
          fly.t += dt; const p = Math.min(1, fly.t / fly.long), arc = 4 * p * (1 - p);
          k.spin = fly.from + fly.by * (p * (1.12 - .12 * p));
          k.x = fly.x + (home.x - fly.x) * smooth(0, .6, p) + W * fly.side * arc; k.y = fly.y + (home.y - fly.y) * smooth(0, .6, p) + H * fly.high * arc; k.z = Z0 + W * .66 * arc;
          if (p === 1) { fly.on = false; fly.knock = 0; k.spin = (Math.round(k.spin / Math.PI) % 2) * Math.PI; k.vx = k.vy = 0; k.z = Z0; if (!fly.first) onSay(k.spin ? 'tails' : 'heads'); fly.first = false; tink(1, 0); SFX.tink(.7, 330); }
          return;
        }
        const to = held ? [home.x + (hand.x - hand.ox) * .35, home.y + (hand.y - hand.oy) * .35] : [home.x, home.y], w = 16;
        k.vx += dt * (w * w * (to[0] - k.x) - 1.5 * w * k.vx); k.vy += dt * (w * w * (to[1] - k.y) - 1.5 * w * k.vy); k.x += dt * k.vx; k.y += dt * k.vy; k.z = Z0;
      },
      pose() {
        const live = calm ? 0 : 1, a = Math.exp(-fly.knock * 3.6) * .20 * live, look = mouse && !fly.on && live ? 1 : 0;      // it rocks as it comes to rest
        lamp.x += ((look ? hand.x / W : 0) - lamp.x) * .08; lamp.y += ((look ? hand.y / H : 0) - lamp.y) * .08;
        turn(X, -.16 + a * Math.cos(fly.knock * 19) - lamp.y * .35 + live * .03 * Math.sin(time * .8)); turn(Y, a * Math.sin(fly.knock * 16) + lamp.x * .4 + live * .05 * Math.sin(time * .6)); turn(X, -k.spin); turn(Zv, k.spin && Math.round(k.spin / Math.PI) % 2 ? Math.PI : 0);
      },
      grab: () => Math.hypot(hand.x - k.x, hand.y - k.y) < D * .52 && !fly.on,
      drop(vx, vy) { Toss.toss(clamp(Math.max(vy / 1600, 0) * 1440 / W, .25, 1)); },
      press: () => Toss.toss(),
    };

    /* ---------- shove ---------- */
    let type = [];
    const measure = () => {
      const s = stage.getBoundingClientRect(), g = document.createElement('canvas').getContext('2d');
      type = [...stage.querySelectorAll(letters)].map((el, i) => {
        const old = type[i] || { x: 0, y: 0, a: 0, vx: 0, vy: 0, va: 0 }; el.style.transform = 'none';
        const b = el.getBoundingClientRect(), css = getComputedStyle(el); g.font = `${css.fontStyle} ${css.fontWeight} ${css.fontSize} ${css.fontFamily}`;
        const m = g.measureText(el.textContent), line = b.top - s.top + (b.height - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + m.fontBoundingBoxAscent, left = b.left - s.left;
        const l = left - m.actualBoundingBoxLeft, r = left + m.actualBoundingBoxRight, t = line - m.actualBoundingBoxAscent, d = line + m.actualBoundingBoxDescent;
        el.style.transformOrigin = `${(l + r) / 2 - left}px ${(t + d) / 2 - (b.top - s.top)}px`;
        return { ...old, el, row: el.parentElement, hx: (l + r) / 2 - W / 2, hy: H / 2 - (t + d) / 2, w: (r - l) / 2 * .86, h: (d - t) / 2 * .9 };
      });
    };
    const Shove = {
      place(fresh) { measure(); if (fresh) { k.x = home.x; k.y = home.y; if (enter && !calm) { k.x = W * .5 + D * .7; k.y = home.y + H * .10; k.wait = .55; k.go = true; k.spin = -1.75; } } else { k.x = clamp(k.x, -W / 2, W / 2); k.y = clamp(k.y, -H / 2, H / 2); } },
      step(dt) {
        if (k.wait > 0) { k.wait -= dt; return; }
        if (held) {
          const w = 30; k.vx += dt * (w * w * (hand.x + hand.ox - k.x) - 2 * w * k.vx); k.vy += dt * (w * w * (hand.y + hand.oy - k.y) - 2 * w * k.vy);
        } else if (k.go) {                                        // the way in: straight through, slowing as it goes
          const w = 4.6; k.vx += dt * (w * w * (home.x - k.x) - 1.9 * w * k.vx); k.vy += dt * (w * w * (home.y - k.y) - 1.9 * w * k.vy); if (Math.hypot(k.x - home.x, k.y - home.y) < 2 && Math.hypot(k.vx, k.vy) < 8) k.go = false;
        } else { const f = Math.exp(-dt * (calm ? 30 : 1.5)); k.vx *= f; k.vy *= f; }
        k.x += dt * k.vx; k.y += dt * k.vy;
        const ex = W / 2 - D * .30, ey = H / 2 - D * .30;                       // it may hang over the side, not leave
        if (!k.go) { for (const [p, v, e] of [['x', 'vx', ex], ['y', 'vy', ey]]) if (Math.abs(k[p]) > e) { if (!held && k[v] * k[p] > 0) { if (Math.abs(k[v]) > 120) tink(clamp(Math.abs(k[v]) / 1500, .15, 1), k.x / W); k[v] *= -.55; } if (!held) k[p] = Math.sign(k[p]) * e; } }
        k.w += (-(k.vx) / (D * .9) - k.w) * (1 - Math.exp(-dt * 3)); k.spin += dt * k.w * (calm ? 0 : 1);

        const R = D * .505;
        for (const c of type) {
          let fx = -c.x * 95, fy = -c.y * 95, fa = -c.a * 80;                     // home again
          const px = c.hx + c.x, py = c.hy + c.y, nx = clamp(k.x, px - c.w, px + c.w), ny = clamp(k.y, py - c.h, py + c.h);
          let dx = nx - k.x, dy = ny - k.y, d = Math.hypot(dx, dy), deep = R - d;
          if (d < 1) { dx = px - k.x || 1; dy = py - k.y; d = Math.hypot(dx, dy); deep = R; }
          if (deep > 0) {
            dx /= d; dy /= d; const s = 2600 * Math.min(deep, R * .8); fx += dx * s; fy += dy * s;
            fa += ((nx - px) * dy - (ny - py) * dx) / (c.w * c.w + c.h * c.h) * s * .55;
            const into = (k.vx - c.vx) * dx + (k.vy - c.vy) * dy; if (into > W * .25 && time - (c.hit || -9) > .12) { c.hit = time; tink(clamp(into / W / 2.4, .08, .5), px / W); }
            if (!held && !k.go && Math.hypot(k.vx, k.vy) > W * .06) { k.vx -= dx * s * dt * .06; k.vy -= dy * s * dt * .06; }
          }
          c.fx = fx; c.fy = fy; c.fa = fa;
        }
        for (let i = 1; i < type.length; i++) {                                  // letters in a row keep out of each other
          const a = type[i - 1], b = type[i]; if (a.row !== b.row) continue;
          const rest = b.hx - a.hx, over = rest * .93 - (rest + b.x - a.x), beside = 1 - smooth(.5, 1.4, Math.abs(a.y - b.y) / a.h);      // less the further one has been pushed out of the row
          if (over > 0) { a.fx -= over * 420 * beside; b.fx += over * 420 * beside; }
        }
        for (const c of type) { const f = Math.exp(-dt * 15); c.vx = (c.vx + dt * c.fx) * f; c.vy = (c.vy + dt * c.fy) * f; c.va = (c.va + dt * c.fa) * f; c.x += dt * c.vx; c.y += dt * c.vy; c.a = clamp(c.a + dt * c.va, -.9, .9); }
      },
      pose() {
        for (const c of type) c.el.style.transform = `translate(${c.x.toFixed(2)}px, ${(-c.y).toFixed(2)}px) rotate(${(-c.a).toFixed(4)}rad)`;
        turn(X, clamp(-k.vy / W * .10, -.3, .3) - .05); turn(Y, clamp(k.vx / W * .10, -.3, .3) + .07); turn(Zv, k.spin - .12);
      },
      grab: () => Math.hypot(hand.x - k.x, hand.y - k.y) < D * .52,
      drop(vx, vy) { k.go = false; const s = Math.hypot(vx, vy), top = W * 3.2, f = s > top ? top / s : 1; k.vx = vx * f; k.vy = vy * f; },
      press() { const a = Math.random() * TAU; k.go = false; k.vx = Math.cos(a) * W * 1.5; k.vy = Math.sin(a) * W; tink(.6, k.x / W); },
    };
    /* ---------- scratch ----------
       The coin is the nought of the year, and what the card is scratched with. */
    const bits = act === 'scratch' ? Array.from({ length: SPARKS }, (_, n) => ({ i: n + 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, d: 1, t: 9, life: 1, wait: 0, a: 0, wa: 0, q: new T.Quaternion(), ax: new T.Vector3(1, 0, 0), layer: 0, glint: 0, roll: 0, grow: 0, dull: false })) : [];
    const year = { on: false, since: 0, next: 0, shell: 0, over: false, bare: 0, look: 0, tick: 0, path: null, step: 0, px: null, py: null, sound: 0, lift: 0, idle: 0 };
    const shell = (x, y, big) => {                 // a ring of coins thrown out from one place
      const at0 = (year.shell++ % (SPARKS / SHELL)) * SHELL, lean = Math.random() * TAU;
      for (let n = 0; n < SHELL; n++) {
        const b = bits[at0 + n], a = lean + n / SHELL * TAU + (Math.random() - .5) * .3, v = W * (n % 3 ? .46 + Math.random() * .30 : .20 + Math.random() * .2) * big;      // one in three stays nearer the middle
        Object.assign(b, { x, y, z: Z0 + D * .1, vx: Math.cos(a) * v, vy: Math.sin(a) * v + W * .16, vz: W * (Math.random() * .75 - .08), d: W * (.020 + Math.random() * .032) * big, t: 0, wait: Math.random() * .05, life: 1.7 + Math.random() * .7, a: Math.random() * TAU, wa: 5 + Math.random() * 9 });
        b.ax.set(Math.random() - .5, Math.random() - .5, (Math.random() - .5) * .5).normalize();
      }
      tink(.8, x / W); for (let n = 1; n < 4; n++) setTimeout(() => { if (!gone()) tink(.3, x / W + (Math.random() - .5) * .4); }, n * 70);
    };
    /* the ways the coin goes by itself, in shares of the card: one scratch as it arrives, and the whole card at midnight */
    const IN = [[1.2, .10], [.93, .20], [.70, .66], [.60, .80], [.47, .62]], ALL = [[.36, .5], [.10, .18], [.04, .80], [.22, .20], [.24, .84], [.46, .18], [.50, .84], [.68, .18], [.72, .84], [.88, .18], [.96, .82], [.80, .40], [.50, .5]];
    const Scratch = {
      place(fresh) {
        if (!held && !year.path) { k.x = home.x; k.y = home.y; }
        foil.uniforms.slot.value.set(at[0], 1 - at[1]);
        if (!fresh) return;
        if (left() <= 0) { year.over = year.on = true; year.bare = 1; year.next = 1e9; setTimeout(() => { if (!gone()) onSay('new'); }); }
        else if (enter && !calm) { k.x = (IN[0][0] - .5) * W; k.y = (.5 - IN[0][1]) * H; Scratch.go(IN, 1.5); }
        else for (let n = 1; n < IN.length - 1; n++) foil.rub(...IN[n - 1], ...IN[n], .17);
      },
      go(path, speed) { year.path = path; year.step = 1; year.speed = speed; year.px = null; },
      open(on, why) {
        if (year.on === on) return; year.on = on; year.since = time; year.next = time + .12; onSay(on ? 'new' : why || 'back');
        if (on) SFX.whoosh(); else { tink(.5, home.x / W); }
      },
      step(dt) {
        const gap = left();
        if (!year.over && gap <= 0) {                                   // it is the new year: the coin does the rest itself, and the foil does not come back
          year.over = true; if (!year.on) { if (calm) Scratch.open(true); else if (!held) Scratch.go(ALL, 3.4); } try { SFX.complete(); } catch (e) { /* no audio here */ }
        }
        if (!year.over && gap < 10000 && !year.on) { const n = Math.ceil(gap / 1000); if (n !== year.tick) { year.tick = n; k.w += 2.4; tink(.45, home.x / W); } }
        if (year.on && !year.over && !held && !year.path && time - year.since > (calm ? 2.5 : 5)) { Scratch.open(false); foil.renew(); }

        let to = [home.x, home.y], stiff = 11, rub = false;
        if (held) { to = [hand.x + hand.ox, hand.y + hand.oy]; stiff = 34; rub = true; year.path = null; }
        else if (year.path) {
          const [px, py] = year.path[year.step], gx = (px - .5) * W, gy = (.5 - py) * H; const d = Math.hypot(gx - k.x, gy - k.y), v = year.speed * W;
          if (d < v * dt * 2) { year.step++; if (year.step >= year.path.length) { year.path = null; if (year.over) Scratch.open(true); } }
          else { const e = 1 - Math.exp(-dt * 26); k.vx += ((gx - k.x) / d * v - k.vx) * e; k.vy += ((gy - k.y) / d * v - k.vy) * e; }
          k.x += dt * k.vx; k.y += dt * k.vy; rub = true;
        }
        if (!year.path || held) { k.vx += dt * (stiff * stiff * (to[0] - k.x) - 1.7 * stiff * k.vx); k.vy += dt * (stiff * stiff * (to[1] - k.y) - 1.7 * stiff * k.vy); k.x += dt * k.vx; k.y += dt * k.vy; }
        year.lift += ((held || year.path ? 1 : 0) - year.lift) * (1 - Math.exp(-dt * 9)); k.z = Z0 + W * .03 * year.lift;
        k.w += (-k.vx / D * .8 - 0 * k.w) * dt * 6 - k.w * dt * 3.2 - Math.sin(k.spin) * dt * (held || year.path ? 0 : 14); k.spin += dt * k.w * (calm ? 0 : 1);

        if (rub && !year.on) {                                         // the edge that is down is the one that rubs
          const x = k.x / W + .5, y = .5 - (k.y - D * .16) / H;
          if (year.px === null) { year.px = x; year.py = y; }
          const far = Math.hypot((x - year.px) * W, (y - year.py) * H);
          if (far > W * .006) {
            foil.rub(year.px, year.py, x, y, .175); year.px = x; year.py = y;
            for (let n = 0; n < 2; n++) if (Math.random() < .6) flake(k.x + (Math.random() - .5) * D * .7, k.y - D * (.16 + Math.random() * .3));
            if (time - year.sound > .05) { year.sound = time; tink(.05 + Math.min(.16, far / W * 2), x - .5); }
          }
          if (time > year.look) { year.look = time + .2; if (foil.done() > (year.over ? .30 : .64)) Scratch.open(true); }
        } else year.px = null;

        const bare = year.on ? 1 : 0; year.bare = calm ? bare : bare ? Math.min(1, year.bare + dt / 1.1) : Math.max(0, year.bare - dt / .8);
        if (year.on && !calm && time > year.next) {
          const sky = [[at[0] - .5, 0], [.30, .16], [-.36, .15], [.05, -.12], [.38, -.10], [-.12, .20]][year.shell % 6];
          shell(sky[0] * W, sky[1] * W, year.shell % 6 ? .85 : 1.2); year.next = time + .6; if (time - year.since > 3) year.next = year.over ? time + 5 + Math.random() * 4 : 1e9;
        }
        for (const b of bits) {
          if (b.t >= b.life) { b.grow = 0; continue; } if (b.wait > 0) { b.wait -= dt; continue; }
          b.t += dt; const f = Math.exp(-dt * 1.5); b.vx *= f; b.vy = b.vy * f - dt * W * .62; b.vz *= f; b.x += dt * b.vx; b.y += dt * b.vy; b.z = Math.min(b.z + dt * b.vz, CAM * .5); b.a += dt * b.wa;
          b.grow = smooth(0, .12, b.t) * (1 - smooth(b.life - .45, b.life, b.t));
        }
        fall(dt);
      },
      pose() {
        const u = foil.uniforms, live = calm ? 0 : 1; u.time.value = 4 + time * live; u.bare.value = year.bare;
        const lx = mouse && live ? hand.x / W : 0, ly = mouse && live ? hand.y / H : 0; lamp.x += (lx - lamp.x) * .08; lamp.y += (ly - lamp.y) * .08; u.hand.value.set(lamp.x, lamp.y);
        const l = year.lift * live; turn(X, .42 * l + clamp(-k.vy / W * .10, -.25, .25) * live - lamp.y * .2); turn(Y, clamp(k.vx / W * .12, -.3, .3) * live + lamp.x * .25 + live * .05 * Math.sin(time * .7)); turn(Zv, k.spin - .08);
        for (const b of bits) { b.q.setFromAxisAngle(b.ax, b.a); coins.place(b, b.d, 1 / 60); }
      },
      /* anywhere on the card: the coin comes to the hand */
      grab: () => !year.path || year.over === false,
      drop() { if (hand.moved < 6 && !year.on) tink(.4, k.x / W); },
      press() { if (year.on) { if (!calm) { year.next = time; year.since = time; } } else if (calm) Scratch.open(true); else { Scratch.go(ALL, 3); } },
    };
    /* flecks of foil */
    const FLECKS = 140, fleck = act === 'scratch' ? Array.from({ length: FLECKS }, () => ({ x: 0, y: 0, vx: 0, vy: 0, t: 9 })) : []; let nextFleck = 0, dust = null;
    if (act === 'scratch') {
      const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(new Float32Array(FLECKS * 3), 3)); geo.setAttribute('kind', new T.BufferAttribute(Float32Array.from({ length: FLECKS * 2 }, () => Math.random()), 2));
      dust = new T.Points(geo, new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { big: { value: 1 } },
        vertexShader: 'attribute vec2 kind; uniform float big; varying vec2 k; varying float a; void main(){ k=kind; a=position.z; gl_Position=projectionMatrix*viewMatrix*vec4(position.xy,1.,1.); gl_PointSize=big*(.35+kind.x)*step(.001,a); }',
        fragmentShader: 'varying vec2 k; varying float a; void main(){ vec2 p=gl_PointCoord-.5; float t=k.y*6.28+a*5.; p=mat2(cos(t),-sin(t),sin(t),cos(t))*p; if(abs(p.x)>.42||abs(p.y)>.16+.12*k.x) discard; gl_FragColor=vec4(mix(vec3(.82,.09,.2),vec3(1.,.9,.86),step(.62,k.y)),smoothstep(0.,.25,a)); }' }));
      dust.frustumCulled = false; dust.renderOrder = -2; scene.add(dust);
    }
    function flake(x, y) { Object.assign(fleck[nextFleck++ % FLECKS], { x, y, vx: k.vx * .25 + (Math.random() - .5) * W * .3, vy: k.vy * .2 + Math.random() * W * .22, t: 0 }); }
    function fall(dt) {
      const p = dust.geometry.attributes.position; dust.material.uniforms.big.value = W * .016 * renderer.getPixelRatio();
      fleck.forEach((f, n) => { if (f.t < 1.1) { f.t += dt; f.vy -= dt * W * 1.5; f.x += dt * f.vx; f.y += dt * f.vy; } p.setXYZ(n, f.x, f.y, f.t < 1.1 ? 1.1 - f.t : 0); }); p.needsUpdate = true;
    }
    const play = { lamp: Lamp, toss: Toss, shove: Shove, scratch: Scratch }[act];

    /* ---------- Size ---------- */
    function resize() {
      const w = stage.clientWidth, h = stage.clientHeight, ratio = Math.min(devicePixelRatio || 1, 2); if (!w || !h || (w === W && h === H && ratio === renderer.getPixelRatio())) return;
      const fresh = W === 1, by = w / W; if (!fresh) for (const p of ['x', 'y', 'vx', 'vy']) k[p] *= by;
      W = w; H = h; renderer.setPixelRatio(ratio); renderer.setSize(W, H, false);
      D = W * size; CAM = 2600 * W / 1440; Z0 = act === 'shove' ? D * .10 : D * .22; k.z = Z0; home.x = (at[0] - .5) * W; home.y = (.5 - at[1]) * H;
      camera.near = CAM / 26; camera.far = CAM * 2.4; camera.aspect = W / H; camera.fov = 2 * Math.atan(H / 2 / CAM) * 180 / Math.PI; camera.position.z = CAM + Z0; camera.updateProjectionMatrix();
      play.place(fresh);
    }

    /* ---------- Hand ---------- */
    const where = (e) => { const r = stage.getBoundingClientRect(); hand.x = e.clientX - r.left - W / 2; hand.y = H / 2 - (e.clientY - r.top); };
    const over = () => stage.classList.toggle('is-over', act === 'lamp' || act === 'scratch' || play.grab());
    on(stage, 'pointerdown', (e) => {
      wake(); if (held || e.button) return; where(e); if (!play.grab()) return;
      e.preventDefault(); stage.setPointerCapture(e.pointerId); pid = e.pointerId; held = true; hand.moved = 0; hand.trail = [[e.timeStamp, hand.x, hand.y]];
      if (act === 'scratch') { const on = Math.hypot(hand.x - k.x, hand.y - k.y) < D * .52; hand.ox = on ? k.x - hand.x : 0; hand.oy = on ? k.y - hand.y : D * .16; year.px = null; }
      else if (act === 'shove') { hand.ox = k.x - hand.x; hand.oy = k.y - hand.y; k.go = false; k.wait = 0; } else { hand.ox = hand.x; hand.oy = hand.y; }
      stage.classList.add('is-held');
    }, true);
    on(stage, 'pointermove', (e) => {
      const { x, y } = hand; if (held && pid !== null && e.pointerId !== pid) return; where(e); if (e.pointerType === 'mouse') { mouse = true; if (!held) over(); }
      if (held) { hand.moved += Math.hypot(hand.x - x, hand.y - y); hand.trail.push([e.timeStamp, hand.x, hand.y]); while (hand.trail.length > 2 && e.timeStamp - hand.trail[0][0] > 90) hand.trail.shift(); }
    });
    on(stage, 'pointerleave', () => { mouse = null; stage.classList.remove('is-over'); });
    on(stage, 'contextmenu', (e) => e.preventDefault());
    for (const t of ['pointerup', 'click', 'keydown']) on(window, t, wake, true);
    const drop = (e) => {
      if (e.pointerId !== pid) return; pid = null; held = false; stage.classList.remove('is-held');
      const a = hand.trail[0], b = hand.trail[hand.trail.length - 1], s = (b[0] - a[0]) / 1000, still = e.timeStamp - b[0] > 90 || s < .008; play.drop(still ? 0 : (b[1] - a[1]) / s, still ? 0 : (b[2] - a[2]) / s);
    };
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) on(stage, t, drop);

    /* ---------- Run ---------- */
    function draw(dt) { k.q.identity(); play.pose(); coins.place(k, D, dt, D * .2); coins.placed(); renderer.render(scene, camera); }
    let then = 0, raf = 0;
    function frame(now) {
      raf = requestAnimationFrame(frame); const dt = clamp((now - then) / 1000, 0, .05); then = now; if (!dt) return;
      const n = Math.ceil(dt * 240); for (let i = 0; i < n; i++) { time += dt / n; play.step(dt / n); }
      draw(dt);
    }
    resize();
    if (act === 'toss' && enter && !calm) { Object.assign(fly, { on: true, t: 0, from: 0, by: 4 * Math.PI, long: 1.15, high: .34, side: 0, x: home.x, y: -H * .5 - D * .6, first: true }); k.y = fly.y; }
    if ((!enter || calm) && act !== 'scratch') for (let i = 0; i < 2400; i++) { time += 1 / 240; play.step(1 / 240); }        // settled before it is seen
    draw(0);
    const ro = new ResizeObserver(() => { resize(); draw(0); }); ro.observe(stage); undo.push(() => ro.disconnect(), () => cancelAnimationFrame(raf), () => type.forEach((c) => { c.el.style.transform = ''; }));
    raf = requestAnimationFrame((t) => { then = t; raf = requestAnimationFrame(frame); });
    /* the coin as it stands, at another size. It has to be read before this returns: the
       canvas is wiped once the browser has shown it. */
    function picture(w, h, read) {
      const ratio = renderer.getPixelRatio(); renderer.setPixelRatio(1); renderer.setSize(w, h, false); draw(0);
      try { read(canvas); } finally { renderer.setPixelRatio(ratio); renderer.setSize(W, H, false); draw(0); }
    }
    return { picture, bounce: () => play.press(), destroy: clear, get busy() { return held; } };
  }
}
