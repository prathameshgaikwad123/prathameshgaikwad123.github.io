import { useEffect, useRef, useState } from 'react';
import JarStill from './components/JarStill.jsx';
import JarClock from './components/JarClock.jsx';
import { useReducedMotion } from './hooks/dom.js';
import useThrow from './hooks/useThrow.js';
import { coinsSeen, sawCoins, spentHere } from './hooks/here.js';

/* The menu's jar and clock at full size: one coin lands each time the clock
   turns to a new minute. The coins are the same ones: a visitor finds as many
   here as in the menu. The top coin can be
   thrown, kept in the air and caught (hooks/useThrow.js). */
export default function CoinClock({ live, paused, sound }) {
    const main = useRef(null);
    const host = useRef(null);
    const engine = useRef(null);
    const heard = useRef(sound);

    const [ready, setReady] = useState(false);
    const [failed, setFailed] = useState(false);
    const [count, setCount] = useState(null);
    const [used, setUsed] = useState(false);
    const reduced = useReducedMotion();

    useEffect(() => {
        if (!live) return undefined;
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
    }, [live]);

    useEffect(() => { if (engine.current) engine.current.pauseJar(paused); }, [paused]);

    /* Sound is on, but a browser lets nothing be heard before the first touch or key. */
    useEffect(() => {
        if (!ready) return undefined;
        const wake = () => { if (heard.current && engine.current) { try { engine.current.setJarSound(true); } catch (e) { /* no audio here */ } } };
        if (navigator.userActivation && navigator.userActivation.hasBeenActive) wake();
        addEventListener('click', wake);
        addEventListener('keydown', wake);
        return () => { removeEventListener('click', wake); removeEventListener('keydown', wake); };
    }, [ready]);

    useEffect(() => {
        if (heard.current === sound) return;
        heard.current = sound;
        if (engine.current) engine.current.setJarSound(sound);
    }, [sound]);

    const hand = useThrow(engine, () => {
        if (count) setUsed(true);
        if (heard.current) { try { engine.current.setJarSound(true); } catch (e) { /* no audio here */ } }
    });

    return (
        <main className="coinjar coinclock" id="main" ref={main}>
            <JarStill />
            <div className="coinjar__scene" ref={host} aria-hidden="true">
                <div className="pre__stage" />
            </div>

            {reduced || failed ? null : (
                <button
                    type="button"
                    className="coinjar__play coinclock__toss"
                    aria-label="Throw a coin from the jar. Press again while it is in the air to keep it up."
                    {...hand}
                />
            )}

            {reduced || failed ? null : (
                <p className={`coinjar__hint${ready && count && !used ? ' is-on' : ''}`} aria-hidden={used || !count || undefined}>
                    Throw a coin. Catch it in the air.
                </p>
            )}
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
