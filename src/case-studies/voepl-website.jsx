import { useEffect, useRef, useState } from 'react';
import { Zoomable } from '../components/Lightbox.jsx';
import { BANNER, BOOKS, INSTAGRAM, MARK, POSTS, page, post } from '../data/voepl.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Social media ---------- */

const BIG_POSTS = POSTS.map((name, i) => ({ src: post(i, 900), alt: name }));

/* A window on the whole feed. The section is taller than the screen and the
   window is held still, so the page's own scroll runs the posts past: nobody gets
   stuck in a second scrollbar. With reduced motion, or without scripts, the
   window scrolls by itself like any other box. */
export function Opening({ onZoom }) {
    const root = useRef(null);
    const [all, setAll] = useState(false);
    const [focus, setFocus] = useState(0);
    const run = useRef(null);

    /* Every post is fetched once the page itself has loaded, so that a quick
       scroll does not run past empty squares. */
    useEffect(() => {
        const go = () => setAll(true);
        if (document.readyState === 'complete') { go(); return undefined; }
        window.addEventListener('load', go);
        return () => window.removeEventListener('load', go);
    }, []);

    useEffect(() => {
        if (still()) return undefined;
        const section = root.current;
        const stage = section.querySelector('.feed__stage');
        const frame = section.querySelector('.feed__window');
        const view = section.querySelector('.feed__view');
        const track = section.querySelector('.feed__track');
        const count = section.querySelector('.feed__count b');
        let travel = 0;
        let length = 1;
        let t = -1;
        let goal = 0;
        let raf = 0;
        let last = 0;

        const measure = () => {
            travel = Math.max(0, track.offsetHeight - view.clientHeight);
            length = Math.max(1, travel * 0.46);
            section.style.setProperty('--run', `${Math.round(length)}px`);
        };
        const read = () => {
            const top = section.getBoundingClientRect().top;
            goal = clamp(-top / length);
            /* It leans back a little until it fills the screen. */
            frame.style.setProperty('--lean', `${(clamp(top / stage.clientHeight) * 16).toFixed(2)}deg`);
        };
        const draw = () => {
            track.style.transform = `translate3d(0, ${(-t * travel).toFixed(1)}px, 0)`;
            const grid = track.lastElementChild;
            const seen = (t * travel + view.clientHeight - grid.offsetTop) / grid.offsetHeight;
            count.textContent = Math.round(clamp(seen, 1 / POSTS.length) * POSTS.length);
        };
        const tick = (time) => {
            raf = 0;
            const dt = Math.min(0.05, last ? (time - last) / 1000 : 0.016);
            last = time;
            t += (goal - t) * (1 - Math.exp(-dt * 14));
            if (Math.abs(goal - t) * travel < 0.3) t = goal;
            draw();
            if (t !== goal) raf = requestAnimationFrame(tick);
            else last = 0;
        };
        const onScroll = () => { read(); if (!raf && t !== goal) raf = requestAnimationFrame(tick); };
        const onResize = () => { measure(); read(); t = goal; draw(); };

        /* Bring a post reached by keyboard into the window. */
        run.current = (tile) => {
            view.scrollTop = 0;
            const y = track.lastElementChild.offsetTop + tile.offsetTop - (view.clientHeight - tile.offsetHeight) / 2;
            window.scrollTo({ top: section.getBoundingClientRect().top + window.scrollY + clamp(y / (travel || 1)) * length, behavior: 'instant' });
        };

        onResize();
        window.addEventListener('scroll', onScroll, { passive: true });
        const watch = new ResizeObserver(onResize);
        watch.observe(view);
        watch.observe(track);
        return () => {
            cancelAnimationFrame(raf);
            watch.disconnect();
            window.removeEventListener('scroll', onScroll);
            run.current = null;
        };
    }, []);

    /* One stop for the Tab key, then the arrows. */
    const onKeyDown = (e) => {
        const tiles = [...e.currentTarget.querySelectorAll('button')];
        const wide = getComputedStyle(e.currentTarget).gridTemplateColumns.split(' ').length;
        const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -wide, ArrowDown: wide, Home: -Infinity, End: Infinity }[e.key];
        if (!step) return;
        e.preventDefault();
        const next = clamp(focus + step, 0, tiles.length - 1);
        setFocus(next);
        tiles[next].focus({ preventScroll: Boolean(run.current) });
        if (run.current) run.current(tiles[next]);
    };

    return (
        <section className="feed" aria-labelledby="feed-title" ref={root}>
            <div className="feed__stage">
                <h2 className="feed__title case-block__label" id="feed-title">Social Media</h2>
                <div className="feed__window">
                    <div className="feed__bar">
                        <span className="feed__handle">voepl_india</span>
                        <span className="feed__count num" aria-hidden="true"><b>{POSTS.length}</b> / {POSTS.length}</span>
                        <a href={INSTAGRAM} target="_blank" rel="noopener noreferrer">Open Instagram</a>
                    </div>
                    <div className="feed__view">
                        <div className="feed__track">
                            <div className="feed__head">
                                <img src={MARK} alt="" width="176" height="176" />
                                <div>
                                    <p className="feed__name">Virtuoso Optoelectronics Limited</p>
                                    <p>{POSTS.length} posts, designed by me.</p>
                                </div>
                            </div>
                            <ul className="feed__grid" onKeyDown={onKeyDown}>
                                {POSTS.map((name, i) => (
                                    <li key={post(i, 400)}>
                                        <button
                                            type="button"
                                            tabIndex={i === focus ? 0 : -1}
                                            onClick={(e) => { setFocus(i); onZoom({ list: BIG_POSTS, at: i, opener: e.currentTarget }); }}
                                        >
                                            <img src={post(i, 400)} alt={name} width="400" height="500" loading={i < 12 || all ? 'eager' : 'lazy'} decoding="async" />
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}

/* ---------- The catalogues ---------- */

const leavesOf = (book) => book.pages / 2;

/* A catalogue that turns its pages. Each leaf is a sheet with a page on both
   sides; choosing a catalogue leafs through it once and leaves it open. */
function Catalogues({ onZoom }) {
    const root = useRef(null);
    const timers = useRef([]);
    const swipe = useRef(null);
    const chosen = useRef(false);
    const [n, setN] = useState(0);
    const [turned, setTurned] = useState(0);
    const book = BOOKS[n];
    const leaves = leavesOf(book);

    const stop = () => { timers.current.forEach(clearTimeout); timers.current = []; };

    const open = (i) => {
        stop();
        chosen.current = true;
        setN(i);
        const end = Math.max(1, leavesOf(BOOKS[i]) - 1);
        if (still()) { setTurned(end); return; }
        setTurned(0);
        for (let k = 1; k <= end; k += 1) timers.current.push(setTimeout(() => setTurned(k), 350 + (k - 1) * 260));
    };

    useEffect(() => {
        const watch = new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting) return;
            watch.disconnect();
            /* The other catalogues, so that they open without a wait. */
            BOOKS.slice(1).forEach((b) => { for (let p = 1; p <= b.pages; p += 1) new Image().src = page(b, p, 700); });
            /* Unless someone has already picked one. */
            if (!chosen.current) open(0);
        }, { threshold: 0.45 });
        watch.observe(root.current);
        return () => { watch.disconnect(); stop(); };
    }, []);

    /* Past the last page is the next catalogue. */
    const go = (d) => {
        stop();
        chosen.current = true;
        const to = turned + d;
        if (to >= 0 && to <= leaves) setTurned(to);
        else open((n + d + BOOKS.length) % BOOKS.length);
    };

    const left = turned * 2;
    /* A leaflet of two pages is laid out with both sides in view. */
    const flat = book.pages === 2 && turned === 1;
    const showing = flat ? [1, 2] : [left, left + 1].filter((p) => p >= 1 && p <= book.pages);
    const read = (p, opener) => onZoom({
        list: Array.from({ length: book.pages }, (_, i) => ({ src: page(book, i + 1, 1400), alt: `${book.name}, page ${i + 1}` })),
        at: p - 1,
        opener,
    });

    const face = (p, side, seen = showing.includes(p)) => (
        <button type="button" className={`book__face book__face--${side}`} tabIndex={seen ? 0 : -1} aria-hidden={seen ? undefined : true} onClick={(e) => read(p, e.currentTarget)}>
            <img src={page(book, p, 700)} srcSet={`${page(book, p, 700)} 700w, ${page(book, p, 1400)} 1400w`} sizes="(min-width: 64rem) 30rem, 46vw" alt={`${book.name} catalogue, page ${p}`} width="700" height={Math.round(700 / book.ratio)} loading="lazy" decoding="async" />
        </button>
    );

    return (
        <div className="cats" ref={root}>
            <div className="cats__room">
            <div className="cats__open">
            <div
                className="book"
                style={{ '--ratio': book.ratio }}
                data-at={turned === 0 ? 'front' : turned === leaves && !flat ? 'back' : 'open'}
                onPointerDown={(e) => { swipe.current = [e.clientX, e.clientY]; }}
                onPointerUp={(e) => {
                    const [x, y] = swipe.current || [e.clientX, e.clientY];
                    const dx = e.clientX - x;
                    swipe.current = Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(e.clientY - y) ? 'done' : null;
                    if (swipe.current) go(dx < 0 ? 1 : -1);
                }}
                onClickCapture={(e) => { if (swipe.current === 'done') { e.stopPropagation(); swipe.current = null; } }}
            >
                <div className="book__body" key={book.file}>
                    {book.pages === 2 ? <div className="book__leaf" style={{ '--z': 0 }}>{face(1, 'front', flat)}</div> : null}
                    {Array.from({ length: leaves }, (_, i) => (
                        <div className="book__leaf" data-turned={i < turned ? '' : undefined} style={{ '--z': i < turned ? i : leaves - i }} key={i}>
                            {face(i * 2 + 1, 'front', i >= turned && showing.includes(i * 2 + 1))}
                            {face(i * 2 + 2, 'back')}
                        </div>
                    ))}
                </div>
            </div>

            <div className="cats__bar">
                <button type="button" aria-label="Turn back" onClick={() => go(-1)}><i className="cats__arrow cats__arrow--back" /></button>
                <p aria-live="polite"><b>{book.name}</b> <span className="num">{showing.join('–')} / {book.pages}</span></p>
                <button type="button" aria-label="Turn the page" onClick={() => go(1)}><i className="cats__arrow" /></button>
            </div>

            </div>

            <div className="cats__shelf" role="group" aria-label="Catalogues">
                {BOOKS.map((b, i) => (
                    <button type="button" key={b.file} aria-pressed={i === n} onClick={() => open(i)}>
                        <img src={page(b, 1, 700)} alt="" width="700" height={Math.round(700 / b.ratio)} loading="lazy" decoding="async" />
                        <span>{b.name}</span>
                    </button>
                ))}
            </div>
            </div>
        </div>
    );
}

export default function blocks(project, onZoom) {
    return [
        {
            key: 'branding',
            label: 'VOEPL Branding',
            wide: true,
            body: (
                <>
                    <p className="case-block__note">Four catalogues. Pick one and it opens.</p>
                    <Catalogues onZoom={onZoom} />
                </>
            ),
        },
        {
            key: 'banner',
            label: 'Banner Design',
            wide: true,
            body: (
                <>
                    <p className="case-block__note">The whole product range in one picture.</p>
                    <div className="hoarding">
                        <Zoomable {...BANNER} sizes="(min-width: 92rem) 1344px, 94vw" width="1600" height="1006" loading="lazy" onZoom={onZoom} />
                    </div>
                </>
            ),
        },
    ];
}
