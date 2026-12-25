/* One size for the jar on Pour, Gravity and Clock, so it is the same jar from
   page to page: small, in a big black room, as in the preloader, and further
   back still on a phone held upright. */
export function jarScale(W, H) {
    if (W < 768 && H > W) return Math.min(0.8, Math.max(0.42, W / 800));
    return Math.min(1.4, Math.max(0.58, 0.3 + Math.sqrt(W * H) / 1900));
}
