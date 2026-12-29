import { useEffect, useRef } from 'react';

import { WORLDS } from './tender/list.js';

/* Not legal tender (play/not-legal-tender.html): sayings about money, taken too literally.
   This is the page as words, which is what there is without JavaScript. tender/app.js makes the rest of it. */
export default function Tender() {
    const root = useRef(null);
    useEffect(() => {
        let gone = false, stop = null;
        const q = new URLSearchParams(window.location.search);
        /* on the next turn, so that development's trial run of every effect starts nothing */
        const soon = setTimeout(() => {
            const start = import.meta.env.DEV && q.has('solo') ? import('./tender/solo.js').then((m) => m.solo(root.current, q)) : import('./tender/app.js').then((m) => m.open(root.current));
            start.then((s) => { if (gone) s?.(); else stop = s; }).catch((e) => { document.documentElement.classList.add('is-plain'); throw e; });
        }, 0);
        return () => { clearTimeout(soon); gone = true; if (stop) stop(); };
    }, []);
    return (
        <div className="tender" ref={root}>
            <header className="tender__bar"><a href="/#side-quests">Prathamesh Gaikwad</a></header>
            <main className="tender__plain">
                <h1 aria-label="Not legal tender"><span aria-hidden="true">Not legal</span><span aria-hidden="true">tender</span></h1>
                <p className="tender__intro">India prints its banknotes in Nashik, where I live. These are not from there. Pick one up.</p>
                <ol>
                    {WORLDS.map((w) => <li key={w.id}><a href={`#${w.id}`}>{w.name}</a></li>)}
                </ol>
            </main>
        </div>
    );
}
