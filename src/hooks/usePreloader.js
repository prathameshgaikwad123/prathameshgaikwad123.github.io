import { useEffect, useRef, useState } from 'react';

/* Plays the jar preloader if index.html decided it should (html.is-pre).
   `open` flips when the curtain starts to lift — the hero begins then, under
   the lifting curtain. If anything goes wrong the page opens at once: a
   preloader must never be the reason a site does not load. */
export default function usePreloader() {
    const ref = useRef(null);
    const [open, setOpen] = useState(false);

    useEffect(() => {
        const root = document.documentElement;
        const host = ref.current;
        if (!host || !root.classList.contains('is-pre')) { setOpen(true); return undefined; }

        let off = false;
        let mod = null;
        const release = () => {
            root.classList.remove('is-pre');
            host.classList.remove('is-on');
        };
        const bail = () => { if (off) return; release(); setOpen(true); };

        host.classList.add('is-on');
        import('../preloader/engine.js').then((m) => {
            if (off) return null;
            mod = m;
            return m.mountPreloader(host, {
                onOpen: () => { root.classList.remove('is-pre'); setOpen(true); },
                onDone: () => { host.classList.remove('is-on'); m.destroyPreloader(); },
            });
        }).then((ok) => { if (ok === false) bail(); }).catch(bail);

        return () => {
            off = true;
            if (mod) { try { mod.destroyPreloader(); } catch (e) { /* ok */ } }
        };
    }, []);

    return { ref, open };
}
