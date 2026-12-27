import { useEffect, useRef, useState } from 'react';
import { useEnhanced } from '../hooks/dom.js';
import { useLang, useT } from '../i18n.js';
import { MOVING, REPLIES, BAKERY, HOLIDAYS, EMOJI, moving, movingAvif, still, emoji } from '../data/fujiline.js';

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* What is under a sticker: in English what its lettering means, in Japanese
   the lettering itself. */
function useStickerName() {
    const t = useT();
    const ja = useLang() === 'ja';
    return (item) => (ja && item.ja ? item.ja : t(item.name));
}

/* An animated picture cannot be paused, so the still of it is shown instead. */
function Sticker({ item, on, ...rest }) {
    const t = useT();
    return (
        <picture className="fuji-sticker">
            {on ? <source type="image/avif" srcSet={movingAvif(item.file)} /> : null}
            <img src={on ? moving(item.file) : still(item.file)} alt={t(item.alt)} width="440" height="371" decoding="async" {...rest} />
        </picture>
    );
}

/* ---------- Eight at a time, moving ---------- */

export function Moving({ items = MOVING, ground }) {
    const t = useT();
    const nameOf = useStickerName();
    const ref = useRef(null);
    const enhanced = useEnhanced();
    const [seen, setSeen] = useState(false);
    const [paused, setPaused] = useState(false);

    /* The animations are only fetched once the reader is nearly at them. */
    useEffect(() => {
        if (reduced()) setPaused(true);
        const near = new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting) return;
            setSeen(true);
            near.disconnect();
        }, { rootMargin: '300px' });
        near.observe(ref.current);
        return () => near.disconnect();
    }, []);

    return (
        <div className={ground ? `fuji-moving fuji-moving--${ground}` : 'fuji-moving'} ref={ref}>
            <ul className="fuji-moving__sheet">
                {items.map((item) => (
                    <li key={item.file}>
                        <Sticker item={item} on={seen && !paused} loading="lazy" />
                        <span>{nameOf(item)}</span>
                    </li>
                ))}
            </ul>
            {enhanced ? (
                <button type="button" className="fuji-moving__hold" onClick={() => setPaused(!paused)}>
                    {t(paused ? 'Play the stickers' : 'Pause the stickers')}
                </button>
            ) : null}
        </div>
    );
}

/* ---------- The chat ---------- */

const TRAYS = [
    { key: 'moving', name: 'Moods', items: MOVING },
    { key: 'replies', name: 'Everyday', items: REPLIES },
    { key: 'bakery', name: 'Bakery', items: BAKERY },
    { key: 'holidays', name: 'Holidays', items: HOLIDAYS },
    { key: 'emoji', name: 'Emoji', items: EMOJI },
];

const HELLO = [
    { id: 'a', from: 'fuji', text: 'Hello! Fuji-san here.' },
    { id: 'b', from: 'fuji', text: 'Send me a sticker. I always write back.' },
];

export function Chat() {
    const t = useT();
    const ja = useLang() === 'ja';
    const nameOf = useStickerName();
    const [log, setLog] = useState(HELLO);
    const [tray, setTray] = useState('replies');
    const [typing, setTyping] = useState(false);
    const [calm, setCalm] = useState(false);
    const count = useRef(0);
    const timer = useRef(0);
    const pane = useRef(null);

    useEffect(() => {
        setCalm(reduced());
        /* In December and January the holiday pack is the one left open. */
        if ([11, 0].includes(new Date().getMonth())) setTray('holidays');
        return () => window.clearTimeout(timer.current);
    }, []);

    /* Only the chat scrolls, never the page under it. */
    useEffect(() => {
        const el = pane.current;
        if (el && count.current) el.scrollTo({ top: el.scrollHeight, behavior: reduced() ? 'auto' : 'smooth' });
    }, [log, typing]);

    const add = (message) => {
        count.current += 1;
        const id = count.current;
        setLog((was) => [...was, { id, ...message }].slice(-12));
    };

    const send = (message, answer) => {
        add({ from: 'you', ...message });
        setTyping(true);
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => {
            setTyping(false);
            add({ from: 'fuji', ...answer });
        }, 1100);
    };

    const items = TRAYS.find((pack) => pack.key === tray).items;

    return (
        <div className="fuji-chat">
            <div className="fuji-chat__phone">
                <p className="fuji-chat__head">
                    <img src={emoji('happy')} alt="" width="180" height="180" loading="lazy" />
                    {t('Fuji-san')}
                </p>
                <div className="fuji-chat__log" ref={pane} role="log" aria-label={t('Chat with Fuji-san')} tabIndex={0}>
                    {log.map((m) => (
                        <div className={`fuji-chat__line fuji-chat__line--${m.from}`} key={m.id}>
                            {m.sticker ? <Sticker item={m.sticker} on={!calm} /> : null}
                            {m.emoji ? <img className="fuji-chat__emoji" src={emoji(m.emoji)} alt={t('Fuji-san, {name}', { name: t(m.emoji) })} width="180" height="180" /> : null}
                            {m.text ? <p>{t(m.text)}</p> : null}
                        </div>
                    ))}
                    {typing ? (
                        <div className="fuji-chat__line fuji-chat__line--fuji">
                            <p className="fuji-chat__typing" aria-label={t('Fuji-san is typing')}><i /><i /><i /></p>
                        </div>
                    ) : null}
                </div>
            </div>

            <div className="fuji-chat__tray">
                <div className="fuji-chat__tabs" role="group" aria-label={t('Sticker packs')}>
                    {TRAYS.map((pack) => (
                        <button type="button" key={pack.key} aria-pressed={pack.key === tray} onClick={() => setTray(pack.key)}>
                            {t(pack.name)}
                        </button>
                    ))}
                </div>
                <ul className={tray === 'emoji' ? 'fuji-chat__keys fuji-chat__keys--emoji' : 'fuji-chat__keys'}>
                    {items.map((item) => (typeof item === 'string' ? (
                        <li key={item}>
                            <button type="button" aria-label={t('Send {name}', { name: t(item) })} onClick={() => send({ emoji: item }, { emoji: item })}>
                                <img src={emoji(item)} alt="" width="180" height="180" loading="lazy" />
                            </button>
                        </li>
                    ) : (
                        <li key={item.file}>
                            <button
                                type="button"
                                aria-label={t('Send {name}', { name: item.ja && !ja ? `${item.ja}, ${item.name}` : nameOf(item) })}
                                onClick={() => send({ sticker: item }, { text: item.reply })}
                            >
                                <img src={still(item.file)} alt="" width="440" height="371" loading="lazy" />
                                <span>{nameOf(item)}</span>
                            </button>
                        </li>
                    )))}
                </ul>
            </div>
        </div>
    );
}
