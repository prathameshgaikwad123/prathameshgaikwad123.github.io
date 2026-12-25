import { useEffect, useRef, useState } from 'react';
import { useEnhanced } from '../hooks/dom.js';
import { useT } from '../i18n.js';

const DIR = '/assets/images/projects/wordpress-japan/';
const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Three doors ---------- */

/* Each site twice, from the top down: on a phone (750 px wide) and on a desktop (1440). */
const DOORS = [
    { key: 'horita', dye: '#77702B', name: 'HORITA DM Clinic', what: 'A diabetes clinic in Minokamo, Gifu', site: 'h-cl.jp', href: 'https://h-cl.jp/', phone: 12160, desk: 7390 },
    { key: 'kuwa', dye: '#14276F', name: 'KUWAHARA Lab', what: 'Garment inspection and repair, Ichinomiya, Aichi', site: 'blog.kuwatechno.jp', href: 'https://blog.kuwatechno.jp/', phone: 8500, desk: 3240 },
    { key: 'foto', dye: '#BF430F', name: 'FotoLib Kyoto', what: 'Photo albums for visitors to Kyoto', site: 'fotolib-kyoto.com', href: 'https://fotolib-kyoto.com/', phone: 12500, desk: 7600 },
];

/* one row of doors, or one under another; the same width as in the stylesheet */
const inRow = () => window.matchMedia('(min-width: 52rem)').matches;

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
   street comes near; until then, and where it cannot run, a plain one is here.
   Opened, the door grows to the width there is: on a phone the whole screen, with the
   site as a phone has it, and in a row all three doors' width, with the site as a
   desktop has it. Then somebody reads it from the top down. */
const GROW = 900;           /* ms, as in the stylesheet */

function Door({ door, night, open, onToggle }) {
    const t = useT();
    const name = t(door.name);
    const slot = useRef(null);
    const way = useRef(null);
    const canvas = useRef(null);
    const cloth = useRef(null);
    const pause = useRef(0);
    const enhanced = useEnhanced();
    const [hung, setHung] = useState(false);
    const [wide, setWide] = useState(false);        /* the canvas is, from the first moment of opening to the last of closing */
    const dark = useRef(night);
    dark.current = night;

    useEffect(() => {
        const el = canvas.current;
        if (!el || typeof IntersectionObserver !== 'function' || still()) return undefined;
        let gone = false;
        const place = () => {
            const c = el.getBoundingClientRect(), r = way.current.getBoundingClientRect();
            return { x: r.left - c.left, w: r.width, cloth: slot.current.offsetWidth };
        };
        const near = new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting) return;
            near.disconnect();
            import('../japan/noren.js')
                .then((m) => m.mountNoren(el, { mark: `${DIR}mark-${door.key}.webp`, dye: door.dye, night: dark.current, place }))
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

    /* open, and close again */
    const first = useRef(true);
    useEffect(() => {
        if (first.current) { first.current = false; return undefined; }
        if (cloth.current) cloth.current.open(open);
        const pics = [...way.current.querySelectorAll('img')], quiet = still();
        if (!open) {
            pics.forEach((pic) => {
                const from = getComputedStyle(pic).transform;
                pic.getAnimations().forEach((a) => a.cancel());
                if (!quiet && from !== 'none') pic.animate([{ transform: from }, { transform: 'none' }], { duration: 700, easing: 'cubic-bezier(.4,0,.2,1)' });
            });
            const id = setTimeout(() => setWide(false), GROW + 60);
            return () => clearTimeout(id);
        }
        if (quiet) return undefined;
        const read = setTimeout(() => {
            const pic = pics.find((x) => x.offsetHeight && getComputedStyle(x).opacity !== '0');
            if (!pic) return;
            const far = pic.offsetHeight - pic.parentElement.clientHeight;
            if (far > 0) pic.animate([{ transform: 'none' }, { transform: `translateY(${-far}px)` }], { duration: far * (inRow() ? 9 : 11), delay: 2400, direction: 'alternate', iterations: Infinity, easing: 'linear' });
        }, GROW);
        return () => clearTimeout(read);
    }, [open]);

    const touch = (e) => {
        if (!cloth.current || open) return;
        const r = canvas.current.getBoundingClientRect();
        cloth.current.touch(e.clientX - r.left, e.clientY - r.top, e.timeStamp);
        clearTimeout(pause.current);
        pause.current = setTimeout(() => { if (cloth.current) cloth.current.still(); }, 60);
    };
    const away = () => { clearTimeout(pause.current); if (cloth.current) cloth.current.away(); };

    const toggle = () => {
        away();
        if (!open) {
            const s = slot.current.getBoundingClientRect(), row = slot.current.closest('ul').getBoundingClientRect(), H = window.innerHeight;
            const full = document.documentElement.clientWidth, w = inRow() ? row.width : full, x = s.left - (inRow() ? row.left : 0), h = Math.round(inRow() ? Math.min(H * 0.8, w * 0.64) : Math.min(H * 0.82, w * 1.95));
            onToggle({ '--x': `${x}px`, '--w': `${w}px`, '--h': `${h}px` });
            setWide(true);
            /* all of it on the screen */
            const top = s.top + window.scrollY - Math.max(72, (H - h) / 2);
            window.scrollTo({ top, behavior: still() ? 'auto' : 'smooth' });
        } else onToggle(null);
    };

    return (
        <li className={`noren-door${hung ? ' is-hung' : ''}${open ? ' is-open' : ''}${wide ? ' is-wide' : ''}`} style={{ '--dye': door.dye }}>
            <div className="noren-door__slot" ref={slot}>
                <div className="noren-door__way" ref={way}>
                    <div className="noren-door__room">
                        <img className="noren-door__phone" src={`${DIR}door-${door.key}.webp`} alt={t('The {name} website on a phone.', { name })} width="750" height={String(door.phone)} loading="lazy" decoding="async" />
                        <img className="noren-door__desk" src={`${DIR}door-${door.key}-pc.webp`} alt={t('The {name} website on a desktop.', { name })} width="1440" height={String(door.desk)} loading="lazy" decoding="async" />
                    </div>
                    <span className="noren-door__rod" aria-hidden="true" />
                    <span className="noren-door__plain" aria-hidden="true" style={{ '--mark': `url(${DIR}mark-${door.key}.webp)` }}><i /><i /><i /><i /></span>
                    {enhanced ? (
                        <button
                            type="button"
                            aria-expanded={open}
                            aria-label={t(open ? 'Close the curtain of {name}' : 'Open the curtain of {name}', { name })}
                            onClick={toggle}
                            onPointerMove={touch}
                            onPointerDown={touch}
                            onPointerLeave={away}
                            onPointerCancel={away}
                            onPointerUp={(e) => { if (e.pointerType !== 'mouse') away(); }}
                        >
                            <span>{t('Close')}</span>
                        </button>
                    ) : null}
                </div>
                <canvas ref={canvas} aria-hidden="true" />
            </div>
            <h2>{name}</h2>
            <p>{t(door.what)}</p>
            <a href={door.href} target="_blank" rel="noopener noreferrer">{door.site}</a>
        </li>
    );
}

const two = (n) => String(n).padStart(2, '0');

export function Opening() {
    const t = useT();
    const now = useJapan();
    const night = Boolean(now) && (now.h < 6 || now.h >= 18);
    const [open, setOpen] = useState(null);
    const [size, setSize] = useState({});

    /* turned, or made wider: what was measured is no longer so */
    useEffect(() => {
        let w = window.innerWidth;
        const close = () => { if (window.innerWidth !== w) { w = window.innerWidth; setOpen(null); } };
        window.addEventListener('resize', close);
        return () => window.removeEventListener('resize', close);
    }, []);

    return (
        <section className={`noren-street${night ? ' is-night' : ''}`} aria-label={t('Three websites for businesses in Japan')}>
            <div className="noren-street__say">
                <p className="noren-street__line">{t('Three doors in Japan, all open.')}</p>
                <p>{t('A shop in Japan hangs out its noren when it is open. Push the cloth, or tap to go in.')}</p>
            </div>
            <ul className={`noren-street__doors${open ? ' has-open' : ''}`} style={size}>
                {DOORS.map((door) => (
                    <Door
                        door={door}
                        night={night}
                        key={door.key}
                        open={open === door.key}
                        onToggle={(vars) => { if (vars) setSize(vars); setOpen(vars ? door.key : null); }}
                    />
                ))}
            </ul>
            <p className="noren-street__time">{now ? t('It is {time} in Japan now.', { time: `${two(now.h)}:${two(now.m)}` }) : '\u00A0'}</p>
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
    const t = useT();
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
                {t('The clinic came with a Figma design, for desktop and for phone. Scroll, and the design slides aside. Under it is the live site.')}
            </p>
            <ul className="japan-pairs" ref={list}>
                {PAIRS.map((p) => (
                    <li key={p.n} style={{ aspectRatio: `1440 / ${p.h}` }}>
                        <img src={`${DIR}built-${p.n}.webp`} alt={t('{name}, on the live site.', { name: t(p.name) })} width="1440" height={String(p.h)} loading="lazy" decoding="async" />
                        <div className="japan-pairs__door">
                            <img src={`${DIR}drawn-${p.n}.webp`} alt={t('{name}, in the Figma design.', { name: t(p.name) })} width="1440" height={String(p.h)} loading="lazy" decoding="async" />
                            <span>{t('Figma design')}</span>
                        </div>
                        <span>{t('Live site')}</span>
                    </li>
                ))}
            </ul>
        </>
    );
}

const STEPS = [
    ['Found', 'The clients came through my own outreach on LinkedIn.'],
    ['Built', 'In WordPress, from India, beside a full-time job.'],
    ['Handed over', 'I agreed the scope and the dates with each client, tested the site and handed it over.'],
];

function How() {
    const t = useT();

    return (
        <ul className="japan-how">
            {STEPS.map(([step, how]) => <li key={step}><strong>{t(step)}</strong>{t(how)}</li>)}
        </ul>
    );
}

export default function blocks() {
    return [
        { key: 'built', label: 'Drawn, and Built', wide: true, body: <Pairs /> },
        {
            key: 'how',
            label: 'How It Went',
            wide: true,
            body: <How />,
        },
    ];
}
