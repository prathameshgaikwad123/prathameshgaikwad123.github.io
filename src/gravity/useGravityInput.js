import { useCallback, useEffect, useRef, useState } from 'react';

/* Three ways to say which way is down, all ending in game.pull(x, y):

   mouse   where the pointer is from the middle of the screen; the middle is weightless
   touch   a drag from wherever the finger lands
   tilt    the phone itself, measured from however it was being held when the
           room opened: held like that, down is down. Lean it left or right to
           pull sideways; tip the top a little away and down turns over
   keys    arrows or WASD

   A finger on the glass wins over the tilt until it lifts. */

const KEYS = {
    ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
    KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0],
};
const REACH = 56;                    // how far a finger drags for full strength, px
const LEAN = 17;                     // degrees left or right for full sideways pull
const TIP = 11;                      // degrees away for weightless; twice that is fully up
const SETTLE = 6;                    // readings averaged into the resting pose

export default function useGravityInput(game) {
    const [stick, setStick] = useState(null);
    const [tilt, setTilt] = useState('off');     // off · on · none (asked, and there is nothing there)
    const from = useRef(null);
    const tilted = useRef(null);
    const pose = useRef({ n: 0, roll: 0, pitch: 0 });
    const level = useCallback(() => { pose.current = { n: 0, roll: 0, pitch: 0 }; }, []);
    const held = useRef(new Set());

    const pull = useCallback((x, y) => { if (game.current) game.current.pull(x, y); }, [game]);
    const rest = useCallback(() => { if (tilted.current) pull(...tilted.current); else pull(0, 1); }, [pull]);

    const onPointerDown = (e) => {
        if (e.pointerType === 'mouse' || e.target.closest('a,button')) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        from.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
        setStick({ x: e.clientX, y: e.clientY, dx: 0, dy: 0 });
    };
    const onPointerMove = (e) => {
        if (e.pointerType === 'mouse') {
            const r = e.currentTarget.getBoundingClientRect(), k = Math.min(r.width, r.height) * 0.36;
            const x = (e.clientX - r.left - r.width / 2) / k, y = (e.clientY - r.top - r.height / 2) / k, l = Math.hypot(x, y);
            const s = l < 0.12 ? 0 : Math.min(1, (l - 0.12) / 0.75) / l;
            pull(x * s, y * s);
            return;
        }
        const f = from.current;
        if (!f || f.id !== e.pointerId) return;
        let dx = (e.clientX - f.x) / REACH, dy = (e.clientY - f.y) / REACH;
        const l = Math.hypot(dx, dy);
        if (l > 1) { dx /= l; dy /= l; }
        setStick({ x: f.x, y: f.y, dx, dy });
        if (l > 0.15) pull(dx, dy);
    };
    const onPointerUp = (e) => {
        if (!from.current || from.current.id !== e.pointerId) return;
        from.current = null; setStick(null); rest();
    };

    useEffect(() => {
        const apply = () => {
            let x = 0, y = 0;
            for (const k of held.current) { x += KEYS[k][0]; y += KEYS[k][1]; }
            if (held.current.size) pull(x, y); else rest();
        };
        const down = (e) => { if (!KEYS[e.code] || e.metaKey || e.ctrlKey || e.altKey) return; e.preventDefault(); if (!held.current.has(e.code)) { held.current.add(e.code); apply(); } };
        const up = (e) => { if (held.current.delete(e.code)) apply(); };
        const drop = () => { if (held.current.size) { held.current.clear(); rest(); } };
        addEventListener('keydown', down); addEventListener('keyup', up); addEventListener('blur', drop);
        return () => { removeEventListener('keydown', down); removeEventListener('keyup', up); removeEventListener('blur', drop); };
    }, [pull, rest]);

    useEffect(() => {
        if (tilt !== 'on') { tilted.current = null; return undefined; }
        let heard = false;
        level();
        const onTilt = (e) => {
            if (e.beta === null || e.gamma === null) return;
            heard = true;
            const b = e.beta * Math.PI / 180, c = e.gamma * Math.PI / 180;
            const gx = Math.cos(b) * Math.sin(c), gy = Math.sin(b), gz = Math.cos(b) * Math.cos(c);        // real gravity, across and into the glass
            const a = ((screen.orientation && screen.orientation.angle) || window.orientation || 0) * Math.PI / 180;     // the screen may be turned in the hand
            const sx = gx * Math.cos(a) + gy * Math.sin(a), sy = -gx * Math.sin(a) + gy * Math.cos(a), deg = 180 / Math.PI;
            const roll = Math.asin(Math.max(-1, Math.min(1, sx))) * deg, pitch = Math.atan2(sy, gz) * deg, o = pose.current;
            if (o.n < SETTLE) { o.n += 1; o.roll += (roll - o.roll) / o.n; const d = ((pitch - o.pitch + 540) % 360) - 180; o.pitch += d / o.n; tilted.current = [0, 1]; } else {
                const away = ((pitch - o.pitch + 540) % 360) - 180;
                tilted.current = [(roll - o.roll) / LEAN, Math.max(-1.2, Math.min(1, 1 + away / TIP))];
            }
            if (!from.current && !held.current.size) pull(...tilted.current);
        };
        addEventListener('deviceorientation', onTilt);
        const t = setTimeout(() => { if (!heard) setTilt('none'); }, 1500);
        return () => { clearTimeout(t); removeEventListener('deviceorientation', onTilt); tilted.current = null; pull(0, 1); };
    }, [tilt, pull, level]);

    /* iPhones hand over the sensor only when asked from a tap, so this is called by the Start button. */
    const askTilt = useCallback(async () => {
        const D = window.DeviceOrientationEvent;
        if (!D || !matchMedia('(pointer: coarse)').matches) { setTilt('none'); return; }
        try { if (D.requestPermission && (await D.requestPermission()) !== 'granted') { setTilt('none'); return; } } catch (e) { setTilt('none'); return; }
        setTilt('on');
    }, []);

    return { stick, tilt, setTilt, askTilt, level, handlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp } };
}
