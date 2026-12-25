import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '../hooks/dom.js';
import still from '../preloader/assets/still.webp';

/* The coin jar of the intro, in a box in the menu. It is the preloader's own
   engine in its play mode (preloader/engine.js, mountJar): it runs only while
   the menu is open, and a tap or a held finger pours more coins in. */
const OPENING = 420;        /* ms: let the panel get most of the way in first */
const CLOSING = 650;        /* ms: gone only once the panel is */
const RINGING = 2600;       /* ms of sound after the last touch */

export default function MenuJar({ open }) {
    const host = useRef(null);
    const fill = useRef(null);
    const engine = useRef(null);
    const quiet = useRef(0);
    const leaving = useRef(0);
    const [failed, setFailed] = useState(false);
    const reduced = useReducedMotion();
    const run = open && !reduced;

    useEffect(() => {
        if (!run) return undefined;
        clearTimeout(leaving.current);
        let off = false;
        let mine = null;
        let timer = 0;

        const start = () => {
            /* one engine, one scene: never while the intro's curtain is still going up */
            if (document.querySelector('#preloader.is-on')) { timer = setTimeout(start, 200); return; }
            import('../preloader/engine.js').then((m) => {
                if (off) return null;
                if (engine.current) engine.current.destroyPreloader();
                mine = m;
                engine.current = m;
                fill.current.textContent = '0';
                return m.mountJar(host.current, {
                    onFill: (n) => { if (fill.current) fill.current.textContent = n; },
                }, true);
            }).catch(() => { if (!off) setFailed(true); });
        };
        timer = setTimeout(start, OPENING);

        return () => {
            off = true;
            clearTimeout(timer);
            clearTimeout(quiet.current);
            if (!mine) return;
            mine.pourAt(null);
            mine.setJarSound(false);
            clearTimeout(leaving.current);
            leaving.current = setTimeout(() => { mine.destroyPreloader(); engine.current = null; }, CLOSING);
        };
    }, [run]);

    const ring = () => {
        const m = engine.current;
        if (!m) return;
        try { m.setJarSound(true); } catch (e) { return; /* no audio here */ }
        clearTimeout(quiet.current);
        quiet.current = setTimeout(() => m.setJarSound(false), RINGING);
    };

    /* Always over the mouth of the jar, wherever the box was touched. */
    const aim = (e) => {
        const r = e.currentTarget.getBoundingClientRect();
        const { x, w } = engine.current.jarRim();
        const at = e.clientX === undefined ? x : e.clientX - r.left;
        return [Math.min(x + w * 0.24, Math.max(x - w * 0.24, at)), 0];
    };

    const down = (e) => {
        if (!engine.current || (e.pointerType === 'mouse' && e.button !== 0)) return;
        ring();
        const [x, y] = aim(e);
        engine.current.dropCoins(x, y, 4);
        engine.current.pourAt(x, y);
    };
    const stop = () => {
        if (!engine.current) return;
        engine.current.pourAt(null);
        if (quiet.current) ring();
    };
    const key = (e) => {
        if (!engine.current || (e.key !== ' ' && e.key !== 'Enter')) return;
        e.preventDefault();
        if (e.repeat) return;
        ring();
        engine.current.dropCoins(engine.current.jarRim().x, 0, 4);
    };

    return (
        <div className="menu__jar" data-menu-reveal="s">
            {reduced || failed
                ? <img className="menu__jar-still" src={still} alt="" width="867" height="1059" />
                : (
                    <>
                        <div className="menu__jar-scene" ref={host} aria-hidden="true">
                            <div className="pre__stage" />
                        </div>
                        <p className="menu__jar-fill" aria-hidden="true"><span ref={fill}>0</span><small>%</small></p>
                        <button
                            type="button"
                            className="menu__jar-pour"
                            aria-label="Drop coins into the jar. Hold to pour."
                            onPointerDown={down}
                            onPointerUp={stop}
                            onPointerCancel={stop}
                            onPointerLeave={stop}
                            onBlur={stop}
                            onKeyDown={key}
                            onContextMenu={(e) => e.preventDefault()}
                        />
                    </>
                )}
        </div>
    );
}
