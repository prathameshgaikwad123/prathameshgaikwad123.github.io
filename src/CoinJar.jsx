import { useCallback, useEffect, useRef, useState } from 'react';
import PlayNav from './components/PlayNav.jsx';
import { SFX } from './preloader/sfx.js';

/* The playable Coin Jar. The scene is the preloader's own engine in its play
   mode (preloader/engine.js, mountJar); this file is the page around it and
   the input. The play area is one real button, so a keyboard can pour too.

   It opens on the arch (arch/arch.js): a loop of coins to pull about, around
   the word Play. Pressing it mounts the jar and pours the arch into it. If the
   arch cannot load, Play still works and the jar opens with its own handful. */
export default function CoinJar() {
    const hostRef = useRef(null);
    const engine = useRef(null);
    const archRef = useRef(null);
    const arch = useRef(null);
    const loading = useRef(null);
    const playing = useRef(false);
    const area = useRef(null);
    const aim = useRef(null);

    const [scene, setScene] = useState('arch');          // 'arch', then 'pouring', then 'jar'
    const [pulled, setPulled] = useState(false);
    const [ready, setReady] = useState(false);
    const [failed, setFailed] = useState(false);
    const [count, setCount] = useState(0);
    const [full, setFull] = useState(false);
    const [touched, setTouched] = useState(false);
    const [sound, setSound] = useState(true);
    const [said, setSaid] = useState('');
    const soundRef = useRef(true);

    useEffect(() => {
        const leave = new AbortController();
        loading.current = leave;
        playing.current = false;
        import('./arch/arch.js')
            .then((m) => m.mountArch(archRef.current, { signal: leave.signal, onPull: () => setPulled(true) }))
            .then((a) => { if (!leave.signal.aborted) arch.current = a; })
            .catch(() => { if (!leave.signal.aborted) setPulled(true); });       // no arch: no hint about coins that are not there
        import('./preloader/engine.js').then((m) => { if (!leave.signal.aborted) m.warmJar(); }).catch(() => {});
        return () => {
            leave.abort();
            arch.current = null;
            if (engine.current) engine.current.destroyPreloader();
            engine.current = null;
        };
    }, []);

    /* the arch gives its graphics memory back once its last coin is in the jar */
    useEffect(() => {
        if (scene !== 'jar') return;
        if (arch.current) arch.current.destroy();
        arch.current = null;
        const theme = document.querySelector('meta[name="theme-color"]');
        if (theme) theme.content = '#000000';
    }, [scene]);

    const start = async (e) => {
        const a = arch.current;
        if (playing.current || (a && a.busy)) return;
        playing.current = true;
        if (!a) loading.current.abort();                                         // pressed before the arch was there: do without it
        const keyboard = e.detail === 0;
        const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
        const pour = a && !calm;
        try {
            const m = await import('./preloader/engine.js');
            if (!archRef.current) return;                                        // the page was left meanwhile
            engine.current = m;
            const ok = await m.mountJar(hostRef.current, {
                opening: !pour,
                onCount: setCount,
                onFull: () => { setFull(true); setSaid('The jar is full. Keep pouring and it will overflow.'); },
                onEmpty: () => { setFull(false); setSaid('The jar is empty.'); },
            });
            if (!ok) return;
            SFX.setMuted(!soundRef.current);
            setReady(true);
            setScene('pouring');
            if (pour) a.pourInto(m.jarRim(), { onCoin: m.takeCoin, onDone: () => setTimeout(() => setScene('jar'), 100) });
            else setTimeout(() => setScene('jar'), 700);
            if (keyboard && area.current) area.current.focus({ preventScroll: true });
        } catch (err) {
            setFailed(true);
            setScene('jar');
        }
    };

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

    const toggleSound = () => {
        const on = !sound;
        setSound(on);
        soundRef.current = on;
        SFX.setMuted(!on);
        if (on) SFX.resume();
    };

    return (
        <main className={`coinjar is-${scene}`} id="main">
            <div className="coinjar__scene" ref={hostRef} aria-hidden="true">
                <div className="pre__stage" />
            </div>

            <button
                ref={area}
                type="button"
                className="coinjar__play"
                tabIndex={scene === 'arch' ? -1 : undefined}
                aria-hidden={scene === 'arch' || undefined}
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

            {scene === 'jar' ? null : (
                <div className="arch" ref={archRef}>
                    <button type="button" className="arch__play" onClick={start} disabled={scene !== 'arch'}>Play</button>
                    <p className={`arch__hint${pulled ? ' is-off' : ''}`} aria-hidden="true">Pull any coin, then let go</p>
                </div>
            )}

            <header className="coinjar__top">
                <a className="coinjar__btn" href="/#side-quests">
                    <span aria-hidden="true">← </span>Portfolio
                </a>
                <PlayNav now="pour" />
                <button type="button" className="coinjar__btn" aria-pressed={sound} onClick={toggleSound}>
                    {sound ? 'Sound on' : 'Sound off'}
                </button>
            </header>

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
