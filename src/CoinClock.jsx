import { useEffect, useRef, useState } from 'react';
import JarClock from './components/JarClock.jsx';
import PlayNav from './components/PlayNav.jsx';
import { useReducedMotion } from './hooks/dom.js';
import { coinsSeen, sawCoins, spentHere } from './hooks/here.js';

/* The menu's jar and clock at full size: one coin lands each time the clock
   turns to a new minute. The coins are the same ones: a visitor finds as many
   here as in the menu. A touch anywhere makes the top coin leap. */
export default function CoinClock() {
    const main = useRef(null);
    const host = useRef(null);
    const engine = useRef(null);
    const heard = useRef(true);

    const [ready, setReady] = useState(false);
    const [failed, setFailed] = useState(false);
    const [count, setCount] = useState(null);
    const [sound, setSound] = useState(true);
    const reduced = useReducedMotion();

    useEffect(() => {
        let off = false;
        const tell = (n, struck, total) => {
            setCount(n);
            if (!struck) return;
            sawCoins(total);
            main.current.classList.remove('is-struck');
            void main.current.offsetWidth;
            main.current.classList.add('is-struck');
        };
        import('./preloader/engine.js')
            .then((m) => {
                if (off) return null;
                engine.current = m;
                return m.mountJar(host.current, { onCount: tell, spent: spentHere, seen: coinsSeen }, 'page');
            })
            .then((ok) => { if (ok && !off) setReady(true); })
            .catch(() => { if (!off) setFailed(true); });
        return () => {
            off = true;
            if (engine.current) engine.current.destroyPreloader();
            engine.current = null;
        };
    }, []);

    /* Sound is on, but a browser lets nothing be heard before the first touch or key. */
    useEffect(() => {
        if (!ready) return undefined;
        const wake = () => { if (heard.current && engine.current) { try { engine.current.setJarSound(true); } catch (e) { /* no audio here */ } } };
        addEventListener('click', wake);
        addEventListener('keydown', wake);
        return () => { removeEventListener('click', wake); removeEventListener('keydown', wake); };
    }, [ready]);

    const toggleSound = () => {
        heard.current = !sound;
        setSound(!sound);
        if (engine.current) engine.current.setJarSound(!sound);
    };

    return (
        <main className="coinjar coinclock" id="main" ref={main}>
            <div className="coinjar__scene" ref={host} aria-hidden="true">
                <div className="pre__stage" />
            </div>

            {reduced || failed ? null : (
                <button
                    type="button"
                    className="coinjar__play coinclock__toss"
                    aria-label="Toss a coin in the jar"
                    onClick={() => engine.current && engine.current.tossCoin()}
                />
            )}

            <header className="coinjar__top">
                <a className="coinjar__btn" href="/#side-quests">
                    <span aria-hidden="true">← </span>Portfolio
                </a>
                <PlayNav now="clock" />
                <button type="button" className="coinjar__btn" aria-pressed={sound} onClick={toggleSound}>
                    {sound ? 'Sound on' : 'Sound off'}
                </button>
            </header>

            {failed ? <p className="coinjar__hint is-on">The jar could not load. Please refresh the page.</p> : null}

            <footer className="coinjar__foot">
                <div>
                    <h1 className="coinjar__title">Coin Clock</h1>
                    <p className="coinjar__note">One coin, every time the minute turns.</p>
                </div>
                <JarClock on still={reduced} />
            </footer>

            {count === null ? null : (
                <p className="visually-hidden">{`${count} ${count === 1 ? 'coin' : 'coins'} in the jar`}</p>
            )}
        </main>
    );
}
