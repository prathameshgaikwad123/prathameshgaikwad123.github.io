import { useCallback, useEffect, useRef, useState } from 'react';
import PlayNav from './components/PlayNav.jsx';
import { ROOMS } from './gravity/rooms.js';
import useGravityInput from './gravity/useGravityInput.js';

const STORE = 'gravity-jar';
const LAST = ROOMS.length - 1;

const read = () => { try { const v = JSON.parse(localStorage.getItem(STORE)); return v && typeof v === 'object' ? { open: Math.min(LAST, Math.max(0, v.open | 0)), best: v.best || {} } : null; } catch (e) { return null; } };
const write = (v) => { try { localStorage.setItem(STORE, JSON.stringify(v)); } catch (e) { /* private mode: nothing is remembered */ } };

const clockOf = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export default function GravityJar() {
    const host = useRef(null);
    const game = useRef(null);
    const next = useRef(null);

    const [ready, setReady] = useState(false);
    const [failed, setFailed] = useState(false);
    const [stage, setStage] = useState('title');         // title · play · filled · end
    const [room, setRoom] = useState(0);
    const [count, setCount] = useState([0, ROOMS[0].coins]);
    const [time, setTime] = useState(0);
    const [saved, setSaved] = useState({ open: 0, best: {} });
    const [record, setRecord] = useState(false);
    const [sound, setSound] = useState(true);
    const [touch, setTouch] = useState(false);
    const [shared, setShared] = useState(false);

    const { stick, tilt, setTilt, askTilt, level, handlers } = useGravityInput(game);

    const now = useRef({ room: 0, saved });
    now.current = { room, saved };

    useEffect(() => {
        let off = false;
        const was = read();
        if (was) setSaved(was);
        setTouch(matchMedia('(pointer: coarse)').matches);
        import('./gravity/engine.js').then((m) => (off ? null : m.createGame(host.current, {
            count: (n, of) => setCount([n, of]),
            time: setTime,
            won: (t) => {
                const { room: r, saved: s } = now.current, old = s.best[r];
                const out = { open: Math.max(s.open, Math.min(LAST, r + 1)), best: { ...s.best, [r]: old ? Math.min(old, t) : t } };
                write(out); setSaved(out); setRecord(Boolean(old) && t < old); setTime(t);
            },
            filled: () => { if (!off) setStage(now.current.room === LAST ? 'end' : 'filled'); },
        }))).then((g) => {
            if (!g) return;
            if (off) { g.destroy(); return; }
            game.current = g; setReady(true);
        }).catch(() => { if (!off) setFailed(true); });
        const seen = () => { if (game.current) game.current.pause(document.hidden); };
        document.addEventListener('visibilitychange', seen);
        return () => { off = true; document.removeEventListener('visibilitychange', seen); if (game.current) game.current.destroy(); game.current = null; };
    }, []);

    const play = useCallback((n) => {
        if (!game.current) return;
        game.current.wake();
        level();                                         // the phone's pose now is this room's down
        setRoom(n); setTime(0); setRecord(false); setShared(false); setStage('play');
        game.current.open(n, true);
        document.activeElement && document.activeElement.blur();
    }, [level]);

    const start = () => { if (tilt === 'off') askTilt(); play(saved.open); };

    useEffect(() => { if ((stage === 'filled' || stage === 'end') && next.current) next.current.focus({ preventScroll: true }); }, [stage]);

    useEffect(() => {
        const key = (e) => { if (e.code === 'KeyR' && !e.metaKey && !e.ctrlKey && !e.altKey && stage !== 'title') play(room); };
        addEventListener('keydown', key);
        return () => removeEventListener('keydown', key);
    }, [stage, room, play]);

    const toggleSound = () => { const o = !sound; setSound(o); if (game.current) game.current.sound(o); };

    const total = ROOMS.reduce((s, r, i) => s + (saved.best[i] || 0), 0);
    const share = async () => {
        const text = `I filled all five Gravity Jars in ${clockOf(total)}.`, url = 'https://prathameshgaikwad123.github.io/play/gravity-jar.html';
        try { if (touch && navigator.share) await navigator.share({ title: 'Gravity Jar', text, url }); else { await navigator.clipboard.writeText(`${text} ${url}`); setShared(true); } } catch (e) { /* closed without sharing */ }
    };

    const here = ROOMS[room];
    const side = here.turn === 0 ? ' grav__card--up' : here.turn === 2 ? ' grav__card--down' : '';
    const how = touch ? (tilt === 'on' ? 'Hold it how you like, then tilt a little. Or drag.' : 'Drag anywhere to choose which way is down.') : 'Move the mouse, or use the arrow keys.';

    return (
        <main className="coinjar grav" id="main" {...handlers} onContextMenu={(e) => e.preventDefault()}>
            <div className="grav__scene" ref={host} aria-hidden="true" />

            {stick && stage === 'play' ? (
                <span className="grav__stick" style={{ left: stick.x, top: stick.y }} aria-hidden="true">
                    <i style={{ transform: `translate(${stick.dx * 2.75}rem, ${stick.dy * 2.75}rem)` }} />
                </span>
            ) : null}

            {stage === 'title' ? (
                <section className="grav__card grav__card--up" key="title">
                    <h1 className="grav__title grav__serif">Gravity Jar</h1>
                    <p className="grav__line">
                        {failed ? 'The game could not load. Please refresh the page.' : 'You can’t touch the coins. You can only choose which way is down.'}
                    </p>
                    <div className="grav__acts">
                        <button type="button" ref={next} className="coinjar__btn grav__go" disabled={!ready} onClick={start}>
                            {saved.open > 0 ? `Continue from room ${saved.open + 1}` : 'Start'}
                        </button>
                    </div>
                </section>
            ) : null}

            {stage === 'filled' ? (
                <section className={`grav__card${side}`} key={`filled-${room}`}>
                    <h2 className="grav__title grav__serif">Filled.</h2>
                    <dl className="grav__stats">
                        <div><dt>Time</dt><dd>{clockOf(time)}</dd></div>
                        <div><dt>{record ? 'New best' : 'Best'}</dt><dd>{clockOf(saved.best[room] || time)}</dd></div>
                    </dl>
                    <div className="grav__acts">
                        <button type="button" ref={next} className="coinjar__btn grav__go" onClick={() => play(room + 1)}>Next room</button>
                        <button type="button" className="coinjar__btn" onClick={() => play(room)}>Again</button>
                    </div>
                </section>
            ) : null}

            {stage === 'end' ? (
                <section className={`grav__card${side}`} key="end">
                    <h2 className="grav__title grav__title--long grav__serif">You made gravity work for you.</h2>
                    <dl className="grav__stats">
                        <div><dt>This room</dt><dd>{clockOf(time)}</dd></div>
                        <div><dt>All five, at your best</dt><dd>{clockOf(total)}</dd></div>
                    </dl>
                    <div className="grav__acts">
                        <button type="button" ref={next} className="coinjar__btn grav__go" onClick={() => play(0)}>Play from the start</button>
                        <button type="button" className="coinjar__btn" onClick={share}>{shared ? 'Copied' : 'Share your time'}</button>
                    </div>
                </section>
            ) : null}

            <header className="coinjar__top">
                <a className="coinjar__btn" href="/#side-quests" aria-label="Back to the portfolio"><span aria-hidden="true">← </span>Portfolio</a>
                <PlayNav now="gravity" />
                <button type="button" className="coinjar__btn" aria-pressed={sound} onClick={toggleSound}>{sound ? 'Sound on' : 'Sound off'}</button>
            </header>

            {stage !== 'title' ? (
                <footer className="coinjar__foot grav__foot">
                    <div>
                        <p className="grav__room grav__serif">{here.name}</p>
                        <p className="grav__hint">{room === 0 && count[0] === 0 ? how : here.hint}</p>
                    </div>
                    <div className="grav__mid">
                        <ol className="grav__rooms" aria-label="Rooms">
                            {ROOMS.map((r, i) => (
                                <li key={r.name}>
                                    <button type="button" disabled={i > saved.open} aria-current={i === room ? 'true' : undefined} aria-label={`Room ${i + 1}, ${r.name}${i > saved.open ? ', locked' : ''}`} onClick={() => play(i)}>{i + 1}</button>
                                </li>
                            ))}
                        </ol>
                        {touch && tilt !== 'none' ? (
                            <button type="button" className="coinjar__btn" aria-pressed={tilt === 'on'} onClick={() => (tilt === 'on' ? setTilt('off') : askTilt())}>{tilt === 'on' ? 'Tilt on' : 'Tilt off'}</button>
                        ) : null}
                    </div>
                    <p className="grav__score">
                        <b>{count[0]}<span>/{count[1]}</span></b>
                        <time>{clockOf(time)}</time>
                    </p>
                </footer>
            ) : null}

            <p className="visually-hidden" aria-live="polite">
                {stage === 'play' ? `Room ${room + 1}, ${here.name}. ${here.hint} ${how}` : stage === 'filled' ? `Filled in ${clockOf(time)}.` : ''}
            </p>
        </main>
    );
}
