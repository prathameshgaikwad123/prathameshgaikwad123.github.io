import { useEffect, useLayoutEffect, useRef } from 'react';
import { ART, jarFoot, jarScale } from '../preloader/size.js';
import jar from '../preloader/assets/jar.webp';

const useLatest = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/* The empty jar as a picture, exactly where the game will put its own: it is
   what slides in, before the game behind it has begun. */
export default function JarStill() {
    const ref = useRef(null);

    useLatest(() => {
        const fit = () => {
            const W = ref.current.parentElement.clientWidth, H = ref.current.parentElement.clientHeight, S = jarScale(W, H);
            Object.assign(ref.current.style, {
                width: `${ART.w * S}px`,
                height: `${ART.h * S}px`,
                left: `${W / 2 - ART.x * S}px`,
                top: `${jarFoot(W, H) - ART.foot * S}px`,
                backgroundImage: `url(${jar})`,
            });
        };
        fit();
        addEventListener('resize', fit);
        return () => removeEventListener('resize', fit);
    }, []);

    return <div className="jarstill" ref={ref} aria-hidden="true" />;
}
