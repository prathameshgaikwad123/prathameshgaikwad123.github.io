import { useEffect, useRef, useState } from 'react';
import { Zoomable } from '../components/Lightbox.jsx';
import { useEnhanced } from '../hooks/dom.js';
import { TALL, WIDE } from '../data/opalus.js';

const DIR = '/assets/images/projects/gem-opalus-identity';
const PDF = '/assets/gem-opalus-brand-identity.pdf';
const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- The opening: gold leaf, and what stays of it ---------- */

/* src/opalus/gild.js lays the leaf. Where it cannot, or for a reader who has asked
   for less motion, the finished mark is here. */
export function Opening() {
    const canvas = useRef(null);
    const gold = useRef(null);
    const down = useRef(null);
    const [laid, setLaid] = useState(false);
    const [done, setDone] = useState(false);

    useEffect(() => {
        const el = canvas.current;
        if (!el || typeof IntersectionObserver !== 'function' || still()) return undefined;
        let gone = false;
        import('../opalus/gild.js')
            .then((m) => m.mountGild(el, { leaf: `${DIR}/leaf.webp`, mark: `${DIR}/mark.webp`, onDone: (is) => { if (!gone) setDone(is); } }))
            .then((made) => {
                if (!made) return;
                if (gone) { made.destroy(); return; }
                gold.current = made;
                setLaid(true);
            })
            .catch(() => {});
        return () => {
            gone = true;
            if (gold.current) gold.current.destroy();
            gold.current = null;
        };
    }, []);

    const at = (e) => { const r = canvas.current.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const hand = {
        onPointerDown(e) { down.current = { x: e.clientX, y: e.clientY }; if (gold.current && e.pointerType !== 'mouse') gold.current.move(...at(e), false, e.timeStamp); },
        onPointerMove(e) { if (gold.current) gold.current.move(...at(e), e.pointerType === 'mouse' || Boolean(down.current), e.timeStamp); },
        onPointerUp(e) {
            const d = down.current;
            down.current = null;
            if (!gold.current) return;
            if (d && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 8) gold.current.tap(...at(e));
            if (e.pointerType !== 'mouse') gold.current.away();
        },
        onPointerCancel() { down.current = null; if (gold.current) gold.current.away(); },
        onPointerLeave() { down.current = null; if (gold.current) gold.current.away(); },
    };

    return (
        <section aria-label="The mark, in gold leaf">
            <div className={`opal-gild${laid ? ' is-laid' : ''}`} {...hand}>
                <img src={`${DIR}/glance-logo.webp`} alt="The Gem Opalus logo: a rounded tile of hammered gold leaf with a calligraphic G cut out of it, above the wordmark." width="680" height="723" loading="eager" />
                <canvas ref={canvas} aria-hidden="true" />
            </div>
            <div className="shell opal-say">
                <p className="opal-say__line">Brush the gold away. The mark stays.</p>
                <p>
                    A gilder covers everything in gold leaf, then brushes it. Gold stays only where it
                    was meant to. The Gem Opalus G is cut from a sheet of leaf like this one.
                </p>
                {laid ? (
                    <button type="button" onClick={() => (done ? gold.current.lay() : gold.current.clear())}>
                        {done ? 'Lay the gold again' : 'Brush it all away'}
                    </button>
                ) : null}
            </div>
        </section>
    );
}

/* ---------- The desk, under a loupe ---------- */

const STEPS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

function Desk() {
    const box = useRef(null);
    const canvas = useRef(null);
    const knob = useRef(null);
    const tag = useRef(null);
    const glass = useRef(null);
    const enhanced = useEnhanced();
    const [on, setOn] = useState(false);
    const [again, setAgain] = useState(0);

    useEffect(() => {
        const el = canvas.current;
        if (!el || typeof IntersectionObserver !== 'function' || still()) return undefined;
        const tall = window.matchMedia('(max-width: 47.99rem)');
        let gone = false, near = null;

        const start = () => {
            import('../opalus/loupe.js')
                .then((m) => m.mountLoupe(el, {
                    src: `${DIR}/${tall.matches ? 'desk-tall' : 'desk'}.webp`,
                    hits: tall.matches ? TALL : WIDE,
                    onMove: (x, y, r, name) => {
                        const low = y + r * 1.12 + 44 > el.clientHeight;
                        knob.current.style.transform = `translate(${x}px, ${y}px)`;
                        knob.current.style.setProperty('--r', `${r}px`);
                        tag.current.style.transform = `translate(${x}px, ${low ? y - r * 1.12 - 40 : y + r * 1.12 + 10}px) translateX(-50%)`;
                        if (name !== null) { tag.current.textContent = name; tag.current.style.opacity = name ? 1 : 0; }
                    },
                }))
                .then((made) => {
                    if (!made) return;
                    if (gone) { made.destroy(); return; }
                    glass.current = made;
                    setOn(true);
                })
                .catch(() => {});
        };
        near = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { near.disconnect(); start(); } }, { rootMargin: '500px 0px' });
        near.observe(box.current);
        /* turned, the desk is laid out the other way */
        const turn = () => { if (glass.current) { glass.current.destroy(); glass.current = null; } setOn(false); setAgain((n) => n + 1); };
        tall.addEventListener('change', turn);
        return () => {
            gone = true;
            near.disconnect();
            tall.removeEventListener('change', turn);
            if (glass.current) glass.current.destroy();
            glass.current = null;
        };
    }, [again]);

    const move = (e) => { if (!glass.current) return; const r = box.current.getBoundingClientRect(); glass.current.go(e.clientX - r.left, e.clientY - r.top); };
    const held = useRef(false);

    return (
        <>
            <p className="opal-words">Everything made for Gem Opalus, on one desk. Take the loupe to it.</p>
            <div
                className={`opal-desk${on ? ' is-on' : ''}`}
                ref={box}
                onPointerMove={(e) => { if (e.pointerType === 'mouse') move(e); }}
                onPointerLeave={(e) => { if (e.pointerType === 'mouse' && glass.current) glass.current.free(); }}
                onClick={move}
            >
                <picture>
                    <source media="(max-width: 47.99rem)" srcSet={`${DIR}/desk-tall.webp`} />
                    <img
                        src={`${DIR}/desk.webp`}
                        alt="A linen desk with the whole identity laid out: a letterhead, an envelope, business cards, a certificate of authenticity, a thank-you card, product tags, tissue paper, colour cards, a type specimen, photographs of a signet ring and a citrine ring, the Instagram profile on a phone, and two real stones, lapis lazuli and turquoise."
                        width="4096"
                        height="2560"
                        loading="lazy"
                        decoding="async"
                    />
                </picture>
                <canvas ref={canvas} key={again} aria-hidden="true" />
                {enhanced ? (
                    <button
                        type="button"
                        className="opal-desk__knob"
                        ref={knob}
                        aria-label="The loupe. Move it with the arrow keys."
                        onPointerDown={(e) => { held.current = true; e.currentTarget.setPointerCapture(e.pointerId); }}
                        onPointerMove={(e) => { if (held.current) move(e); }}
                        onPointerUp={() => { held.current = false; }}
                        onPointerCancel={() => { held.current = false; }}
                        onKeyDown={(e) => { const s = STEPS[e.key]; if (s && glass.current) { e.preventDefault(); glass.current.by(s[0] * 40, s[1] * 40); } }}
                    />
                ) : null}
                <span className="opal-desk__tag" ref={tag} aria-live="polite" />
            </div>
        </>
    );
}

/* ---------- Out in the world ---------- */

const USES = [
    ['sign', 1568, 1045, 'A round shop sign with the gold-leaf mark, on the corner of a blue and brick building.'],
    ['box', 1568, 1154, 'A matte white gift box with the mark in gold, among raw stones and a dried seed pod.'],
    ['bag', 1100, 1217, 'A white paper bag with the mark in gold, on an orange stand.'],
    ['hand', 896, 1200, 'A citrine ring on a hand, against a warm pale wall.'],
];

export default function blocks(project, onZoom) {
    return [
        { key: 'desk', label: 'Under the Loupe', wide: true, body: <Desk /> },
        {
            key: 'use',
            label: 'From Street to Hand',
            wide: true,
            body: (
                <ul className="opal-uses">
                    {USES.map(([file, w, h, alt]) => (
                        <li className={`opal-uses__${file}`} key={file}>
                            <Zoomable src={`${DIR}/use-${file}.webp`} alt={alt} width={String(w)} height={String(h)} loading="lazy" onZoom={onZoom} />
                        </li>
                    ))}
                </ul>
            ),
        },
        {
            key: 'guidelines',
            label: 'The Guidelines',
            wide: true,
            body: (
                <p className="opal-words opal-words--last">
                    All of it is written down in 27 pages, so the next person can keep it right.{' '}
                    <a href={PDF} download>Download the guidelines</a> (PDF, 12 MB).
                </p>
            ),
        },
    ];
}
