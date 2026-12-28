import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { CARDS } from './data/coinCards.js';
import { SFX } from './preloader/sfx.js';
import JarClock from './components/JarClock.jsx';
import { useReducedMotion } from './hooks/dom.js';
import useThrow from './hooks/useThrow.js';

/* 2027: the card knows what day it is. The new year is the visitor's own, by their clock.
   With ?midnight in the address it is always about to be, to see it happen. */
const NEW_YEAR = new Date(2027, 0, 1).getTime();
let ahead = null;
const yearLeft = () => {
    if (ahead === null) ahead = /[?&]midnight\b/.test(location.search) ? NEW_YEAR - 13000 - Date.now() : 0;
    return NEW_YEAR - Date.now() - ahead;
};
const some = (n, what) => `${n} ${what}${n === 1 ? '' : 's'}`;
function toGo(ms) {
    const s = Math.ceil(ms / 1000), m = Math.floor(s / 60), h = Math.floor(m / 60), d = Math.floor(h / 24);
    if (s <= 60) return some(s, 'second');
    if (h < 1) return some(m, 'minute');
    return d < 1 ? `${some(h, 'hour')}, ${some(m % 60, 'minute')}` : `${some(d, 'day')}, ${some(h % 24, 'hour')}`;
}

/* its small line: what to do, and why it will not stay */
function YearLine({ said }) {
    const [ms, setMs] = useState(null);
    useEffect(() => {
        const read = () => setMs(yearLeft());
        read();
        const t = setInterval(read, 250);
        return () => clearInterval(t);
    }, []);
    if (ms === null) return 'Turn the year';
    if (ms <= 0) return 'Happy new year.';
    if (said === 'new') return 'Happy new year. A little early.';
    if (said === 'back' || ms < 60000) return `Not yet. ${toGo(ms)} to go.`;
    return 'Turn the year';
}

/* a large phrase, a line at a time: each rises from behind its own edge */
const Lines = ({ of }) => [].concat(of).map((line) => <span className="card__line" key={line}><span>{line}</span></span>);

/* One card, live. The scene is arch/arch.js, or the jar's own engine on the card that
   has the jar; the ground, the words and where they sit are the card's own, sized by
   its width (style.css, "Coin Cards"). quick: already settled, with no entrance. */
function Card({ card, live, sound, quick, onIn, hold }) {
    const stage = useRef(null);
    const arch = useRef(null);
    const [said, setSaid] = useState(null);             /* the toss: 'up', then 'heads' or 'tails' */
    const [state, setState] = useState('waiting');      /* 'in' once its coins are there: the words arrive with them */

    useEffect(() => {
        if (!live || card.jar) return undefined;
        const leave = new AbortController();
        /* the words are measured and drawn in their own type from the first frame */
        Promise.all([card.scene.act ? import('./arch/hand.js') : import('./arch/arch.js'), document.fonts ? document.fonts.ready : null])
            .then(([m]) => (m.mountCoin || m.mountArch)(stage.current, { ...card.scene, ...(quick && { enter: undefined }), onSay: setSaid, left: yearLeft, signal: leave.signal }))
            .then((a) => { if (!leave.signal.aborted) { arch.current = a; if (hold) hold.current = a; setState('in'); } })
            .catch(() => { if (!leave.signal.aborted) setState('failed'); });
        return () => {
            leave.abort();
            arch.current = null;
            if (hold) hold.current = null;
            SFX.dispose();
        };
    }, [live, card, quick, hold]);

    useEffect(() => { if (state === 'in' && onIn) onIn(); }, [state, onIn]);

    useEffect(() => { SFX.setMuted(!sound); }, [sound]);

    const press = () => { if (arch.current && !arch.current.busy) arch.current.bounce(); };
    const { small } = card.words;
    const big = said && card.says ? card.says[said] : card.words.big;

    return (
        <article className={`card card--${card.id} card--${card.ground} is-${state}${quick ? ' is-quick' : ''}${said === 'new' ? ' is-dawn' : ''}`} aria-label={card.title}>
            <div className="card__stage" ref={stage}>
                <p className="visually-hidden">{card.alt}</p>
                {card.hole ? <div className="card__hole" /> : null}
                {card.posters ? card.posters.map((p) => (
                    <div className="card__poster" key={p.big}>
                        <p className="card__big"><Lines of={p.big} /></p>
                        <p className="card__small">{p.small[0]}<wbr />{p.small[1]}</p>
                    </div>
                )) : null}
                {card.panel ? <div className="card__panel"><p className="card__big"><Lines of={card.panel} /></p></div> : null}
                {card.dawn ? <div className="card__dawn" /> : null}
                {small ? <p className="card__small">{small}</p> : null}
                {card.dawn ? <p className="card__small"><YearLine said={said} /></p> : null}
                {card.labels ? <p className="card__labels">{card.labels.map((l, n) => <span key={l} style={{ '--n': n }}>{l}</span>)}</p> : null}
                {card.id === 'arch-title'
                    ? <button type="button" className="card__big" aria-label={card.press} onClick={press}><Lines of={big} /></button>
                    : null}
                {big && card.id !== 'arch-title' ? <p className={`card__big${said && card.says ? ` is-said is-${said}` : ''}`} aria-live={card.says ? 'polite' : undefined}><Lines of={big} /></p> : null}
                {card.letters ? <p className="card__letters" aria-hidden="true">{card.letters.map((line) => <span className="card__row" key={line}>{[...line].map((l, n) => <span className="card__letter" key={n}>{l}</span>)}</span>)}</p> : null}
                {card.jar ? <JarCard live={live} sound={sound} press={card.press} onState={setState} /> : null}
                {/* the coins, for the keyboard: a pointer takes hold of the real ones */}
                {card.jar || card.id === 'arch-title' ? null : <button type="button" className="card__coin" aria-label={card.press} onClick={press} />}
                {state === 'failed' ? <p className="card__failed">{card.jar ? 'The jar could not load. Please refresh the page.' : 'The coins could not load. This page needs WebGL.'}</p> : null}
            </div>
        </article>
    );
}

/* The card with the jar: Coin Clock's engine, framed as the card asks, and the real
   time. The jar begins empty and the first coin falls as the card opens; after that
   there is one each time the minute turns. A tap throws one back out. */
const MINUTE = 60000;
const frame = (W, H) => ({ scale: H * 0.00283, foot: H * 0.806 });
function JarCard({ live, sound, press, onState }) {
    const host = useRef(null);
    const engine = useRef(null);
    const heard = useRef(sound);
    const reduced = useReducedMotion();
    const hear = () => { if (engine.current) { try { engine.current.setJarSound(heard.current); } catch (e) { /* no audio here */ } } };

    useEffect(() => {
        if (!live) return undefined;
        let off = false;
        let seen = 0;
        const opened = Math.floor(Date.now() / MINUTE);
        const spent = () => (Math.floor(Date.now() / MINUTE) - opened + 1) * MINUTE + (Date.now() % MINUTE);
        import('./preloader/engine.js')
            .then((m) => {
                if (off) return null;
                engine.current = m;
                return m.mountJar(host.current, { frame, spent, seen: () => seen, onCount: (n, struck, total) => { if (struck) seen = total; } }, true);
            })
            .then((ok) => { if (ok && !off) onState('in'); })
            .catch(() => { if (!off) onState('failed'); });
        addEventListener('click', hear);
        addEventListener('keydown', hear);
        return () => {
            off = true;
            removeEventListener('click', hear);
            removeEventListener('keydown', hear);
            if (engine.current) engine.current.destroyPreloader();
            engine.current = null;
        };
    }, [live, onState]);

    useEffect(() => { heard.current = sound; hear(); }, [sound]);
    const hand = useThrow(engine, hear);

    return (
        <>
            <div className="card__jar">
                <div className="card__jar-scene" ref={host} aria-hidden="true"><div className="pre__stage" /></div>
                {reduced ? null : <button type="button" className="card__toss" aria-label={press} {...hand} />}
            </div>
            <div className="card__time"><JarClock on={live} still={reduced} /></div>
        </>
    );
}

/* The pictures of the settled cards: scripts/coin-card-stills.mjs takes them from the cards themselves. */
const STILLS = import.meta.glob('./arch/assets/cards/*.webp', { eager: true, query: '?url', import: 'default' });
const still = (name) => STILLS[`./arch/assets/cards/${name}.webp`];

/* A card as a picture. The time on the clock card is never a picture: it is always the real one. */
function Still({ card, alt = '', lazy }) {
    const [turned, setTurned] = useState(false);
    useEffect(() => { if (card.after) setTurned(yearLeft() <= 0); }, [card]);
    return (
        <span className="still">
            <img src={still(turned ? card.after : card.id)} alt={alt} width="1200" height="675" loading={lazy ? 'lazy' : undefined} draggable="false" />
            {card.jar ? <span className="card__time" aria-hidden="true"><JarClock on still /></span> : null}
        </span>
    );
}

const GROW = 520;
const EASE = 'cubic-bezier(0.3, 0.75, 0.15, 1)';
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const useLatest = typeof window === 'undefined' ? useEffect : useLayoutEffect;
const fetchScene = (card) => { (card.jar ? import('./preloader/engine.js') : card.scene.act ? import('./arch/hand.js') : import('./arch/arch.js')).catch(() => {}); };

/* One card opened, over the grid. It grows out of its picture there, and goes back into
   it. The engine starts once it is in place and stops before it leaves, so the
   movement has the machine to itself. */
function Opened({ card, how, tileOf, closing, onGone, onClose, onStep, sound, onSound }) {
    const room = useRef(null);
    const frame = useRef(null);
    const veil = useRef(null);
    const shut = useRef(null);
    const last = useRef(card);
    const [live, setLive] = useState(false);
    const coin = useRef(null);
    const [ready, setReady] = useState(null);           /* the card whose coin is there to be saved */
    const [saving, setSaving] = useState('');
    const isIn = useCallback(() => setReady(card), [card]);
    const [cover, setCover] = useState(how === 'tile' ? card : null);      /* the picture lying over the card */

    const leaving = useRef(false);
    /* on its own again, unless it is already on its way back */
    const bare = () => { if (!leaving.current) { setCover(null); setLive(true); } };

    /* from the frame's own place to the tile's */
    const toTile = () => {
        const f = frame.current.getBoundingClientRect(), b = tileOf(card).getBoundingClientRect();
        return `translate(${b.left - f.left}px, ${b.top - f.top}px) scale(${b.width / f.width})`;
    };

    useLatest(() => {
        shut.current.focus({ preventScroll: true });
        if (how !== 'tile' || calm() || !frame.current.animate) { setCover(null); setLive(true); return undefined; }
        room.current.animate([{ opacity: 0 }, { opacity: 1 }], { duration: GROW * 0.6, easing: 'ease-out' });
        veil.current.animate([{ opacity: 1 }, { opacity: 1, offset: 0.35 }, { opacity: 0 }], { duration: GROW, fill: 'forwards' });
        const grow = frame.current.animate([{ transform: toTile() }, { transform: 'none' }], { duration: GROW, easing: EASE });
        let off = false;
        const there = () => { if (!off) bare(); };
        grow.onfinish = there;
        const late = setTimeout(there, GROW + 300);        /* a tab hidden on the way */
        return () => { off = true; clearTimeout(late); grow.cancel(); };
    }, []);

    /* on to the next card: the one leaving is its picture, and fades */
    useLatest(() => {
        const from = last.current;
        last.current = card;
        if (from === card) return undefined;
        if (calm()) return undefined;
        setLive(false);
        setCover(from);
        const t = setTimeout(() => { if (!leaving.current) setLive(true); }, 260), u = setTimeout(bare, 520);
        return () => { clearTimeout(t); clearTimeout(u); };
    }, [card]);
    useLatest(() => {
        if (cover && cover !== card && veil.current.animate) veil.current.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500, easing: 'ease-out', fill: 'forwards' });
    }, [cover, card]);

    useLatest(() => {
        leaving.current = closing;
        if (!closing) { if (cover === card) bare(); return undefined; }
        tileOf(card).scrollIntoView({ block: 'nearest' });
        if (calm() || !frame.current.animate) { onGone(); return undefined; }
        setCover(card);
        let off = false;
        const gone = () => { if (!off) { off = true; onGone(); } };
        const late = setTimeout(gone, GROW + 500);
        /* the picture comes over the live card first; then the engine can go */
        const step = requestAnimationFrame(() => {
            const part = Number(cover === card ? getComputedStyle(veil.current).opacity : 0);
            veil.current.animate([{ opacity: part }, { opacity: 1 }], { duration: 130, fill: 'forwards' }).onfinish = () => {
                if (off) return;
                setLive(false);
                /* closed while it was still growing: back from wherever it had got to */
                const at = getComputedStyle(frame.current).transform;
                frame.current.getAnimations().forEach((a) => a.cancel());
                room.current.animate([{ opacity: 1 }, { opacity: 0 }], { duration: GROW * 0.8, easing: 'ease-in', fill: 'forwards' });
                frame.current.animate([{ transform: at }, { transform: toTile() }], { duration: GROW * 0.85, easing: EASE, fill: 'forwards' }).onfinish = gone;
            };
        });
        return () => { off = true; clearTimeout(late); cancelAnimationFrame(step); };
    }, [closing]);

    const save = async () => {
        if (!coin.current || saving === 'Saving…') return;
        setSaving('Saving…');
        try {
            const { saveCard } = await import('./arch/save.js');
            await saveCard(frame.current.querySelector('.card'), coin.current, card.ground, `coin-cards-${card.id}`);
            setSaving('Saved');
        } catch (e) { setSaving('Not saved'); }
    };
    useEffect(() => {
        if (!saving || saving === 'Saving…') return undefined;
        const t = setTimeout(() => setSaving(''), 1800);
        return () => clearTimeout(t);
    }, [saving]);

    const n = CARDS.indexOf(card);
    return (
        <div className="opened" role="dialog" aria-modal="true" aria-label={card.title}>
            <div className="opened__room" ref={room} onClick={onClose} />
            <header className="cards__top opened__top">
                <button type="button" className="cards__btn" ref={shut} onClick={onClose}>Close</button>
                <div className="opened__steps">
                    <button type="button" className="cards__btn" aria-label={`Previous card: ${CARDS.at(n - 1).title}`} onClick={() => onStep(-1)}>←</button>
                    <p aria-live="polite"><span>{n + 1} of {CARDS.length}</span> {card.title}</p>
                    <button type="button" className="cards__btn" aria-label={`Next card: ${CARDS[(n + 1) % CARDS.length].title}`} onClick={() => onStep(1)}>→</button>
                </div>
                <div className="opened__tools">
                    <button type="button" className="cards__btn opened__save" disabled={ready !== card || !live} onClick={save}><span aria-live="polite">{saving || 'Save image'}</span></button>
                    <button type="button" className="cards__btn" aria-pressed={sound} onClick={onSound}>{sound ? 'Sound on' : 'Sound off'}</button>
                </div>
            </header>
            <div className="opened__main" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
                <div className="opened__frame" ref={frame}>
                    <Card key={card.id} card={card} live={live} sound={sound} onIn={isIn} hold={coin} />
                    {cover ? <div className="opened__veil" ref={veil}><Still card={cover} /></div> : null}
                </div>
            </div>
        </div>
    );
}

/* One card in the grid: its picture. Under a mouse that stays on it, it comes to life;
   it cannot be pulled there, since a press opens it. */
function Tile({ card, n, away, alive, onOpen, onOver, set }) {
    const [shown, setShown] = useState(false);
    const isIn = useCallback(() => setShown(true), []);
    useEffect(() => { if (!alive) setShown(false); }, [alive]);
    return (
        <li className="tile">
            <button type="button" className="tile__open" onClick={onOpen} onPointerEnter={(e) => { fetchScene(card); if (e.pointerType === 'mouse') onOver(true); }} onPointerLeave={() => onOver(false)} onFocus={() => fetchScene(card)}>
                <span className={`tile__frame${away ? ' is-away' : ''}`} ref={set}><Still card={card} alt={card.alt} lazy={n > 0} /></span>
                <span className="tile__name"><span>{n + 1}</span> {card.title}</span>
            </button>
            {alive ? <div className={`tile__live${shown ? ' is-shown' : ''}`} inert aria-hidden="true"><Card card={card} live quick sound={false} onIn={isIn} /></div> : null}
        </li>
    );
}

const fromHash = () => CARDS.find((c) => `#${c.id}` === window.location.hash) || null;

/* Coin Cards: four coins to put a hand on, as a grid of pictures. One opens at full size, live,
   at its own address. Never more than one engine: the card that is open, or else the one
   under the mouse. */
export default function CoinCards() {
    const [open, setOpen] = useState(null);
    const [closing, setClosing] = useState(false);
    const [over, setOver] = useState(null);
    const [sound, setSound] = useState(true);
    const how = useRef('link');         /* 'tile': grown out of the grid; 'link': there from the start */
    const tiles = useRef({});
    const wait = useRef(0);
    const now = useRef({});
    now.current = { open, closing };

    /* the address says which card is open, so back and forward open and close them */
    useEffect(() => {
        const read = () => {
            const card = fromHash();
            if (card) { if (!now.current.open) how.current = 'link'; setClosing(false); setOpen(card); }
            else if (now.current.open) setClosing(true);
        };
        read();
        addEventListener('popstate', read);
        return () => { removeEventListener('popstate', read); clearTimeout(wait.current); };
    }, []);

    const hover = (card, on) => {
        clearTimeout(wait.current);
        setOver(null);
        if (on && !calm() && matchMedia('(hover: hover) and (pointer: fine)').matches) wait.current = setTimeout(() => { if (!now.current.open) setOver(card); }, 150);
    };
    const show = (card) => {
        clearTimeout(wait.current);
        setOver(null);
        how.current = 'tile';
        history.pushState({ card: true }, '', `#${card.id}`);
        setClosing(false);
        setOpen(card);
    };
    const close = useCallback(() => {
        const { open: is, closing: going } = now.current;
        if (!is || going) return;
        now.current.closing = true;
        if (history.state && history.state.card) history.back();
        else { history.replaceState(null, '', location.pathname); setClosing(true); }
    }, []);
    const step = useCallback((by) => {
        const { open: is, closing: going } = now.current;
        if (!is || going) return;
        const next = CARDS.at((CARDS.indexOf(is) + by) % CARDS.length);
        history.replaceState(history.state, '', `#${next.id}`);
        setOpen(next);
    }, []);

    useEffect(() => {
        if (!open) return undefined;
        const key = (e) => {
            if (e.altKey || e.ctrlKey || e.metaKey) return;
            if (e.key === 'Escape') close();
            if (e.key === 'ArrowLeft') step(-1);
            if (e.key === 'ArrowRight') step(1);
        };
        addEventListener('keydown', key);
        document.documentElement.classList.add('is-card-open');
        return () => { removeEventListener('keydown', key); document.documentElement.classList.remove('is-card-open'); };
    }, [open, close, step]);

    const back = useRef(null);
    const gone = () => {
        back.current = tiles.current[open.id].closest('button');
        setOpen(null);
        setClosing(false);
    };
    /* the grid can be reached again: on from the card that was open */
    useLatest(() => {
        if (open || !back.current) return;
        back.current.focus({ preventScroll: true });
        back.current = null;
    }, [open]);

    return (
        <>
            <div className="cards" inert={Boolean(open)}>
                <header className="cards__top">
                    <a className="cards__btn" href="/play/coin-arch" aria-label="Back to Coin Arch">
                        <span aria-hidden="true">← </span>Coin Arch
                    </a>
                </header>
                <main id="main">
                    <div className="cards__title">
                        <h1>Coin Cards</h1>
                        <p>One coin, four things to do with it.</p>
                    </div>
                    <ul className="cards__grid">
                        {CARDS.map((c, n) => (
                            <Tile
                                key={c.id}
                                card={c}
                                n={n}
                                away={open === c}
                                alive={over === c && !open}
                                onOpen={() => show(c)}
                                onOver={(on) => hover(c, on)}
                                set={(el) => { tiles.current[c.id] = el; }}
                            />
                        ))}
                    </ul>
                </main>
            </div>
            {open ? (
                <Opened
                    card={open}
                    how={how.current}
                    tileOf={(c) => tiles.current[c.id]}
                    closing={closing}
                    onGone={gone}
                    onClose={close}
                    onStep={step}
                    sound={sound}
                    onSound={() => setSound(!sound)}
                />
            ) : null}
        </>
    );
}
