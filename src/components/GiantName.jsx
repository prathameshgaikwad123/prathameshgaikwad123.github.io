import { useEffect, useRef } from 'react';
import { motionOK } from '../hooks/dom.js';

/* The giant name in the footer. Google Sans is a variable font, so as the
   cursor moves along the name the letters near it swell in weight and the
   nearest ones tip into italic, then settle back, like the roman-to-italic
   turn of "designer" in the hero. The full stop turns red as it passes. */

const BASE = 400;
const PEAK = 700;

export default function GiantName({ name }) {
    const wrap = useRef(null);
    const row = useRef(null);

    useEffect(() => {
        const el = wrap.current;
        const rowEl = row.current;
        if (!el || !rowEl) return undefined;

        const spans = Array.from(rowEl.querySelectorAll('[data-l]'));
        let centres = [];
        let sigma = 100;
        let widthPx = 1;
        const st = { px: 0, tx: 0, amp: 0, tamp: 0, raf: 0, running: false };

        /* Fit the name to the container, then give each letter a fixed slot
           so the heavier weights swell in place instead of pushing the rest. */
        const fit = () => {
            const cw = el.getBoundingClientRect().width;
            if (!cw) return;
            spans.forEach((s) => { s.style.width = ''; s.style.fontWeight = ''; s.style.fontStyle = ''; });
            rowEl.style.fontSize = '100px';
            const natural = rowEl.getBoundingClientRect().width;
            const fs = (100 * cw) / natural;
            rowEl.style.fontSize = `${fs.toFixed(2)}px`;
            spans.forEach((s) => {
                s.style.width = `${(s.getBoundingClientRect().width / fs).toFixed(4)}em`;
            });
            const base = el.getBoundingClientRect();
            centres = spans.map((s) => {
                const r = s.getBoundingClientRect();
                return r.left - base.left + r.width / 2;
            });
            widthPx = cw;
            sigma = Math.max(70, cw * 0.09);
        };

        const paint = () => {
            st.px += (st.tx - st.px) * 0.2;
            st.amp += (st.tamp - st.amp) * 0.12;
            let moving = Math.abs(st.tx - st.px) > 0.3 || Math.abs(st.tamp - st.amp) > 0.002;
            spans.forEach((s, i) => {
                const d = (centres[i] - st.px) / sigma;
                const w = Math.exp(-d * d) * st.amp;
                const stop = s.dataset.l === 'stop';
                s.style.setProperty('--w', (stop ? Math.min(1, w * 2.4) : w).toFixed(3));
                s.style.fontWeight = String(Math.round(BASE + (PEAK - BASE) * w));
                s.style.fontStyle = w > 0.5 && !stop ? 'italic' : 'normal';
                s.style.transform = `translateY(${(-(stop ? 0.12 : 0.035) * w).toFixed(3)}em)`;
            });
            if (moving) st.raf = requestAnimationFrame(paint);
            else st.running = false;
        };
        const kick = () => {
            if (!st.running) { st.running = true; st.raf = requestAnimationFrame(paint); }
        };

        let demoTimer = 0;
        let touched = false;
        const onMove = (ev) => {
            if (ev.pointerType === 'touch') return;
            touched = true;
            window.clearTimeout(demoTimer);
            const r = el.getBoundingClientRect();
            if (st.tamp < 0.05) st.px = ev.clientX - r.left;
            st.tx = ev.clientX - r.left;
            st.tamp = 1;
            kick();
        };
        const onLeave = () => { st.tamp = 0; kick(); };

        /* Once, as the footer arrives, a wave runs along the name by itself. */
        const demo = () => {
            if (touched || !centres.length) return;
            const t0 = performance.now();
            const run = (now) => {
                if (touched) return;
                const t = Math.min((now - t0) / 2600, 1);
                st.tx = -sigma + t * (widthPx + 2 * sigma);
                st.tamp = t < 1 ? 1 : 0;
                kick();
                if (t < 1) requestAnimationFrame(run);
            };
            st.px = -sigma;
            requestAnimationFrame(run);
        };

        let io = null;
        const enabled = motionOK();
        if (enabled && 'IntersectionObserver' in window) {
            io = new IntersectionObserver((entries) => {
                if (entries.some((en) => en.isIntersecting && en.intersectionRatio > 0.9)) {
                    demoTimer = window.setTimeout(demo, 700);
                    io.disconnect();
                }
            }, { threshold: [0.9] });
            io.observe(el);
        }

        const ready = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
        ready.then(fit);
        const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(fit) : null;
        if (ro) ro.observe(el);

        if (enabled) {
            el.addEventListener('pointermove', onMove);
            el.addEventListener('pointerleave', onLeave);
        }

        return () => {
            cancelAnimationFrame(st.raf);
            window.clearTimeout(demoTimer);
            if (io) io.disconnect();
            if (ro) ro.disconnect();
            el.removeEventListener('pointermove', onMove);
            el.removeEventListener('pointerleave', onLeave);
        };
    }, [name]);

    return (
        <div className="giant" ref={wrap} aria-hidden="true">
            <span className="giant__row" ref={row}>
                {name.split('').map((ch, i) => (
                    ch === ' '
                        ? <span className="giant__sp" data-l="sp" key={i}>{' '}</span>
                        : <span className="giant__l" data-l="l" key={i}>{ch}</span>
                ))}
                <span className="giant__l giant__stop" data-l="stop">.</span>
            </span>
        </div>
    );
}
