import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Zoomable } from '../components/Lightbox.jsx';
import { BANNER, BOOKS, CARDS, INSTAGRAM, KEPT, LIGHTS, MARK, POSTS, SHEETS, page, post } from '../data/voepl.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Social media ---------- */

const BIG_POSTS = POSTS.map((name, i) => ({ src: post(i, 900), alt: name }));

const BREAK = 1.5;                  /* seconds from the V to the window */

/* The posts stand in space as the VOEPL mark. A first pull of the scroll breaks
   it open, and from there it runs on its own clock, so it is as smooth with a
   notched wheel as with a thumb: a dozen posts land in a window, the rest fly
   past. The cards in the air are drawn by src/voepl/mark.js; the window they
   land in is the page itself.

   Without WebGL, with reduced motion or without scripts there is the window. */
export function Opening({ onZoom }) {
    const root = useRef(null);

    useEffect(() => {
        const section = root.current;
        if (still()) { section.dataset.flat = ''; return undefined; }
        const stage = section.querySelector('.feed__stage');
        const canvas = section.querySelector('canvas');
        const grid = section.querySelector('.feed__grid');
        const hand = { x: 0, y: 0, near: 0, tx: 0, ty: 0, on: 0, lean: 0, seen: -1e9 };
        let mark = null;
        let gone = false;
        let w = 1;
        let h = 1;
        let top = 0;
        let end = 1;
        let go = 0;
        let way = -1;
        let born = 0;
        let raf = 0;
        let last = 0;
        let landed = null;
        let open = null;

        const read = () => {
            top = section.getBoundingClientRect().top;
            if (-top > h * 0.14) way = 1;
            else if (-top < h * 0.07) way = -1;
        };
        const measure = () => {
            w = stage.clientWidth;
            h = stage.clientHeight;
            end = section.offsetHeight - h;
            if (!mark) return;
            const box = stage.getBoundingClientRect();
            const tiles = [];
            let card = [1, 1];
            [...grid.children].forEach((li) => {
                const r = li.getBoundingClientRect();
                tiles.push(r.left - box.left + r.width / 2 - w / 2, h / 2 - (r.top - box.top + r.height / 2));
                card = [r.width, r.height];
            });
            mark.place(w, h, tiles, card);
        };
        /* The page is only told when something changes, never on every frame. */
        const tell = () => {
            const isOpen = go > 0.42;
            const isDown = go >= 1;
            if (isOpen !== open) { open = isOpen; section.toggleAttribute('data-open', open); }
            if (isDown !== landed) { landed = isDown; section.toggleAttribute('data-landed', landed); }
        };
        const tick = (time) => {
            raf = 0;
            if (!mark) return;
            const dt = Math.min(0.05, last ? (time - last) / 1000 : 0.016);
            last = time;
            /* Someone who has already gone by does not wait for it. */
            go = -top > end + h * 0.3 ? 1 : clamp(go + (way * dt) / (way > 0 ? BREAK : BREAK * 0.75));
            tell();
            if (go < 1) {
                if (!born) born = time;
                const s = time / 1000;
                /* With no hand on it for a while, one passes over by itself. */
                const idle = time - hand.seen > 1600;
                const tx = idle ? Math.sin(s * 0.8) * Math.min(0.62, 330 / w) : hand.tx;
                const ty = idle ? -0.12 + Math.sin(s * 1.27) * 0.24 : hand.ty;
                const k = 1 - Math.exp(-dt * (idle ? 3 : 11));
                hand.x += (tx - hand.x) * k;
                hand.y += (ty - hand.y) * k;
                hand.near += ((idle ? 0.75 : hand.on) - hand.near) * (1 - Math.exp(-dt * 6));
                hand.lean += ((idle ? 0 : hand.x) - hand.lean) * (1 - Math.exp(-dt * 4));
                const shows = clamp(window.innerHeight - top, 0, h);
                const room = Math.max(shows - 120, h * 0.235);
                mark.draw({
                    x: 0,
                    y: h / 2 - (84 + room / 2),
                    size: Math.min(w * 0.43, (room / 1.49) * 0.94, 480),
                    sway: [Math.sin(s * 0.45) * 0.2 + hand.lean * 0.35, -0.06 - hand.y * 0.14],
                    pointer: [hand.x * (w / 2), -hand.y * (h / 2)],
                    near: hand.near * (1 - clamp(go * 6)),
                    go,
                    come: clamp((time - born) / 1900),
                    time: s,
                });
            }
            const near = top < window.innerHeight && -top < end + h;
            if ((near && go < 1) || (way < 0 && go > 0)) raf = requestAnimationFrame(tick);
            else last = 0;
        };
        const wake = () => { if (!raf && mark) raf = requestAnimationFrame(tick); };
        const onScroll = () => { read(); if (go < 1 || way < 0) wake(); };
        const onResize = () => { measure(); read(); wake(); };
        const touch = (x, y) => {
            const box = stage.getBoundingClientRect();
            hand.tx = clamp(((x - box.left) / w) * 2 - 1, -1);
            hand.ty = clamp(((y - box.top) / h) * 2 - 1, -1);
            hand.on = 1;
            hand.seen = performance.now();
        };
        const onMouse = (e) => { if (e.pointerType === 'mouse') touch(e.clientX, e.clientY); };
        /* A finger works too, and keeps working while it scrolls the page. */
        const onTouch = (e) => { if (e.touches[0]) touch(e.touches[0].clientX, e.touches[0].clientY); };
        const flat = () => {
            mark = null;
            section.dataset.flat = '';
        };

        import('../voepl/mark.js')
            .then((m) => m.mountMark(canvas, { count: CARDS, kept: KEPT, sheets: SHEETS, onLost: flat }))
            .then((made) => {
                if (!made) { flat(); return; }
                if (gone) { made.destroy(); return; }
                mark = made;
                section.dataset.mark = '';
                onResize();
            })
            .catch(flat);

        measure();
        read();
        window.addEventListener('scroll', onScroll, { passive: true });
        stage.addEventListener('pointermove', onMouse, { passive: true });
        stage.addEventListener('touchstart', onTouch, { passive: true });
        stage.addEventListener('touchmove', onTouch, { passive: true });
        const watch = new ResizeObserver(onResize);
        watch.observe(stage);
        return () => {
            gone = true;
            cancelAnimationFrame(raf);
            watch.disconnect();
            window.removeEventListener('scroll', onScroll);
            stage.removeEventListener('pointermove', onMouse);
            stage.removeEventListener('touchstart', onTouch);
            stage.removeEventListener('touchmove', onTouch);
            if (mark) mark.destroy();
            mark = null;
        };
    }, []);

    /* A post reached by keyboard brings its window with it. */
    const onFocus = (e) => {
        const section = root.current;
        if (section.dataset.mark === undefined || section.dataset.landed !== undefined || !e.target.matches(':focus-visible')) return;
        window.scrollTo({ top: section.getBoundingClientRect().top + window.scrollY + window.innerHeight * 0.3, behavior: 'instant' });
    };

    return (
        <section className="feed" aria-labelledby="feed-title" ref={root}>
            <div className="feed__stage">
                <h2 className="feed__title case-block__label" id="feed-title">Social Media</h2>
                <canvas className="feed__sky" aria-hidden="true" />
                <div className="feed__window">
                    <div className="feed__bar">
                        <img src={MARK} alt="" width="176" height="176" />
                        <span className="feed__handle">voepl_india</span>
                        <a href={INSTAGRAM} target="_blank" rel="noopener noreferrer">Open Instagram</a>
                    </div>
                    <ul className="feed__grid" onFocus={onFocus}>
                        {POSTS.map((name, i) => (
                            <li key={name}>
                                <button type="button" onClick={(e) => onZoom({ list: BIG_POSTS, at: i, opener: e.currentTarget })}>
                                    <img src={post(i, 480)} srcSet={`${post(i, 480)} 480w, ${post(i, 900)} 900w`} sizes="(min-width: 48rem) 13rem, 30vw" alt={name} width="480" height="600" decoding="async" />
                                </button>
                            </li>
                        ))}
                    </ul>
                </div>
            </div>
        </section>
    );
}

/* ---------- The catalogues ---------- */

const leavesOf = (book) => book.pages / 2;

const STRIPS = 6;
const canBend = () => !still() && window.matchMedia('(hover: hover) and (min-width: 48rem)').matches;

function Leaf({ turned, z, bends, front, back, children }) {
    const was = useRef(turned);
    const [bend, setBend] = useState(0);

    useLayoutEffect(() => {
        if (was.current === turned) return undefined;
        was.current = turned;
        if (!bends || !canBend()) return undefined;
        setBend(turned ? 1 : -1);
        const end = setTimeout(() => setBend(0), 900);
        return () => clearTimeout(end);
    }, [turned]);

    const strip = (i) => (i === STRIPS ? null : (
        <div className="book__strip" style={{ '--i': i, '--lag': i ? bend * 10 : 0 }}>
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
    const [byHand, setByHand] = useState(false);
    const book = BOOKS[n];
    const leaves = leavesOf(book);

    const stop = () => { timers.current.forEach(clearTimeout); timers.current = []; };

    const open = (i) => {
        stop();
        chosen.current = true;
        setByHand(false);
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
        setByHand(true);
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
                        <Leaf turned={i < turned} bends={byHand} z={i < turned ? i : leaves - i} front={page(book, i * 2 + 1, 700)} back={page(book, i * 2 + 2, 700)} key={i}>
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

const STEP = 0.3;                   /* seconds between one light and the next */

/* A dark room. When it comes into view the lights go on, one product at a time,
   and the eye goes with them and then steps back. After that the names are the
   switches. Drawn by src/voepl/lights.js; without it the banner is simply there. */
function Lights({ onZoom }) {
    const root = useRef(null);
    const pick = useRef(() => {});
    const [ready, setReady] = useState(false);
    const [lit, setLit] = useState(0);
    const [only, setOnly] = useState(-1);

    useEffect(() => {
        if (still()) return undefined;
        const frame = root.current.querySelector('.lights__frame');
        const canvas = frame.querySelector('canvas');
        const n = LIGHTS.length;
        const bright = new Array(n).fill(0);
        const eye = { x: LIGHTS[0][1] / 100, y: 0.62, width: 0.6, paper: 0 };
        let room = null;
        let gone = false;
        let t = -1;
        let one = -1;
        let on = 0;
        let raf = 0;
        let last = 0;

        /* A tube catches twice before it stays on. */
        const tube = (x) => (x < 0 ? 0 : x < 0.06 ? 0.7 : x < 0.12 ? 0.1 : x < 0.17 ? 0.8 : x < 0.21 ? 0.3 : 1);
        const tick = (time) => {
            raf = 0;
            if (!room) return;
            const dt = Math.min(0.05, last ? (time - last) / 1000 : 0.016);
            last = time;
            if (t >= 0) t += dt;
            const playing = t < n * STEP + 0.35;
            const tall = room.shape < 1;
            const across = Math.max(1, room.shape);
            const to = { x: 0.5, y: 0.5, width: across * 1.03, paper: 1 };
            if (one >= 0 || playing) {
                const i = one >= 0 ? one : clamp(Math.floor(t / STEP), 0, n - 1);
                to.x = LIGHTS[i][1] / 100;
                to.y = 0.3 * 0.66 + 0.7 * (LIGHTS[i][2] / 100);
                to.width = (one >= 0 ? 0.5 : 0.64) * (tall ? 0.86 : across);
                to.paper = one >= 0 ? 0.03 : 0;
                /* Never past the side of the banner. */
                to.x = clamp(to.x, Math.min(0.5, to.width / 2 - 0.02), Math.max(0.5, 1.02 - to.width / 2));
            }
            const ease = (rate) => 1 - Math.exp(-dt * rate);
            let still_ = true;
            [['x', 3.6], ['y', 3.6], ['width', 3.2], ['paper', 3.4]].forEach(([k, rate]) => {
                const d = to[k] - eye[k];
                eye[k] = Math.abs(d) < 0.0004 ? to[k] : eye[k] + d * ease(rate);
                if (eye[k] !== to[k]) still_ = false;
            });
            for (let i = 0; i < n; i += 1) {
                if (playing && one < 0) { bright[i] = t < 0 ? 0 : tube(t - i * STEP); still_ = false; continue; }
                const d = (one < 0 || one === i ? 1 : 0.05) - bright[i];
                bright[i] = Math.abs(d) < 0.004 ? bright[i] + d : bright[i] + d * ease(8);
                if (Math.abs(d) >= 0.004) still_ = false;
            }
            const now = t < 0 ? 0 : Math.min(n, Math.floor(t / STEP) + 1);
            if (now !== on) { on = now; setLit(now); }
            room.draw({ ...eye, bright });
            if (!still_ && t >= 0) raf = requestAnimationFrame(tick);
            else last = 0;
        };
        const wake = () => { if (!raf && room) raf = requestAnimationFrame(tick); };
        const start = () => { if (t < 0) { t = 0; wake(); } };
        pick.current = (i) => { one = i; setOnly(i); if (t >= 0) t = Math.max(t, n * STEP + 1); wake(); };

        const flat = () => { room = null; setReady(false); };
        const size = () => { if (room) { room.size(frame.clientWidth, frame.clientHeight); wake(); } };
        const watch = new ResizeObserver(size);
        const seen = new IntersectionObserver(([entry]) => { if (room && entry.intersectionRatio > 0.45) { seen.disconnect(); start(); } }, { threshold: [0, 0.46, 0.7] });
        const near = new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting) return;
            near.disconnect();
            import('../voepl/lights.js')
                .then((m) => m.mountLights(canvas, { lamps: LIGHTS, src: frame.clientWidth * Math.min(2, window.devicePixelRatio) > 1700 ? BANNER.zoom : BANNER.src, onLost: flat }))
                .then((made) => {
                    if (!made) return;
                    if (gone) { made.destroy(); return; }
                    room = made;
                    setReady(true);
                    size();
                    watch.observe(frame);
                    seen.observe(frame);
                })
                .catch(() => {});
        }, { rootMargin: '900px 0px' });
        near.observe(frame);

        return () => {
            gone = true;
            cancelAnimationFrame(raf);
            [watch, seen, near].forEach((o) => o.disconnect());
            if (room) room.destroy();
            room = null;
        };
    }, []);

    return (
        <div className="lights" data-ready={ready ? '' : undefined} ref={root}>
            <div className="lights__frame">
                <Zoomable {...BANNER} sizes="(min-width: 92rem) 1344px, 94vw" width="1600" height="1006" loading="lazy" onZoom={onZoom} />
                <canvas aria-hidden="true" />
            </div>
            <ul className="lights__names" onPointerLeave={(e) => { if (e.pointerType === 'mouse') pick.current(-1); }}>
                {LIGHTS.map(([name], i) => (
                    <li key={name}>
                        {ready ? (
                            <button
                                type="button"
                                data-on={i < lit ? '' : undefined}
                                aria-pressed={only === i}
                                onPointerEnter={(e) => { if (e.pointerType === 'mouse' && lit === LIGHTS.length) pick.current(i); }}
                                onClick={(e) => pick.current(only === i && e.nativeEvent.pointerType !== 'mouse' ? -1 : i)}
                            >
                                {name}
                            </button>
                        ) : name}
                    </li>
                ))}
            </ul>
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
