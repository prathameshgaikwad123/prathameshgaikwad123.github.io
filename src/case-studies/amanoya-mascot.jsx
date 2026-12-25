import { useEffect, useRef, useState } from 'react';
import { Zoomable } from '../components/Lightbox.jsx';
import { useEnhanced } from '../hooks/dom.js';
import { useLang, useT } from '../i18n.js';
import { Chat, Moving } from './amanoya-line.jsx';
import { HOLIDAYS } from '../data/fujiline.js';
import { LOOKS, MOODS, PARTS, SEASONS, GROUPS, CLIPS, sticker, clip } from '../data/fujisan.js';

/* ---------- The stage: one Fuji-san, and it reacts when poked ---------- */

/* Where the icing sugar falls from, in per cent of the stage's width. Fixed
   rather than random, so the prerendered page and the browser agree. */
const SUGAR = [31, 35, 38, 42, 44, 47, 50, 53, 56, 58, 62, 65, 69];

export function Opening() {
    const t = useT();
    const [at, setAt] = useState(0);
    const [pokes, setPokes] = useState(0);
    const mood = MOODS[at];

    const show = (i) => {
        setAt(i);
        setPokes((n) => n + 1);
    };

    /* The other moods are fetched once the first is on screen, so a poke
       never lands on an empty stage. */
    useEffect(() => {
        const warm = () => MOODS.forEach((m) => { new Image().src = sticker(m.file); });
        const id = window.setTimeout(warm, 600);
        return () => window.clearTimeout(id);
    }, []);

    return (
        <section className="fuji-stage" aria-label={t('Meet Fuji-san')}>
            <span className="fuji-stage__sun" aria-hidden="true" />
            <svg className="fuji-stage__mountain" viewBox="0 0 1000 420" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
                <path className="fuji-stage__slope" d="M-60 420C190 372 312 205 398 46Q408 28 430 32L462 24 500 34 540 24 572 32Q592 28 602 46C688 205 810 372 1060 420Z" />
            </svg>

            <div className="fuji-stage__centre">
                <button
                    type="button"
                    className="fuji-stage__poke"
                    onClick={() => show((at + 1) % MOODS.length)}
                    aria-label={t('Poke Fuji-san to change its mood')}
                >
                    <img
                        key={pokes}
                        className={pokes ? 'is-poked' : undefined}
                        src={sticker(mood.file)}
                        alt=""
                        width={String(mood.w)}
                        height={String(mood.h)}
                        loading="eager"
                        fetchPriority="high"
                    />
                </button>
                {pokes ? (
                    <span className="fuji-stage__sugar" key={`sugar-${pokes}`} aria-hidden="true">
                        {SUGAR.map((x, i) => (
                            <i key={x} style={{ '--x': `${x}%`, '--d': `${(i * 7) % 5 * 45}ms`, '--s': `${4 + (i * 3) % 5}px` }} />
                        ))}
                    </span>
                ) : null}
            </div>

            <p className="fuji-stage__say" aria-live="polite">{t(mood.say)}</p>

            <div className="fuji-stage__moods" role="group" aria-label={t('Fuji-san’s moods')}>
                {MOODS.map((m, i) => (
                    <button
                        type="button"
                        key={m.file}
                        aria-pressed={i === at}
                        aria-label={t(m.name)}
                        onClick={() => show(i)}
                    >
                        <img src={sticker(m.file)} alt="" width={String(m.w)} height={String(m.h)} />
                    </button>
                ))}
            </div>
        </section>
    );
}

/* ---------- Cake to mountain ---------- */

const LOOK_ORDER = ['delighted', 'shocked', 'cross', 'overjoyed', 'wink', 'asleep', 'tears', 'touched'];

/* Choose a part, from the list or on the cake, and the cake acts it out; or
   take hold of it. src/amanoya/cake.js draws it, and is fetched as the section
   comes near. Until then, and wherever it cannot run, the still picture with
   its numbers is what is here. */
function Anatomy() {
    const t = useT();
    const stage = useRef(null);
    const cake = useRef(null);
    const [ready, setReady] = useState(false);
    const [at, setAt] = useState(-1);
    const [busy, setBusy] = useState(false);
    const [look, setLook] = useState('delighted');
    const [say, setSay] = useState('Pick a part, or grab the cake.');
    const [hot, setHot] = useState(-1);
    const stop = useLang() === 'ja' ? '。' : '. ';

    useEffect(() => {
        const el = stage.current;
        if (!el || typeof IntersectionObserver !== 'function') return undefined;
        let gone = false;

        const near = new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting) return;
            near.disconnect();
            import('../amanoya/cake.js')
                .then((m) => m.mountCake(el, {
                    onSay: setSay,
                    onBusy: setBusy,
                    onLook: setLook,
                    onLost: () => { cake.current = null; setReady(false); setAt(-1); setBusy(false); },
                }))
                .then((made) => {
                    if (!made) return;
                    if (gone) { made.destroy(); return; }
                    cake.current = made;
                    setReady(true);
                })
                .catch(() => {});
        }, { rootMargin: '700px 0px' });
        near.observe(el);

        return () => {
            gone = true;
            near.disconnect();
            if (cake.current) cake.current.destroy();
            cake.current = null;
        };
    }, []);

    const play = (i) => {
        setAt(i);
        if (cake.current) cake.current.play(i);
    };
    const point = (i) => ({ onPointerEnter: () => setHot(i), onPointerLeave: () => setHot(-1) });

    return (
        <div className="fuji-parts" data-ready={ready ? '' : undefined}>
            <div
                className="fuji-cake"
                ref={stage}
                data-busy={busy ? '' : undefined}
                style={at < 0 ? undefined : { '--ground': PARTS[at].ground }}
            >
                {['left', 'right'].map((side, row) => (
                    <span
                        className={`fuji-cake__marks fuji-cake__marks--${side}`}
                        key={`${side}-${look}`}
                        style={{ '--col': LOOK_ORDER.indexOf(look), '--row': row }}
                        aria-hidden="true"
                    />
                ))}
                <canvas data-cake="cake" aria-hidden="true" />
                <img className="fuji-cake__sieve" data-cake="sieve" src="/assets/images/projects/amanoya-mascot/cake/sieve.webp" alt="" width="340" height="124" loading="lazy" decoding="async" />
                <canvas data-cake="air" aria-hidden="true" />

                <div className="fuji-cake__still">
                    <img
                        src={sticker('anatomy')}
                        alt={t('Fuji-san from the front, mouth open in delight: a cone of yellow sponge, brown at the top and dusted with white sugar.')}
                        width="566"
                        height="410"
                        loading="lazy"
                        decoding="async"
                    />
                    {PARTS.map((part, i) => (ready ? (
                        <button
                            type="button"
                            className="fuji-cake__pin"
                            style={{ left: `${part.x}%`, top: `${part.y}%`, '--i': i }}
                            key={part.name}
                            aria-label={t(part.name)}
                            data-hot={hot === i ? '' : undefined}
                            onClick={() => play(i)}
                            {...point(i)}
                        >
                            <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M6 1v10M1 6h10" /></svg>
                        </button>
                    ) : (
                        <span className="fuji-cake__pin num" style={{ left: `${part.x}%`, top: `${part.y}%` }} aria-hidden="true" key={part.name}>
                            {i + 1}
                        </span>
                    )))}
                </div>
            </div>

            <div className="fuji-parts__side">
                <ol className="fuji-parts__list" data-on={at < 0 ? undefined : ''}>
                    {PARTS.map((part, i) => (
                        <li key={part.name} style={{ '--c': part.ground }} data-at={at === i ? '' : undefined} {...point(i)}>
                            <span className="fuji-parts__no num" aria-hidden="true">{i + 1}</span>
                            <h3>
                                {ready ? (
                                    <button type="button" aria-pressed={at === i} onClick={() => play(i)}>{t(part.name)}</button>
                                ) : t(part.name)}
                            </h3>
                            <p>{t(part.text)}</p>
                        </li>
                    ))}
                </ol>
                <p className="fuji-parts__say" aria-live="polite">
                    {ready && say ? t(LOOKS[say] || say) + (LOOKS[say] ? stop : '') : '\u00A0'}
                    {ready && LOOKS[say] && !busy ? t('Press again for another.') : ''}
                </p>
            </div>
        </div>
    );
}

/* ---------- Four seasons ---------- */

function Seasons({ onZoom }) {
    const t = useT();
    /* In Japanese the heading is the occasion, so the kanji is what names the season. */
    const kanjiHidden = useLang() !== 'ja';

    return (
        <ul className="fuji-year">
            {SEASONS.map((s) => (
                <li className={`fuji-year__season fuji-year__season--${s.file}`} key={s.file}>
                    <span className="fuji-year__kanji" lang="ja" aria-hidden={kanjiHidden || undefined}>{s.kanji}</span>
                    <div className="fuji-year__art">
                        <Zoomable src={sticker(s.file)} alt={t(s.alt)} width={String(s.w)} height={String(s.h)} loading="lazy" onZoom={onZoom} />
                    </div>
                    <h3>{t(s.name)}</h3>
                    <p>{t(s.text)}</p>
                </li>
            ))}
        </ul>
    );
}

/* ---------- The sticker wall ---------- */

function Wall({ onZoom }) {
    const t = useT();
    const [group, setGroup] = useState('all');
    const enhanced = useEnhanced();
    const shown = GROUPS.filter((g) => group === 'all' || g.key === group).flatMap((g) => g.stickers);

    return (
        <div className="fuji-wall">
            {enhanced ? (
                <div className="fuji-wall__tabs" role="group" aria-label={t('Filter the stickers')}>
                    {[{ key: 'all', name: 'All' }, ...GROUPS].map((g) => (
                        <button type="button" key={g.key} aria-pressed={group === g.key} onClick={() => setGroup(g.key)}>
                            {t(g.name)}
                        </button>
                    ))}
                </div>
            ) : null}
            <ul className="fuji-wall__sheet">
                {shown.map(([file, name, w, h, alt], i) => (
                    <li key={file} style={{ '--tilt': `${[-3, 2, -1.5, 3, -2, 1.5, 2.5][i % 7]}deg` }}>
                        <div className="fuji-wall__art">
                            <Zoomable src={sticker(file)} alt={t(alt)} width={String(w)} height={String(h)} loading="lazy" onZoom={onZoom} />
                        </div>
                        <span className="fuji-wall__name">{t(name)}</span>
                    </li>
                ))}
            </ul>
        </div>
    );
}

/* ---------- The logo, in motion ---------- */

/* Plays only while it is on screen, and never by itself for a reader who has
   asked for less motion. Pressing it pauses it, or starts it. */
function Clip({ item }) {
    const t = useT();
    const ref = useRef(null);
    const held = useRef(false);
    const enhanced = useEnhanced();
    const [playing, setPlaying] = useState(false);

    useEffect(() => {
        const video = ref.current;
        if (!video || typeof IntersectionObserver !== 'function') return undefined;
        held.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        const seen = new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting) video.pause();
            else if (!held.current) video.play().catch(() => {});
        }, { threshold: 0.35 });

        seen.observe(video);
        return () => seen.disconnect();
    }, []);

    const toggle = () => {
        const video = ref.current;
        held.current = !video.paused;
        if (video.paused) video.play().catch(() => {});
        else video.pause();
    };

    return (
        <figure className="fuji-clip">
            <div className="fuji-clip__media">
                <video
                    ref={ref}
                    src={clip(item.file, 'mp4')}
                    poster={clip(item.file, 'webp')}
                    width="960"
                    height="540"
                    muted
                    loop
                    playsInline
                    preload="none"
                    controls={!enhanced}
                    aria-label={t(item.alt)}
                    onPlay={() => setPlaying(true)}
                    onPause={() => setPlaying(false)}
                />
                {enhanced ? (
                    <button type="button" onClick={toggle} aria-label={`${t(playing ? 'Pause' : 'Play')}: ${t(item.name)}`}>
                        <svg viewBox="0 0 12 12" aria-hidden="true">
                            <path d={playing ? 'M2 1h3v10H2zM7 1h3v10H7z' : 'M2 1l9 5-9 5z'} />
                        </svg>
                    </button>
                ) : null}
            </div>
            <figcaption>
                <strong>{t(item.name)}</strong> {t(item.text)}
            </figcaption>
        </figure>
    );
}

export default function blocks(project, onZoom) {
    return [
        { key: 'parts', label: 'A Cake Shaped Like the Mountain', wide: true, body: <Anatomy /> },
        { key: 'year', label: 'A Year with Fuji-san', wide: true, body: <Seasons onZoom={onZoom} /> },
        { key: 'stickers', label: 'The Stickers', wide: true, body: <Wall onZoom={onZoom} /> },
        { key: 'moving', label: 'The Stickers, Animated', wide: true, body: <Moving /> },
        { key: 'holidays', label: 'Christmas and New Year', wide: true, body: <Moving items={HOLIDAYS} ground="pine" /> },
        { key: 'chat', label: 'Chat with Fuji-san', wide: true, body: <Chat /> },
        {
            key: 'motion',
            label: 'Playing with the Logo',
            wide: true,
            body: (
                <div className="fuji-motion">
                    {CLIPS.map((item) => <Clip item={item} key={item.file} />)}
                </div>
            ),
        },
    ];
}
