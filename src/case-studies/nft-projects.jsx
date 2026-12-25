import { useCallback, useEffect, useRef, useState } from 'react';
import { Zoomable } from '../components/Lightbox.jsx';
import { useEnhanced } from '../hooks/dom.js';
import useCut from '../dino/useCut.js';
import { CROWD, DINOS, DRAWING, FIRST, PARTS, WALL, sheet, stage, wall } from '../data/dino.js';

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

export function Opening() {
    const [pair, setPair] = useState([0, 1]);
    const next = useRef(2);
    const flip = useRef(false);       /* the side that gives way changes each time */
    const busy = useRef(false);

    const another = useCallback(() => {
        if (busy.current) return;
        busy.current = true;
        const at = next.current % DINOS.length;
        const img = new Image();
        img.src = stage(DINOS[at].n);
        const go = () => {
            const right = !flip.current;
            cutRef.current.sweep(right ? 1 : -1, () => {
                setPair(([a, b]) => (right ? [a, at] : [at, b]));
                next.current = at + 1;
                flip.current = right;
            }, () => { busy.current = false; });
        };
        (img.decode ? img.decode() : Promise.resolve()).then(go, () => { busy.current = false; });
    }, []);

    const cut = useCut({ onTap: another, hello: true });
    const cutRef = useRef(cut);
    cutRef.current = cut;

    /* the next one is there before it is asked for */
    useEffect(() => {
        const id = setTimeout(() => { new Image().src = stage(DINOS[next.current % DINOS.length].n); }, 900);
        return () => clearTimeout(id);
    }, [pair]);

    return (
        <section aria-label="Two Dinos in one pose">
            <Cut
                className="dino-stage"
                label="Move the cut between the two Dinos"
                cut={cut}
                left={<Half dino={DINOS[pair[0]]} eager />}
                right={<Half dino={DINOS[pair[1]]} eager />}
            >
                <button type="button" className="dino-stage__next" onClick={another} onPointerDown={(e) => e.stopPropagation()}>Another Dino</button>
            </Cut>
            <p className="shell dino-stage__line">One pose. 10,000 Dinos.</p>
        </section>
    );
}

/* ---------- The first picture ---------- */

function First() {
    const cut = useCut({ hello: true });

    return (
        <>
            <div className="dino-words">
                <p>
                    It began with one picture, which I made. We kept the pose and drew it again
                    in clean lines, so that every part of it could be changed.
                </p>
            </div>
            <Cut
                className="dino-first"
                label="Move the cut between the first picture and the drawing"
                cut={cut}
                left={<img src={FIRST} alt="The first picture: a small blue creature with large eyes and a faceted, glowing crystal for a head, standing beside a green gem." width="1200" height="1200" loading="lazy" draggable="false" />}
                right={<img src={DRAWING} alt="The drawing it became: a pink Dino in black outline, in the same pose, with three small flying saucers circling its crystal." width="1200" height="1200" loading="lazy" draggable="false" />}
            />
            <p className="dino-ends" aria-hidden="true"><span>The first picture</span><span>The Dino</span></p>
        </>
    );
}

/* ---------- The parts, and how many of the 10,000 have each ---------- */

const SAYS = {
    head: (n) => `have the ${lower(n)} crystal`,
    eyes: (n) => `have ${n === 'GM' ? n : lower(n)} eyes`,
    mouth: (n) => `have the ${lower(n)} mouth`,
    horns: (n) => `have ${lower(n)} horns`,
    diamond: (n) => `stand beside a ${lower(n)} stone`,
};

function Parts() {
    const field = useRef(null);
    const drawn = useRef(null);
    const enhanced = useEnhanced();
    const [tab, setTab] = useState(0);
    const [at, setAt] = useState(6);
    const part = PARTS[tab];
    const [name, many, colour] = part.list[at];

    /* src/dino/field.js draws the dots, and is fetched as the section comes near. */
    useEffect(() => {
        const el = field.current;
        if (!el || typeof IntersectionObserver !== 'function') return undefined;
        let gone = false;
        const near = new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting) return;
            near.disconnect();
            import('../dino/field.js').then((m) => {
                if (gone) return;
                drawn.current = m.mountField(el);
                drawn.current.light(...latest.current);
            }).catch(() => {});
        }, { rootMargin: '400px 0px' });
        near.observe(el);
        return () => {
            gone = true;
            near.disconnect();
            if (drawn.current) drawn.current.destroy();
            drawn.current = null;
        };
    }, []);

    const latest = useRef([many, colour]);
    latest.current = [many, colour];
    useEffect(() => { if (drawn.current) drawn.current.light(many, colour); }, [many, colour]);

    return (
        <div className="dino-parts">
            <div className="dino-parts__count">
                <canvas ref={field} role="img" aria-label={`10,000 dots in the shape of a cut diamond, ${many.toLocaleString('en')} of them lit`} />
                <p aria-live="polite">
                    <strong style={{ color: colour }}>{many.toLocaleString('en')}</strong>
                    of 10,000 {SAYS[part.file](name)}
                </p>
            </div>

            <div className="dino-parts__pick">
                {enhanced ? (
                    <div className="dino-parts__tabs" role="group" aria-label="Kinds of part">
                        {PARTS.map((p, i) => (
                            <button type="button" key={p.file} aria-pressed={tab === i} onClick={() => { setTab(i); setAt(0); }}>{p.name}</button>
                        ))}
                    </div>
                ) : null}
                <ul className={`dino-parts__sheet dino-parts__sheet--${part.file}`} key={part.file}>
                    {part.list.map(([n, k], i) => (
                        <li key={n}>
                            <button type="button" aria-pressed={at === i} onClick={() => setAt(i)} aria-label={`${n}, ${k.toLocaleString('en')} of 10,000`}>
                                <span
                                    style={{
                                        backgroundImage: `url(${sheet(part.file)})`,
                                        backgroundPosition: `${((i % 4) / 3) * 100}% ${(Math.floor(i / 4) / 2) * 100}%`,
                                        aspectRatio: part.ratio,
                                    }}
                                />
                                {n}
                            </button>
                        </li>
                    ))}
                </ul>
                <p className="dino-parts__note">
                    Twelve of the {part.kinds} in the collection. Altogether there are 432 parts, of 14 kinds.
                    {part.file === 'head' ? ' Most crystals are named after a real gemstone.' : ''}
                </p>
            </div>
        </div>
    );
}

/* ---------- The wall ---------- */

function Wall({ onZoom }) {
    return (
        <ul className="dino-wall">
            {WALL.map(([n, body, head, eyes]) => (
                <li key={n}>
                    <Zoomable
                        src={wall(n)}
                        alt={`Dino number ${n}: ${lower(body)} body, ${lower(head)} crystal, ${lower(said(eyes))} eyes.`}
                        width="500"
                        height="500"
                        loading="lazy"
                        onZoom={onZoom}
                    />
                </li>
            ))}
        </ul>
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
        { key: 'first', label: 'The First Picture', wide: true, body: <First /> },
        { key: 'parts', label: 'How Rare Is It?', wide: true, body: <Parts /> },
        { key: 'wall', label: `${WALL.length} of the 10,000`, wide: true, body: <Wall onZoom={onZoom} /> },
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
