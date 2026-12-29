import { useEffect, useRef } from 'react';

/* Coin Cards (play/coin-cards.html): one coin's edge, unrolled, in thirteen cards.
   This file is what is on each card. cards/mount.js moves it, cards/ribbon.js draws it. */

/* Where the ribbon goes. The picture behind it is the same view, for before it is running
   and where there is no WebGL. */
const Art = ({ view, zoom = 1, x = 0.5, y = 0.5, part, ink, lux, className = '' }) => (
    <span
        className={`art ${className}`}
        data-view={view}
        data-zoom={zoom}
        data-x={x}
        data-y={y}
        data-part={part}
        data-ink={ink}
        data-lux={lux}
        style={{ '--still': `url(/assets/images/cards/${part ? `${view}-${part}` : view}.webp)`, '--zoom': zoom, '--x': `${x * 100}%`, '--y': `${y * 100}%` }}
    />
);
const Rise = ({ of }) => of.map((line) => <span className="rise" key={line}><span>{line}</span></span>);

const CARDS = [
    {
        id: 'new-year', name: '2027', wide: 'full',
        gold: <><Art view="yearGold" part="back" lux="1" /><p className="gold__year">2027</p><Art view="yearGold" part="front" lux="1" /></>,
        ink: <><Art view="year" part="back" ink="deep" /><span className="ink__figures" /><Art view="year" part="front" ink="deep" /></>,
        body: (
            <>
                <Art view="year" part="back" />
                <p className="year">{[...'2027'].map((n, i) => <span key={i}>{n}</span>)}</p>
                <Art view="year" part="front" />
            </>
        ),
    },
    {
        id: 'insert-coin', name: 'Insert coin', wide: 'half', ground: 'blush',
        body: (
            <>
                <div className="slot-face"><p className="head">Insert<br />coin</p><p className="slot-face__sum"><span>Credits</span><b data-credits>00</b></p></div>
                <div className="slot-way"><Art view="slot" /></div>
                <span className="slot-gap" />
            </>
        ),
    },
    {
        id: 'hello', name: 'Hello', wide: 'half',
        gold: <><Art view="helloGold" part="back" lux="1" /><p className="gold__hello">I make<br />brands that<br />keep rolling</p><Art view="helloGold" part="front" lux="1" /><p className="small hello__who">Prathamesh Gaikwad<br />Nashik, India</p></>,
        body: (
            <>
                <Art view="weave" part="back" />
                <p className="hello">I make<br />brands that<br />keep rolling</p>
                <Art view="weave" part="front" />
                <p className="small hello__who">Prathamesh Gaikwad<br />Nashik, India</p>
            </>
        ),
    },
    {
        id: 'good-hand', name: 'A good hand', ground: 'grey',
        body: (
            <>
                {[['1', 'curl', 'ink'], ['5', 'arch', 'red'], ['10', 'tall', 'paper']].map(([n, view, ground], i) => (
                    <div className={`pcard pcard--${i} on-${ground}`} key={n}><Art view={view} zoom={i === 1 ? 0.62 : 0.96} x={i === 1 ? 0.12 : 0.5} y={i === 1 ? 0.62 : 0.5} /><b>{n}</b><b>{n}</b></div>
                ))}
            </>
        ),
    },
    {
        id: 'midnight', name: 'Midnight', ground: 'blush',
        body: (
            <>
                <div className="phone">
                    <Art view="tall" x={0.35} y={1} />
                    <p className="phone__day" data-day>Friday 1 January</p>
                    <p className="phone__time" data-time>00:00</p>
                    <p className="phone__note"><b data-until>Happy new year</b><br />Now make something.</p>
                </div>
            </>
        ),
    },
    {
        id: 'calling-card', name: 'Calling card', ground: 'grey',
        body: (
            <>
                <p className="toss__word" data-side>Heads.</p>
                <div className="toss" data-toss>
                    <div className="toss__face toss__face--heads"><p className="head">Prathamesh<br />Gaikwad</p><p className="small" data-role>Brand designer</p></div>
                    <div className="toss__face toss__face--tails"><Art view="arch" /><p className="head">Your<br />call</p></div>
                </div>
                <button type="button" className="hit" data-flip aria-label="Toss the card" />
            </>
        ),
    },
    {
        id: 'your-name', name: 'Your name', wide: 'full',
        ink: <><Art view="name" ink="red" /><p className="ink__name" data-inked-name>Prathamesh</p><p className="ink__say">I promise to play with the bearer</p><p className="small ink__no" data-inked-no /></>,
        body: (
            <>
                <Art view="name" />
                <p className="small name__hint">Every letter is two ridges.<br />Every name rolls its own ribbon.</p>
                <label className="name"><span className="visually-hidden">Your name</span><input type="text" maxLength="12" defaultValue="Prathamesh" autoComplete="off" autoCapitalize="words" spellCheck="false" data-who /></label>
                <div className="name__do"><button type="button" className="btn" data-hear-name>Hear it</button><button type="button" className="btn btn--dark" data-send-name>Copy link</button></div>
            </>
        ),
    },
    {
        id: 'play', name: 'Play', wide: 'half',
        body: (
            <>
                <Art view="sweep" y={0.3} />
                <p className="big">{[...'Play'].map((l, i) => <span key={i} data-letter>{l}</span>)}</p>
                <p className="small play__hint">Every ridge is a string.<br />Run your hand across.</p>
                <div className="tune"><button type="button" className="btn" data-rec>Record</button><button type="button" className="btn btn--dark" data-hear hidden>Play it back</button><button type="button" className="btn btn--dark" data-send hidden>Copy link</button></div>
            </>
        ),
    },
    {
        id: 'paid-in-full', name: 'Paid in full', wide: 'half', ground: 'red',
        body: (
            <>
                <Art view="curl" zoom={1} x={0.5} y={0.42} />
                <div className="receipt">
                    <p className="receipt__top">Prathamesh Gaikwad<br />Nashik, India</p>
                    <dl>
                        {[['Big idea', '1'], ['Second thoughts', '2'], ['Rounds', '3'], ['Templates', '0']].map(([what, n]) => <div key={what}><dt>{what}</dt><dd>{n}</dd></div>)}
                        <div className="receipt__sum"><dt>Total</dt><dd>1 coin</dd></div>
                    </dl>
                    <span className="receipt__bars" />
                    <p className="receipt__top">Thank you, roll again</p>
                </div>
            </>
        ),
    },
    {
        id: 'slide', name: 'Slide', wide: 'full', ground: 'paper', only: 'gold',
        body: (
            <>
                <Art view="slide" />
                <p className="head slide__head" data-slid>Slide to<br />say hello</p>
                <input type="range" min="0" max="100" defaultValue="0" aria-label="Slide the coin to say hello" data-slide />
                <a className="btn slide__go" href="/#contact" data-go>Write to me</a>
            </>
        ),
    },
    {
        id: 'medal', name: 'Medal', wide: 'half', ground: 'blush', only: 'gold',
        body: (
            <>
                <Art view="medalL" />
                <Art view="medalR" />
                <div className="medal"><Art view="dial" /></div>
                <p className="head medal__head">First<br />place</p>
                <p className="small medal__small">For scrolling this far.<br />Nobody else was counting.</p>
            </>
        ),
    },
    {
        id: 'side-a', name: 'Side A', wide: 'half', ground: 'gold', only: 'gold',
        body: (
            <>
                <div className="record"><Art view="disc" /><div className="record__label"><Art view="dial" /></div></div>
                <p className="head record__head">Side A</p>
                <p className="small record__small">Raag Bhupali<br />Five notes, no wrong ones</p>
                <button type="button" className="btn record__play" data-spin>Play</button>
            </>
        ),
    },
    {
        id: 'admit-one', name: 'Admit one', ground: 'red',
        body: (
            <>
                <div className="ticket">
                    <div className="ticket__main"><p className="head">Admit<br />one</p><p className="small">Side quests<br />Open all hours</p><div className="ticket__art"><Art view="curl" x={0.4} y={0.4} /></div></div>
                    <div className="ticket__stub"><p className="ticket__seat">Row 1<br />Seat 1</p><p className="small">Keep<br />this half</p></div>
                </div>
            </>
        ),
    },
    {
        id: 'coin-arch', name: 'Coin Arch', ground: 'game',
        body: (
            <>
                <Art view="over" />
                <div className="over"><p className="head">Coin Arch</p><a className="btn btn--light" href="/play/coin-arch">Play it</a></div>
            </>
        ),
    },
    {
        id: 'small-change', name: 'Small change', ground: 'paper',
        body: (
            <>
                <div className="change"><Art view="change" /></div>
                <p className="head change__head">Small change,<br />big difference</p>
                <div className="dial"><span className="dial__marks" /><span className="dial__dot" /><Art view="dial" /><input type="range" min="0" max="100" defaultValue="35" aria-label="Turn the coin" data-dial /></div>
                <p className="change__sum"><b data-amount>35</b></p>
            </>
        ),
    },
    {
        id: 'long-run', name: 'Long run', wide: 'full', ground: 'paper',
        body: (
            <>
                <Art view="roll" />
                <p className="head quiet__head"><Rise of={['Small push,', 'long run']} /></p>
            </>
        ),
    },
];

export default function CoinCards() {
    const page = useRef(null);
    useEffect(() => {
        const leave = new AbortController();
        import('./cards/mount.js').then((m) => { if (!leave.signal.aborted) m.default(page.current, leave.signal); });
        return () => leave.abort();
    }, []);

    return (
        <div ref={page}>
            <canvas className="long" aria-hidden="true" data-long />
            <header className="top">
                <a href="/play/coin-arch"><span aria-hidden="true">← </span>Coin Arch</a>
                <button type="button" data-sound aria-pressed="true">Sound on</button>
            </header>
            <main id="main">
                <div className="intro">
                    <h1>Coin Cards</h1>
                    <p>One coin, rolled once. Every line is a ridge on its edge.</p>
                </div>
                <ul className="grid">
                    {CARDS.map((c) => (
                        <li key={c.id} id={c.id} className={`cell cell--${c.wide || 'third'}`} hidden={Boolean(c.only)} data-only={c.only}>
                            <div className="slot">
                                <div className={`card card--${c.id} on-${c.ground || 'ink'}`} data-card={c.id}>{c.ink ? <div className="ink" aria-hidden="true">{c.ink}</div> : null}{c.gold ? <div className="gold">{c.gold}</div> : null}<div className="card__in" inert>{c.body}</div>{c.ink ? <svg className="ink__edge" aria-hidden="true"><circle /><circle /></svg> : null}</div>
                                <button type="button" className="slot__open" aria-label={`Open ${c.name}`} />
                            </div>
                            <p className="cell__name" aria-hidden="true">{c.name}</p>
                        </li>
                    ))}
                </ul>
            </main>
            <footer className="end"><p>That was one roll.</p><button type="button" data-rewind>Roll it back <span aria-hidden="true">↑</span></button></footer>
            <dialog className="show" aria-label="Card">
                <div className="show__bar">
                    <button type="button" data-do="close">Close</button>
                    <p aria-live="polite" data-name />
                    <span><button type="button" className="show__save" data-do="save" aria-live="polite">Save image</button><button type="button" data-do="back" aria-label="Previous card">←</button><button type="button" data-do="next" aria-label="Next card">→</button></span>
                </div>
                <div className="show__stage" />
            </dialog>
        </div>
    );
}
