import { useEffect, useRef, useState } from 'react';
import { Zoomable } from '../components/Lightbox.jsx';
import { BOOKS, COVERS, EVENT, PIECES, POSTS, RULES, YEARS } from '../data/voepl.js';

const BODY = '(min-width: 92rem) 1072px, (min-width: 62rem) 74vw, 92vw';
const THIRD = '(min-width: 92rem) 340px, (min-width: 62rem) 24vw, (min-width: 48rem) 30vw, 46vw';

const at = (file, w) => `/assets/images/projects/voepl/${file}-${w}.webp`;
const pic = (p, sizes) => ({ src: at(p.file, p.widths[0]), srcSet: p.widths.map((w) => `${at(p.file, w)} ${w}w`).join(', '), sizes });

/* ---------- One designer ---------- */

const LAST = PIECES.length;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const ease = (t) => { const x = clamp(t); return x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2; };

/* The pieces, all at once: rows as wide as each other, to fit the room. */
const WIDE = [[0, 1], [2, 4, 3]];
const TALL = [[1], [0, 2, 3], [4]];
function wall(room, ROWS) {
    const gap = Math.min(room.w, room.h) * 0.03;
    const ratio = (i) => PIECES[i].w / PIECES[i].h;
    const heights = (w) => ROWS.map((r) => (w - gap * (r.length - 1)) / r.reduce((s, i) => s + ratio(i), 0));
    let w = room.w;
    const tall = (v) => heights(v).reduce((s, h) => s + h, 0) + gap * (ROWS.length - 1);
    if (tall(w) > room.h) w *= room.h / tall(w);
    const hs = heights(w);
    const out = [];
    let y = room.y + (room.h - tall(w)) / 2;
    ROWS.forEach((r, k) => {
        let x = room.x + (room.w - w) / 2;
        r.forEach((i) => { out[i] = [x, y, hs[k] * ratio(i), hs[k]]; x += hs[k] * ratio(i) + gap; });
        y += hs[k] + gap;
    });
    return out;
}

/* The section is taller than the screen and its stage is held still, so the
   page's own scroll changes the frame. With reduced motion, or without scripts,
   the pieces are simply set out with their notes. */
export function Opening() {
    const root = useRef(null);
    const [now, setNow] = useState(0);

    useEffect(() => {
        const section = root.current;
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
        const stage = section.querySelector('.desk__stage');
        const frames = [...section.querySelectorAll('.desk__piece')];
        const words = section.querySelector('.desk__words');
        const wide = window.matchMedia('(min-width: 48rem)');
        let place = null;
        let t = -1;
        let goal = 0;
        let frame = 0;
        let last = 0;
        let stop = 0;
        let rise = 0;
        let risen = 0;

        const measure = () => {
            const w = stage.clientWidth;
            const h = stage.clientHeight;
            const room = wide.matches
                ? { x: w * 0.4, y: h * 0.1, w: w * 0.55, h: h * 0.8, all: { x: w * 0.36, y: h * 0.1, w: w * 0.61, h: h * 0.8 } }
                : { x: w * 0.06, y: 76, w: w * 0.88, h: words.offsetTop - 76 - h * 0.03 };
            const one = PIECES.map((p) => {
                const k = Math.min(room.w / p.w, room.h / p.h) * p.size;
                return [room.x + (room.w - p.w * k) / 2, room.y + (room.h - p.h * k) / 2, p.w * k, p.h * k];
            });
            /* Whichever way of setting them out makes them larger. */
            const area = (boxes) => boxes.reduce((s, b) => s + b[2] * b[3], 0);
            const [a, b] = [WIDE, TALL].map((rows) => wall(room.all || room, rows));
            place = { one, all: area(a) > area(b) ? a : b, room, h };
        };

        const read = () => {
            const box = section.getBoundingClientRect();
            const x = clamp(-box.top / Math.max(1, box.height - stage.clientHeight)) * LAST;
            const i = Math.min(Math.floor(x), LAST - 1);
            goal = i + ease((x - i - 0.3) / 0.62);
            /* Until the stage fills the screen, keep to the part that shows. */
            const showing = clamp((window.innerHeight - box.top) / place.h, 0.35, 1);
            const rest = place.room.y + place.room.h / 2;
            const lift = Math.min(0, (showing * place.h) / 2 - rest);
            rise = Math.max(lift, 28 - place.one[0][1]);
            stage.style.setProperty('--lift', `${rise.toFixed(1)}px`);
        };

        const draw = () => {
            risen = rise;
            const i = Math.min(Math.floor(t), LAST - 1);
            const f = t - i;
            frames.forEach((el, n) => {
                let box = place.one[n];
                let show = 0;
                let up = 1;
                if (i < LAST - 1) {
                    /* One becomes the next: both take the shape in between. */
                    if (n === i) { box = box.map((v, k) => mix(v, place.one[i + 1][k], f)); show = 1 - clamp((f - 0.55) / 0.4); }
                    if (n === i + 1) { box = place.one[i].map((v, k) => mix(v, box[k], f)); show = clamp(f / 0.55); up = 2; }
                } else {
                    const own = n === LAST - 1 ? f : ease((f - 0.12 - n * 0.05) / 0.62);
                    const from = n === LAST - 1 ? box : [box[0] + box[2] * 0.2, box[1] + box[3] * 0.2, box[2] * 0.6, box[3] * 0.6];
                    box = from.map((v, k) => mix(v, place.all[n][k], own));
                    show = n === LAST - 1 ? 1 : clamp(own * 2.2);
                    up = n === LAST - 1 ? 1 : 2;
                }
                const s = el.style;
                s.visibility = show > 0.004 ? 'visible' : 'hidden';
                s.opacity = show;
                s.zIndex = up;
                s.transform = `translate(${box[0].toFixed(2)}px, ${(box[1] + rise).toFixed(2)}px)`;
                s.width = `${box[2].toFixed(2)}px`;
                s.height = `${box[3].toFixed(2)}px`;
            });
            const next = Math.round(t);
            if (next !== stop) { stop = next; setNow(next); }
        };

        const tick = (time) => {
            frame = 0;
            const dt = Math.min(0.05, last ? (time - last) / 1000 : 0.016);
            last = time;
            t += (goal - t) * (1 - Math.exp(-dt * 12));
            if (Math.abs(goal - t) < 0.0006) t = goal;
            draw();
            if (t !== goal) frame = requestAnimationFrame(tick);
            else last = 0;
        };
        const onScroll = () => {
            read();
            if (rise !== risen) draw();
            if (!frame && t !== goal) frame = requestAnimationFrame(tick);
        };
        const onResize = () => { measure(); read(); draw(); };

        measure();
        read();
        t = goal;
        draw();
        section.dataset.ready = '';
        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onResize);
        return () => {
            cancelAnimationFrame(frame);
            window.removeEventListener('scroll', onScroll);
            window.removeEventListener('resize', onResize);
        };
    }, []);

    const goTo = (i) => {
        const el = root.current;
        window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY + (el.offsetHeight - window.innerHeight) * (i / LAST), behavior: 'smooth' });
    };

    return (
        <section className="desk" aria-label="Five pieces of work for VOEPL, by one designer" ref={root}>
            <div className="desk__stage">
                <ol className="desk__pieces">
                    {PIECES.map((p, i) => (
                        <li key={p.file}>
                            <div className="desk__piece">
                                <img
                                    {...pic(p, p.w > p.h ? '(min-width: 48rem) 55vw, 88vw' : '(min-width: 48rem) 36vw, 70vw')}
                                    alt={p.alt}
                                    width={p.w}
                                    height={p.h}
                                    loading={i ? 'lazy' : 'eager'}
                                    fetchPriority={i ? undefined : 'high'}
                                    decoding="async"
                                />
                            </div>
                            <div className="desk__note" data-at={i === now ? '' : undefined}>
                                <h2>{p.name}</h2>
                                <p>{p.text}</p>
                            </div>
                        </li>
                    ))}
                </ol>
                <div className="desk__words">
                    <div className="desk__note desk__note--end" data-at={now === LAST ? '' : undefined}>
                        <h2>One designer.</h2>
                        <p>Social, slides, print and events for a listed company, all from the same desk.</p>
                    </div>
                    <div className="desk__stops" role="group" aria-label="Pieces of work">
                        {[...PIECES.map((p) => p.name), 'All of them'].map((name, i) => (
                            <button type="button" key={name} aria-label={name} aria-pressed={i === now} onClick={() => goTo(i)}><i /></button>
                        ))}
                    </div>
                </div>
            </div>
        </section>
    );
}

/* ---------- The same day, two years apart ---------- */

/* Three pictures and one position between them. Each has its own slider over it,
   so it works by pull, by finger and by arrow key. */
function Years() {
    const [cut, setCut] = useState(50);

    return (
        <div className="years" style={{ '--cut': `${cut}%` }}>
            {YEARS.map((y) => (
                <figure key={y.name}>
                    <div className="years__pair">
                        <img src={at(y.now, 540)} srcSet={`${at(y.now, 540)} 540w, ${at(y.now, 1080)} 1080w`} sizes={THIRD} alt={`The ${y.name} post for 2026.`} width="1080" height="1350" loading="lazy" decoding="async" />
                        <img className="years__then" src={at(y.then, 540)} srcSet={`${at(y.then, 540)} 540w, ${at(y.then, 1080)} 1080w`} sizes={THIRD} alt={`The ${y.name} post for 2024.`} width="1080" height="1350" loading="lazy" decoding="async" />
                        <span className="years__line" aria-hidden="true"><i /></span>
                        <span className="years__tag years__tag--then" aria-hidden="true">2024</span>
                        <span className="years__tag" aria-hidden="true">2026</span>
                        <input type="range" min="0" max="100" value={cut} aria-label={`${y.name}: 2026 to 2024`} aria-valuetext={`${cut}% of 2024 showing`} onChange={(e) => setCut(Number(e.target.value))} />
                    </div>
                    <figcaption>{y.name}</figcaption>
                </figure>
            ))}
        </div>
    );
}

/* ---------- Eleven versions of one cover ---------- */

function Covers() {
    const [n, setN] = useState(COVERS.length - 1);
    const final = n === COVERS.length - 1;

    return (
        <div className="tries">
            <div className="tries__big">
                {COVERS.map((c, i) => (
                    <img key={c} src={at(c, 816)} data-at={i === n ? '' : undefined} alt={i === n ? `Version ${i + 1} of the commercial refrigeration cover${final ? ', the final one' : ''}.` : ''} width="816" height="1056" loading="lazy" decoding="async" />
                ))}
            </div>
            <div className="tries__side">
                <p className="tries__no num" aria-live="polite">{final ? 'The final one' : `Version ${n + 1} of 11`}</p>
                <div className="tries__strip" role="group" aria-label="Versions of the cover">
                    {COVERS.map((c, i) => (
                        <button type="button" key={c} aria-pressed={i === n} aria-label={i === COVERS.length - 1 ? 'The final version' : `Version ${i + 1}`} onClick={() => setN(i)} onPointerEnter={(e) => { if (e.pointerType === 'mouse') setN(i); }}>
                            <img src={at(c, 160)} alt="" width="160" height="207" loading="lazy" decoding="async" />
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
}

/* ---------- Pictures ---------- */

function Piece({ p, sizes, caption, onZoom }) {
    return (
        <figure>
            <Zoomable {...pic(p, sizes)} zoom={at(p.file, p.widths[1])} alt={p.alt} width={String(p.w)} height={String(p.h)} loading="lazy" onZoom={onZoom} />
            {caption ? <figcaption>{caption}</figcaption> : null}
        </figure>
    );
}

export default function blocks(project, onZoom) {
    return [
        {
            key: 'growth',
            label: 'From 300 to 5,300',
            wide: true,
            body: (
                <>
                    <p className="desk-lead">
                        VOEPL had about 300 followers on LinkedIn when I took over its page. It now has more
                        than 5,300, and still climbs.
                    </p>
                    <p className="case-block__note">
                        The posts have come a long way with it. These are the same three festivals, two
                        years apart. Pull the line across.
                    </p>
                    <Years />
                </>
            ),
        },
        {
            key: 'ideas',
            label: 'An Idea in Every Post',
            wide: true,
            body: (
                <>
                    <p className="case-block__note">
                        A greeting is easy to scroll past, so each one gets an idea of its own. I use AI to
                        make some of the images. The idea, the direction and the layout are mine.
                    </p>
                    <div className="desk-grid desk-grid--three">
                        {POSTS.map(([file, caption, alt]) => (
                            <Piece key={file} p={{ file, widths: [540, 1080], w: 1080, h: 1350, alt }} sizes={THIRD} caption={caption} onZoom={onZoom} />
                        ))}
                    </div>
                </>
            ),
        },
        {
            key: 'cover',
            label: 'One Cover, Eleven Times',
            wide: true,
            body: (
                <>
                    <p className="case-block__note">
                        The headline never changes. The light, the ground and the line-up do, until the
                        freezers look cold.
                    </p>
                    <Covers />
                </>
            ),
        },
        {
            key: 'print',
            label: 'The Catalogues',
            wide: true,
            body: (
                <>
                    <p className="case-block__note">
                        Three catalogues for ACREX 2026, on one grid, so that a page of specifications is as
                        easy to look at as a cover.
                    </p>
                    <div className="desk-grid desk-grid--four">
                        {BOOKS.map((b) => <Piece key={b.file} p={b} sizes={THIRD} caption={b.name} onZoom={onZoom} />)}
                    </div>
                </>
            ),
        },
        {
            key: 'night',
            label: 'Together Towards Tomorrow',
            wide: true,
            body: (
                <>
                    <p className="case-block__note">
                        In 2026 VOEPL moved to the main boards of the BSE and NSE. I designed the artwork
                        for the evening, from the six-foot banners to the posts that followed.
                    </p>
                    <div className="desk-night">
                        {EVENT.map((p) => <Piece key={p.file} p={p} sizes={BODY} onZoom={onZoom} />)}
                    </div>
                </>
            ),
        },
        {
            key: 'rules',
            label: 'The Rules Behind It',
            wide: true,
            body: (
                <>
                    <p className="case-block__note">
                        I wrote the brand guidelines too, for VOEPL and two of its subsidiaries, so that
                        anyone who uses the logo gets it right.
                    </p>
                    <div className="desk-rules">
                        <dl>
                            <div><dt>Indigo Dye</dt><dd>#283D65</dd></div>
                            <div><dt>Sky Blue</dt><dd>#1F8DC7</dd></div>
                            <div><dt>White</dt><dd>#FFFFFF</dd></div>
                        </dl>
                        <Piece p={RULES} sizes={BODY} onZoom={onZoom} />
                    </div>
                </>
            ),
        },
    ];
}
