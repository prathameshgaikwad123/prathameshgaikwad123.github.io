/* The best round of keeping coins in the air, on Coin Clock or in the menu. Kept
   in this browser and nowhere else. */
const KEY = 'coin-clock-best';
let here = 0;               /* a browser that keeps nothing still knows it until the page goes */

export const readBest = () => { try { return Math.max(here, Number(localStorage.getItem(KEY)) || 0); } catch (e) { return here; } };

/* True if the score beats it. */
export function beatBest(score) {
    if (score <= readBest()) return false;
    here = score;
    try { localStorage.setItem(KEY, String(score)); } catch (e) { /* private mode */ }
    return true;
}
