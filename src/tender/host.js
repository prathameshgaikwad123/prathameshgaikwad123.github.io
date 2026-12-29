/* What a world is given to work with, and what is taken care of for it: the size of the screen, the hand,
   the clock, canvases that stay sharp, words, buttons, sound, and clearing all of it away afterwards.

   A world is one file in worlds/, whose default export is a function: (host) => controller, or a promise of one.
   See the notes on each part below. */

import { makeGl } from './gl.js';
import coinUrl from './art/coin.webp';
import tumbleUrl from './art/tumble.webp';
import headsUrl from '../cards/coin-heads.webp';

const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
/* the same curve whatever the frame rate: moves a towards b, k per second */
const ease = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const maths = { TAU, clamp, mix, ease, smooth };

/* pictures are fetched once for all the worlds */
const pictures = new Map();
export const picture = (url) => { if (!pictures.has(url)) { const i = new Image(); i.src = url; pictures.set(url, i.decode().then(() => i)); } return pictures.get(url); };

/* '₹1,00,000': money written the way it is written here */
export const rupees = (n) => `₹${Math.round(n).toLocaleString('en-IN')}`;

export function makeHost(el, { id, calm = false, sound, session, seed = 0, still = false, flatOnly = false, onShake = () => {} }) {
  const undo = [], canvases = [], hands = new Map();
  let world = null, shook = 0, seedling = seed || Math.floor(Math.random() * 1e9);

  const host = {
    ...maths, el, id, sound, session, picture, rupees,
    calm,                                                     // the visitor has asked for less motion: be still until touched, then move gently and briefly
    coarse: matchMedia('(pointer: coarse)').matches,          // a finger rather than a mouse
    w: 0, h: 0,                                               // the screen, in CSS px. (0,0) is its top left
    narrow: false,                                            // a phone held upright
    unit: 0,                                                  // a hundredth of the shorter side, for sizing things that should suit any screen
    px: 1,                                                    // device pixels to a CSS px, on 2D canvases
    fine: 1,                                                  // the same on WebGL canvases; it goes down by itself on a slow device
    t: 0,                                                     // seconds since the world opened
    hand: { x: 0, y: 0, vx: 0, vy: 0, over: false, down: false },   // the mouse or the first finger. over: is it there at all
    art: { coin: coinUrl, tumble: tumbleUrl, heads: headsUrl },     // the PG coin: lit, with a clear ground; turned in 32 steps; and its relief, for a shader

    /* chance: 0 to 1, or between a and b. The same every time in a test */
    rand(a = 0, b = 1) { seedling = (seedling + 0x6D2B79F5) | 0; let t = Math.imul(seedling ^ (seedling >>> 15), 1 | seedling); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return a + (((t ^ (t >>> 14)) >>> 0) / 4294967296) * (b - a); },
    pick(list) { return list[Math.floor(host.rand(0, list.length))]; },

    /* ---------- canvases ----------
       Both fill the world and are kept the right size. Later ones lie on top; the words are above them all unless a canvas is asked for with { above: true }. */
    flat({ above = false, className = '' } = {}) {            // a 2D one. ctx is already scaled: draw in CSS px
      const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d'); canvas.className = `world__canvas ${className}`; canvas.setAttribute('aria-hidden', 'true'); if (above) canvas.style.zIndex = 3;
      el.insertBefore(canvas, words); const c = { canvas, ctx, fit() { canvas.width = Math.round(host.w * host.px); canvas.height = Math.round(host.h * host.px); ctx.setTransform(host.px, 0, 0, host.px, 0, 0); }, clear() { ctx.clearRect(0, 0, host.w, host.h); } };
      canvases.push(c); if (host.w) c.fit(); return c;
    },
    gl(options = {}) {                                        // a WebGL2 one, wrapped by gl.js; null where there is none
      if (flatOnly) return null; const canvas = document.createElement('canvas'); canvas.className = 'world__canvas'; canvas.setAttribute('aria-hidden', 'true'); if (options.above) canvas.style.zIndex = 3;
      const g = makeGl(canvas, options); if (!g) return null; el.insertBefore(canvas, words); const c = { canvas, fit() { canvas.width = Math.max(1, Math.round(host.w * host.fine)); canvas.height = Math.max(1, Math.round(host.h * host.fine)); } };
      canvases.push(c); if (host.w) c.fit(); undo.push(() => g.destroy()); return g;
    },
    /* for Three.js: an empty canvas, sized for you (canvas.width/height). Make the renderer with { canvas, antialias: true } and say host.after(() => { renderer.dispose(); renderer.forceContextLoss(); }) */
    canvas() { const canvas = document.createElement('canvas'); canvas.className = 'world__canvas'; canvas.setAttribute('aria-hidden', 'true'); el.insertBefore(canvas, words); const c = { canvas, fit() { canvas.width = Math.max(1, Math.round(host.w * host.fine)); canvas.height = Math.max(1, Math.round(host.h * host.fine)); } }; canvases.push(c); if (host.w) c.fit(); return canvas; },
    noGl: flatOnly,

    /* ---------- words ----------
       The name and the line are already on the page (host.name, host.line: real, selectable text, big and bold, bottom left).
       Place them differently in your own stylesheet. say() changes the line; it does nothing if it already says that. */
    say(text) { if (host.said === text) return; host.said = text; const old = line.lastElementChild, now = document.createElement('span'); now.textContent = text; line.append(now); if (old) { if (calm || still) old.remove(); else { old.className = 'is-gone'; now.className = 'is-new'; setTimeout(() => old.remove(), 420); } } },
    /* a real button, so that a keyboard and a screen reader can do it too. Returns the element */
    button(label, does, { quiet = false } = {}) { const b = document.createElement('button'); b.type = 'button'; b.className = `world__btn${quiet ? ' world__btn--quiet' : ''}`; b.textContent = label; b.addEventListener('click', (e) => { sound.wake(); does(e); }); acts.append(b); return b; },

    /* ---------- feel ---------- */
    shake(v = 1) { if (!calm) { shook = Math.max(shook, v); onShake(v); } },           // knocks the whole screen. 1 is a good thump
    buzz(ms = 12) { try { if (!calm && navigator.vibrate && host.coarse) navigator.vibrate(ms); } catch (e) { /* not allowed */ } },
    pan(x) { return clamp((x / (host.w || 1)) * 2 - 1, -1, 1) * .7; },                 // where on the screen, as left and right for a sound

    /* ---------- clearing up ---------- */
    after(fn) { undo.push(fn); return fn; },                                           // done when the world closes
    on(target, type, fn, options) { target.addEventListener(type, fn, options); undo.push(() => target.removeEventListener(type, fn, options)); },
    later(seconds, fn) { waits.push({ at: host.t + seconds, fn }); },                  // runs on the world's own clock, so it stops when the world does
  };
  const waits = [];

  /* ---------- the page ---------- */
  const words = document.createElement('div'); words.className = 'world__words';
  const name = document.createElement('h2'); name.className = 'world__name'; const line = document.createElement('p'); line.className = 'world__line'; line.setAttribute('aria-live', 'polite'); const acts = document.createElement('div'); acts.className = 'world__acts';
  words.append(name, line, acts); el.append(words); Object.assign(host, { words, name, line, acts });

  /* ---------- the coin, for 2D worlds ----------
     await host.coins() gives { draw }. draw(ctx, x, y, r, turn = 0, lean = 0): the PG coin at x, y with radius r.
     turn: radians round its upright axis (0 faces us, a quarter turn is edge on). lean: then the whole of it, round the line of sight. */
  host.coins = async () => {
    const [face, sheet] = await Promise.all([picture(coinUrl), picture(tumbleUrl)]);
    return { draw(ctx, x, y, r, turn = 0, lean = 0) {
      const k = r * 1.04, f = ((Math.round((turn / Math.PI) * 32) % 32) + 32) % 32; ctx.save(); ctx.translate(x, y); if (lean) ctx.rotate(lean);
      if (f === 0) ctx.drawImage(face, -k, -k, k * 2, k * 2); else ctx.drawImage(sheet, (f % 8) * 192, Math.floor(f / 8) * 192, 192, 192, -k, -k, k * 2, k * 2); ctx.restore();
    } };
  };

  /* ---------- type as a picture, for shaders and for things that land on letters ----------
     host.type(['Two', 'lines'], { size, weight = 700, w, h, x, y, align = 'left', lead = .92, track = -.05, color = '#fff', ground = null, blur = 0, scale = 1 }) gives a canvas w by h (CSS px, times scale) */
  host.type = (lines, { size, weight = 700, w = host.w, h = host.h, x = 0, y = 0, align = 'left', lead = .92, track = -.05, color = '#fff', ground = null, blur = 0, scale = 1 }) => {
    const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * scale)); c.height = Math.max(1, Math.round(h * scale)); const k = c.getContext('2d'); if (ground) { k.fillStyle = ground; k.fillRect(0, 0, c.width, c.height); } k.scale(scale, scale);
    k.font = `${weight} ${size}px 'Google Sans', system-ui, sans-serif`; if ('letterSpacing' in k) k.letterSpacing = `${track * size}px`; k.textAlign = align; k.textBaseline = 'alphabetic'; k.fillStyle = color; if (blur) k.filter = `blur(${blur * scale}px)`;
    [].concat(lines).forEach((l, i) => k.fillText(l, x, y + size * (.76 + i * lead))); return c;
  };

  /* ---------- the hand ---------- */
  const free = (e) => e.target.closest && e.target.closest('button, a, input, textarea, select, [data-free]');
  const now = () => (still ? host.t * 1000 : performance.now());
  const place = (e) => { const b = el.getBoundingClientRect(); return [(e.clientX - b.left) * (host.w / b.width || 1), (e.clientY - b.top) * (host.h / b.height || 1)]; };
  function follow(p, e) {
    const [x, y] = place(e), t = now(), dt = Math.max(1, t - p.at) / 1000; p.dx = x - p.x; p.dy = y - p.y; const k = Math.min(1, dt * 22);
    p.vx = mix(p.vx, p.dx / dt, k); p.vy = mix(p.vy, p.dy / dt, k); p.px = p.x; p.py = p.y; p.x = x; p.y = y; p.far += Math.hypot(p.dx, p.dy); p.at = t; return p;
  }
  /* each finger is { id, x, y, px, py, dx, dy, vx, vy (px a second), x0, y0 (where it began), far (how much ground it has covered), since (seconds it has been down), touch } */
  const make = (e) => { const [x, y] = place(e); return { id: e.pointerId, x, y, px: x, py: y, dx: 0, dy: 0, vx: 0, vy: 0, x0: x, y0: y, far: 0, at: now(), begun: host.t, touch: e.pointerType === 'touch', get since() { return host.t - this.begun; } }; };
  let hover = null;
  const share = (p, down, over) => Object.assign(host.hand, { x: p.x, y: p.y, vx: p.vx, vy: p.vy, down, over });
  host.on(el, 'pointerdown', (e) => { sound.wake(); if (free(e) || (e.pointerType === 'mouse' && e.button)) return; const p = make(e); hands.set(e.pointerId, p); try { el.setPointerCapture(e.pointerId); } catch (x) { /* gone already */ } if (hands.size === 1) share(p, true, true); if (world && world.down) world.down(p); });
  host.on(el, 'pointermove', (e) => {
    const p = hands.get(e.pointerId); if (p) { follow(p, e); if (p === hands.values().next().value) share(p, true, true); if (world && world.move) world.move(p); return; }
    if (e.pointerType === 'touch') return; if (!hover) hover = make(e); follow(hover, e); share(hover, false, true); if (world && world.hover) world.hover(hover);
  });
  const lift = (e) => { const p = hands.get(e.pointerId); if (!p) return; if (e.type === 'pointerup') { const quiet = now() - p.at; if (quiet > 90) { p.vx = 0; p.vy = 0; } } hands.delete(e.pointerId); if (!hands.size) share(p, false, !p.touch); if (world && world.up) world.up(p, e.type !== 'pointerup'); };
  host.on(el, 'pointerup', lift); host.on(el, 'pointercancel', lift); host.on(el, 'pointerleave', () => { if (!hands.size) { host.hand.over = false; hover = null; } });
  host.fingers = hands;                                       // all that are down now, for two at once

  /* ---------- run by the app ---------- */
  host.run = {
    async start(make2) { world = (await make2(host)) || {}; if (world.size) world.size(); return world; },
    size(w, h) {
      const old = host.w; Object.assign(host, { w, h, narrow: w < 700 && h > w, unit: Math.min(w, h) / 100 }); const d = Math.min(window.devicePixelRatio || 1, 2); host.px = d; if (!old) host.fine = Math.min(d, w * h > 1.6e6 ? 1.5 : 2);
      canvases.forEach((c) => c.fit()); if (world && world.size && old) world.size();
    },
    coarser() { if (host.fine <= .75) return false; host.fine = Math.max(.75, host.fine * .78); canvases.forEach((c) => c.fit()); if (world && world.size) world.size(); return true; },
    step(dt) { host.t += dt; for (let i = waits.length - 1; i >= 0; i--) if (waits[i].at <= host.t) waits.splice(i, 1)[0].fn(); for (const p of hands.values()) { if (now() - p.at > 80) { p.vx *= .8; p.vy *= .8; } } if (now() - (hover ? hover.at : 0) > 60) { host.hand.vx *= .85; host.hand.vy *= .85; } if (world && world.step) world.step(dt, host.t); },
    draw() { if (world && world.draw) world.draw(host.t); },
    shook(dt) { shook = Math.max(0, shook - dt * 3.2); return shook; },
    get world() { return world; },
    close() { if (world && world.close) world.close(); undo.splice(0).reverse().forEach((f) => { try { f(); } catch (e) { /* already gone */ } }); sound.quiet(); hands.clear(); el.replaceChildren(); world = null; },
  };
  return host;
}
