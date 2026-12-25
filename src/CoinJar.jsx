import JarStill from './components/JarStill.jsx';
import { useCallback, useEffect, useRef, useState } from 'react';

/* The playable Coin Jar. The scene is the preloader's own engine in its play
   mode (preloader/engine.js, mountJar); this file is the page around it and
   the input. The play area is one real button, so a keyboard can pour too. */
export default function CoinJar({ live, paused, sound }) {
    const hostRef = useRef(null);
    const engine = useRef(null);
    const aim = useRef(null);

    const [ready, setReady] = useState(false);
    const [failed, setFailed] = useState(false);
    const [count, setCount] = useState(0);
    const [full, setFull] = useState(false);
    const [touched, setTouched] = useState(false);
    const [said, setSaid] = useState('');

    useEffect(() => {
        if (!live) return undefined;
        let off = false;
        import('./preloader/engine.js')
            .then((m) => {
                if (off) return null;
                engine.current = m;
                return m.mountJar(hostRef.current, {
                    onCount: setCount,
                    onFull: () => { setFull(true); setSaid('The jar is full. Keep pouring and it will overflow.'); },
                    onEmpty: () => { setFull(false); setSaid('The jar is empty.'); },
                });
            })
            .then((ok) => { if (ok && !off) setReady(true); })
            .catch(() => { if (!off) setFailed(true); });
        return () => {
            off = true;
            if (engine.current) engine.current.destroyPreloader();
            engine.current = null;
        };
    }, [live]);

    useEffect(() => { if (ready) engine.current.setJarSound(sound); }, [ready, sound]);
    useEffect(() => { if (engine.current) engine.current.pauseJar(paused); }, [paused]);

    const stop = useCallback(() => { if (engine.current) engine.current.pourAt(null); }, []);

    /* A lost pointer (another window, a system gesture) must not leave the coins running. */
    useEffect(() => {
        addEventListener('blur', stop);
        document.addEventListener('visibilitychange', stop);
        return () => {
            removeEventListener('blur', stop);
            document.removeEventListener('visibilitychange', stop);
        };
    }, [stop]);

    const drop = (x, y) => {
        engine.current.dropCoins(x, y, 1);
        engine.current.pourAt(x, y);
        setTouched(true);
    };

    const point = (e) => {
        const r = e.currentTarget.getBoundingClientRect();
        return [e.clientX - r.left, e.clientY - r.top];
    };

    const onPointerDown = (e) => {
        if (!ready || (e.pointerType === 'mouse' && e.button !== 0)) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        drop(...point(e));
    };
    const onPointerMove = (e) => {
        if (ready && e.currentTarget.hasPointerCapture(e.pointerId)) engine.current.pourAt(...point(e));
    };

    const onKeyDown = (e) => {
        if (!ready) return;
        const { x, w } = engine.current.jarRim();
        if (aim.current === null) aim.current = x;
        if (e.key === ' ' || e.key === 'Enter') {
            e.preventDefault();
            if (!e.repeat) drop(aim.current, 0);
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
            e.preventDefault();
            const to = aim.current + (e.key === 'ArrowLeft' ? -1 : 1) * w * 0.12;
            aim.current = Math.min(x + w * 0.9, Math.max(x - w * 0.9, to));
        }
    };

    const empty = () => {
        stop();
        if (engine.current) engine.current.emptyJar();
    };

    return (
        <main className="coinjar" id="main" data-swipe="quick">
            <JarStill />
            <div className="coinjar__scene" ref={hostRef} aria-hidden="true">
                <div className="pre__stage" />
            </div>

            <button
                type="button"
                className="coinjar__play"
                aria-label="Drop a coin. Hold to pour, and use the left and right arrow keys to aim."
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={stop}
                onPointerCancel={stop}
                onLostPointerCapture={stop}
                onKeyDown={onKeyDown}
                onKeyUp={stop}
                onBlur={stop}
                onContextMenu={(e) => e.preventDefault()}
            />

            <p className={`coinjar__hint${ready && !touched ? ' is-on' : ''}`} aria-hidden={touched || undefined}>
                Drop a coin. Hold to pour.
            </p>

            {failed ? (
                <p className="coinjar__hint is-on">The jar could not load. Please refresh the page.</p>
            ) : null}

            <footer className="coinjar__foot">
                <div>
                    <h1 className="coinjar__title">Coin Jar</h1>
                    <p className="coinjar__note">
                        {full ? 'Full. Nobody said you had to stop.' : 'It started as this site’s loading screen.'}
                    </p>
                </div>
                <button type="button" className="coinjar__btn" disabled={!ready} onClick={empty}>
                    Empty the jar
                </button>
                <p className="coinjar__count">
                    <span className="num">{count}</span>
                    <small>{count === 1 ? 'coin' : 'coins'}</small>
                </p>
            </footer>

            <p className="visually-hidden" aria-live="polite">{said}</p>
        </main>
    );
}
