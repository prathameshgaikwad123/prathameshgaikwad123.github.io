import { useEffect, useRef } from 'react';

/* A finger drawn sideways moves from one coin game to the next (src/Play.jsx).

   The games are played with a finger too, so a swipe has to be told apart from
   play. A screen says how in data-swipe:

   free    anywhere, once the finger is clearly going sideways
   quick   only if it sets off at once: a finger that rests is pouring coins
   edge    only from the bar above or the words under the jar: everywhere else
           the finger is steering

   The game is given the touch until it proves to be a swipe, and is then told
   that the touch is over. A finger that has hold of something ([data-held], or
   a coin of the arch) is never swiping. */
const SLOP = 12;            /* px before a touch is anything */
const RESTS = 260;          /* ms */
const FLICK = 0.35;         /* px per ms that carries it over by itself */
const FAR = 0.24;           /* of the screen, that carries it over without a flick */

export default function useSwipe(root, act) {
    const does = useRef(act);
    does.current = act;

    useEffect(() => {
        const el = root.current;
        let t = null;           /* the touch being watched */
        let eat = false;        /* the click that would follow a swipe */

        const down = (e) => {
            eat = false;
            if (e.pointerType === 'mouse' || !e.isPrimary || !does.current.ready()) { t = null; return; }
            const screen = el.querySelector('.play__panel:not([inert]) [data-swipe]');
            const how = screen ? screen.dataset.swipe : 'free';
            const [top, foot] = does.current.edges();
            const outside = e.clientY < top || e.clientY > foot;
            t = { id: e.pointerId, x: e.clientX, y: e.clientY, at: e.timeStamp, how: outside ? 'free' : how, on: false, trail: [] };
            if (t.how === 'edge') t = null;
        };

        const move = (e) => {
            if (!t || e.pointerId !== t.id) return;
            const dx = e.clientX - t.x, dy = e.clientY - t.y;
            if (!t.on) {
                if (Math.hypot(dx, dy) < SLOP) return;
                const late = t.how === 'quick' && e.timeStamp - t.at > RESTS;
                if (late || Math.abs(dx) < Math.abs(dy) * 1.3 || el.querySelector('.is-held, [data-held]')) { t = null; return; }
                t.on = true;
                t.x += Math.sign(dx) * SLOP;            /* it starts from where it was noticed: no jump */
                e.target.dispatchEvent(new PointerEvent('pointercancel', { bubbles: true, pointerId: e.pointerId, pointerType: e.pointerType }));
                does.current.begin();
            }
            e.stopPropagation();
            t.trail.push([e.timeStamp, e.clientX]);
            while (t.trail.length > 2 && e.timeStamp - t.trail[0][0] > 90) t.trail.shift();
            does.current.drag(e.clientX - t.x);
        };

        const up = (e) => {
            if (!t || e.pointerId !== t.id || !e.isTrusted) return;
            const { on, x, trail } = t;
            t = null;
            if (!on) return;
            e.stopPropagation();
            eat = true;
            setTimeout(() => { eat = false; }, 350);
            const dx = (trail.length ? trail[trail.length - 1][1] : x) - x;
            const [a, b] = [trail[0], trail[trail.length - 1]];
            const still = !b || e.timeStamp - b[0] > 90;            /* held before it was let go: no flick */
            const speed = still || b[0] === a[0] ? 0 : (b[1] - a[1]) / (b[0] - a[0]);
            const over = e.type === 'pointerup' && (Math.abs(speed) > FLICK ? Math.sign(speed) === Math.sign(dx) : Math.abs(dx) > innerWidth * FAR);
            does.current.end(dx, over ? -Math.sign(dx) : 0, Math.abs(speed));
        };

        const click = (e) => { if (eat) { eat = false; e.preventDefault(); e.stopPropagation(); } };

        el.addEventListener('pointerdown', down, true);
        el.addEventListener('pointermove', move, true);
        el.addEventListener('pointerup', up, true);
        el.addEventListener('pointercancel', up, true);
        el.addEventListener('click', click, true);
        return () => {
            el.removeEventListener('pointerdown', down, true);
            el.removeEventListener('pointermove', move, true);
            el.removeEventListener('pointerup', up, true);
            el.removeEventListener('pointercancel', up, true);
            el.removeEventListener('click', click, true);
        };
    }, [root]);
}
