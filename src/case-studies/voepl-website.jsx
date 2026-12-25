import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Zoomable } from '../components/Lightbox.jsx';
import { BANNER, BOOKS, INSTAGRAM, LIGHTS, MARK, POSTS, page, post, sheet } from '../data/voepl.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (x) => x * x * (3 - 2 * x);
const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Social media ---------- */

const BIG_POSTS = POSTS.map((name, i) => ({ src: post(i, 900), alt: name }));

/* The feed stands in space as the VOEPL mark, and the page's own scroll breaks it
   open: every post flies to its place in a window, and the same scroll then runs
   them past, so nobody gets stuck in a second scrollbar. The cards in the air are
   drawn by src/voepl/mark.js; the window they land in is the page itself.

   Without WebGL there is only the window. With reduced motion, or without
   scripts, the window scrolls by itself like any other box. */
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
        const canvas = section.querySelector('canvas');
        const view = section.querySelector('.feed__view');
        const track = section.querySelector('.feed__track');
        const grid = section.querySelector('.feed__grid');
        const count = section.querySelector('.feed__count b');
        const wide = window.matchMedia('(min-width: 48rem)');
        const pointer = { x: 0, y: 0, tx: 0, ty: 0, near: 0, on: 0 };
        let mark = null;
        let plain = false;
        let gone = false;
        let w = 1;
        let h = 1;
        let lead = 0;
        let travel = 0;
        let length = 1;
        let top = 0;
        let t = -1;
        let goal = 0;
        let go = 0;
        let born = 0;
        let raf = 0;
        let last = 0;

        const measure = () => {
            w = stage.clientWidth;
            h = stage.clientHeight;
            travel = Math.max(0, track.offsetHeight - view.clientHeight);
            length = Math.max(1, travel * 0.46);
            lead = plain ? 0 : Math.round(h * (wide.matches ? 1.9 : 1.6));
            section.style.setProperty('--run', `${Math.round(length + lead)}px`);
            if (!mark) return;
            const box = stage.getBoundingClientRect();
            const off = Math.max(0, t) * travel;
            const tiles = new Float32Array(POSTS.length * 2);
            let card = [1, 1];
            [...grid.children].forEach((li, i) => {
                const r = li.getBoundingClientRect();
                tiles[i * 2] = r.left - box.left + r.width / 2 - w / 2;
                tiles[i * 2 + 1] = h / 2 - (r.top - box.top + off + r.height / 2);
                card = [r.width, r.height];
            });
            mark.place(w, h, tiles, card);
        };
        const read = () => {
            top = section.getBoundingClientRect().top;
            goal = clamp((-top - lead) / length);
        };
        const flying = () => Boolean(mark) && go < 1 && top < window.innerHeight && -top < lead + h;

        const drawMark = (time) => {
            const target = clamp((-top - lead * 0.3) / (lead * 0.66 || 1));
            go = target;
            const landed = plain || go >= 1;
            /* Until the stage fills the screen, keep to the part that shows. */
            const shows = clamp(window.innerHeight - top, 0, h);
            section.toggleAttribute('data-landed', landed);
            stage.style.setProperty('--window', plain ? 1 : clamp((go - 0.5) / 0.3).toFixed(3));
            stage.style.setProperty('--say', plain ? 0 : ((1 - clamp(go / 0.16)) * clamp((shows / h - 0.66) / 0.16)).toFixed(3));
            stage.style.setProperty('--up', `${Math.round(shows - h)}px`);
            if (!mark || landed) return;
            const room = Math.max(shows - 110 - clamp((shows / h - 0.6) / 0.3) * h * 0.11, h * 0.235);
            const size = Math.min(w * 0.42, (room / 1.49) * 0.96, 470);
            const s = time / 1000;
            if (!born) born = time;
            mark.draw({
                x: 0,
                y: h / 2 - (84 + room / 2),
                size,
                sway: [Math.sin(s * 0.45) * 0.2 + pointer.x * 0.35, -0.06 - pointer.y * 0.18],
                pointer: [pointer.x * (w / 2), -pointer.y * (h / 2)],
                near: pointer.near * (1 - clamp(go * 5)),
                go,
                come: clamp((time - born) / 2300),
                time: s,
            });
        };
        const draw = () => {
            track.style.transform = `translate3d(0, ${(-t * travel).toFixed(1)}px, 0)`;
            const seen = (t * travel + view.clientHeight - grid.offsetTop) / grid.offsetHeight;
            count.textContent = Math.round(clamp(seen, 1 / POSTS.length) * POSTS.length);
        };
        const tick = (time) => {
            raf = 0;
            const dt = Math.min(0.05, last ? (time - last) / 1000 : 0.016);
            last = time;
            t += (goal - t) * (1 - Math.exp(-dt * 14));
            if (Math.abs(goal - t) * travel < 0.3) t = goal;
            const k = 1 - Math.exp(-dt * 7);
            pointer.x += (pointer.tx - pointer.x) * k;
            pointer.y += (pointer.ty - pointer.y) * k;
            pointer.near += (pointer.on - pointer.near) * k;
            draw();
            drawMark(time);
            if (t !== goal || flying()) raf = requestAnimationFrame(tick);
            else last = 0;
        };
        const wake = () => { if (!raf) raf = requestAnimationFrame(tick); };
        const onScroll = () => { read(); if (top < window.innerHeight * 1.5) wake(); };
        const onResize = () => { read(); measure(); read(); t = goal; draw(); drawMark(performance.now()); wake(); };
        const onMove = (e) => {
            if (e.pointerType !== 'mouse') return;
            const box = stage.getBoundingClientRect();
            pointer.tx = clamp(((e.clientX - box.left) / w) * 2 - 1, -1);
            pointer.ty = clamp(((e.clientY - box.top) / h) * 2 - 1, -1);
            pointer.on = 1;
        };
        const onLeave = () => { pointer.on = 0; pointer.tx = 0; pointer.ty = 0; };
        const flat = () => {
            if (gone || plain) return;
            plain = true;
            mark = null;
            canvas.remove();
            onResize();
        };

        import('../voepl/mark.js')
            .then((m) => m.mountMark(canvas, { count: POSTS.length, sheet, onLost: flat }))
            .then((made) => {
                if (!made) { flat(); return; }
                if (gone) { made.destroy(); return; }
                mark = made;
                section.dataset.mark = '';
                onResize();
            })
            .catch(flat);

        /* Bring a post reached by keyboard into the window. */
        run.current = (tile) => {
            view.scrollTop = 0;
            const y = grid.offsetTop + tile.offsetTop - (view.clientHeight - tile.offsetHeight) / 2;
            window.scrollTo({ top: section.getBoundingClientRect().top + window.scrollY + lead + clamp(y / (travel || 1)) * length, behavior: 'instant' });
        };

        onResize();
        window.addEventListener('scroll', onScroll, { passive: true });
        stage.addEventListener('pointermove', onMove, { passive: true });
        stage.addEventListener('pointerleave', onLeave);
        const watch = new ResizeObserver(onResize);
        watch.observe(stage);
        watch.observe(track);
        return () => {
            gone = true;
            cancelAnimationFrame(raf);
            watch.disconnect();
            window.removeEventListener('scroll', onScroll);
            stage.removeEventListener('pointermove', onMove);
            stage.removeEventListener('pointerleave', onLeave);
            if (mark) mark.destroy();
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
    };

    return (
        <section className="feed" aria-labelledby="feed-title" ref={root}>
            <div className="feed__stage">
                <h2 className="feed__title case-block__label" id="feed-title">Social Media</h2>
                <canvas className="feed__sky" aria-hidden="true" />
                <p className="feed__say">{POSTS.length} posts. <span>One brand.</span></p>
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
                            <ul className="feed__grid" onKeyDown={onKeyDown} onFocus={(e) => { if (run.current && e.target.matches(':focus-visible')) run.current(e.target); }}>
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

const STRIPS = 9;

function Leaf({ turned, z, front, back, children }) {
    const was = useRef(turned);
    const [bend, setBend] = useState(0);

    useLayoutEffect(() => {
        if (was.current === turned || still()) return undefined;
        was.current = turned;
        setBend(turned ? 1 : -1);
        const end = setTimeout(() => setBend(0), 900);
        return () => clearTimeout(end);
    }, [turned]);

    const strip = (i) => (i === STRIPS ? null : (
        <div className="book__strip" style={{ '--i': i, '--lag': i ? bend * 7 : 0 }}>
            <i style={{ backgroundImage: `url(${front})`, backgroundPosition: `calc(var(--page) / ${STRIPS} * ${-i}) 0` }} />
            <i style={{ backgroundImage: `url(${back})`, backgroundPosition: `calc(var(--page) / ${STRIPS} * ${i + 1 - STRIPS}) 0` }} />
            {strip(i + 1)}
        </div>
    ));

    return (
        <div className="book__leaf" data-turned={turned ? '' : undefined} data-bend={bend ? '' : undefined} style={{ '--z': z, '--n': STRIPS }}>
            {children}
            {bend ? strip(0) : null}
        </div>
    );
}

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
                        <Leaf turned={i < turned} z={i < turned ? i : leaves - i} front={page(book, i * 2 + 1, 700)} back={page(book, i * 2 + 2, 700)} key={i}>
                            {face(i * 2 + 1, 'front', i >= turned && showing.includes(i * 2 + 1))}
                            {face(i * 2 + 2, 'back')}
                        </Leaf>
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

/* ---------- The banner ---------- */

/* A dark room, and the lights come on one product at a time as the page is
   scrolled. Without it, the banner is simply there. */
function Lights({ onZoom }) {
    const root = useRef(null);

    useEffect(() => {
        if (still()) return undefined;
        const section = root.current;
        const names = [...section.querySelectorAll('li')];
        section.dataset.ready = '';
        let raf = 0;
        const draw = () => {
            raf = 0;
            const box = section.getBoundingClientRect();
            const x = clamp(-box.top / Math.max(1, box.height - window.innerHeight)) * (LIGHTS.length + 1.6);
            LIGHTS.forEach((_, i) => {
                const v = clamp(x - i);
                /* A tube catches twice before it stays on. */
                const on = v < 0.14 ? 0 : v < 0.24 ? 0.55 : v < 0.34 ? 0.12 : 0.45 + 0.55 * clamp((v - 0.34) / 0.5);
                section.style.setProperty(`--l${i}`, on.toFixed(3));
                names[i].toggleAttribute('data-on', v > 0.34);
            });
            const all = clamp(x - LIGHTS.length - 0.2);
            section.style.setProperty('--all', all.toFixed(3));
            /* The eye goes with the light, close up, and steps back at the end. */
            const n = clamp(x - 0.35, 0, LIGHTS.length - 1);
            const i = Math.min(Math.floor(n), LIGHTS.length - 2);
            const f = smooth(n - i);
            const back = smooth(clamp((x - LIGHTS.length + 0.6) / 1.5));
            const zoom = 1 + (window.innerWidth < 768 ? 1.15 : 0.32) * (1 - back);
            const spot = (k) => LIGHTS[i][k] + (LIGHTS[i + 1][k] - LIGHTS[i][k]) * f;
            /* Never past the picture's own edge. */
            const hold = (v) => clamp(50 - v, -50 * (1 - 1 / zoom), 50 * (1 - 1 / zoom)) * zoom;
            section.style.setProperty('--eye', `translate(${hold(spot(1)).toFixed(2)}%, ${(hold(spot(2)) * 0.8).toFixed(2)}%) scale(${zoom.toFixed(4)})`);
        };
        const wake = () => { if (!raf) raf = requestAnimationFrame(draw); };
        draw();
        window.addEventListener('scroll', wake, { passive: true });
        window.addEventListener('resize', wake);
        return () => {
            cancelAnimationFrame(raf);
            window.removeEventListener('scroll', wake);
            window.removeEventListener('resize', wake);
        };
    }, []);

    const mask = LIGHTS.map(([, x, y, r], i) => `radial-gradient(ellipse calc(${r}% * var(--l${i})) calc(${r * 1.9}% * var(--l${i})) at ${x}% ${y}%, rgb(0 0 0 / var(--l${i})) 35%, transparent)`).join(', ');

    return (
        <div className="lights" ref={root}>
            <div className="lights__stage">
                <div className="lights__frame"><div className="lights__banner">
                    <Zoomable {...BANNER} sizes="(min-width: 92rem) 1344px, 94vw" width="1600" height="1006" loading="lazy" onZoom={onZoom} />
                    <img className="lights__on" style={{ maskImage: mask, WebkitMaskImage: mask }} src={BANNER.src} srcSet={BANNER.srcSet} sizes="(min-width: 92rem) 1344px, 94vw" alt="" loading="lazy" decoding="async" />
                </div></div>
                <ul className="lights__names">{LIGHTS.map(([name]) => <li key={name}>{name}</li>)}</ul>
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
                    <Lights onZoom={onZoom} />
                </>
            ),
        },
    ];
}
