import { useEffect, useRef } from 'react';

/* Coin Cards (play/coin-cards.html): one coin's edge, unrolled, in twelve cards.
   This file is what is on each card. cards/mount.js moves it, cards/ribbon.js draws it. */

/* Where the ribbon goes. The picture behind it is the same view, for before it is running
   and where there is no WebGL. */
const Art = ({ view, zoom = 1, x = 0.5, y = 0.5, part, className = '' }) => (
    <span
        className={`art ${className}`}
        data-view={view}
        data-zoom={zoom}
        data-x={x}
        data-y={y}
        data-part={part}
        style={{ '--still': `url(/assets/images/cards/${part ? `${view}-${part}` : view}.webp)`, '--zoom': zoom, '--x': `${x * 100}%`, '--y': `${y * 100}%` }}
    />
);
const Rise = ({ of }) => of.map((line) => <span className="rise" key={line}><span>{line}</span></span>);

const CARDS = [
    {
        id: 'new-year', name: '2027', wide: 'full',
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
                <div className="bcard bcard--back"><Art view="arch" /></div>
                <div className="bcard bcard--front"><p className="head">Prathamesh<br />Gaikwad</p><p className="small">Brand and digital designer</p></div>
            </>
        ),
    },
    {
        id: 'play', name: 'Play', wide: 'half',
        body: (
            <>
                <Art view="sweep" y={0.3} />
                <p className="big">{[...'Play'].map((l, i) => <span key={i} data-letter>{l}</span>)}</p>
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
        id: 'coin-arch', name: 'Coin Arch', ground: 'blush',
        body: (
            <>
                <div className="project">
                    <div className="project__art"><Art view="arch" /></div>
                    <div className="project__foot"><div><p className="head">Coin Arch</p><p className="small">Side quest, 3D</p></div><a className="btn" href="/play/coin-arch">Play it</a></div>
                </div>
            </>
        ),
    },
    {
        id: 'small-change', name: 'Small change', ground: 'grey',
        body: (
            <>
                <div className="bento">
                    <div className="bento__art"><Art view="tall" y={1} /></div>
                    <div className="bento__a"><p className="head">Five years of<br />making things move</p><p className="small">Identity, websites, print, motion</p></div>
                    <div className="bento__b"><p className="small">Nashik, <span data-nashik>India</span></p><p className="head">Here</p></div>
                    <div className="bento__c"><p className="small">Open to</p><p className="head">Remote</p></div>
                </div>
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
                        <li key={c.id} id={c.id} className={`cell cell--${c.wide || 'third'}`}>
                            <div className="slot">
                                <div className={`card card--${c.id} on-${c.ground || 'ink'}`} data-card={c.id}><div className="card__in" inert>{c.body}</div></div>
                                <button type="button" className="slot__open" aria-label={`Open ${c.name}`} />
                            </div>
                            <p className="cell__name" aria-hidden="true">{c.name}</p>
                        </li>
                    ))}
                </ul>
            </main>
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
