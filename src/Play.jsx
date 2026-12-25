import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import CoinArch from './CoinArch.jsx';
import CoinClock from './CoinClock.jsx';
import CoinJar from './CoinJar.jsx';
import GravityJar from './GravityJar.jsx';
import PlayNav, { GAMES } from './components/PlayNav.jsx';
import useSwipe from './hooks/useSwipe.js';
import { jarFoot } from './preloader/size.js';

/* The four coin games stand side by side. A name in the bar slides along to it;
   a finger drawn sideways takes the next one with it (hooks/useSwipe.js). Each has its own address and its own page (play/*.html), and any
   of them can be the first; after that nothing is loaded again.

   Only one game runs at a time. The one leaving stands still while it slides
   out, the one arriving is its picture, and it begins once it is in place: the
   slide has the whole phone to itself, and the two never share an engine. */
const SCREENS = { arch: CoinArch, pour: CoinJar, gravity: GravityJar, clock: CoinClock };
const GROUND = { arch: '#cb132f' };
const SLIDE = { duration: 620, easing: 'cubic-bezier(0.32, 0.72, 0, 1)', fill: 'both' };

const place = (id) => GAMES.findIndex((g) => g.id === id);
const at = (path) => GAMES.find((g) => path.replace(/\.html$/, '').replace(/\/$/, '') === g.href);

/* what a game needs is fetched while the pointer is still on its way */
const NEEDS = {
    arch: () => import('./arch/arch.js'),
    pour: () => import('./preloader/engine.js'),
    gravity: () => import('./gravity/engine.js'),
    clock: () => import('./preloader/engine.js'),
};
const near = (id) => { NEEDS[id]().catch(() => {}); };

const useLatest = typeof window === 'undefined' ? useEffect : useLayoutEffect;

export default function Play({ start }) {
    const [now, setNow] = useState(start);
    const [from, setFrom] = useState(null);         /* the one on its way out */
    const [drawn, setDrawn] = useState(false);      /* under a finger: the games on either side are there too */
    const [sound, setSound] = useState(true);
    const root = useRef(null);
    const panels = useRef({});
    const next = useRef(null);
    const state = useRef({ now: start, busy: false, dx: 0, ms: SLIDE.duration });

    const slideTo = useCallback((id) => {
        const s = state.current;
        if (s.busy) { next.current = id; return; }  /* pressed again on the way: go on from there */
        if (id === s.now) return;
        s.busy = true;
        if (!s.dx) s.ms = SLIDE.duration;
        near(id);
        setFrom(s.now);
        s.now = id;
        setNow(id);
    }, []);

    const go = useCallback((id) => {
        const last = next.current || state.current.now;
        if (id === last) return;
        history.pushState(null, '', GAMES[place(id)].href);
        slideTo(id);
    }, [slideTo]);

    useEffect(() => {
        const back = () => { const g = at(location.pathname); if (g) slideTo(g.id); };
        addEventListener('popstate', back);
        const idle = setTimeout(() => ['pour', 'gravity'].forEach(near), 2500);
        return () => { removeEventListener('popstate', back); clearTimeout(idle); };
    }, [slideTo]);

    useEffect(() => {
        const g = GAMES[place(now)];
        document.title = `${g.title} — Prathamesh Gaikwad`;
        const ground = GROUND[now] || '#000';
        document.documentElement.style.background = ground;
        document.body.style.background = ground;
        document.querySelector('meta[name="theme-color"]')?.setAttribute('content', ground === '#000' ? '#000000' : ground);
    }, [now]);

    useLatest(() => {
        if (!from) return undefined;
        const inn = panels.current[now], out = panels.current[from];
        const way = place(now) > place(from) ? 1 : -1;
        let over = false;
        const done = () => {
            if (over) return;
            over = true;
            inn.getAnimations().forEach((a) => a.cancel());
            inn.style.transform = '';
            state.current.dx = 0;
            setFrom(null);
            state.current.busy = false;
            const then = next.current;
            next.current = null;
            if (then && then !== state.current.now) requestAnimationFrame(() => slideTo(then));
        };
        if (!inn.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) { done(); return undefined; }
        /* from where the finger left it, if there was one */
        const { dx, ms } = state.current, slide = { ...SLIDE, duration: ms, easing: dx ? 'cubic-bezier(0.2, 0.75, 0.25, 1)' : SLIDE.easing };
        out.animate([{ transform: `translate3d(${dx}px, 0, 0)` }, { transform: `translate3d(${-100 * way}%, 0, 0)` }], slide);
        inn.animate([{ transform: `translate3d(calc(${100 * way}% + ${dx}px), 0, 0)` }, { transform: 'none' }], slide).onfinish = done;
        const late = setTimeout(done, ms + 400);      /* a tab hidden on the way */
        return () => clearTimeout(late);
    }, [now, from, slideTo]);

    /* the game under the finger and its neighbours, all moved together */
    const side = (id) => place(id) - place(state.current.now);
    const lay = (dx) => {
        for (const g of GAMES) {
            const el = panels.current[g.id];
            if (el) el.style.transform = `translate3d(calc(${side(g.id) * 100}% + ${dx}px), 0, 0)`;
        }
    };
    useSwipe(root, {
        ready: () => !state.current.busy,
        edges: () => [document.querySelector('.playnav').getBoundingClientRect().bottom, jarFoot(innerWidth, innerHeight)],
        begin: () => {
            const n = place(state.current.now);
            [GAMES[n - 1], GAMES[n + 1]].forEach((g) => g && near(g.id));
            setDrawn(true);
        },
        drag: (dx) => {
            const n = place(state.current.now), wall = (dx > 0 && !n) || (dx < 0 && n === GAMES.length - 1);
            state.current.dx = wall ? dx * 0.22 : dx;          /* nothing on that side: it gives a little and no more */
            lay(state.current.dx);
        },
        end: (dx, way, speed) => {
            const s = state.current, to = GAMES[place(s.now) + way];
            if (way && to) {
                s.ms = Math.min(480, Math.max(220, (innerWidth - Math.abs(s.dx)) / Math.max(speed, 0.9)));
                history.pushState(null, '', to.href);
                slideTo(to.id);
                setDrawn(false);
                return;
            }
            s.busy = true;
            const moves = GAMES.map((g) => panels.current[g.id]).filter(Boolean).map((el) => {
                const home = `translate3d(${side(el.dataset.game) * 100}%, 0, 0)`;
                return el.animate ? el.animate([{ transform: el.style.transform }, { transform: home }], { duration: 300, easing: 'cubic-bezier(0.2, 0.75, 0.25, 1)', fill: 'both' }) : null;
            });
            setTimeout(() => {
                moves.forEach((m) => m && m.cancel());
                s.dx = 0;
                lay(0);
                panels.current[s.now].style.transform = '';
                s.busy = false;
                setDrawn(false);
            }, 310);
        },
    });
    useLatest(() => { if (drawn) lay(state.current.dx); }, [drawn]);       /* the neighbours have just been put in: into place before they are seen */

    return (
        <div className={`play play--${now}`} ref={root}>
            <header className="coinjar__top play__top">
                <a className="coinjar__btn" href="/#side-quests" aria-label="Back to the portfolio">
                    <span aria-hidden="true">← </span>Portfolio
                </a>
                <PlayNav now={now} onGo={go} onNear={near} />
                <button type="button" className="coinjar__btn" aria-pressed={sound} onClick={() => setSound(!sound)}>
                    {sound ? 'Sound on' : 'Sound off'}
                </button>
            </header>
            {GAMES.map(({ id }) => {
                if (id !== now && id !== from && !(drawn && Math.abs(place(id) - place(now)) === 1)) return null;
                const Screen = SCREENS[id];
                return (
                    <div className="play__panel" key={id} data-game={id} ref={(el) => { panels.current[id] = el; }} inert={id !== now}>
                        <Screen live={id === from || (id === now && !from)} paused={id === from || drawn} sound={sound} />
                    </div>
                );
            })}
        </div>
    );
}
