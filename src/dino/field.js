/* Ten thousand dots, one for each Dino, in the shape of a cut diamond. `light`
   lights as many as have a part. Which ones light says nothing: only how many. */

const COUNT = 10000, TALL = 0.84;

/* the outline and the facets, in a box one wide and TALL high */
const G = 0.25, Y = (v) => v * TALL;
const OUTLINE = [[0.2, 0], [0.8, 0], [1, Y(G)], [0.5, Y(1)], [0, Y(G)]];
const LINES = [
    [[0, Y(G)], [1, Y(G)]],
    [[0.2, 0], [0.32, Y(G)]], [[0.32, Y(G)], [0.5, 0]], [[0.5, 0], [0.68, Y(G)]], [[0.68, Y(G)], [0.8, 0]],
    [[0.32, Y(G)], [0.5, Y(1)]], [[0.68, Y(G)], [0.5, Y(1)]],
];

const inside = (x, y) => OUTLINE.every(([ax, ay], i) => {
    const [bx, by] = OUTLINE[(i + 1) % OUTLINE.length];
    return (bx - ax) * (y - ay) - (by - ay) * (x - ax) >= 0;
});
const away = (x, y, [[ax, ay], [bx, by]]) => {
    const dx = bx - ax, dy = by - ay, t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
    return Math.hypot(x - ax - dx * t, y - ay - dy * t);
};

function lay(gap) {
    const out = [];
    for (let row = 0, y = gap / 2; y < TALL; row++, y += gap * 0.866) {
        for (let x = row % 2 ? gap / 2 : 0; x <= 1; x += gap) {
            if (inside(x, y) && LINES.every((l) => away(x, y, l) > gap * 0.62)) out.push([x, y]);
        }
    }
    return out;
}

function dots() {
    let lo = 0.004, hi = 0.02;
    for (let i = 0; i < 22; i++) { const mid = (lo + hi) / 2; if (lay(mid).length >= COUNT) lo = mid; else hi = mid; }
    const all = lay(lo);
    /* the same shuffle for everyone, and any that are over go from the end of it */
    let seed = 7;
    const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
    return { points: all.slice(0, COUNT), gap: lo };
}

let made = null;

export function mountField(canvas) {
    made = made || dots();
    const { points, gap } = made, g = canvas.getContext('2d');
    let now = { n: 0, colour: '#fff' }, was = null, t = 1, raf = 0, last = 0, W = 0, scale = 1;

    const draw = () => {
        g.clearRect(0, 0, canvas.width, canvas.height);
        const step = gap * W * scale, r = step * 0.62, k = 1 - (1 - t) ** 3, lit = Math.round(now.n * k);
        const block = (from, to, colour, alpha, size) => {
            g.globalAlpha = alpha; g.fillStyle = colour;
            for (let i = from; i < to; i++) g.fillRect(points[i][0] * W * scale - size / 2 + step, points[i][1] * W * scale - size / 2 + step, size, size);
        };
        block(lit, COUNT, '#fff', 0.2, r);
        if (was && t < 1) block(lit, was.n, was.colour, 1 - k, r);
        block(0, lit, now.colour, 1, r * Math.min(4.4, Math.max(1.25, Math.sqrt(1500 / Math.max(1, now.n)))));      /* a few have to be found among ten thousand */
        g.globalAlpha = 1;
    };
    const tick = (at) => {
        t = Math.min(1, t + Math.min(0.05, Math.max(0, at - last) / 1000) / 0.75);      /* a frame can be stamped earlier than the press that asked for it */
        last = at;
        draw();
        raf = t < 1 ? requestAnimationFrame(tick) : 0;
    };
    const size = () => {
        const w = canvas.clientWidth;
        if (!w) return;
        scale = Math.min(3, window.devicePixelRatio || 1);
        W = w / (1 + gap * 2);
        canvas.width = Math.round(w * scale);
        canvas.height = Math.round((TALL + gap * 2) * W * scale);
        draw();
    };
    const watch = new ResizeObserver(size);
    watch.observe(canvas);
    size();

    return {
        light(n, colour) {
            was = now.n ? now : null;
            now = { n, colour };
            if (matchMedia('(prefers-reduced-motion: reduce)').matches) { t = 1; draw(); return; }
            t = 0; last = performance.now();
            if (!raf) raf = requestAnimationFrame(tick);
        },
        destroy() { cancelAnimationFrame(raf); watch.disconnect(); },
    };
}
