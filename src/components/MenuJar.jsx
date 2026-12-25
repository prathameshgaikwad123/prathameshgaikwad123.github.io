import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '../hooks/dom.js';
import { coinsSeen, sawCoins, spentHere } from '../hooks/here.js';

/* The time, and the intro's coin jar filling with the visitor's own minutes: it
   is empty when they come, and gets one coin for every minute they are here. The jar is the preloader's own
   engine (preloader/engine.js, "the clock in the menu") and runs only while the
   menu is open; the digits are kept here, so they are right without it. */
const OPENING = 380;        /* ms: let the panel get most of the way in first */
const CLOSING = 650;        /* ms: gone only once the panel is */

const two = (n) => String(n).padStart(2, '0');

/* One digit. When it changes the old one leaves upwards and the new one comes
   in from below, in the same slot. */
function turn(slot, to, still) {
    const now = slot.lastElementChild;
    if (now.textContent === to) return;
    if (still || !now.textContent || !slot.animate) {
        slot.replaceChildren(now);
        now.textContent = to;
        return;
    }
    const next = now.cloneNode();
    next.textContent = to;
    slot.replaceChildren(now, next);
    const ease = { duration: 620, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)', fill: 'backwards' };
    now.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(-70%)', opacity: 0 }], { ...ease, fill: 'both' });
    next.animate([{ transform: 'translateY(70%)', opacity: 0 }, { transform: 'none', opacity: 1 }], ease)
        .onfinish = () => { if (now.parentNode === slot) now.remove(); };
}

const Digit = () => <span className="menu__jar-digit"><i /></span>;

export default function MenuJar({ open }) {
    const box = useRef(null);
    const host = useRef(null);
    const clock = useRef(null);
    const seconds = useRef(null);
    const count = useRef(null);
    const unit = useRef(null);
    const engine = useRef(null);
    const leaving = useRef(0);
    const [failed, setFailed] = useState(false);
    const reduced = useReducedMotion();

    /* the time, on the second */
    useEffect(() => {
        if (!open) return undefined;
        let timer = 0;
        let first = true;
        const slots = clock.current.querySelectorAll('.menu__jar-digit');
        const tick = () => {
            const d = new Date();
            const hm = two(d.getHours()) + two(d.getMinutes());
            slots.forEach((slot, n) => turn(slot, hm[n], first || reduced));
            seconds.current.textContent = two(d.getSeconds());
            clock.current.setAttribute('datetime', `${hm.slice(0, 2)}:${hm.slice(2)}`);
            first = false;
            timer = setTimeout(tick, 1000 - (Date.now() % 1000) + 4);
        };
        tick();
        return () => clearTimeout(timer);
    }, [open, reduced]);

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
                return m.mountJar(host.current, { onCount: tell, spent: spentHere, seen: coinsSeen }, true);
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

    /* A touch also lets the jar be heard, until the menu closes. A finger only
       counts for that once it lifts, so this waits for the click. */
    const toss = () => {
        const m = engine.current;
        if (!m) return;
        try { m.setJarSound(true); } catch (e) { /* no audio here */ }
        m.tossCoin();
    };

    return (
        <div className="menu__jar" data-menu-reveal="s" ref={box}>
            <div className="menu__jar-scene" ref={host} aria-hidden="true">
                <div className="pre__stage" />
            </div>
            <p className="visually-hidden"><span ref={count} /> <span ref={unit} /> in the jar, one for every minute you have been here</p>
            <time className="menu__jar-clock" ref={clock}>
                <Digit /><Digit /><span className="menu__jar-colon">:</span><Digit /><Digit />
                <small ref={seconds} aria-hidden="true" />
            </time>
            {failed || reduced ? null : (
                <button type="button" className="menu__jar-toss" aria-label="Toss a coin in the jar" onClick={toss} />
            )}
        </div>
    );
}
