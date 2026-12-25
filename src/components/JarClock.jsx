import { useEffect, useRef } from 'react';

const two = (n) => String(n).padStart(2, '0');

/* One digit. When it changes the old one leaves upwards and the new one comes
   in from below, in the same slot. */
function turn(slot, to, still) {
    const now = slot.lastElementChild;
    if (now.textContent === to) return;
    if (still || !now.textContent || !slot.animate) {
        slot.replaceChildren(now);
        now.textContent = to;
        return;
    }
    const next = now.cloneNode();
    next.textContent = to;
    slot.replaceChildren(now, next);
    const ease = { duration: 620, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)', fill: 'backwards' };
    now.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(-70%)', opacity: 0 }], { ...ease, fill: 'both' });
    next.animate([{ transform: 'translateY(70%)', opacity: 0 }, { transform: 'none', opacity: 1 }], ease)
        .onfinish = () => { if (now.parentNode === slot) now.remove(); };
}

const Digit = () => <span className="jarclock__digit"><i /></span>;

/* The time beside the coin jar, in the intro's own digits, on the second. */
export default function JarClock({ on, still }) {
    const clock = useRef(null);
    const seconds = useRef(null);

    useEffect(() => {
        if (!on) return undefined;
        let timer = 0;
        let first = true;
        const slots = clock.current.querySelectorAll('.jarclock__digit');
        const tick = () => {
            const d = new Date();
            const hm = two(d.getHours()) + two(d.getMinutes());
            slots.forEach((slot, n) => turn(slot, hm[n], first || still));
            seconds.current.textContent = two(d.getSeconds());
            clock.current.setAttribute('datetime', `${hm.slice(0, 2)}:${hm.slice(2)}`);
            first = false;
            timer = setTimeout(tick, 1000 - (Date.now() % 1000) + 4);
        };
        tick();
        return () => clearTimeout(timer);
    }, [on, still]);

    return (
        <time className="jarclock" ref={clock}>
            <Digit /><Digit /><span className="jarclock__colon">:</span><Digit /><Digit />
            <small ref={seconds} aria-hidden="true" />
        </time>
    );
}
