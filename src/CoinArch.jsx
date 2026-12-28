import { useEffect, useRef, useState } from 'react';
import { SFX } from './preloader/sfx.js';

/* Coin Arch: a loop of gold coins around the word Play. The scene and all of
   its input are in arch/arch.js; this file is the page around it. */
export default function CoinArch({ live, sound }) {
    const stageRef = useRef(null);
    const arch = useRef(null);

    const [pulled, setPulled] = useState(false);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        if (!live) return undefined;
        const leave = new AbortController();
        import('./arch/arch.js')
            .then((m) => m.mountArch(stageRef.current, { signal: leave.signal, onPull: () => setPulled(true) }))
            .then((a) => { if (!leave.signal.aborted) arch.current = a; })
            .catch(() => { if (!leave.signal.aborted) setFailed(true); });
        return () => {
            leave.abort();
            arch.current = null;
            SFX.dispose();
        };
    }, [live]);

    useEffect(() => { SFX.setMuted(!sound); }, [sound]);

    const bounce = () => {
        if (arch.current && !arch.current.busy) arch.current.bounce();
    };

    return (
        <main className="coinjar coinarch" id="main">
            <h1 className="visually-hidden">Coin Arch</h1>

            <div className="arch" ref={stageRef}>
                <button type="button" className="arch__play" aria-label="Play: bounce the arch of coins" onClick={bounce}>
                    Play
                </button>
                <p className={`arch__hint${pulled && !failed ? ' is-off' : ''}`}>
                    {failed ? 'The coins could not load. This page needs WebGL.' : 'Pull any coin, then let go'}
                </p>
            </div>
            <a className="coinarch__cards" href="/play/coin-cards">Coin Cards<span aria-hidden="true"> →</span></a>
        </main>
    );
}
