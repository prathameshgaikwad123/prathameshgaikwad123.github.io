import { useRef } from 'react';

/* A finger, or the mouse, on the coin jar (preloader/engine.js, "a coin in the
   visitor's hands"): a tap throws the top coin and the next tap another, a flick
   upwards throws higher, and a coin in the air can be knocked up again, or caught
   and carried.
   While it is held the button says so, and the swipe between games lets it be. */
const HOLD = 240;           /* ms: longer than this on the coin is holding it, not knocking it */

export default function useThrow(engine, onUse) {
    const touches = useRef(new Map());       /* every finger on its own: with two coins up there is work for two */

    const spot = (e) => {
        const r = e.currentTarget.getBoundingClientRect();
        return [e.clientX - r.left, e.clientY - r.top];
    };
    const speed = ({ trail }) => {
        const a = trail[0], b = trail[trail.length - 1];
        return b && b[0] > a[0] ? [((b[1] - a[1]) / (b[0] - a[0])) * 1000, ((b[2] - a[2]) / (b[0] - a[0])) * 1000] : [0, 0];
    };

    const lift = (e) => {
        touches.current.delete(e.pointerId);
        if (![...touches.current.values()].some((s) => s.held)) delete e.currentTarget.dataset.held;
    };

    return {
        onPointerDown(e) {
            const m = engine.current;
            if (!m || !m.touchCoin || (e.pointerType === 'mouse' && e.button !== 0)) return;
            const [x, y] = spot(e), held = m.touchCoin(x, y, e.pointerId);
            touches.current.set(e.pointerId, { x, y, at: e.timeStamp, held, trail: [[e.timeStamp, x, y]] });
            if (!held) return;
            e.currentTarget.dataset.held = '';
            e.currentTarget.setPointerCapture(e.pointerId);
        },
        onPointerMove(e) {
            const s = touches.current.get(e.pointerId);
            if (!s) return;
            const [x, y] = spot(e);
            s.trail.push([e.timeStamp, x, y]);
            while (s.trail.length > 2 && e.timeStamp - s.trail[0][0] > 80) s.trail.shift();
            if (s.held) engine.current.moveCoin(x, y, e.pointerId);
        },
        onPointerUp(e) {
            const m = engine.current, s = touches.current.get(e.pointerId);
            if (!m || !s) return;
            const [x, y] = spot(e), still = e.timeStamp - s.trail[s.trail.length - 1][0] > 90, [vx, vy] = still ? [0, 0] : speed(s);
            onUse();
            if (s.held) m.freeCoin(vx, vy, e.timeStamp - s.at < HOLD, e.pointerId);
            else {
                const up = s.y - y, away = Math.hypot(x - s.x, y - s.y);
                if (away < 12) m.throwCoin();
                else if (up > 24 && up > Math.abs(x - s.x)) m.throwCoin(Math.min(1, 0.4 + Math.abs(vy) / 3200), (x - s.x) * 1.5);
            }
            lift(e);
        },
        onPointerCancel(e) {
            const s = touches.current.get(e.pointerId);
            if (s && s.held && engine.current) engine.current.freeCoin(0, 0, false, e.pointerId);
            lift(e);
        },
        onClick(e) { if (!e.detail && engine.current) { onUse(); engine.current.keyCoin(); } },         /* from the keyboard */
        onContextMenu(e) { e.preventDefault(); },
    };
}
