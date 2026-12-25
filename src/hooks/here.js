/* How many times the clock has turned to a new minute while this visitor was
   here: from the first page of the visit, over every page of it, and only while
   the page is actually in front of them. Each turn is a coin in the menu's jar.
   It is kept in the tab and nowhere else; it is not sent anywhere. */
const TURNS = 'pg-turns';
const LEFT = 'pg-left';
const SEEN = 'pg-coins';
const MINUTE = 60000;

const read = (key) => { try { return Number(sessionStorage.getItem(key)) || 0; } catch (e) { return 0; } };
const write = (key, value) => { try { sessionStorage.setItem(key, String(Math.round(value))); } catch (e) { /* kept for this page only */ } };

/* minutes turned between two moments (every time zone is whole minutes from UTC) */
const between = (a, b) => Math.max(0, Math.floor(b / MINUTE) - Math.floor(a / MINUTE));

let kept = 0;
let since = null;           /* when the page last came to the front */
let started = false;

/* Another page of the visit may have counted on while this one lay in the
   browser's back/forward cache. */
const catchUp = () => { kept = Math.max(kept, read(TURNS)); };

const pause = () => {
    if (since === null) return;
    const now = Date.now();
    catchUp();
    kept += between(since, now);
    since = null;
    write(TURNS, kept);
    write(LEFT, now);
};
const go = () => { if (since === null && !document.hidden) since = Date.now(); };

export function startHere() {
    if (started) return;
    started = true;
    kept = read(TURNS);
    /* On from where the page before this one stopped counting, so a turn during
       the change of pages is counted once; or from when this one arrived. */
    const [nav] = performance.getEntriesByType('navigation');
    const arrived = performance.timeOrigin + ((nav && nav.responseStart) || 0);
    const left = read(LEFT);
    since = document.hidden ? null : (left && arrived - left < 15000 ? left : arrived);
    document.addEventListener('visibilitychange', () => (document.hidden ? pause() : go()));
    addEventListener('pagehide', pause);
    /* the page being left can write its count a moment after this one is shown */
    addEventListener('pageshow', (e) => { if (e.persisted) { catchUp(); setTimeout(catchUp, 400); } go(); });
}

/* The turns so far as whole minutes, plus how far the clock is into this one:
   the next coin is due when it reaches the next whole minute. */
export const spentHere = () => {
    const now = Date.now();
    return (kept + (since === null ? 0 : between(since, now))) * MINUTE + (now % MINUTE);
};

/* How many of their coins they have already watched land. */
export const coinsSeen = () => read(SEEN);
export const sawCoins = (n) => write(SEEN, n);
