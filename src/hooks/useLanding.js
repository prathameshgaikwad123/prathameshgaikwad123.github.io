import { useEffect } from 'react';

/* A link to a section lands exactly on it. The browser works out where to go
   once, at the start; on a long page something above can still change height on
   the way there (fonts, a strip that swaps itself in). So until the page has
   been still for a moment the landing is checked and put right, and the first
   touch, wheel or key from the visitor ends it. */
const STILL = 500;          /* ms without a change */
const GIVE_UP = 6000;

export default function useLanding() {
    useEffect(() => {
        let stop = () => {};

        const land = () => {
            stop();
            let target = null;
            try { target = document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch (e) { /* not one of ours */ }
            if (!target || target.id === 'top') return;

            const from = performance.now();
            let y = -1;
            let height = -1;
            let since = from;
            let frame = 0;
            const events = ['wheel', 'touchstart', 'pointerdown', 'keydown'];

            stop = () => {
                cancelAnimationFrame(frame);
                events.forEach((name) => removeEventListener(name, stop, true));
                stop = () => {};
            };
            events.forEach((name) => addEventListener(name, stop, { capture: true, passive: true }));

            const look = (now) => {
                const page = document.documentElement;
                if (scrollY !== y || page.scrollHeight !== height) { y = scrollY; height = page.scrollHeight; since = now; }
                if (now - since > 140) {                                   /* the scroll has come to rest */
                    const bar = parseFloat(getComputedStyle(page).scrollPaddingTop) || 0;
                    const want = Math.min(Math.max(0, scrollY + target.getBoundingClientRect().top - bar), height - innerHeight);
                    if (Math.abs(want - scrollY) > 2) { scrollTo({ top: want }); since = now; }
                }
                if (now - since > STILL && document.readyState === 'complete' && now - from > 900 || now - from > GIVE_UP) { stop(); return; }
                frame = requestAnimationFrame(look);
            };
            frame = requestAnimationFrame(look);
        };

        if (location.hash) land();
        addEventListener('hashchange', land);
        /* the same section again: the address does not change, the click still counts */
        const again = (e) => {
            const link = e.target.closest && e.target.closest('a[href^="#"]');
            if (link && link.getAttribute('href') === location.hash) requestAnimationFrame(land);
        };
        document.addEventListener('click', again);
        return () => { stop(); removeEventListener('hashchange', land); document.removeEventListener('click', again); };
    }, []);
}
