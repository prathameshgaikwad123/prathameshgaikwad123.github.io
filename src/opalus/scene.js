/* The stone on the page. One graphics card draws it (gem.js) and each scene copies
   it to where it is wanted: large and turned by hand, then small and side on in
   the top of the letter, on its certificate, and in its box. */

import { STONES } from './stones.js';
import { makeGem, pose, turnX, turnY, turnZ } from './gem.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, k) => a + (b - a) * k;
const smooth = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
const back = (k) => 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2;
const FLAT = Math.PI / 2;

/* the facet at the top of the letter, in parts of the lockup's width and height */
const FACET = { x: 0.702, y: 0.124, w: 0.1007 };

/* side on, a stone is seen along its length */
const long = (s) => s.cut === 'Step cut' || s.cut === 'Oval';

let gem = null, users = 0;
const take = () => { if (!gem) gem = makeGem(); if (gem) users++; return gem; };
const leave = () => { users--; if (!users && gem) { gem.destroy(); gem = null; } };

/* light through a stone, on the table under it: the stone itself, out of all focus */
const blot = () => { const c = document.createElement('canvas'); c.width = c.height = 18; return c; };
function under(g, small, source, x, y, w, h, alpha) {
    const s = small.getContext('2d'); s.clearRect(0, 0, 18, 18); s.imageSmoothingQuality = 'high'; s.drawImage(source, 0, 0, 18, 18);
    g.save(); g.globalAlpha = alpha; g.globalCompositeOperation = 'multiply'; g.imageSmoothingQuality = 'high'; g.drawImage(small, x - w / 2, y - h / 2, w, h); g.restore();
}
function shade(g, x, y, w, h, alpha) {
    g.save(); g.translate(x, y); g.scale(1, h / w); const f = g.createRadialGradient(0, 0, 0, 0, 0, w / 2);
    f.addColorStop(0, `rgba(58,40,26,${alpha})`); f.addColorStop(0.45, `rgba(58,40,26,${alpha * 0.42})`); f.addColorStop(1, 'rgba(58,40,26,0)'); g.fillStyle = f; g.fillRect(-w / 2, -w / 2, w, w); g.restore();
}

/* A canvas that is painted while it can be seen, with fewer points before fewer frames. */
function loop(canvas, frame, most = 2) {
    let raf = 0, last = 0, seen = false, dead = false, k = 1, slow = 0;
    const size = () => {
        const r = Math.min(most, window.devicePixelRatio || 1), w = Math.round(canvas.clientWidth * r), h = Math.round(canvas.clientHeight * r);
        if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
        return r;
    };
    const tick = (t) => {
        raf = 0; if (dead || !seen) return;
        const gap = last ? t - last : 16; last = t;
        if (gap < 250) { slow = Math.max(0, slow + (gap > 22 ? 1 : -0.7)); if (slow > 14 && k > 0.62) { k *= 0.85; slow = 0; } }
        const r = size(); if (canvas.width) frame(canvas.getContext('2d'), Math.min(0.05, gap / 1000), r, k);
        raf = requestAnimationFrame(tick);
    };
    const eye = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && !raf) { last = 0; raf = requestAnimationFrame(tick); } }, { rootMargin: '80px 0px' });
    eye.observe(canvas);
    return () => { dead = true; cancelAnimationFrame(raf); eye.disconnect(); };
}

/* The first scene. `how` says how far the page has been scrolled through it, and
   where on the canvas the finished lockup is. */
export function mountStone(canvas, { how, start }) {
    const g3 = take(); if (!g3) return null;
    const small = blot();
    let at = STONES[start], next = null, swap = 1, yaw = 0.5, pitch = 1.0, vy = 0.32, vp = 0, held = false, lx = -0.2, ly = 0.8, time = 0;
    const stop = loop(canvas, (g, dt, r, k) => {
        const { t, mark } = how(), W = canvas.clientWidth, H = canvas.clientHeight; time += dt;
        if (next) { swap -= dt * 3.4; if (swap <= 0) { at = next; next = null; swap = 0; vy = 5.5; } } else if (swap < 1) swap = Math.min(1, swap + dt * 1.9);
        if (!held) { const rest = 0.32; vy += (rest * (vy < 0 ? -1 : 1) - vy) * (1 - Math.exp(-dt * 1.7)); vp += ((1.0 - pitch) * 2.2 - vp) * (1 - Math.exp(-dt * 2.4)); yaw += vy * dt; pitch += vp * dt; }

        const go = smooth(0.10, 0.62, t), e = go;
        /* large in the middle; then in the letter, on its side, as the letter has it */
        const wide = Math.min(W * (W < 700 ? 0.76 : 0.86), H * 0.60), unit = mix(wide / 3.3, (FACET.w * mark.w) / 2, e ** 0.8);
        const x = mix(W / 2, mark.x + FACET.x * mark.w, smooth(0.12, 0.60, t)), y = mix(H * 0.385, mark.y + FACET.y * mark.h, e) - Math.sin(e * Math.PI) * H * 0.05;
        const end = (long(at) ? FLAT : 0) + Math.round((yaw - (long(at) ? FLAT : 0)) / Math.PI) * Math.PI;
        const m = pose(turnZ(Math.sin(e * Math.PI) * 0.5), turnX(mix(pitch, 0.0, e)), turnY(mix(yaw, end, smooth(0.1, 0.6, t))));
        const grow = next ? swap : back(swap), ZOOM = 1.72, box = unit * 2 * ZOOM * Math.max(0.02, grow);
        const px = Math.max(24, Math.round(Math.min(1100, box * r * k * (go > 0.9 ? 2 : 1))));
        g3.draw(at, m, px, px, { zoom: ZOOM, lamp: [mix(lx, -0.3, e), ly, 0.5], glow: mix(1, 1.12, e) });

        g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, W, H); g.imageSmoothingQuality = 'high';
        const low = y + unit * mix(1.62, 0.6, e), fade = (1 - e) * clamp(grow);
        if (fade > 0.02) { shade(g, x + unit * 0.12, low, unit * 2.7, unit * 0.5, 0.30 * fade); under(g, small, g3.canvas, x + unit * 0.36, low + unit * 0.06, unit * 3.9, unit * 1.0, 0.50 * fade); }
        const deep = mix(1, long(at) && at.cut === 'Step cut' ? 1.0 : 1.15, e);                            /* the letter's stone is cut a little deeper than ours */
        g.drawImage(g3.canvas, x - box / 2, y - (box * deep) / 2, box, box * deep);
        if (go >= 0.985) {                                             /* set: it flashes once, and now and then again */
            const s = Math.max(Math.exp(-(((t - 0.66) * 22) ** 2)), Math.max(0, Math.sin(time * 0.9)) ** 40 * 0.8);
            if (s > 0.02) { const q = unit * 5.5 * s; g.save(); g.translate(x - unit * 0.35, y - unit * 0.15); g.globalAlpha = s; g.fillStyle = '#fff'; for (const [a, b] of [[1, 0.05], [0.05, 1]]) { g.beginPath(); g.moveTo(-q * a, 0); g.quadraticCurveTo(0, 0, 0, -q * b); g.quadraticCurveTo(0, 0, q * a, 0); g.quadraticCurveTo(0, 0, 0, q * b); g.quadraticCurveTo(0, 0, -q * a, 0); g.fill(); } g.restore(); }
        }
    });
    return {
        choose(i) { const to = STONES[i]; if (to === at && !next) return; if (!next) swap = Math.min(swap, 1); next = to; },
        grab() { held = true; vy = 0; vp = 0; },
        turn(dx, dy, dt) { yaw += dx * 0.0085; pitch = clamp(pitch + dy * 0.0065, -0.2, FLAT + 0.25); vy = mix(vy, (dx * 0.0085) / Math.max(0.008, dt), 0.4); vp = 0; },
        drop() { held = false; vy = clamp(vy, -9, 9); if (Math.abs(vy) < 0.05) vy = 0.05; },
        lamp(x, y) { lx = x * 0.9; ly = 0.75 - y * 0.5; },
        destroy() { stop(); leave(); },
    };
}

/* Lying on a table, seen from above. `how` gives { size, lift, dim }, size in parts of the canvas. */
export function mountLying(canvas, { how, which }) {
    const g3 = take(); if (!g3) return null;
    const small = blot(); let turn = 0.35, lx = -0.3, ly = 0.8, tx = -0.3, ty = 0.8;
    const stop = loop(canvas, (g, dt, r, k) => {
        const s = how(), W = canvas.clientWidth, H = canvas.clientHeight; g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, W, H);
        if (s.size <= 0.01) return;
        lx += (tx - lx) * 0.08; ly += (ty - ly) * 0.08; turn += dt * 0.05 * s.lift + dt * 0.02;
        const unit = (Math.min(W, H) * s.size) / 2.9, ZOOM = 1.72, box = unit * 2 * ZOOM, px = Math.max(24, Math.round(Math.min(900, box * r * k)));
        g3.draw(STONES[which()], pose(turnX(FLAT - 0.13 - 0.25 * s.lift), turnY(turn)), px, px, { zoom: ZOOM, lamp: [lx, ly, 0.5] });
        const o = unit * (0.10 + 0.5 * s.lift), a = 1 - 0.5 * s.lift;
        shade(g, W / 2 + o, H / 2 + o * 1.4, unit * (2.9 + s.lift), unit * (2.5 + s.lift), 0.55 * a); under(g, small, g3.canvas, W / 2 + o * 2.6, H / 2 + o * 3 + unit * 0.12, unit * 3.7, unit * 3.4, 0.55);
        g.imageSmoothingQuality = 'high'; g.drawImage(g3.canvas, W / 2 - box / 2, H / 2 - box / 2, box, box);
    }, 2);
    return { lamp(x, y) { tx = x * 0.9; ty = 0.75 - y * 0.5; }, destroy() { stop(); leave(); } };
}

/* six small ones to choose from: each drawn once */
export function stills(list) {
    const g3 = take(); if (!g3) return;
    list.forEach((c, i) => { if (!c) return; const s = Math.round(c.clientWidth * Math.min(3, window.devicePixelRatio || 1)); if (!s) return; c.width = c.height = s; g3.draw(STONES[i], pose(turnX(1.05), turnY(0.5)), s * 2, s * 2, { zoom: 1.62 }); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(g3.canvas, 0, 0, s, s); });
    leave();
}
