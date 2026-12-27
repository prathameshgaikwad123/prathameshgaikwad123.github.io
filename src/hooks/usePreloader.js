import { useEffect, useRef, useState } from 'react';

/* Someone on a slow connection came for the work, not for the show: if it has
   not begun this long after they set out, ms, the page opens without it. */
const PATIENCE = 6000;

/* Plays the jar preloader if index.html decided it should (html.is-pre).
   `open` flips when the curtain starts to lift — the hero begins then, under
   the lifting curtain. If anything goes wrong the page opens at once: a
   preloader must never be the reason a site does not load.

   index.html listens for whoever wants to skip it, from the first paint on, and
   says so with a `pre:skip` event. Once the show is on, it is ended properly. */
export default function usePreloader() {
    const ref = useRef(null);
    const [open, setOpen] = useState(false);

    useEffect(() => {
        const root = document.documentElement;
        const host = ref.current;
        if (!host || !root.classList.contains('is-pre')) { setOpen(true); return undefined; }

        let off = false;
        let on = false;
        let mod = null;
        const end = () => {
            off = true;
            if (mod) { try { mod.destroyPreloader(); } catch (e) { /* ok */ } }
        };
        const bail = () => {
            if (off) return;
            end();
            root.classList.remove('is-pre');
            host.classList.remove('is-on');
            setOpen(true);
        };

        const late = setTimeout(() => { if (!on) bail(); }, Math.max(0, PATIENCE - performance.now()));
        const skip = (e) => {
            e.preventDefault();
            if (on) mod.skipPreloader(); else bail();
        };
        addEventListener('pre:skip', skip);

        host.classList.add('is-on');
        import('../preloader/engine.js').then((m) => {
            if (off) return null;
            mod = m;
            return m.mountPreloader(host, {
                onOpen: () => { root.classList.remove('is-pre'); setOpen(true); },
                onDone: () => { host.classList.remove('is-on'); m.destroyPreloader(); },
            });
        }).then((ok) => { if (ok === false) bail(); else if (ok) on = true; }).catch(bail);

        return () => {
            clearTimeout(late);
            removeEventListener('pre:skip', skip);
            end();
        };
    }, []);

    return { ref, open };
}
