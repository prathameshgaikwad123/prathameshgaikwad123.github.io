/* One jar for Pour, Gravity and Clock: the same size and on the same spot, to
   the pixel, so it is the same jar from game to game. Small, in a big black
   room, as in the preloader, and further back still on a phone held upright. */
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* The jar's picture, in its own units: how big it is, its middle, and the line it stands on. */
export const ART = { w: 700, h: 560, x: 350, foot: 428 };

export function jarScale(W, H) {
    if (W < 768 && H > W) return clamp(W / 800, 0.42, 0.8);
    return clamp(0.3 + Math.sqrt(W * H) / 1900, 0.58, 1.4);
}

/* How far down the screen it stands, px. It is brought in from the edge, so there
   is room for its reflection; on a narrow screen the words sit under it instead of
   beside it. */
export function jarFoot(W, H) {
    const S = jarScale(W, H);
    const inset = clamp((H / 2 / S) * 0.3, 74, 150) * S;
    return H - (W < 768 ? Math.max(inset, 182) : inset);
}
