import { useEffect, useRef, useState } from 'react';
import { useEnhanced } from '../hooks/dom.js';

const DIR = '/assets/images/projects/wordpress-japan/';
const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Three doors ---------- */

/* `long`: the picture's height over its width. It is the site on a phone, from the top down. */
const DOORS = [
    { key: 'horita', dye: '#77702B', name: 'HORITA DM Clinic', what: 'A diabetes clinic in Minokamo, Gifu', site: 'h-cl.jp', href: 'https://h-cl.jp/', w: 600, h: 9728 },
    { key: 'kuwa', dye: '#14276F', name: 'KUWAHARA Lab', what: 'Garment inspection and repair, Ichinomiya, Aichi', site: 'blog.kuwatechno.jp', href: 'https://blog.kuwatechno.jp/', w: 600, h: 6800 },
    { key: 'foto', dye: '#BF430F', name: 'FotoLib Kyoto', what: 'Photo albums for visitors to Kyoto', site: 'fotolib-kyoto.com', href: 'https://fotolib-kyoto.com/', w: 600, h: 10000 },
];

/* The hour in Japan, so the street has its light. */
function useJapan() {
    const [now, setNow] = useState(null);

    useEffect(() => {
        const read = () => {
            const t = new Date(Date.now() + 9 * 3600000);
            setNow({ h: t.getUTCHours(), m: t.getUTCMinutes() });
        };
        read();
        const id = setInterval(read, 10000);
        return () => clearInterval(id);
    }, []);

    return now;
}

/* A door with its noren. src/japan/noren.js hangs the cloth, and is fetched as the
   street comes near; until then, and where it cannot run, a plain one is here. */
function Door({ door, night }) {
    const canvas = useRef(null);
    const cloth = useRef(null);
    const pause = useRef(0);
    const enhanced = useEnhanced();
    const [hung, setHung] = useState(false);
    const [open, setOpen] = useState(false);
    const dark = useRef(night);
    dark.current = night;

    useEffect(() => {
        const el = canvas.current;
        if (!el || typeof IntersectionObserver !== 'function' || still()) return undefined;
        let gone = false;
        const near = new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting) return;
            near.disconnect();
            import('../japan/noren.js')
                .then((m) => m.mountNoren(el, { mark: `${DIR}mark-${door.key}.webp`, dye: door.dye, night: dark.current }))
                .then((made) => {
                    if (!made) return;
                    if (gone) { made.destroy(); return; }
                    cloth.current = made;
                    setHung(true);
                    made.blow(1.5);
                })
                .catch(() => {});
        }, { rootMargin: '300px 0px' });
        near.observe(el);
        return () => {
            gone = true;
            near.disconnect();
            if (cloth.current) cloth.current.destroy();
            cloth.current = null;
        };
    }, [door]);

    useEffect(() => { if (cloth.current) cloth.current.night(night); }, [night, hung]);

    const touch = (e) => {
        if (!cloth.current) return;
        const r = canvas.current.getBoundingClientRect();
        cloth.current.touch((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, e.timeStamp);
        clearTimeout(pause.current);
        pause.current = setTimeout(() => { if (cloth.current) cloth.current.still(); }, 60);
    };
    const away = () => { clearTimeout(pause.current); if (cloth.current) cloth.current.away(); };
    const toggle = () => { away(); if (cloth.current) cloth.current.open(!open); setOpen(!open); };

    return (
        <li className={`noren-door${hung ? ' is-hung' : ''}${open ? ' is-open' : ''}`} style={{ '--dye': door.dye }}>
            <div className="noren-door__way">
                <div className="noren-door__room">
                    <img src={`${DIR}door-${door.key}.webp`} alt={`The ${door.name} website on a phone.`} width={String(door.w)} height={String(door.h)} loading="lazy" decoding="async" />
                </div>
                <span className="noren-door__rod" aria-hidden="true" />
                <span className="noren-door__plain" aria-hidden="true" style={{ '--mark': `url(${DIR}mark-${door.key}.webp)` }}><i /><i /><i /><i /></span>
                <canvas ref={canvas} aria-hidden="true" />
                {enhanced ? (
                    <button
                        type="button"
                        aria-expanded={open}
                        aria-label={`${open ? 'Close' : 'Open'} the curtain of ${door.name}`}
                        onClick={toggle}
                        onPointerMove={touch}
                        onPointerDown={touch}
                        onPointerLeave={away}
                        onPointerCancel={away}
                        onPointerUp={(e) => { if (e.pointerType !== 'mouse') away(); }}
                    />
                ) : null}
            </div>
            <h2>{door.name}</h2>
            <p>{door.what}</p>
            <a href={door.href} target="_blank" rel="noopener noreferrer">{door.site}</a>
        </li>
    );
}

const two = (n) => String(n).padStart(2, '0');

export function Opening() {
    const now = useJapan();
    const night = Boolean(now) && (now.h < 6 || now.h >= 18);

    return (
        <section className={`noren-street${night ? ' is-night' : ''}`} aria-label="Three websites for businesses in Japan">
            <div className="noren-street__say">
                <p className="noren-street__line">Three doors in Japan, all open.</p>
                <p>A shop in Japan hangs out its noren when it is open. Push the cloth, or tap to go in.</p>
            </div>
            <ul className="noren-street__doors">
                {DOORS.map((door) => <Door door={door} night={night} key={door.key} />)}
            </ul>
            <p className="noren-street__time">{now ? `It is ${two(now.h)}:${two(now.m)} in Japan now.` : '\u00A0'}</p>
        </section>
    );
}

/* ---------- The design, and the site under it ---------- */

const PAIRS = [
    { n: 1, h: 950, name: 'The top of the home page' },
    { n: 2, h: 830, name: 'What the clinic is good at' },
    { n: 3, h: 1290, name: 'The two departments' },
    { n: 4, h: 1020, name: 'About diabetes' },
];

/* The design is a sliding door over the site: as the page is scrolled it goes aside.
   How far is --slid, from 0 to 1. Without scripts it stands half open. */
function Pairs() {
    const list = useRef(null);

    useEffect(() => {
        const items = [...list.current.children];
        let raf = 0;
        const read = () => {
            raf = 0;
            const H = window.innerHeight;
            items.forEach((el) => {
                const r = el.getBoundingClientRect(), mid = r.top + Math.min(r.height, H) / 2;
                const t = Math.min(1, Math.max(0, (H * 0.68 - mid) / (H * 0.36)));
                el.style.setProperty('--slid', (t * t * (3 - 2 * t)).toFixed(4));
            });
        };
        const ask = () => { if (!raf) raf = requestAnimationFrame(read); };
        read();
        window.addEventListener('scroll', ask, { passive: true });
        window.addEventListener('resize', ask);
        return () => { cancelAnimationFrame(raf); window.removeEventListener('scroll', ask); window.removeEventListener('resize', ask); };
    }, []);

    return (
        <>
            <p className="japan-words">
                The clinic came with a Figma design, for desktop and for phone. Scroll, and the
                design slides aside. Under it is the live site.
            </p>
            <ul className="japan-pairs" ref={list}>
                {PAIRS.map((p) => (
                    <li key={p.n} style={{ aspectRatio: `1440 / ${p.h}` }}>
                        <img src={`${DIR}built-${p.n}.webp`} alt={`${p.name}, on the live site.`} width="1440" height={String(p.h)} loading="lazy" decoding="async" />
                        <div className="japan-pairs__door">
                            <img src={`${DIR}drawn-${p.n}.webp`} alt={`${p.name}, in the Figma design.`} width="1440" height={String(p.h)} loading="lazy" decoding="async" />
                            <span>Figma design</span>
                        </div>
                        <span>Live site</span>
                    </li>
                ))}
            </ul>
        </>
    );
}

export default function blocks() {
    return [
        { key: 'built', label: 'Drawn, and Built', wide: true, body: <Pairs /> },
        {
            key: 'how',
            label: 'How It Went',
            wide: true,
            body: (
                <ul className="japan-how">
                    <li><strong>Found</strong>The clients came through my own outreach on LinkedIn.</li>
                    <li><strong>Built</strong>In WordPress, from India, beside a full-time job.</li>
                    <li><strong>Handed over</strong>I agreed the scope and the dates with each client, tested the site and handed it over.</li>
                </ul>
            ),
        },
    ];
}
