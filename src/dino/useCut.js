import { useEffect, useMemo, useRef } from 'react';

/* A slanted cut across two pictures in the same pose. A mouse moves it by being
   there, a finger by dragging, the arrow keys through the range input. `sweep`
   sends it off one side, lets the picture behind it be changed, and brings it
   back. Its place is the custom property --cut on the element; the slant and the
   rest are in the stylesheet. */
const REST = 50, PAST = 26;

export default function useCut({ onTap, hello = false } = {}) {
    const ref = useRef(null);
    const tap = useRef(onTap);
    tap.current = onTap;

    const cut = useMemo(() => {
        const s = { x: REST, to: REST, raf: 0, last: 0, way: null, down: null, touched: false };
        const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
        const put = () => ref.current && ref.current.style.setProperty('--cut', `${s.x.toFixed(2)}%`);

        const tick = (t) => {
            const dt = Math.min(0.05, Math.max(0, t - s.last) / 1000);
            s.last = t;
            if (s.way) {                                       /* on its way to somewhere of its own */
                const w = s.way;
                w.t = Math.min(1, w.t + dt / w.time);
                const k = w.t < 0.5 ? 4 * w.t ** 3 : 1 - (-2 * w.t + 2) ** 3 / 2;
                s.x = w.from + (w.to - w.from) * k;
                if (w.t === 1) { s.way = null; if (w.then) w.then(); }
            } else s.x += (s.to - s.x) * (1 - Math.exp(-dt * 14));
            put();
            s.raf = s.way || Math.abs(s.to - s.x) > 0.03 ? requestAnimationFrame(tick) : 0;
        };
        const run = () => { if (!s.raf) { s.last = performance.now(); s.raf = requestAnimationFrame(tick); } };
        const go = (to, time, then) => {
            if (still()) { s.x = to; put(); if (then) then(); return; }
            s.way = { from: s.x, to, time, t: 0, then };
            run();
        };
        const move = (to) => { s.touched = true; s.to = to; if (still()) { s.x = to; put(); } else run(); };
        const at = (e) => { const r = ref.current.getBoundingClientRect(); return ((e.clientX - r.left) / r.width) * 100; };

        return {
            ref,
            move,
            /* 1: the left one covers all, and the right may be changed; -1: the other way */
            sweep(side, change, done) {
                s.touched = true;
                go(side > 0 ? 100 + PAST : -PAST, 0.62, () => {
                    change();
                    /* two frames: the new picture has to be there before it is uncovered */
                    requestAnimationFrame(() => requestAnimationFrame(() => go(s.to, 0.85, done)));
                });
            },
            greet() {
                if (s.touched || still()) return;
                go(34, 0.9, () => { if (!s.touched) go(66, 1.2, () => { if (!s.touched) go(REST, 0.9); }); });
            },
            stop() { cancelAnimationFrame(s.raf); s.raf = 0; },
            hand: {
                onPointerDown(e) {
                    s.down = { x: e.clientX, y: e.clientY, far: 0 };
                    if (e.pointerType !== 'mouse') { if (s.way && !s.touched) s.way = null; e.currentTarget.setPointerCapture(e.pointerId); }
                },
                onPointerMove(e) {
                    if (s.down) s.down.far = Math.max(s.down.far, Math.hypot(e.clientX - s.down.x, e.clientY - s.down.y));
                    if (e.pointerType === 'mouse' ? true : s.down && s.down.far > 6) {
                        if (s.way && !s.touched) s.way = null;
                        move(Math.min(100, Math.max(0, at(e))));
                    }
                },
                onPointerUp(e) {
                    const d = s.down;
                    s.down = null;
                    if (d && d.far < 8 && e.button === 0 && tap.current) tap.current();
                    if (e.pointerType !== 'mouse') move(REST);
                },
                onPointerCancel() { s.down = null; move(REST); },
                onPointerLeave(e) { if (e.pointerType === 'mouse') { s.down = null; move(REST); } },
            },
        };
    }, []);

    useEffect(() => {
        const el = ref.current;
        if (!el) return undefined;
        let seen = null;
        if (hello && typeof IntersectionObserver === 'function') {
            seen = new IntersectionObserver(([entry]) => {
                if (!entry.isIntersecting) return;
                seen.disconnect();
                cut.greet();
            }, { threshold: 0.6 });
            seen.observe(el);
        }
        return () => { if (seen) seen.disconnect(); cut.stop(); };
    }, [cut, hello]);

    return cut;
}
