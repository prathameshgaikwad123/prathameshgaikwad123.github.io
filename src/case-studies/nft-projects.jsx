import { useCallback, useEffect, useRef, useState } from 'react';
import { Zoomable } from '../components/Lightbox.jsx';
import useCut from '../dino/useCut.js';
import { CROWD, DINOS, DRAWING, FIRST, INK, stage } from '../data/dino.js';

const lower = (s) => s.toLowerCase();
/* The collection numbers its variants (Colour1, Child2); said here as what they look like. */
const said = (s) => s.replace(/^Colour\d$/, 'Two-colour').replace(/^Child\d$/, 'Childlike');

/* Dark words on a light ground, white ones on a dark one. */
const onLight = (hex) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    return r * 0.299 + g * 0.587 + b * 0.114 > 128;
};

/* ---------- The cut: two pictures in the same pose, one either side of it ---------- */

function Cut({ className, label, left, right, cut, children }) {
    return (
        <div className={`dino-cut ${className}`} ref={cut.ref} {...cut.hand}>
            <div className="dino-cut__side">{right}</div>
            <div className="dino-cut__side dino-cut__side--left">{left}</div>
            <span className="dino-cut__edge" aria-hidden="true" />
            <input type="range" min="0" max="100" defaultValue="50" aria-label={label} onChange={(e) => cut.move(Number(e.target.value))} />
            {children}
        </div>
    );
}

/* ---------- The stage: every Dino stands the same way, so half of one fits half of another ---------- */

function Half({ dino, eager }) {
    return (
        <div className={`dino-half${onLight(dino.ground) ? ' dino-half--light' : ''}`} style={{ '--ground': dino.ground }}>
            <img
                key={dino.n}
                src={stage(dino.n)}
                alt={`Dino number ${dino.n}: ${lower(dino.body)} body, ${lower(dino.head)} crystal, ${lower(said(dino.eyes))} eyes.`}
                width="1200"
                height="1200"
                loading="eager"
                fetchPriority={eager ? 'high' : undefined}
                draggable="false"
            />
            <p>
                <strong>Dino #{dino.n}</strong>
                {dino.head} crystal
                <br />
                {said(dino.eyes)} eyes
            </p>
        </div>
    );
}

const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function Opening() {
    const [pair, setPair] = useState([0, 1]);
    const [breaking, setBreaking] = useState(false);
    const canvas = useRef(null);
    const busy = useRef(false);
    const scene = useRef(null);          /* a promise of src/dino/crack.js at work, or of nothing where it cannot */
    const ending = useRef(false);
    const alive = useRef(true);

    const after = useCallback(([, b]) => [(b + 1) % DINOS.length, (b + 2) % DINOS.length], []);
    const start = useCallback(() => {
        if (!scene.current) scene.current = import('../dino/crack.js').then((m) => (alive.current ? m.mountCrack(canvas.current) : null)).catch(() => null);
        return scene.current;
    }, []);

    /* The crystal breaks and the next grows. Where that cannot be drawn, or for a
       reader who has asked for less motion, the pictures simply change. */
    const smash = useCallback((e) => {
        if (busy.current) return;
        const now = pairRef.current, to = after(now), stageEl = cutRef.current.ref.current;
        cutRef.current.hush();
        if (still()) { setPair(to); return; }
        busy.current = true;
        const s = stageEl.getBoundingClientRect(), i = stageEl.querySelector('.dino-half img').getBoundingClientRect(), rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
        const hit = e && e.clientX ? { x: e.clientX - s.left, y: e.clientY - s.top } : { x: 0, y: 0 };
        start().then((made) => {
            if (!made) throw new Error('no scene');
            return made.warm([...now, ...to].map((n) => DINOS[n])).then(() => {
                if (!alive.current) return null;
                setBreaking(true);
                return made.crack({
                    from: now.map((n) => DINOS[n]), to: to.map((n) => DINOS[n]), hit,
                    box: { x: i.left - s.left, y: i.top - s.top, size: i.width },
                    cut: cutRef.current.place, lean: Math.min(5 * rem, Math.max(2 * rem, window.innerWidth * 0.06)),
                });
            });
        }).then(() => { ending.current = true; if (alive.current) setPair(to); }).catch(() => {
            busy.current = false;
            if (alive.current) { setPair(to); setBreaking(false); }
        });
    }, [after, start]);

    const cut = useCut({ onTap: smash, hello: true });
    const cutRef = useRef(cut);
    cutRef.current = cut;
    const pairRef = useRef(pair);
    pairRef.current = pair;
    useEffect(() => {
        alive.current = true;
        return () => { alive.current = false; if (scene.current) scene.current.then((made) => made && made.destroy()); scene.current = null; };
    }, []);

    useEffect(() => {
        /* the pictures have changed under the canvas: once they are painted it goes */
        if (ending.current) {
            ending.current = false;
            const pics = [...cutRef.current.ref.current.querySelectorAll('.dino-half img')];
            Promise.all(pics.map((p) => (p.decode ? p.decode().catch(() => {}) : null)))
                .then(() => requestAnimationFrame(() => requestAnimationFrame(() => { busy.current = false; if (alive.current) setBreaking(false); })));
        }
        /* what the next break needs is with the graphics card before it is asked for */
        if (still()) return undefined;
        const id = setTimeout(() => { start().then((made) => made && !busy.current && made.warm([...pair, ...after(pair)].map((n) => DINOS[n])).catch(() => {})); }, 900);
        return () => clearTimeout(id);
    }, [pair, after, start]);

    return (
        <section aria-label="Two Dinos in one pose">
            <Cut
                className={`dino-stage${breaking ? ' is-breaking' : ''}`}
                label="Move the cut between the two Dinos"
                cut={cut}
                left={<Half dino={DINOS[pair[0]]} eager />}
                right={<Half dino={DINOS[pair[1]]} eager />}
            >
                <canvas className="dino-stage__break" ref={canvas} aria-hidden="true" />
                <button type="button" className="dino-stage__next" onClick={() => smash()} onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()}>Break the crystal</button>
            </Cut>
            <p className="shell dino-stage__line">One pose. 10,000 Dinos.</p>
        </section>
    );
}

/* ---------- The first picture, and the drawing it became ---------- */

const STEPS = ['It began with this picture, which I made.', 'We kept the pose and drew it again, line by line.', 'Then the colour, and it was a Dino.'];

/* src/dino/draw.js draws it, as far as the page has been scrolled. Until then, and
   wherever it cannot run, the two pictures are here side by side. */
function First() {
    const track = useRef(null);
    const canvas = useRef(null);
    const [live, setLive] = useState(false);
    const [step, setStep] = useState(0);

    useEffect(() => {
        const el = track.current;
        if (!el || typeof IntersectionObserver !== 'function' || still()) return undefined;
        let gone = false, scene = null, off = null;
        const near = new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting) return;
            near.disconnect();
            import('../dino/draw.js')
                .then((m) => m.mountDraw(canvas.current, [FIRST, DRAWING, INK], () => { if (!gone) setLive(false); }))
                .then((made) => {
                    if (!made) return;
                    if (gone) { made.destroy(); return; }
                    scene = made;
                    const read = () => {
                        const r = el.getBoundingClientRect(), t = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - window.innerHeight)));
                        scene.set(t);
                        setStep(t < 0.07 ? 0 : t < 0.7 ? 1 : 2);
                    };
                    setLive(true);
                    window.addEventListener('scroll', read, { passive: true });
                    window.addEventListener('resize', read);
                    off = () => { window.removeEventListener('scroll', read); window.removeEventListener('resize', read); };
                    requestAnimationFrame(() => requestAnimationFrame(read));
                })
                .catch(() => {});
        }, { rootMargin: '900px 0px' });
        near.observe(el);
        return () => { gone = true; near.disconnect(); if (off) off(); if (scene) scene.destroy(); };
    }, []);

    return (
        <div className={`dino-draw${live ? ' is-live' : ''}`} ref={track}>
            <div className="dino-draw__pin">
                <div className="dino-draw__art">
                    <canvas ref={canvas} aria-hidden="true" />
                    <img src={FIRST} alt="The first picture: a small blue creature with large eyes and a faceted, glowing crystal for a head, standing beside a green gem." width="1200" height="1200" loading="lazy" />
                    <img src={DRAWING} alt="The drawing it became: a pink Dino in black outline, in the same pose, with three small flying saucers circling its crystal." width="1200" height="1200" loading="lazy" />
                </div>
                <div className="dino-draw__say">
                    {STEPS.map((say, i) => <p key={say} className={live && step !== i ? 'is-off' : undefined}>{say}</p>)}
                </div>
            </div>
        </div>
    );
}

/* ---------- The launch, and who made it ---------- */

function Launch({ opensea, onZoom }) {
    return (
        <>
            <figure className="dino-crowd">
                <Zoomable src={CROWD} alt="A crowd of Dinos in every colour, packed edge to edge, with flying saucers between them." width="1800" height="1043" loading="lazy" onZoom={onZoom} />
            </figure>
            <dl className="dino-launch">
                <div><dt>10,000</dt><dd>made, and all 10,000 minted</dd></div>
                <div><dt>August 2023</dt><dd>on Ethereum</dd></div>
                <div><dt>Two stages</dt><dd>free for the holders’ list, then open to everyone at 0.0063 ETH</dd></div>
            </dl>
            <p className="dino-link">
                <a href={opensea.href} target="_blank" rel="noopener noreferrer">See the whole collection on OpenSea</a>
            </p>
        </>
    );
}

const TEAM = [
    ['Prathamesh Gaikwad', 'Project lead, from idea to execution'],
    ['Chetan Raisa', 'Founder'],
    ['Aakash', 'Artist'],
    ['Andrew', 'Community'],
    ['Rahul', 'Smart contract'],
];

export default function blocks(project, onZoom) {
    /* The collection's link is the one on the record, so it is written once. */
    const opensea = project.facts.find(([, value]) => value.links)[1].links[0];

    return [
        { key: 'first', label: 'From a Picture to a Dino', wide: true, body: <First /> },
        { key: 'launch', label: 'The Launch', wide: true, body: <Launch opensea={opensea} onZoom={onZoom} /> },
        {
            key: 'team',
            label: 'The Team',
            wide: true,
            body: (
                <ul className="dino-team">
                    {TEAM.map(([who, did]) => <li key={who}><strong>{who}</strong>{did}</li>)}
                </ul>
            ),
        },
        {
            key: 'memory',
            label: 'What It Means to Me',
            body: (
                <p className="dino-memory">
                    Dino The Diamond will always stay close to me: a living memory, reminding me
                    that art and love can truly be eternal.
                </p>
            ),
        },
    ];
}
