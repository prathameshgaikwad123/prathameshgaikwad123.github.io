/* Prototype: "Just a ____."

   The coin is the full stop of the sentence. Flip it and it goes up; at the one
   moment it is seen exactly from its side it is only a line, and the next craft
   opens out of that line: colour, word and thing together. The sentence has no
   full stop again until the coin comes home.

   Everything on screen comes from one clock and one `flight`, so nothing can be
   out of step with anything else. */

import { makeCoin } from './coin.js';
import { makeGem, pose, turnX, turnY } from '../opalus/gem.js';
import { STONES } from '../opalus/stones.js';
import { mountCake } from '../amanoya/cake.js';
import { SFX } from '../preloader/sfx.js';

const ORDER = ['designer', 'gem', 'baker'];
const SAID = { designer: 'Just a designer.', gem: 'Just a gem cutter.', baker: 'Just a baker.' };
const FLOOR = { designer: [0.62, 0.03, 0.09], gem: [0.72, 0.62, 0.50], baker: [0.34, 0.12, 0.48] };

/* every number worth tuning, in seconds */
const FEEL = { crouch: 0.13, close: 0.24, toss: 0.86, still: 0.10, open: 0.80, home: 0.62, turns: 3 };

const $ = (s) => document.querySelector(s);
const root = $('.ja');
const worlds = Object.fromEntries(ORDER.map((id) => [id, $(`[data-world="${id}"]`)]));
const things = { gem: $('[data-thing="gem"]'), baker: $('[data-thing="baker"]') };
const seams = [...document.querySelectorAll('.ja__seam')];
const hit = $('.ja__hit'), stop = $('.ja__stop'), status = $('[role="status"]');

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, k) => a + (b - a) * k;
const smooth = (k) => k * k * (3 - 2 * k);
const expo = (k) => (k >= 1 ? 1 : 1 - 2 ** (-10 * k));
const back = (k) => 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const HALF = Math.PI / 2;

/* ---------- Where everything is ---------- */
let W = 1, H = 1, box = { x: 0, y: 0, s: 1 }, home = { x: 0, y: 0, r: 1 }, coin = null, gem = null, cake = null;

function measure() {
    W = root.clientWidth; H = root.clientHeight;
    const gut = parseFloat(getComputedStyle(worlds.designer.querySelector('.ja__line')).left), tall = W / H < 1;
    root.style.setProperty('--fs', '100px');
    const wide = Math.max(...ORDER.map((id) => worlds[id].querySelector('em').getBoundingClientRect().width / 100));
    const fs = Math.min((W - gut * 2) / wide, H * (tall ? 0.2 : 0.275));
    root.style.setProperty('--fs', `${fs.toFixed(2)}px`);
    const first = worlds.gem.querySelector('.ja__line > span').getBoundingClientRect(), at = root.getBoundingClientRect();
    const over = first.top - at.top;                                     /* where the words begin */
    /* beside "Just a" where there is room beside it, above it where there is not */
    if (tall) { const s = Math.min(W * 0.86, over - 62); box = { x: W / 2, y: 62 + (over - 62) * 0.52, s }; }
    else { const s = Math.min(H * 0.60, W * 0.44), left = gut + fs * 2.62; box = { x: Math.min(mix(left, W - gut, 0.5), W - gut - s * 0.5), y: Math.max(s * 0.5 + 24, over + fs * 0.88 - s * 0.44), s }; }
    root.style.setProperty('--ox', `${box.x}px`); root.style.setProperty('--oy', `${box.y}px`); root.style.setProperty('--os', `${box.s}px`);
    const e = stop.getBoundingClientRect(); home = { x: e.left - at.left + e.width / 2, y: e.top - at.top + e.height / 2, r: e.width / 2 };
    const g = box.s * 1.3; Object.assign(things.gem.style, { width: `${g}px`, height: `${g}px` });
    const c = box.s * 1.22; Object.assign(things.baker.style, { width: `${c}px`, height: `${c / 1.26}px` });
    const t = Math.max(52, home.r * 2.5); Object.assign(hit.style, { width: `${t}px`, height: `${t}px`, transform: `translate(${home.x - t / 2}px, ${home.y - t / 2}px)` });
    if (coin) coin.size(W, H);
}

/* ---------- The stone ---------- */
const stone = { yaw: 0.6, pitch: 1.0, vy: 0.4, vp: 0, held: false, lx: -0.2, ly: 0.8, k: 1, slow: 0 };
function drawStone(dt, gap) {
    const c = things.gem.firstElementChild, g = c.getContext('2d'), r = Math.min(2, devicePixelRatio || 1), css = things.gem.clientWidth, px = Math.round(css * r);
    if (c.width !== px) c.width = c.height = px;
    if (!stone.held) { stone.vy += (0.38 * Math.sign(stone.vy || 1) - stone.vy) * (1 - Math.exp(-dt * 1.7)); stone.vp += ((1.0 - stone.pitch) * 2.2 - stone.vp) * (1 - Math.exp(-dt * 2.4)); stone.yaw += stone.vy * dt; stone.pitch += stone.vp * dt; }
    /* fewer points before fewer frames */
    if (gap < 0.25) { stone.slow = Math.max(0, stone.slow + (gap > 0.022 ? 1 : -0.7)); if (stone.slow > 12 && stone.k > 0.55) { stone.k *= 0.85; stone.slow = 0; } }
    const S = css, Z = 1.72, side = S * 0.98, q = Math.max(64, Math.round(Math.min(1100, side * r * stone.k)));
    gem.draw(STONES[0], pose(turnX(stone.pitch), turnY(stone.yaw)), q, q, { zoom: Z, lamp: [stone.lx, stone.ly, 0.5], glow: 1.2 });
    g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, S, S); g.imageSmoothingQuality = 'high';
    const u = side / (2 * Z);
    g.drawImage(gem.canvas, (S - side) / 2, (S - side) / 2 - u * 0.12, side, side);
}

/* ---------- Things on the page ---------- */
function place(id, open, lift = 0, scale = 1) {
    const el = things[id]; if (!el) return;
    if (open <= 0) { el.style.visibility = 'hidden'; el.style.transform = 'translate(-300vw, 0)'; return; }   /* out of sight, and the cake stops its clock */
    const w = el.offsetWidth, h = el.offsetHeight, dy = id === 'baker' ? box.s * 0.02 : 0;
    el.style.visibility = 'visible';
    el.style.transform = `translate(${box.x - w / 2}px, ${box.y - h / 2 + dy - lift}px) scale(${(open * scale).toFixed(4)}, ${scale.toFixed(4)})`;
}

/* ---------- The flip ---------- */
let at = 'designer', to = null, want = null, t = 0, phase = '', opened = false, landed = 0, sinceLand = 9, idle = 0, first = true, time = 0, light = [0, 0.2], aim = [0, 0.2];
const full = () => box.s * 0.36;                                        /* the coin up close */

const play = (fn) => { try { SFX.init(); SFX.resume().then(fn, () => {}); } catch (e) { /* silent is fine */ } };

function settle(id) {
    for (const k of ORDER) { const on = k === id; worlds[k].classList.toggle('is-on', on); worlds[k].classList.remove('is-next'); worlds[k].style.clipPath = ''; worlds[k].inert = !on; }
    for (const k of Object.keys(things)) if (k !== id) place(k, 0);
    root.dataset.at = id;
}
function say(id) {
    status.textContent = SAID[id];
    document.querySelectorAll('[data-go]').forEach((b) => { if (b.dataset.go === id) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    $('.ja__flip').textContent = id === 'baker' ? 'Flip it home' : id === 'designer' ? 'Flip the coin' : 'Flip again';
    document.querySelector('meta[name="theme-color"]').content = { designer: '#C8102B', gem: '#F1ECE7', baker: '#7A349F' }[id];
}

function go(id) {
    if (id === (to || at)) return;
    if (to) { want = id; return; }                                      /* one more is remembered */
    if (id === 'baker' && !cake) loadCake();
    first = false;
    if (calm.matches || !coin) { at = id; settle(id); say(id); if (things[id]) place(id, 1); return; }
    to = id; t = 0; phase = 'leave'; opened = false; hit.hidden = true;
    play(() => SFX.charge(2 + ORDER.indexOf(id)));
}
const next = (d = 1) => { const i = ORDER.indexOf(want || to || at); go(ORDER[(i + d + ORDER.length) % ORDER.length]); };

function open() {                                                       /* the line opens */
    opened = true; worlds[to].classList.add('is-next'); say(to);
    if (to === 'gem') { stone.vy = 6; stone.pitch = 1.0; }
    if (to === 'baker' && cake) cake.play(0);
    play(() => SFX.glint());
}
function done() {
    at = to; to = null; phase = ''; settle(at); seams.forEach((s) => { s.style.opacity = 0; });
    if (at === 'designer') { hit.hidden = false; idle = 0; }
    if (want) { const w = want; want = null; go(w); }
}

/* one flight, from one place to the other, for each moment of it */
function fly(dt) {
    t += dt; const from = at, floor = opened ? FLOOR[to] : FLOOR[from], R = full(), whole = Math.PI * 2 * FEEL.turns;
    if (phase === 'leave') {
        if (from === 'designer') {                                      /* it crouches, then goes */
            const k = clamp(t / FEEL.crouch); coin.draw({ x: home.x, y: home.y + home.r * 0.22 * smooth(k), r: home.r * (1 - 0.06 * k), spin: rest.spin * (1 - k), tilt: -0.24, floor, lamp: light });
            if (k >= 1) { phase = 'toss'; t = 0; }
        } else {                                                        /* the thing turns until it is a line */
            const k = clamp(t / FEEL.close); if (from === 'gem') stone.vy = mix(stone.vy, 14, 0.2);
            const w = Math.cos(k * k * HALF); place(from, Math.max(0.03, w), 0, mix(1, 0.92, k));
            if (w < 0.16) coin.draw({ x: box.x, y: box.y, r: R, spin: HALF - 0.02, floor, lamp: light, alpha: clamp((0.16 - w) / 0.1) }); else coin.clear();
            if (k >= 1) { place(from, 0); phase = 'toss'; t = 0; }
        }
        return;
    }
    if (phase === 'toss') {
        const k = clamp(t / FEEL.toss), up = 4 * k * (1 - k), start = from === 'designer' ? 0 : HALF, last = start + whole + (HALF - start);
        /* quick off the thumb, and slowing into its side */
        const turn = (q) => start + (last - start) * (1 - (1 - q) ** 1.55), spin = turn(k), was = turn(clamp(k - 0.012 / FEEL.toss));
        const x = from === 'designer' ? mix(home.x, box.x, smooth(k)) : box.x, y0 = from === 'designer' ? mix(home.y, box.y, k) : box.y;
        const r = (from === 'designer' ? mix(home.r, R, smooth(clamp(k * 1.25))) : R) * (1 + 0.22 * up);
        coin.draw({ x, y: y0 - up * Math.min(H * 0.16, y0 * 0.30), r, spin, tilt: -0.24 * (from === 'designer' ? 1 - k : 0) - 0.14 * up, roll: 0.22 * up, blur: spin - was, high: 0.25 + up * 0.7, floor, lamp: light });
        if (k >= 1) { phase = 'still'; t = 0; play(() => SFX.tink(1, 350 + (box.x / W - 0.5) * 160, true)); }
        return;
    }
    if (phase === 'still') {                                            /* the instant */
        const k = clamp(t / FEEL.still), h = mix((R * 2) / H, 1, smooth(k)), o = box.y / H;
        coin.draw({ x: box.x, y: box.y, r: R, spin: HALF, floor, lamp: light, high: 0.2 });
        seams[0].style.opacity = 1; seams[0].style.transformOrigin = `50% ${(o * 100).toFixed(2)}%`; seams[0].style.transform = `translateX(${box.x}px) scaleY(${h})`;
        if (k >= 1) { open(); phase = 'open'; t = 0; }
        return;
    }
    const k = clamp(t / FEEL.open), e = expo(k), reach = Math.max(box.x, W - box.x) + 4, a = box.x - reach * e, b = box.x + reach * e;
    worlds[to].style.clipPath = `inset(0 ${Math.max(0, W - b).toFixed(1)}px 0 ${Math.max(0, a).toFixed(1)}px)`;
    seams.forEach((s, i) => { s.style.opacity = clamp(1.6 - e * 1.6); s.style.transform = `translateX(${i ? b : a}px)`; });
    if (to === 'designer') {                                            /* home, and the sentence is finished */
        const q = clamp(t / FEEL.home), fall = q * q, turn = (v) => HALF + (Math.PI * 2 + HALF) * v;
        if (q < 1) coin.draw({ x: mix(box.x, home.x, smooth(q)), y: mix(box.y, home.y, fall) - Math.sin(q * Math.PI) * H * 0.06, r: mix(R, home.r, smooth(q)), spin: turn(q), blur: 0.12, tilt: -0.24, high: 0.6 * (1 - fall), floor, lamp: light });
        else { if (!landed) { landed = 1; land(); } drawRest(dt); }
        if (k >= 1 && q >= 1) { landed = 0; done(); }
        return;
    }
    const o = clamp(t / (FEEL.open * 0.8)), w = back(clamp(o)); place(to, Math.max(0.03, Math.sin(clamp(o * 1.15) * HALF)), 0, mix(0.9, 1, w));
    if (o < 0.12) coin.draw({ x: box.x, y: box.y, r: R, spin: HALF, floor, lamp: light, alpha: 1 - o / 0.12 }); else coin.clear();
    if (k >= 1) { place(to, 1); done(); }
}

/* ---------- The full stop, waiting ---------- */
const rest = { spin: 0, v: 0, y: 0, vy: 0, over: false };
function land() {
    rest.spin = 0; rest.v = 5; rest.y = 0; rest.vy = 0.9 * Math.sqrt(home.r) * 26; sinceLand = 0;
    play(() => { SFX.tink(0.9, 350 + (home.x / W - 0.5) * 160); SFX.rattle(0.5, 350 + (home.x / W - 0.5) * 160); });
}
function drawRest(dt) {
    sinceLand += dt; idle += dt;
    /* it hops once in a while, until somebody has understood */
    if (idle > (first ? 2.6 : 7) && sinceLand > 2 && !calm.matches) { idle = 0; rest.vy = Math.sqrt(home.r) * 52; rest.v += 9; }
    rest.vy -= 1900 * dt; rest.y += rest.vy * dt; if (rest.y < 0) { rest.y = 0; rest.vy = rest.vy < -120 ? -rest.vy * 0.38 : 0; }
    const lean = (rest.over ? 0.55 : 0.30) * Math.sin(time * (rest.over ? 3.2 : 1.1));
    const near = Math.round(rest.spin / Math.PI) * Math.PI + lean;
    rest.v += ((near - rest.spin) * 60 - rest.v * 5) * dt; rest.spin += rest.v * dt;
    const s = rest.over ? 1.08 : 1;
    coin.draw({ x: home.x, y: home.y - rest.y, r: home.r * s, spin: rest.spin, tilt: -0.24, blur: clamp(rest.v * 0.012, -0.5, 0.5), high: rest.y / home.r * 0.35, floor: FLOOR.designer, lamp: light });
}

/* ---------- Every frame ---------- */
let then = 0, drop = calm.matches ? 1 : 0;
function frame(now) {
    requestAnimationFrame(frame);
    const gap = (now - then) / 1000, dt = clamp(gap, 0, 0.05); then = now; time += dt;
    for (const i of [0, 1]) light[i] += (aim[i] - light[i]) * (1 - Math.exp(-dt * 6));
    stone.lx = light[0] * 1.4 - 0.2; stone.ly = 0.6 + light[1];
    if (coin) {
        if (to) fly(dt);
        else if (at === 'designer') {
            if (drop < 1) {                                             /* the first thing that happens: a full stop falls into place */
                drop = Math.min(1, drop + dt / 0.7); const k = drop * drop;
                coin.draw({ x: home.x, y: mix(-home.r * 3, home.y, k), r: home.r, spin: (1 - drop) * 11, blur: 0.2 * (1 - drop), tilt: -0.24, high: 0.8 * (1 - k), floor: FLOOR.designer, lamp: light });
                if (drop >= 1) land();
            } else drawRest(dt);
        } else coin.clear();
    }
    if (gem && (at === 'gem' ? !(to && phase !== 'leave') : to === 'gem' && opened)) drawStone(calm.matches && !stone.held ? 0 : dt, gap);
}

/* ---------- Hands ---------- */
const g = things.gem.firstElementChild; let px = 0, py = 0, pt = 0;
g.addEventListener('pointerdown', (e) => { g.setPointerCapture(e.pointerId); stone.held = true; stone.vy = stone.vp = 0; px = e.clientX; py = e.clientY; pt = e.timeStamp; });
g.addEventListener('pointermove', (e) => { if (!stone.held) return; const dx = e.clientX - px, dy = e.clientY - py, d = Math.max(0.008, (e.timeStamp - pt) / 1000); stone.yaw += dx * 0.0085; stone.pitch = clamp(stone.pitch + dy * 0.0065, -0.2, HALF + 0.25); stone.vy = mix(stone.vy, (dx * 0.0085) / d, 0.4); px = e.clientX; py = e.clientY; pt = e.timeStamp; });
for (const n of ['pointerup', 'pointercancel']) g.addEventListener(n, () => { stone.held = false; stone.vy = clamp(stone.vy, -9, 9); });
root.addEventListener('pointermove', (e) => { aim = [(e.clientX / W - 0.5) * 1.1, (0.5 - e.clientY / H) * 0.8]; });
hit.addEventListener('pointerenter', () => { rest.over = true; }); hit.addEventListener('pointerleave', () => { rest.over = false; });
hit.addEventListener('click', () => next());
$('.ja__flip').addEventListener('click', () => next());
document.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => go(b.dataset.go)));
$('.ja__sound').addEventListener('click', (e) => { const on = SFX.muted; SFX.setMuted(!on); e.currentTarget.textContent = on ? 'Sound on' : 'Sound off'; e.currentTarget.setAttribute('aria-pressed', String(on)); });
addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'ArrowRight') next(1); else if (e.key === 'ArrowLeft') next(-1);
    else if (e.key === ' ' && !e.target.closest('a, button')) { e.preventDefault(); next(1); }
});

/* ---------- Begin ---------- */
let loading = null;
const loadCake = () => { loading = loading || mountCake(things.baker, { onSay() {}, onBusy() {}, onLook() {}, onLost() { cake = null; } }).then((c) => { cake = c; }).catch(() => {}); return loading; };

settle('designer');
document.fonts.ready.then(() => Promise.all([document.fonts.load('500 100px "Google Sans"'), document.fonts.load('italic 500 100px "Google Sans"')])).catch(() => {}).then(() => {
    try { coin = makeCoin($('.ja__coin')); } catch (e) { coin = null; }
    measure();
    if (!coin) stop.style.cssText = 'border-radius:50%;background:#F4CE69';
    try { gem = makeGem(); } catch (e) { gem = null; }
    addEventListener('resize', () => { measure(); if (!to && things[at]) place(at, 1); });
    $('.ja__coin').addEventListener('webglcontextlost', () => { coin = null; if (to) { settle(to); if (things[to]) place(to, 1); at = to; to = null; } stop.style.cssText = 'border-radius:50%;background:#F4CE69'; });
    requestAnimationFrame((n) => { then = n; requestAnimationFrame(frame); });
    (window.requestIdleCallback || ((f) => setTimeout(f, 600)))(loadCake);
    root.dataset.ready = '';
});
