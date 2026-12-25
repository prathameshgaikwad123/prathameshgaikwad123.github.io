import { useEffect, useRef, useState } from 'react';
import JarStill from './components/JarStill.jsx';
import JarClock from './components/JarClock.jsx';
import { useReducedMotion } from './hooks/dom.js';
import { beatBest, readBest } from './hooks/best.js';
import useThrow from './hooks/useThrow.js';
import { coinsSeen, sawCoins, spentHere } from './hooks/here.js';

/* The menu's jar and clock at full size: one coin lands each time the clock
   turns to a new minute. The coins are the same ones: a visitor finds as many
   here as in the menu. And it is a
   game: the coins can be thrown and kept in the air, one more with every minute,
   through levels that change the room, and the best round is remembered (hooks/useThrow.js, and the engine's "coins in
   the visitor's hands"). */
export default function CoinClock({ live, paused, sound }) {
    const main = useRef(null);
    const host = useRef(null);
    const engine = useRef(null);
    const heard = useRef(sound);

    const [ready, setReady] = useState(false);
    const [settled, setSettled] = useState(false);      /* the real jar has faded in over its picture */
    const [failed, setFailed] = useState(false);
    const [count, setCount] = useState(null);
    const [round, setRound] = useState(null);       /* { score, up, over } */
    const [best, setBest] = useState(0);
    const [fresh, setFresh] = useState(false);      /* the round that just ended beat it */
    const [learned, setLearned] = useState(0);      /* 1: has thrown, 2: has had two up at once */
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
                return m.mountJar(host.current, { onCount: tell, onRound: (r) => told.current(r), spent: spentHere, seen: coinsSeen }, 'page');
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

    useEffect(() => { setBest(readBest()); }, []);
    useEffect(() => {
        if (!ready) return undefined;
        const t = setTimeout(() => setSettled(true), 1000);
        return () => clearTimeout(t);
    }, [ready]);
    const onRound = (r) => {
        setRound(r);
        setLearned((n) => Math.max(n, r.up > 1 ? 2 : 1));
        if (!r.over) { setFresh(false); return; }
        if (beatBest(r.score)) {
            setBest(r.score);
            setFresh(true);
            if (r.score > 2 && engine.current) engine.current.cheer();
        }
    };
    const told = useRef(onRound);
    told.current = onRound;
    /* the round that is over stays to be read, then makes way */
    useEffect(() => {
        if (!round || !round.over) return undefined;
        const t = setTimeout(() => { setRound(null); setFresh(false); }, 4200);
        return () => clearTimeout(t);
    }, [round]);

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

    let line = '';
    if (round && round.over) line = `${fresh ? 'New best' : `Best ${best}`}${round.level > 1 ? ` · Level ${round.level}` : ''}`;
    else if (round && round.level === 1 && round.up === 1 && learned < 2 && count > 1 && round.score > 1) line = 'Tap below it to throw another';
    else if (round) line = `Level ${round.level}${round.name ? ` · ${round.name}` : ''}`;

    const hand = useThrow(engine, () => {
        if (heard.current) { try { engine.current.setJarSound(true); } catch (e) { /* no audio here */ } }
    });

    return (
        <main className="coinjar coinclock" id="main" ref={main} data-swipe={round && !round.over ? 'edge' : 'free'}>
            {settled ? null : <JarStill />}
            {/* behind the coins: they fly in front of it */}
            <div className={`coinclock__score${round && (round.score || round.over === false) ? ' is-on' : ''}${fresh ? ' is-best' : ''}`} aria-hidden="true">
                <b key={round ? round.score : 0}>{round && round.score ? round.score : ''}</b>
                <span key={round && !round.over ? `l${round.level}` : 'end'} className={round && !round.over && round.name ? 'is-new' : ''}>{line}</span>
                <i style={{ transform: `scaleX(${round && !round.over ? Math.min(1, Math.max(0, round.way)) : 0})` }} />
            </div>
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
                <p className={`coinjar__hint${ready && count && !learned ? ' is-on' : ''}`} aria-hidden={Boolean(learned) || !count || undefined}>
                    {best ? `Your best is ${best}. Throw a coin.` : 'Throw a coin. Keep it in the air.'}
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

            <p className="visually-hidden" aria-live="polite">{round && round.over && round.score ? `${round.score} ${round.score === 1 ? 'point' : 'points'}. ${fresh ? 'New best.' : `Best ${best}.`}` : ''}</p>
            {count === null ? null : (
                <p className="visually-hidden">{`${count} ${count === 1 ? 'coin' : 'coins'} in the jar`}</p>
            )}
        </main>
    );
}
