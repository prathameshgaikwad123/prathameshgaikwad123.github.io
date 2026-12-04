import { useEffect, useRef, useState } from 'react';
import { heroTiles, heroSlots } from '../data/heroTiles.js';
import { motionOK } from '../hooks/dom.js';

/* One slot: shows `tile`, and when `tile` changes the new picture fades in
   over the old one, which is dropped once the fade is done. */
function Slot({ slot, tile, index, centre, on }) {
    const [prev, setPrev] = useState(null);
    const last = useRef(tile);

    useEffect(() => {
        if (last.current !== tile) {
            setPrev(last.current);
            last.current = tile;
            const id = window.setTimeout(() => setPrev(null), 1100);
            return () => window.clearTimeout(id);
        }
        return undefined;
    }, [tile]);

    const d = Math.hypot(slot.c - 4.5, (slot.r - 3) * 1.6);
    const style = {
        '--c': slot.c,
        '--r': slot.r,
        '--mc': slot.m ? slot.m[0] : undefined,
        '--mr': slot.m ? slot.m[1] : undefined,
        '--d': `${Math.round((d - centre) * 70 + 80)}ms`,
    };

    const Tag = tile.href ? 'a' : 'span';
    const link = tile.href ? { href: tile.href, tabIndex: -1 } : {};

    return (
        <Tag
            className={`mosaic__tile${slot.m ? '' : ' mosaic__tile--wide'}${on ? ' is-on' : ''}`}
            style={style}
            aria-hidden="true"
            data-i={index}
            {...link}
        >
            {prev ? <img className="mosaic__img mosaic__img--prev" src={prev.src} alt="" width="480" height="300" /> : null}
            <img
                className={`mosaic__img${prev ? ' mosaic__img--in' : ''}`}
                src={tile.src}
                alt=""
                width="480"
                height="300"
                loading="lazy"
                decoding="async"
                draggable="false"
            />
            <span className="mosaic__name">{tile.title}</span>
        </Tag>
    );
}

export default function HeroMosaic({ on }) {
    /* slot -> index into heroTiles. Deterministic first so it hydrates. */
    const [shown, setShown] = useState(() => heroSlots.map((_, i) => i));
    const shownRef = useRef(shown);
    shownRef.current = shown;

    useEffect(() => {
        if (!on || !motionOK()) return undefined;
        const phone = window.matchMedia('(max-width: 47.99rem)');
        let id = 0;

        const tick = () => {
            const slots = heroSlots
                .map((s, i) => ({ s, i }))
                .filter(({ s }) => (phone.matches ? s.m : true))
                .map(({ i }) => i);
            const slot = slots[Math.floor(Math.random() * slots.length)];
            const cur = shownRef.current;
            const used = new Set(cur);
            const free = heroTiles.map((_, i) => i).filter((i) => !used.has(i));
            if (free.length) {
                const next = free[Math.floor(Math.random() * free.length)];
                setShown(cur.map((v, i) => (i === slot ? next : v)));
            }
            id = window.setTimeout(tick, 1800 + Math.random() * 1800);
        };

        id = window.setTimeout(tick, 3200);
        return () => window.clearTimeout(id);
    }, [on]);

    return (
        <div className={`mosaic${on ? ' is-on' : ''}`} aria-hidden="true">
            {heroSlots.map((slot, i) => (
                <Slot key={i} slot={slot} tile={heroTiles[shown[i]]} index={i} centre={0} on={on} />
            ))}
        </div>
    );
}
