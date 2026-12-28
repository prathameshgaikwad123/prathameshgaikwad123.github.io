import { useEffect, useRef } from 'react';

/* Coin Cards (play/coin-cards.html): one ribbon of red light, in twelve layouts.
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
        style={{ '--still': `url(/assets/images/cards/${part ? `num${part}` : view}.webp)`, '--zoom': zoom, '--x': `${x * 100}%`, '--y': `${y * 100}%` }}
    />
);
const Rise = ({ of }) => of.map((line) => <span className="rise" key={line}><span>{line}</span></span>);

const CARDS = [
    {
        id: 'new-year', name: 'New year', wide: 'full',
        body: (
            <>
                <Art view="year" part="back" />
                <p className="year">{[...'2027'].map((n, i) => <span key={i} style={{ '--n': i }}>{n}</span>)}</p>
                <Art view="year" part="front" />
            </>
        ),
    },
    {
        id: 'question-bar', name: 'Question bar', wide: 'half',
        body: (
            <>
                <Art view="fan" />
                <div className="ask">
                    <p><span data-type>What are you making next?</span><b className="ask__caret" /></p>
                    <a href="/#contact" aria-label="Tell me about it"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20V4M5 11l7-7 7 7" /></svg></a>
                </div>
            </>
        ),
    },
    {
        id: 'split-title', name: 'Split title', wide: 'half', ground: 'paper',
        body: (
            <>
                <p className="head split__head"><Rise of={['Brand and', 'digital design', 'that moves']} /></p>
                <p className="small split__small">Prathamesh Gaikwad<br />Nashik, India</p>
                <div className="split__side"><Art view="tall" /></div>
            </>
        ),
    },
    {
        id: 'poster-pair', name: 'Poster pair', ground: 'grey',
        body: (
            <>
                <div className="poster poster--dark"><Art view="tall" zoom={1.5} x={0.62} y={1} /><p className="head">Pull<br />one</p></div>
                <div className="poster poster--red"><Art view="arch" zoom={0.72} x={0.22} y={1.3} /><p className="head">Drop<br />one</p></div>
            </>
        ),
    },
    {
        id: 'lock-screen', name: 'Lock screen', ground: 'blush',
        body: (
            <div className="phone">
                <Art view="tall" x={0.35} y={1} />
                <p className="phone__day" data-day>Friday 1 January</p>
                <p className="phone__time" data-time>00:00</p>
                <p className="phone__note"><b data-until>Happy new year</b><br />Now make something.</p>
            </div>
        ),
    },
    {
        id: 'business-card', name: 'Business card', ground: 'grey',
        body: (
            <>
                <div className="bcard bcard--back"><Art view="arch" /></div>
                <div className="bcard bcard--front"><p className="head">Prathamesh<br />Gaikwad</p><p className="small">Brand and digital designer</p></div>
            </>
        ),
    },
    {
        id: 'big-type', name: 'Big type', wide: 'half',
        body: (
            <>
                <Art view="sweep" y={0.3} />
                <p className="big">{[...'Play'].map((l, i) => <span key={i} data-letter>{l}</span>)}</p>
            </>
        ),
    },
    {
        id: 'site-hero', name: 'Site hero', wide: 'half', ground: 'grey',
        body: (
            <div className="site">
                <div className="site__nav"><b>Prathamesh Gaikwad</b><p><a href="/#work">Work</a><a href="/#side-quests">Play</a><a href="/#about">About</a></p></div>
                <div className="site__page">
                    <p className="head">Work that keeps<br />on moving</p>
                    <a className="btn" href="/#work">See the work</a>
                    <div className="site__art"><Art view="sweep" y={0.62} /></div>
                </div>
            </div>
        ),
    },
    {
        id: 'ticket', name: 'Ticket', ground: 'red',
        body: (
            <div className="ticket">
                <div className="ticket__main"><p className="head">Admit<br />one</p><p className="small">Side quests<br />Open all hours</p><div className="ticket__art"><Art view="fan" zoom={1.28} x={0.56} y={1} /></div></div>
                <div className="ticket__stub"><p className="ticket__seat">Row 1<br />Seat 1</p><p className="small">Keep<br />this half</p></div>
            </div>
        ),
    },
    {
        id: 'project-card', name: 'Project card', ground: 'blush',
        body: (
            <div className="project">
                <div className="project__art"><Art view="arch" /></div>
                <div className="project__foot"><div><p className="head">Coin Arch</p><p className="small">Side quest, 3D</p></div><a className="btn" href="/play/coin-arch">Play it</a></div>
            </div>
        ),
    },
    {
        id: 'bento', name: 'Bento', ground: 'grey',
        body: (
            <div className="bento">
                <div className="bento__art"><Art view="tall" y={1} /></div>
                <div className="bento__a"><p className="head">Five years of<br />making things move</p><p className="small">Identity, websites, print, motion</p></div>
                <div className="bento__b"><p className="small">Nashik, <span data-nashik>India</span></p><p className="head">Here</p></div>
                <div className="bento__c"><p className="small">Open to</p><p className="head">Remote</p></div>
            </div>
        ),
    },
    {
        id: 'quiet-cover', name: 'Quiet cover', wide: 'full', ground: 'paper',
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
            <header className="top"><a href="/#side-quests">Prathamesh Gaikwad</a></header>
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
                    <span><button type="button" data-do="back" aria-label="Previous card">←</button><button type="button" data-do="next" aria-label="Next card">→</button></span>
                </div>
                <div className="show__stage" />
            </dialog>
        </div>
    );
}
