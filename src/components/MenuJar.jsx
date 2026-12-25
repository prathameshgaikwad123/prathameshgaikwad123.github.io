import { useEffect, useRef, useState } from 'react';
import JarClock from './JarClock.jsx';
import { useReducedMotion } from '../hooks/dom.js';
import { beatBest } from '../hooks/best.js';
import useThrow from '../hooks/useThrow.js';
import { coinsSeen, sawCoins, spentHere } from '../hooks/here.js';

/* The time, and the intro's coin jar filling with the visitor's own minutes: it
   is empty when they come, and gets one coin each time the clock turns. The jar is the preloader's own
   engine (preloader/engine.js, "the clock in the menu") and runs only while the
   menu is open. The page Coin Clock is the same thing at full size. */
const OPENING = 380;        /* ms: let the panel get most of the way in first */
const CLOSING = 650;        /* ms: gone only once the panel is */

export default function MenuJar({ open }) {
    const box = useRef(null);
    const host = useRef(null);
    const count = useRef(null);
    const unit = useRef(null);
    const engine = useRef(null);
    const leaving = useRef(0);
    const [failed, setFailed] = useState(false);
    const reduced = useReducedMotion();

    /* the jar */
    useEffect(() => {
        if (!open) return undefined;
        clearTimeout(leaving.current);
        setFailed(false);
        let off = false;
        let mine = null;
        let timer = 0;
        let eye = null;

        const tell = (n, struck, total) => {
            if (struck) sawCoins(total);
            if (!count.current) return;
            count.current.textContent = n;
            unit.current.textContent = n === 1 ? 'coin' : 'coins';
            if (!struck) return;
            box.current.classList.remove('is-struck');
            void box.current.offsetWidth;
            box.current.classList.add('is-struck');
        };
        const start = () => {
            /* one engine, one scene: never while the intro's curtain is still going up */
            if (document.querySelector('#preloader.is-on')) { timer = setTimeout(start, 200); return; }
            import('../preloader/engine.js').then((m) => {
                if (off) return null;
                if (engine.current) engine.current.destroyPreloader();
                mine = m;
                engine.current = m;
                return m.mountJar(host.current, { onCount: tell, onRound: ({ score, over }) => { if (over && beatBest(score) && score > 2) m.cheer(); }, spent: spentHere, seen: coinsSeen }, true);
            }).catch(() => {
                if (off) return;
                setFailed(true);
                tell(Math.floor(spentHere() / 60000) % 60);
            });
        };
        /* on a phone held sideways the box is below the fold: the coin waits until it can be seen */
        timer = setTimeout(() => {
            if (typeof IntersectionObserver !== 'function') { start(); return; }
            eye = new IntersectionObserver((seen) => {
                if (!seen[seen.length - 1].isIntersecting) return;
                eye.disconnect();
                start();
            }, { threshold: 0.45 });
            eye.observe(box.current);
        }, OPENING);

        return () => {
            off = true;
            clearTimeout(timer);
            eye?.disconnect();
            box.current?.classList.remove('is-struck');
            const m = mine || engine.current;        /* opened and closed again before this one had begun: the last is still there */
            if (!m) return;
            m.setJarSound(false);
            clearTimeout(leaving.current);
            leaving.current = setTimeout(() => { m.destroyPreloader(); engine.current = null; }, CLOSING);
        };
    }, [open]);

    /* A touch also lets the jar be heard, until the menu closes. */
    const hand = useThrow(engine, () => { try { engine.current.setJarSound(true); } catch (e) { /* no audio here */ } });

    return (
        <div className="menu__jar" data-menu-reveal="s" ref={box}>
            <div className="menu__jar-scene" ref={host} aria-hidden="true">
                <div className="pre__stage" />
            </div>
            <p className="visually-hidden"><span ref={count} /> <span ref={unit} /> in the jar, one for every minute you have been here</p>
            <JarClock on={open} still={reduced} />
            {failed || reduced ? null : (
                <button type="button" className="menu__jar-toss" aria-label="Throw a coin from the jar" {...hand} />
            )}
        </div>
    );
}
