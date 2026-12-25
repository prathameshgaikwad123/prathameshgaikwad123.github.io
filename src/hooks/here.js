/* How long this visitor has been here, in ms: from the first page of the visit,
   over every page of it, and only while the page is actually in front of them.
   It is kept in the tab and nowhere else; it is not sent anywhere. */
const SPENT = 'pg-here';
const SEEN = 'pg-coins';

const read = (key) => { try { return Number(sessionStorage.getItem(key)) || 0; } catch (e) { return 0; } };
const write = (key, value) => { try { sessionStorage.setItem(key, String(Math.round(value))); } catch (e) { /* kept for this page only */ } };

let kept = 0;
let since = null;           /* performance.now() when the page last came to the front */
let started = false;

const pause = () => {
    if (since === null) return;
    kept += performance.now() - since;
    since = null;
    write(SPENT, kept);
};
const go = () => { if (since === null && !document.hidden) since = performance.now(); };

export function startHere() {
    if (started) return;
    started = true;
    kept = read(SPENT);
    /* the page has been in front of them since it began to load */
    since = document.hidden ? null : 0;
    document.addEventListener('visibilitychange', () => (document.hidden ? pause() : go()));
    addEventListener('pagehide', pause);
    addEventListener('pageshow', go);
}

export const spentHere = () => kept + (since === null ? 0 : performance.now() - since);

/* How many of their coins they have already watched land. */
export const coinsSeen = () => read(SEEN);
export const sawCoins = (n) => write(SEEN, n);
