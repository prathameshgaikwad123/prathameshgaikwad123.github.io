/* Prototype: one object, many shadows.

   The sentence never changes. The page's own scroll turns the object, and at each
   stop its shadow is the thing one of the projects needed. */

import { makeRoom } from './room.js';

const $ = (s) => document.querySelector(s);
const main = $('.sh'), stage = $('.sh__stage'), canvas = $('.sh__room'), nav = $('.sh__top nav');
const labels = [...document.querySelectorAll('.sh__labels section')], gels = labels.map((l) => l.dataset.gel.split(' ').map(Number));
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, k) => a + (b - a) * k;
const smooth = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
const calm = matchMedia('(prefers-reduced-motion: reduce)');

const step = () => labels[0].offsetHeight;
const go = (i) => scrollTo({ top: clamp(i, 0, labels.length - 1) * step(), behavior: calm.matches ? 'auto' : 'smooth' });
const tabs = labels.map((l, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = l.dataset.name; b.addEventListener('click', () => go(i)); nav.append(b); return b; });

let shown = -1;
function show(i) {
    if (i === shown) return; shown = i;
    labels.forEach((l, k) => l.classList.toggle('is-on', k === i));
    tabs.forEach((b, k) => { if (k === i) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
}

/* ---------- Where things are, in a room whose wall is `view` big ---------- */
let set = null, W = 1, H = 1, k = 1, was = '';
function measure() {
    W = stage.clientWidth; H = stage.clientHeight; const wide = W / H;
    /* `thing` and `shade` are where the two are seen on the wall; nearer things are drawn towards the middle to be seen there */
    const lay = (v, thing, shade, z, far, more) => { const near = 1 - z / far, at = [thing[0] * near, thing[1] * near, z]; set = { view: [v * wide, v], at, throw_: [shade[0] - at[0], shade[1] - at[1]], far, ...more }; };
    if (wide >= 1) { const e = Math.min(wide, 1.9), fit = Math.min(1, wide / 1.6); lay(3, [-0.93 * e, 0.36], [(wide < 1.5 ? 0.10 : 0.17) * e, 0.30], 1.3, 7.5, { tall: 1.24 * fit, grow: 1.50, sun: 0.86, soft: 0.022, pool: [0.44, 0.40], spread: [2.3, 1.55] }); }
    else {                                                              /* on a tall screen the light comes from higher, and the shadow falls under the object */
        const v = Math.max(2.05 / wide, 2.9), px = v / H, w = v * wide, free = v - 236 * px - 64 * px, t = Math.min(free * 0.29, w * 0.40), top = v / 2 - 64 * px, dark = t * 1.62;
        lay(v, [-0.22 * w, top - t * 0.62], [0.02 * w, v / 2 - 64 * px - free + dark * 0.5], 0.8, 6.5, { tall: t, grow: 1.62, sun: 0.89, soft: 0.017, pool: [0.05, 0.1 * v], spread: [w * 0.83, v * 0.44] });
    }
    size();
}
function size() { const r = Math.min(2, devicePixelRatio || 1) * k; canvas.width = Math.round(W * r); canvas.height = Math.round(H * r); was = ''; }

/* ---------- Every frame ---------- */
let room = null, turn = -0.62, aim = 0, day = 0, then = 0, time = 0, slow = 0, light = [0, 0], want = [0, 0];
function frame(now) {
    requestAnimationFrame(frame);
    const gap = (now - then) / 1000, dt = clamp(gap, 0, 0.05); then = now; time += dt;
    /* a stop is a place to stay: the turn happens in the middle of the way */
    const s = scrollY / step(), i = Math.floor(s); aim = i + smooth(0.16, 0.84, s - i);
    if (calm.matches) { turn = Math.round(aim); day = 1; light = [0, 0]; }
    else {
        turn += (aim - turn) * (1 - Math.exp(-dt * (time < 2.4 ? 1.9 : 6.5))); if (Math.abs(aim - turn) < 0.0004) turn = aim;
        day += (1 - day) * (1 - Math.exp(-dt * 2.2)); for (const a of [0, 1]) light[a] += (want[a] - light[a]) * (1 - Math.exp(-dt * 3));
    }
    show(clamp(Math.round(turn), 0, labels.length - 1));
    /* fewer points before fewer frames */
    if (gap < 0.25) { slow = Math.max(0, slow + (gap > 0.022 ? 1 : -0.6)); if (slow > 24 && k > 0.5) { k *= 0.85; slow = 0; size(); } }
    const a = clamp(Math.floor(turn), 0, gels.length - 1), b = clamp(a + 1, 0, gels.length - 1), f = smooth(0.25, 0.75, turn - a), gel = gels[a].map((v, q) => mix(v, gels[b][q], f) * (1 - 0.55 * Math.sin(f * Math.PI)));   /* from one colour to the next by way of the dark */
    /* the sun follows the hand a little */
    const now_ = [turn, day, light[0], light[1], canvas.width, canvas.height].map((v) => v.toFixed(4)).join(); if (now_ === was) return; was = now_;   /* nothing moves, nothing is drawn */
    room.draw({ ...set, gel, turn: (turn + room.shapes) % room.shapes, time, day, throw_: [set.throw_[0] + light[0] * 0.09, set.throw_[1] - light[1] * 0.07], sun: set.sun + light[0] * 0.05, tip: 0.02 });
}

/* ---------- Hands ---------- */
let held = null;
canvas.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse' && e.button) return; held = { x: e.clientX, top: scrollY, v: 0, t: e.timeStamp }; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', (e) => { if (!held) return; const dx = held.x - e.clientX, now = held.top + (dx / Math.min(W * 0.55, 620)) * step(); held.v = now - scrollY; scrollTo(0, now); });
for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, (e) => { if (!held) return; const was = held; held = null; if (n === 'pointerup' && Math.abs(was.x - e.clientX) > 6) go(Math.round(scrollY / step() + clamp(was.v / 60, -0.45, 0.45))); });
addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') want = [e.clientX / W - 0.5, e.clientY / H - 0.5]; });
document.addEventListener('visibilitychange', () => { was = ''; });
addEventListener('keydown', (e) => { if (e.altKey || e.metaKey || e.ctrlKey) return; if (e.key === 'ArrowRight') go(Math.round(scrollY / step()) + 1); if (e.key === 'ArrowLeft') go(Math.round(scrollY / step()) - 1); });

/* ---------- Begin ---------- */
try { room = makeRoom(canvas); } catch (e) { console.error(e); room = null; }
main.classList.add('is-live'); show(0);
if (room) { measure(); new ResizeObserver(measure).observe(stage); requestAnimationFrame((n) => { then = n; requestAnimationFrame(frame); }); canvas.addEventListener('webglcontextlost', () => location.reload()); }
else addEventListener('scroll', () => show(clamp(Math.round(scrollY / step()), 0, labels.length - 1)), { passive: true });
