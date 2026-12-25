

/* Where the glass starts to bend, as a fraction of half the stage. It starts in
   the empty gap between two cards: whichever gap is nearest BEND, within reach
   of it (see bendFor in layout.js). BEND_LOOSE is for a row with no such gap. */
export const BEND = 0.7348;
export const BEND_MIN = 0.45;
export const BEND_MAX = 0.86;
export const BEND_LOOSE = 0.5;
export const QUAD = 0.0535;
export const STRENGTH = 0.5032;

export const PIVOT_NEAR = 0.584;
export const PIVOT_RIM = 0.6513;

export const DISPERSION = 0.02;
export const DISPERSION_X = 0.0048;

export const LOD_MAX = 2.6;

export const SURGE = 0;

export const SURGE_SPEED = 4;

export const VIGNETTE = 0;

export const CARD_EDGE = 1;

export const CARD_W = 0.225; /* of stage width — 324px of 1440 */
export const CARD_H = 0.46; /* ceiling, as a fraction of stage height */
export const GAP = 0.09; /* of card height */
export const STRIP_Y = 0.505; /* of stage height — the row's centre line */

export const ASPECT_WIDE = 4 / 3;
export const ASPECT_TALL = 4 / 5;

export const DECAY = 0.084;

export const REST_SPEED = 0.03;

export const FADE_OUT = 0.06;
export const FADE_IN = 0.17;

export const LUT_SIZE = 1024;
export const LUT_ROWS = 42;

export const MAX_DPR = 2;

export const MAX_PIXELS = 4.6e6;
