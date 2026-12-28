import { useEffect, useRef, useState } from 'react';
import { CARDS } from './data/coinCards.js';
import { SFX } from './preloader/sfx.js';

/* One card, live. The scene is arch/arch.js; the ground, the words and where they
   sit are the card's own, sized by its width (style.css, "Coin Cards"). */
function Card({ card, live, sound }) {
    const stage = useRef(null);
    const arch = useRef(null);
    const [state, setState] = useState('waiting');      /* 'in' once its coins are there: the words arrive with them */

    useEffect(() => {
        if (!live) return undefined;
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
    const word = big && <span className="card__line"><span>{big}</span></span>;

    return (
        <article className={`card card--${card.id} card--${card.ground} is-${state}`} aria-label={card.title}>
            <div className="card__stage" ref={stage}>
                <p className="visually-hidden">{card.alt}</p>
                {small ? <p className="card__small">{small}</p> : null}
                {card.id === 'arch-title'
                    ? <button type="button" className="card__big" aria-label={card.press} onClick={press}>{word}</button>
                    : (
                        <>
                            {big ? <p className="card__big">{word}</p> : null}
                            {/* the coin itself, for the keyboard: a pointer takes hold of the real one */}
                            <button type="button" className="card__coin" aria-label={card.press} onClick={press} />
                        </>
                    )}
                {state === 'failed' ? <p className="card__failed">The coins could not load. This page needs WebGL.</p> : null}
            </div>
        </article>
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
                    {CARDS.map((c) => (
                        <a key={c.id} href={`#${c.id}`} aria-current={c === card ? 'true' : undefined}>{c.title}</a>
                    ))}
                </nav>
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
