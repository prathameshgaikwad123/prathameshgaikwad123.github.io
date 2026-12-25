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
   game of one minute: every knock doubles what a coin is worth, and it counts once
   it is in the jar. The best round is remembered (hooks/useThrow.js, and the
   engine's "coins in the visitor's hands"). */
export default function CoinClock({ live, paused, sound }) {
    const main = useRef(null);
    const host = useRef(null);
    const bar = useRef(null);
    const engine = useRef(null);
    const heard = useRef(sound);

    const [ready, setReady] = useState(false);
    const [settled, setSettled] = useState(false);      /* the real jar has faded in over its picture */
    const [failed, setFailed] = useState(false);
    const [count, setCount] = useState(null);
    const [round, setRound] = useState(null);       /* { score, over, left, name, knocks, banked } */
    const [best, setBest] = useState(0);
    const [fresh, setFresh] = useState(false);      /* the round that just ended beat it */
    const [learned, setLearned] = useState(false);  /* has thrown */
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
                return m.mountJar(host.current, { onCount: tell, onRound: (r) => told.current(r), top: () => bar.current.getBoundingClientRect().bottom - host.current.getBoundingClientRect().top, spent: spentHere, seen: coinsSeen }, 'page');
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
        if (r.over && !r.knocks && !r.score) { setRound(null); return; }      /* thrown and never touched */
        setRound(r);
        setLearned(true);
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
        const t = setTimeout(() => { setRound(null); setFresh(false); }, 6000);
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

    const on = Boolean(round && !round.over);
    let line = '';
    if (round && round.over) line = `${fresh ? 'New best' : `Best ${best}`}. Tap the jar to play again.`;
    else if (on && !best && !round.knocks) line = 'Tap it as it falls';
    else if (on && !best && !round.banked) line = 'Every hit doubles it. Let it fall in the jar to keep it.';
    else if (on && !best && round.banked < 3) line = 'Tap its left side to send it right';

    const hand = useThrow(engine, () => {
        if (heard.current) { try { engine.current.setJarSound(true); } catch (e) { /* no audio here */ } }
    });

    return (
        <main className="coinjar coinclock" id="main" ref={main} data-swipe={on ? 'edge' : 'free'}>
            {settled ? null : <JarStill />}
            {/* behind the coins: they fly in front of it */}
            <div className={`coinclock__score${round && (round.score || round.over || on) ? ' is-on' : ''}${on ? ' is-live' : ''}${fresh ? ' is-best' : ''}`} aria-hidden="true">
                <p className={`coinclock__level${on && round.name ? ' is-new' : ''}`} key={on ? round.name || 'best' : 'end'}>
                    {on ? round.name || (best ? `Best ${best}` : '') : ''}
                </p>
                <b key={round ? round.score : 0}>{round && (round.score || on) ? round.score : round ? 0 : ''}</b>
                <p className={`coinclock__left${on && round.left <= 10 ? ' is-last' : ''}`}>{on ? <>{round.left}<small>s</small></> : ''}</p>
                <i className="coinclock__way" ref={bar} style={{ transform: `scaleX(${on ? round.left / 60 : 0})` }} />
                <span>{line}</span>
            </div>
            <div className="coinjar__scene" ref={host} aria-hidden="true">
                <div className="pre__stage" />
            </div>

            {reduced || failed ? null : (
                <button
                    type="button"
                    className="coinjar__play coinclock__toss"
                    aria-label="Throw a coin from the jar. Press again as it falls to double what it is worth, and let it fall in the jar to keep it."
                    {...hand}
                />
            )}

            {reduced || failed ? null : (
                <p className={`coinjar__hint${ready && count !== null && !round && !learned ? ' is-on' : ''}`} aria-hidden={learned || count === null || undefined}>
{count === 0 ? 'Your first coin falls when the minute turns.' : best ? `Your best is ${best}. Tap the jar.` : 'Tap the jar to throw a coin.'}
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
