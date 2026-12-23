import { useEffect, useRef, useState } from 'react';
import PlayNav from './components/PlayNav.jsx';
import { SFX } from './preloader/sfx.js';

/* Coin Arch: a loop of gold coins around the word Play. The scene and all of
   its input are in arch/arch.js; this file is the page around it. */
export default function CoinArch() {
    const stageRef = useRef(null);
    const arch = useRef(null);

    const [pulled, setPulled] = useState(false);
    const [failed, setFailed] = useState(false);
    const [sound, setSound] = useState(true);

    useEffect(() => {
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
    }, []);

    const bounce = () => {
        if (arch.current && !arch.current.busy) arch.current.bounce();
    };

    const toggleSound = () => {
        SFX.setMuted(sound);
        setSound(!sound);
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

            <header className="coinjar__top">
                <a className="coinjar__btn" href="/#side-quests">
                    <span aria-hidden="true">← </span>Portfolio
                </a>
                <PlayNav now="arch" />
                <button type="button" className="coinjar__btn" aria-pressed={sound} onClick={toggleSound}>
                    {sound ? 'Sound on' : 'Sound off'}
                </button>
            </header>
        </main>
    );
}
