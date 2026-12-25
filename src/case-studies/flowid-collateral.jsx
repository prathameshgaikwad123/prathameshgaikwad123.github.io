import { useEffect, useRef, useState } from 'react';
import { Zoomable } from '../components/Lightbox.jsx';
import { cld, responsive } from '../data/cloudinary.js';
import { PAGES, REASONS, STOPS, VIEWS } from '../data/flowid.js';

const BODY = '(min-width: 92rem) 1072px, (min-width: 62rem) 74vw, 92vw';
const QUARTER = '(min-width: 92rem) 250px, (min-width: 62rem) 17vw, (min-width: 48rem) 22vw, 46vw';

const onDisk = (plate, w) => `${plate.src}-${w}.webp`;

const zoomOf = (plate) => (plate.widths
    ? onDisk(plate, plate.widths[plate.widths.length - 1])
    : cld(plate.src, { w: 2560, h: 2560 }));

const picture = (plate, sizes) => (plate.widths
    ? { src: onDisk(plate, plate.widths[0]), srcSet: plate.widths.map((w) => `${onDisk(plate, w)} ${w}w`).join(', '), sizes }
    : responsive(plate.src, sizes));

function Plate({ plate, sizes, alt, eager, onZoom }) {
    return (
        <span className="frame__media">
            <Zoomable
                {...picture(plate, sizes)}
                zoom={zoomOf(plate)}
                alt={alt}
                width={String(plate.w)}
                height={String(plate.h)}
                loading={eager ? 'eager' : 'lazy'}
                fetchPriority={eager ? 'high' : undefined}
                onZoom={onZoom}
            />
        </span>
    );
}

const TARGET = 1 / 0.6;

const groupings = (n) => {
    if (n <= 1) return [[Array.from({ length: n }, (_, i) => i)]];
    const out = [];
    /* Every way of cutting 0..n-1 into consecutive rows. */
    for (let mask = 0; mask < 1 << (n - 1); mask += 1) {
        const rows = [[0]];
        for (let i = 1; i < n; i += 1) {
            if (mask & (1 << (i - 1))) rows.push([i]);
            else rows[rows.length - 1].push(i);
        }
        out.push(rows);
    }
    return out;
};

function arrange(ratios) {
    let best = null;
    let least = Infinity;
    for (const rows of groupings(ratios.length)) {
        const cost = rows.reduce((sum, row) => {
            const width = row.reduce((w, i) => w + ratios[i], 0);
            return sum + Math.log(width / TARGET) ** 2;
        }, 0);

        if (cost < least - 1e-9 || (Math.abs(cost - least) <= 1e-9 && rows[0].length < best[0].length)) {
            least = cost;
            best = rows;
        }
    }
    return best;
}

function Expo({ photos, onZoom }) {
    const ref = useRef(null);
    const [ratios, setRatios] = useState(() => photos.map((p) => p.w / p.h));

    useEffect(() => {
        const root = ref.current;
        if (!root) return undefined;

        const read = () => {
            const imgs = root.querySelectorAll('img');
            const next = photos.map((p, i) => {
                const img = imgs[i];
                return img && img.naturalWidth && img.naturalHeight
                    ? img.naturalWidth / img.naturalHeight
                    : p.w / p.h;
            });
            setRatios((was) => (was.every((r, i) => Math.abs(r - next[i]) < 0.005) ? was : next));
        };

        read();
        root.addEventListener('load', read, true);
        return () => root.removeEventListener('load', read, true);
    }, [photos]);

    const items = [];
    arrange(ratios).forEach((row, r) => {
        if (r > 0) items.push(<span className="case-expo__break" aria-hidden="true" key={`break-${row[0]}`} />);
        row.forEach((i) => {
            const photo = photos[i];
            items.push(
                <figure className="frame" style={{ '--ar': ratios[i].toFixed(4) }} key={photo.src}>
                    <Plate plate={photo} sizes={BODY} alt={photo.alt} onZoom={onZoom} />
                    {photo.caption ? <figcaption>{photo.caption}</figcaption> : null}
                </figure>,
            );
        });
    });

    return (
        <div className="case-expo" ref={ref}>
            {items}
        </div>
    );
}

/* Mounts a scene as its element comes near, and takes it down again. */
function useScene(ref, load, options) {
    const scene = useRef(null);
    const [ready, setReady] = useState(false);
    const [flat, setFlat] = useState(false);

    useEffect(() => {
        const el = ref.current;
        if (!el || typeof IntersectionObserver !== 'function') return undefined;
        let gone = false;

        const near = new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting) return;
            near.disconnect();
            load()
                .then((mount) => mount(el, { ...options, onLost: () => { scene.current = null; setReady(false); setFlat(true); } }))
                .then((made) => {
                    if (!made) { setFlat(true); return; }
                    if (gone) { made.destroy(); return; }
                    scene.current = made;
                    setReady(true);
                })
                .catch(() => setFlat(true));
        }, { rootMargin: '600px 0px' });
        near.observe(el);

        return () => {
            gone = true;
            near.disconnect();
            if (scene.current) scene.current.destroy();
            scene.current = null;
        };
        /* The options are setters and refs, so they never change. */
    }, []);

    return [ready, scene, flat];
}

/* ---------- From across the hall to the hand ---------- */

const NOTES = STOPS.slice(1);
const HAND = NOTES.length;

/* The section is taller than the screen and its stage is held still, so the
   page's own scroll is the walk. With reduced motion, or without scripts, it is
   the title, the banner and the notes, one under another. */
export function Opening({ project, breadcrumb }) {
    const root = useRef(null);
    const metres = useRef(null);
    const line = useRef(null);
    /* 0 is the title, then one for each note. */
    const [at, setAt] = useState(0);
    const [view, setView] = useState(0);
    const [orange, setOrange] = useState(false);
    const [ready, scene, flat] = useScene(root, () => (
        window.matchMedia('(prefers-reduced-motion: reduce)').matches
            ? Promise.reject(new Error('still'))
            : import('../flowid/walk.js').then((m) => m.mountWalk)
    ), {
        onAt: setAt,
        onTurn: setView,
        onOrange: setOrange,
        onFar: (far, along) => {
            if (metres.current) metres.current.textContent = far.toFixed(1);
            if (line.current) line.current.style.setProperty('--along', along.toFixed(4));
        },
    });
    const { banner } = project;

    const walkTo = (i) => {
        const el = root.current;
        const room = el.offsetHeight - window.innerHeight;
        window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY + room * (i / HAND), behavior: 'smooth' });
    };
    const turn = (n) => scene.current && scene.current.go(n);

    return (
        <section
            className="flow-walk"
            id="top"
            aria-labelledby="case-title"
            ref={root}
            data-ready={ready ? '' : undefined}
            data-flat={flat ? '' : undefined}
            data-orange={orange ? '' : undefined}
        >
            <div className="flow-walk__stage">
                <canvas aria-hidden="true" />
                <img
                    className="flow-walk__still"
                    {...picture(banner, '(min-width: 48rem) 30vw, 60vw')}
                    alt={banner.alt}
                    width={String(banner.w)}
                    height={String(banner.h)}
                    decoding="async"
                />

                <div className="flow-walk__open" data-at={at === 0 ? '' : undefined}>
                    {breadcrumb}
                    <p className="flow-walk__kind">{project.caseCategory}</p>
                    <h1 id="case-title">{project.caseTitle}</h1>
                    <p className="flow-walk__intro">{project.lead}</p>
                    <button type="button" className="flow-walk__start" onClick={() => walkTo(1)}>
                        Walk up to it
                        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3v10M4 9l4 4 4-4" /></svg>
                    </button>
                </div>

                <div className="flow-walk__side" data-at={at > 0 ? '' : undefined}>
                    <div className="flow-walk__row">
                        <p className="flow-walk__far num" aria-hidden="true">
                            <span ref={metres}>8.0</span>
                            <small>metres away</small>
                        </p>
                        <div className="flow-walk__turn" data-at={at === HAND ? '' : undefined} role="group" aria-label="Turn the brochure">
                            <button type="button" disabled={view === 0} onClick={() => turn(view - 1)} aria-label="Turn back">
                                <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M13 8H3M7 4L3 8l4 4" /></svg>
                            </button>
                            <button type="button" disabled={view === 2} onClick={() => turn(view + 1)} aria-label="Turn the page">
                                <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" /></svg>
                            </button>
                            <span className="flow-walk__view" aria-live="polite">{at === HAND ? VIEWS[view] : ''}</span>
                        </div>
                    </div>
                    <ol className="flow-walk__says">
                        {NOTES.map((s, i) => (
                            <li key={s.far} data-at={i + 1 === at ? '' : undefined}>
                                <h2><span className="flow-walk__mark">{s.far} m </span>{s.name}</h2>
                                <p>{s.text}</p>
                            </li>
                        ))}
                    </ol>
                    <div className="flow-walk__stops" role="group" aria-label="How far away to stand" ref={line}>
                        {NOTES.map((s, i) => (
                            <button type="button" key={s.far} aria-pressed={i + 1 === at} aria-label={i + 1 === HAND ? 'In your hand' : `${s.far} metres`} onClick={() => walkTo(i + 1)}>
                                {i + 1 === HAND ? 'In hand' : `${s.far} m`}
                            </button>
                        ))}
                    </div>
                </div>
            </div>
        </section>
    );
}

/* ---------- The brochure, page by page ---------- */

function Pages({ pages, onZoom }) {
    return (
        <ol className="flow-pages">
            {pages.map((page, i) => (
                <li key={page.src}>
                    <figure className="frame">
                        <Plate plate={page} sizes={QUARTER} alt={PAGES[i].alt} onZoom={onZoom} />
                        <figcaption>
                            <span className="num">{i + 1}</span> {PAGES[i].name}
                        </figcaption>
                    </figure>
                </li>
            ))}
        </ol>
    );
}

/* ---------- One idea, two drawings ---------- */

function Reasons() {
    return (
        <div className="flow-twice">
            <p className="case-block__note">
                The banner and the brochure give the same five reasons to choose SpinPro, but they are
                read from different distances. The banner has solid, coloured icons that hold up from
                across a table. In the brochure, held in the hand, the same ideas become thin lines in
                one colour.
            </p>
            <div className="flow-twice__grid" role="table" aria-label="The five icons on the banner and in the brochure">
                {[['On the banner', 'banner'], ['In the brochure', 'brochure']].map(([name, file]) => (
                    <div className="flow-twice__row" role="row" key={file}>
                        <span className="flow-twice__where" role="rowheader">{name}</span>
                        {REASONS.map((r, i) => (
                            <span
                                className={`flow-twice__icon flow-twice__icon--${file}`}
                                style={{ '--i': i }}
                                role="cell"
                                aria-label={r}
                                key={r}
                            />
                        ))}
                    </div>
                ))}
                <div className="flow-twice__row flow-twice__row--names" aria-hidden="true">
                    <span />
                    {REASONS.map((r, i) => <span className="flow-twice__name" style={{ '--i': i }} key={r}>{r}</span>)}
                </div>
            </div>
        </div>
    );
}

export default function blocks(project, onZoom) {
    const { banner, expo, brochure } = project;

    return [
        {
            key: 'expo',
            label: 'At the Expo',
            wide: true,
            body: (
                <>
                    <p className="case-block__note">
                        FLOWID was a Gold Sponsor of Flow Chemistry India 2026, held in Hyderabad on
                        10 and 11 September. This is its stand, G3, with the banner lit from behind.
                    </p>
                    <Expo photos={expo} onZoom={onZoom} />
                </>
            ),
        },
        { key: 'brochure', label: 'The Brochure, Page by Page', wide: true, body: <Pages pages={brochure} onZoom={onZoom} /> },
        { key: 'reasons', label: 'Five Reasons, Drawn Twice', wide: true, body: <Reasons /> },
        {
            key: 'banner',
            label: 'The Whole Banner',
            wide: true,
            body: (
                <figure className="frame case-plate">
                    <Plate plate={banner} sizes={BODY} alt={banner.alt} onZoom={onZoom} />
                </figure>
            ),
        },
    ];
}
