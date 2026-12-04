import { useEffect, useRef, useState } from 'react';
import { motionOK } from '../hooks/dom.js';

/* The giant name in the footer. Drawn as a vector so that under the cursor
   the solid letters can turn into a dashed outline, and a selection box can
   snap from letter to letter the way a layer is picked in a design tool. */

const FS = 200;               /* font size, in SVG units */
const BASE = FS * 0.76;       /* baseline */
const CAP = FS * 0.716;       /* cap height */
const HEIGHT = FS * 0.8;

/* Measured once so the first paint is already the right shape. */
const GEO0 = { x: 9, w: 1752 };

export default function GiantName({ name }) {
    const wrap = useRef(null);
    const textRef = useRef(null);
    const boxRef = useRef(null);
    const tagRef = useRef(null);
    const coordRef = useRef(null);
    const [geo, setGeo] = useState(GEO0);
    const exts = useRef([]);

    /* Measure the real letters once the font is in. */
    useEffect(() => {
        let dead = false;
        const measure = () => {
            const t = textRef.current;
            if (!t || dead) return;
            const bb = t.getBBox();
            const list = [];
            for (let i = 0; i < name.length; i += 1) {
                const e = t.getExtentOfChar(i);
                list.push({ ch: name[i], x: e.x, w: e.width });
            }
            exts.current = list;
            const x = bb.x + FS * 0.045;
            setGeo({ x, w: bb.width - FS * 0.045 - FS * 0.055 });
        };
        const ready = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
        ready.then(measure);
        return () => { dead = true; };
    }, [name]);

    /* The pointer. */
    useEffect(() => {
        const el = wrap.current;
        if (!el || !motionOK()) return undefined;

        const s = { tx: 0, ty: 0, x: 0, y: 0, r: 1, tr: 1, on: false, raf: 0, demo: 0, idx: -1, bx: 0, bw: 0 };
        let lastPointer = 0;
        let demoTimer = 0;
        let demoDone = false;

        const scale = () => el.getBoundingClientRect().width / geo.w;
        const radius = () => Math.max(80, el.getBoundingClientRect().width * 0.085);

        const pick = (px) => {
            const k = scale();
            const ux = px / k + geo.x;
            let best = -1;
            let dist = 1e9;
            exts.current.forEach((e, i) => {
                if (e.ch === ' ') return;
                const c = e.x + e.w / 2;
                const d = Math.abs(ux - c);
                if (d < dist) { dist = d; best = i; }
            });
            return best;
        };

        const frame = () => {
            s.x += (s.tx - s.x) * 0.22;
            s.y += (s.ty - s.y) * 0.22;
            s.r += (s.tr - s.r) * 0.16;
            el.style.setProperty('--mx', `${s.x.toFixed(1)}px`);
            el.style.setProperty('--my', `${s.y.toFixed(1)}px`);
            el.style.setProperty('--mr', `${Math.max(s.r, 1).toFixed(1)}px`);

            const box = boxRef.current;
            const i = s.idx;
            if (box && i >= 0 && exts.current[i]) {
                const k = scale();
                const e = exts.current[i];
                const tx = (e.x - geo.x) * k;
                const tw = e.w * k;
                s.bx += (tx - s.bx) * 0.28;
                s.bw += (tw - s.bw) * 0.28;
                const top = (BASE - CAP) * k;
                const h = CAP * k;
                box.style.transform = `translate(${s.bx.toFixed(1)}px, ${top.toFixed(1)}px)`;
                box.style.width = `${s.bw.toFixed(1)}px`;
                box.style.height = `${h.toFixed(1)}px`;
            }
            if (coordRef.current) {
                coordRef.current.style.transform = `translate(${(s.x + 14).toFixed(1)}px, ${(s.y + 16).toFixed(1)}px)`;
            }
            s.raf = requestAnimationFrame(frame);
        };

        const show = (on) => {
            s.on = on;
            s.tr = on ? radius() : 1;
            el.classList.toggle('is-active', on);
        };

        const setTarget = (px, py) => {
            s.tx = px;
            s.ty = py;
            const i = pick(px);
            if (i !== s.idx && i >= 0) {
                s.idx = i;
                const k = scale();
                const e = exts.current[i];
                if (tagRef.current) {
                    tagRef.current.textContent = `${e.ch}  ·  Google Sans 500  ·  ${Math.round(e.w * k)} × ${Math.round(CAP * k)}`;
                }
            }
            if (coordRef.current) coordRef.current.textContent = `${Math.round(px)}, ${Math.round(py)}`;
        };

        const onMove = (ev) => {
            if (ev.pointerType === 'touch') return;
            lastPointer = Date.now();
            window.clearTimeout(demoTimer);
            demoDone = true;
            const r = el.getBoundingClientRect();
            if (!s.on) {
                s.x = ev.clientX - r.left;
                s.y = ev.clientY - r.top;
                s.bx = 0;
                s.bw = 0;
                s.idx = -1;
            }
            show(true);
            setTarget(ev.clientX - r.left, ev.clientY - r.top);
        };
        const onLeave = () => show(false);

        /* Once, when it scrolls into view and nobody has touched it, the box
           walks across the name so it is clear it can be played with. */
        const demo = () => {
            if (demoDone || !exts.current.length) return;
            demoDone = true;
            const r = el.getBoundingClientRect();
            const k = scale();
            const letters = exts.current.map((e, i) => ({ e, i })).filter(({ e }) => e.ch !== ' ');
            let n = 0;
            s.x = (letters[0].e.x - geo.x + letters[0].e.w / 2) * k;
            s.y = r.height * 0.55;
            s.idx = -1;
            s.bx = 0;
            s.bw = 0;
            const step = () => {
                if (Date.now() - lastPointer < 800 && lastPointer) return;
                if (n >= letters.length) { show(false); return; }
                const { e } = letters[n];
                show(true);
                setTarget((e.x - geo.x + e.w / 2) * k, r.height * 0.55);
                n += 1;
                demoTimer = window.setTimeout(step, 150);
            };
            step();
        };

        let io = null;
        if ('IntersectionObserver' in window) {
            io = new IntersectionObserver((entries) => {
                if (entries.some((en) => en.isIntersecting && en.intersectionRatio > 0.9)) {
                    window.clearTimeout(demoTimer);
                    demoTimer = window.setTimeout(demo, 900);
                    io.disconnect();
                }
            }, { threshold: [0.9] });
            io.observe(el);
        }

        el.addEventListener('pointermove', onMove);
        el.addEventListener('pointerleave', onLeave);
        s.raf = requestAnimationFrame(frame);

        return () => {
            cancelAnimationFrame(s.raf);
            window.clearTimeout(demoTimer);
            if (io) io.disconnect();
            el.removeEventListener('pointermove', onMove);
            el.removeEventListener('pointerleave', onLeave);
        };
    }, [geo]);

    const vb = `${geo.x} 0 ${geo.w} ${HEIGHT}`;
    const style = { aspectRatio: `${geo.w} / ${HEIGHT}` };

    const text = (
        <text ref={textRef} x="0" y={BASE} className="giant__t">
            {name}
        </text>
    );

    return (
        <div className="giant" ref={wrap} style={style} aria-hidden="true">
            <svg className="giant__svg giant__svg--solid" viewBox={vb} preserveAspectRatio="xMinYMin meet">
                <defs>
                    <linearGradient id="giant-fade" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0.1" stopColor="var(--rule-2, #cfcfcf)" />
                        <stop offset="0.96" stopColor="var(--rule-2, #cfcfcf)" stopOpacity="0" />
                    </linearGradient>
                </defs>
                <text x="0" y={BASE} className="giant__t giant__t--solid" fill="url(#giant-fade)">
                    {name}
                </text>
            </svg>
            <svg className="giant__svg giant__svg--line" viewBox={vb} preserveAspectRatio="xMinYMin meet">
                {text}
            </svg>
            <div className="giant__box" ref={boxRef}>
                <span className="giant__h giant__h--a" />
                <span className="giant__h giant__h--b" />
                <span className="giant__h giant__h--c" />
                <span className="giant__h giant__h--d" />
                <span className="giant__tag" ref={tagRef} />
            </div>
            <span className="giant__coord" ref={coordRef} />
        </div>
    );
}
