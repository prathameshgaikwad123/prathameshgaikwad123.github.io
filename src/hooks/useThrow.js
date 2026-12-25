import { useRef } from 'react';

/* A finger, or the mouse, on the coin jar (preloader/engine.js, "coins in the
   visitor's hands"). A coin in the air is knocked up the instant it is touched, not
   when the finger lifts. In the menu a finger that stays down is a
   hand, and catches what comes to it. A tap on the jar throws the next coin out of it, and a flick upwards throws
   it higher. */
const TAP = 350;            /* ms: held longer than this without a coin, it was a hand and not a tap */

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

    return {
        onPointerDown(e) {
            const m = engine.current;
            if (!m || !m.touchCoin || (e.pointerType === 'mouse' && e.button !== 0)) return;
            const [x, y] = spot(e), hit = m.touchCoin(x, y, e.pointerId);
            if (hit) onUse();
            touches.current.set(e.pointerId, { x, y, at: e.timeStamp, hit, trail: [[e.timeStamp, x, y]] });
            e.currentTarget.setPointerCapture(e.pointerId);
        },
        onPointerMove(e) {
            const s = touches.current.get(e.pointerId);
            if (!s) return;
            const [x, y] = spot(e);
            s.trail.push([e.timeStamp, x, y]);
            while (s.trail.length > 2 && e.timeStamp - s.trail[0][0] > 80) s.trail.shift();
            engine.current.moveCoin(x, y, e.pointerId);
        },
        onPointerUp(e) {
            const m = engine.current, s = touches.current.get(e.pointerId);
            touches.current.delete(e.pointerId);
            if (!m || !s) return;
            const [x, y] = spot(e), still = e.timeStamp - s.trail[s.trail.length - 1][0] > 90, [vx, vy] = still ? [0, 0] : speed(s);
            onUse();
            if (m.freeCoin(vx, vy, e.pointerId) || s.hit) return;
            const up = s.y - y, away = Math.hypot(x - s.x, y - s.y);
            if (away < 12) { if (e.timeStamp - s.at < TAP) m.askCoin(s.x, s.y); } else if (up > 24 && up > Math.abs(x - s.x)) m.askCoin(s.x, s.y, Math.min(1, 0.4 + Math.abs(vy) / 3200), (x - s.x) * 1.5);
        },
        onPointerCancel(e) {
            touches.current.delete(e.pointerId);
            if (engine.current) engine.current.freeCoin(0, 0, e.pointerId);
        },
        onClick(e) { if (!e.detail && engine.current) { onUse(); engine.current.keyCoin(); } },         /* from the keyboard */
        onContextMenu(e) { e.preventDefault(); },
    };
}
