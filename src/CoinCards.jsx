import { useEffect, useRef, useState } from 'react';
import { CARDS } from './data/coinCards.js';
import { SFX } from './preloader/sfx.js';
import JarClock from './components/JarClock.jsx';
import { useReducedMotion } from './hooks/dom.js';
import useThrow from './hooks/useThrow.js';

/* a large phrase, a line at a time: each rises from behind its own edge */
const Lines = ({ of }) => [].concat(of).map((line) => <span className="card__line" key={line}><span>{line}</span></span>);

/* One card, live. The scene is arch/arch.js, or the jar's own engine on the card that
   has the jar; the ground, the words and where they sit are the card's own, sized by
   its width (style.css, "Coin Cards"). */
function Card({ card, live, sound }) {
    const stage = useRef(null);
    const arch = useRef(null);
    const [state, setState] = useState('waiting');      /* 'in' once its coins are there: the words arrive with them */

    useEffect(() => {
        if (!live || card.jar) return undefined;
        const leave = new AbortController();
        /* the words are measured and drawn in their own type from the first frame */
        Promise.all([import('./arch/arch.js'), document.fonts ? document.fonts.ready : null])
            .then(([m]) => m.mountArch(stage.current, { ...card.scene, signal: leave.signal }))
            .then((a) => { if (!leave.signal.aborted) { arch.current = a; setState('in'); } })
            .catch(() => { if (!leave.signal.aborted) setState('failed'); });
        return () => {
            leave.abort();
            arch.current = null;
            SFX.dispose();
        };
    }, [live, card]);

    useEffect(() => { SFX.setMuted(!sound); }, [sound]);

    const press = () => { if (arch.current && !arch.current.busy) arch.current.bounce(); };
    const { big, small } = card.words;

    return (
        <article className={`card card--${card.id} card--${card.ground} is-${state}`} aria-label={card.title}>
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
                {small ? <p className="card__small">{small}</p> : null}
                {card.labels ? <p className="card__labels">{card.labels.map((l, n) => <span key={l} style={{ '--n': n }}>{l}</span>)}</p> : null}
                {card.id === 'arch-title'
                    ? <button type="button" className="card__big" aria-label={card.press} onClick={press}><Lines of={big} /></button>
                    : null}
                {big && card.id !== 'arch-title' ? <p className="card__big"><Lines of={big} /></p> : null}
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

const fromHash = () => CARDS.find((c) => `#${c.id}` === window.location.hash) || CARDS[0];

/* Coin Cards: one coin, many crops. For now one card at a time, at full size, each
   with its own address. Only the card on show has an engine. */
export default function CoinCards() {
    const [card, setCard] = useState(CARDS[0]);
    const [live, setLive] = useState(false);        /* not until the address has been read */
    const [sound, setSound] = useState(true);

    useEffect(() => {
        const read = () => setCard(fromHash());
        read();
        setLive(true);
        addEventListener('hashchange', read);
        return () => removeEventListener('hashchange', read);
    }, []);

    return (
        <div className="cards">
            <header className="cards__top">
                <a className="cards__btn" href="/play/coin-arch" aria-label="Back to Coin Arch">
                    <span aria-hidden="true">← </span>Coin Arch
                </a>
                <nav className="cards__nav" aria-label="Cards">
                    {CARDS.map((c, n) => (
                        <a key={c.id} href={`#${c.id}`} aria-label={`${n + 1}, ${c.title}`} aria-current={c === card ? 'true' : undefined}>{n + 1}</a>
                    ))}
                </nav>
                <p className="cards__name" aria-hidden="true">{card.title}</p>
                <button type="button" className="cards__btn" aria-pressed={sound} onClick={() => setSound(!sound)}>
                    {sound ? 'Sound on' : 'Sound off'}
                </button>
            </header>
            <main className="cards__main" id="main">
                <h1 className="visually-hidden">Coin Cards</h1>
                <Card key={card.id} card={card} live={live} sound={sound} />
            </main>
        </div>
    );
}
