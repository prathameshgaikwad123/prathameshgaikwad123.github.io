import { useCallback, useEffect, useRef, useState } from 'react';
import { Zoomable } from '../components/Lightbox.jsx';
import { STONES } from '../opalus/stones.js';

const DIR = '/assets/images/projects/gem-opalus-identity';
const PDF = '/assets/gem-opalus-brand-identity.pdf';
const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* The stone that was chosen goes with the reader down the page: the scenes are in
   different parts of it, so it is kept here. */
const chosen = { at: 0, told: new Set() };
const choose = (i) => { chosen.at = i; chosen.told.forEach((tell) => tell(i)); };
function useStone() {
    const [at, setAt] = useState(0);
    useEffect(() => { chosen.at = 0; chosen.told.add(setAt); return () => { chosen.told.delete(setAt); }; }, []);
    return at;
}

/* How far the page has been scrolled through a tall element, from 0 to 1, as the
   custom property --t on it and in a ref. A little behind the hand, so a wheel's
   steps do not show. */
function useThrough(ref) {
    const t = useRef(0);
    useEffect(() => {
        const el = ref.current;
        let raf = 0, to = 0, last = 0;
        const set = () => el.style.setProperty('--t', t.current.toFixed(4));
        const read = () => { const r = el.getBoundingClientRect(); to = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - window.innerHeight))); };
        const tick = (now) => { const dt = Math.min(0.05, Math.max(0, now - last) / 1000); last = now; t.current += (to - t.current) * (1 - Math.exp(-dt * 11)); if (Math.abs(to - t.current) < 0.0004) t.current = to; set(); raf = t.current === to ? 0 : requestAnimationFrame(tick); };
        const go = () => { read(); if (!raf && to !== t.current) { last = performance.now(); raf = requestAnimationFrame(tick); } };
        read(); t.current = to; set();
        window.addEventListener('scroll', go, { passive: true });
        window.addEventListener('resize', go);
        return () => { cancelAnimationFrame(raf); window.removeEventListener('scroll', go); window.removeEventListener('resize', go); };
    }, [ref]);
    return t;
}

/* ---------- The stone, and the letter it is part of ---------- */

export function Opening() {
    const tall = useRef(null);
    const canvas = useRef(null);
    const mark = useRef(null);
    const picks = useRef([]);
    const scene = useRef(null);
    const grip = useRef(null);
    const draw = useRef(null);
    const at = useStone();
    const t = useThrough(tall);
    const [live, setLive] = useState(false);
    const stone = STONES[at];

    useEffect(() => {
        const el = canvas.current;
        if (!el || typeof IntersectionObserver !== 'function' || still()) return undefined;
        let gone = false;
        const how = () => {
            const c = el.getBoundingClientRect(), m = mark.current.getBoundingClientRect();
            return { t: t.current, mark: { x: m.left - c.left, y: m.top - c.top, w: m.width, h: m.height } };
        };
        import('../opalus/scene.js').then((m) => {
            if (gone) return;
            const made = m.mountStone(el, { how, start: chosen.at });
            if (!made) return;
            scene.current = made;
            draw.current = () => m.stills(picks.current);
            setLive(true);
        }).catch(() => {});
        return () => { gone = true; if (scene.current) scene.current.destroy(); scene.current = null; };
    }, [t]);

    useEffect(() => { if (scene.current) scene.current.choose(at); }, [at]);
    useEffect(() => { if (live && draw.current) draw.current(); }, [live]);      /* they have a size only once they are shown */

    const hand = {
        onPointerDown(e) { if (!scene.current || t.current > 0.12) return; grip.current = { x: e.clientX, y: e.clientY, t: e.timeStamp }; scene.current.grab(); if (e.pointerType === 'mouse') e.currentTarget.setPointerCapture(e.pointerId); },
        onPointerMove(e) {
            if (!scene.current) return;
            const r = e.currentTarget.getBoundingClientRect();
            scene.current.lamp(((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1);
            const g = grip.current;
            if (!g) return;
            scene.current.turn(e.clientX - g.x, e.pointerType === 'mouse' ? e.clientY - g.y : 0, (e.timeStamp - g.t) / 1000);
            grip.current = { x: e.clientX, y: e.clientY, t: e.timeStamp };
        },
        onPointerUp() { if (grip.current && scene.current) scene.current.drop(); grip.current = null; },
        onPointerCancel() { if (grip.current && scene.current) scene.current.drop(); grip.current = null; },
    };

    return (
        <section className={`opal-stone${live ? ' is-live' : ''}`} ref={tall} aria-label="Choose a stone">
            <div className="opal-stone__pin">
                <img className="opal-stone__mark" ref={mark} src={`${DIR}/lockup.webp`} alt="The Gem Opalus logo: a rounded tile of hammered gold leaf with a calligraphic G cut out of it. The G ends in a small cut stone, seen from the side." width="1500" height="1251" />
                <canvas ref={canvas} aria-hidden="true" {...hand} />

                <div className="opal-stone__facts" key={stone.key}>
                    <h2>{stone.name}</h2>
                    <dl>
                        <div><dt>Colour</dt><dd>{stone.colour}</dd></div>
                        <div><dt>Cut</dt><dd>{stone.cut}</dd></div>
                        <div><dt>Family</dt><dd>{stone.family}</dd></div>
                        <div><dt>Hardness</dt><dd>{stone.hardness}</dd></div>
                    </dl>
                </div>
                <div className="opal-stone__pick" role="group" aria-label="Choose a stone">
                    {STONES.map((s, i) => (
                        <button type="button" key={s.key} aria-pressed={i === at} aria-label={s.name} onClick={() => choose(i)} style={{ '--swatch': s.swatch }}>
                            <canvas ref={(el) => { picks.current[i] = el; }} aria-hidden="true" />
                        </button>
                    ))}
                </div>
                <p className="opal-stone__say">Look at the top of the G. The letter ends in a cut stone.</p>
            </div>
        </section>
    );
}

/* ---------- Its papers ---------- */

const two = (n) => String(n).padStart(2, '0');

function useLying(tall, how) {
    const canvas = useRef(null);
    const scene = useRef(null);
    const at = useRef(how);
    at.current = how;
    useEffect(() => {
        const el = canvas.current;
        if (!el || typeof IntersectionObserver !== 'function' || still()) return undefined;
        let gone = false;
        const near = new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting) return;
            near.disconnect();
            import('../opalus/scene.js').then((m) => { if (!gone) scene.current = m.mountLying(el, { how: () => at.current(), which: () => chosen.at }); }).catch(() => {});
        }, { rootMargin: '600px 0px' });
        near.observe(tall.current);
        const box = tall.current;
        const lamp = (e) => { if (scene.current) scene.current.lamp((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1); };
        box.addEventListener('pointermove', lamp);
        return () => { gone = true; near.disconnect(); box.removeEventListener('pointermove', lamp); if (scene.current) scene.current.destroy(); scene.current = null; };
    }, [tall]);
    return canvas;
}
const part = (a, b, v) => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); };

function Papers() {
    const tall = useRef(null);
    const at = useStone();
    const t = useThrough(tall);
    const [today, setToday] = useState('');
    const stone = STONES[at];
    const canvas = useLying(tall, useCallback(() => { const k = part(0.42, 0.62, t.current); return { size: k ? 0.5 * (0.4 + 0.6 * k) : 0, lift: 1 - k }; }, [t]));
    useEffect(() => { const d = new Date(); setToday(`${two(d.getDate())}.${two(d.getMonth() + 1)}.${d.getFullYear()}`); }, []);

    const lines = [stone.name, stone.carats, stone.cut, stone.colour, stone.mm, 'This page', 'None: it is light', today];

    return (
        <div className="opal-tall opal-papers" ref={tall}>
            <div className="opal-tall__pin">
                <div className="opal-cert">
                    <div className="opal-cert__inside">
                        <img src={`${DIR}/cert-inside.webp`} alt="The inside of the certificate of authenticity, with lines for the stone’s details." width="900" height="1277" loading="lazy" />
                        <ol aria-label="The details of the stone you chose">
                            {lines.map((line, i) => <li key={i} style={{ '--i': i }}><span key={stone.key}>{line}</span></li>)}
                        </ol>
                        <canvas ref={canvas} aria-hidden="true" />
                    </div>
                    <div className="opal-cert__cover">
                        <img src={`${DIR}/cert-cover.webp`} alt="The cover: Certificate of Authenticity, in gold and white on dark brown, under the gold-leaf mark." width="900" height="1268" loading="lazy" />
                        <p aria-hidden="true">The Earth’s treasures, shaped by time, made to be yours.</p>
                    </div>
                </div>
                <p className="opal-tall__say">Its size and its weight are measured from the stone you turned.</p>
            </div>
        </div>
    );
}

/* ---------- Its box ---------- */

function Box() {
    const tall = useRef(null);
    useStone();
    const t = useThrough(tall);
    const canvas = useLying(tall, useCallback(() => { const k = part(0.02, 0.24, t.current); return { size: t.current > 0.86 ? 0 : 0.62, lift: 1 - k }; }, [t]));

    return (
        <div className="opal-tall opal-boxed" ref={tall}>
            <div className="opal-tall__pin">
                <div className="opal-box">
                    <div className="opal-box__base"><div className="opal-box__well" /></div>
                    <canvas ref={canvas} aria-hidden="true" />
                    <div className="opal-box__lid">
                        <img src={`${DIR}/lockup.webp`} alt="The lid of the box: white, with the gold mark and nothing else." width="1500" height="1251" loading="lazy" />
                    </div>
                </div>
                <p className="opal-tall__say">White, with one gold signature.</p>
            </div>
        </div>
    );
}

/* ---------- And out in the world ---------- */

const RULES = [
    ['One stone in the frame.', 'It is always the most colourful thing there.'],
    ['Almost half of it stays empty.', 'Forty per cent of every layout, or more.'],
    ['Gold is a line or a word.', 'It is never a background.'],
];

export default function blocks(project, onZoom) {
    return [
        { key: 'papers', label: 'Its Papers', wide: true, body: <Papers /> },
        { key: 'box', label: 'Its Box', wide: true, body: <Box /> },
        {
            key: 'world',
            label: 'And Then It Is Yours',
            wide: true,
            body: (
                <ul className="opal-world">
                    <li className="opal-world__ring"><Zoomable src={`${DIR}/signet.webp`} alt="A gold signet ring engraved with the Gem Opalus G, on a dark workshop table." width="1308" height="1202" loading="lazy" onZoom={onZoom} /></li>
                    <li><Zoomable src={`${DIR}/use-hand.webp`} alt="A citrine ring on a hand, against a warm pale wall." width="896" height="1200" loading="lazy" onZoom={onZoom} /></li>
                    <li><Zoomable src={`${DIR}/use-sign.webp`} alt="A round shop sign with the gold-leaf mark, on the corner of a blue and brick building." width="1568" height="1045" loading="lazy" onZoom={onZoom} /></li>
                </ul>
            ),
        },
        {
            key: 'rules',
            label: 'The Rules',
            wide: true,
            body: (
                <>
                    <ul className="opal-rules">
                        {RULES.map(([rule, why]) => <li key={rule}><strong>{rule}</strong>{why}</li>)}
                    </ul>
                    <p className="opal-rules__more">There are 27 pages of them. <a href={PDF} download>Download the guidelines</a> (PDF, 12 MB).</p>
                </>
            ),
        },
    ];
}
