import { useEffect, useRef, useState } from 'react';

/* Mounts a scene as its element comes near, and takes it down again. */
export default function useScene(ref, load, options) {
    const scene = useRef(null);
    const [ready, setReady] = useState(false);
    const [flat, setFlat] = useState(false);

    useEffect(() => {
        const el = ref.current;
        if (!el || typeof IntersectionObserver !== 'function') return undefined;
        let gone = false;

        const near = new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting) return;
            near.disconnect();
            load()
                .then((mount) => mount(el, { ...options, onLost: () => { scene.current = null; setReady(false); setFlat(true); } }))
                .then((made) => {
                    if (!made) { setFlat(true); return; }
                    if (gone) { made.destroy(); return; }
                    scene.current = made;
                    setReady(true);
                })
                .catch(() => setFlat(true));
        }, { rootMargin: '600px 0px' });
        near.observe(el);

        return () => {
            gone = true;
            near.disconnect();
            if (scene.current) scene.current.destroy();
            scene.current = null;
        };
        /* The options are setters and refs, so they never change. */
    }, []);

    return [ready, scene, flat];
}
