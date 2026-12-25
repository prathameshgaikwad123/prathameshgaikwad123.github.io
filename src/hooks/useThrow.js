import { useRef } from 'react';

/* A finger, or the mouse, on the coin jar (preloader/engine.js, "a coin in the
   visitor's hands"): a tap throws the top coin, a flick upwards throws it higher,
   and while it is in the air it can be knocked up again, or caught and carried.
   While it is held the button says so, and the swipe between games lets it be. */
const HOLD = 240;           /* ms: longer than this on the coin is holding it, not knocking it */

export default function useThrow(engine, onUse) {
    const t = useRef(null);

    const spot = (e) => {
        const r = e.currentTarget.getBoundingClientRect();
        return [e.clientX - r.left, e.clientY - r.top];
    };
    const speed = () => {
        const { trail } = t.current, a = trail[0], b = trail[trail.length - 1];
        return b && b[0] > a[0] ? [((b[1] - a[1]) / (b[0] - a[0])) * 1000, ((b[2] - a[2]) / (b[0] - a[0])) * 1000] : [0, 0];
    };

    return {
        onPointerDown(e) {
            const m = engine.current;
            if (!m || !m.touchCoin || (e.pointerType === 'mouse' && e.button !== 0) || !e.isPrimary) return;
            const [x, y] = spot(e), held = m.touchCoin(x, y);
            t.current = { x, y, at: e.timeStamp, held, trail: [[e.timeStamp, x, y]] };
            if (!held) return;
            e.currentTarget.dataset.held = '';
            e.currentTarget.setPointerCapture(e.pointerId);
        },
        onPointerMove(e) {
            if (!t.current) return;
            const [x, y] = spot(e), { trail } = t.current;
            trail.push([e.timeStamp, x, y]);
            while (trail.length > 2 && e.timeStamp - trail[0][0] > 80) trail.shift();
            if (t.current.held) engine.current.moveCoin(x, y);
        },
        onPointerUp(e) {
            const m = engine.current, s = t.current;
            if (!m || !s) return;
            const [x, y] = spot(e), still = e.timeStamp - s.trail[s.trail.length - 1][0] > 90, [vx, vy] = still ? [0, 0] : speed();
            onUse();
            if (s.held) m.freeCoin(vx, vy, e.timeStamp - s.at < HOLD);
            else {
                const up = s.y - y, away = Math.hypot(x - s.x, y - s.y);
                if (away < 12) m.throwCoin();
                else if (up > 24 && up > Math.abs(x - s.x)) m.throwCoin(Math.min(1, 0.4 + Math.abs(vy) / 3200), (x - s.x) * 1.5);
            }
            delete e.currentTarget.dataset.held;
            t.current = null;
        },
        onPointerCancel(e) {
            if (t.current && t.current.held && engine.current) engine.current.freeCoin(0, 0, false);
            delete e.currentTarget.dataset.held;
            t.current = null;
        },
        onClick(e) { if (!e.detail && engine.current) { onUse(); engine.current.keyCoin(); } },         /* from the keyboard */
        onContextMenu(e) { e.preventDefault(); },
    };
}
