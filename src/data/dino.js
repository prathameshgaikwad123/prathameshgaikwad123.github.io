/* Dino The Diamond. The pictures and the names of the parts are the collection's
   own, read from its public page on OpenSea. */

const BASE = '/assets/images/projects/nft-projects';
export const stage = (n) => `${BASE}/stage/${n}.webp`;
/* the crystal alone, by number, and the mask that takes it off any of them */
export const head = (n) => (n === 'mask' ? `${BASE}/head-mask.webp` : `${BASE}/stage/${n}-crystal.webp`);
export const FIRST = `${BASE}/first.webp`;
export const DRAWING = `${BASE}/drawing.webp`;
export const INK = `${BASE}/ink.webp`;
export const CROWD = `${BASE}/crowd.webp`;

/* The stage, in the order they come. `ground` is the picture's own flat colour. */
export const DINOS = [
    {"n": 1014, "ground": "#72BCA5", "body": "Blue", "head": "Titanite", "eyes": "Tired"},
    {"n": 9727, "ground": "#3D3E6D", "body": "Skin", "head": "Amethyst", "eyes": "Colour1"},
    {"n": 2048, "ground": "#A09D98", "body": "Pink", "head": "Rose quartz", "eyes": "Zigzag"},
    {"n": 6669, "ground": "#C52D41", "body": "Aqua green", "head": "Emerald", "eyes": "Mickey"},
    {"n": 321, "ground": "#3D3E6D", "body": "Off white", "head": "Light rose", "eyes": "Colour1"},
    {"n": 1138, "ground": "#72BCA5", "body": "Pink", "head": "Rose quartz", "eyes": "Sleepy"},
    {"n": 2275, "ground": "#C52D41", "body": "Coffee", "head": "Titanite", "eyes": "Love"},
    {"n": 6464, "ground": "#7586E4", "body": "Aqua green", "head": "Citrine", "eyes": "Sleepy"},
    {"n": 8134, "ground": "#A09D98", "body": "Aqua green", "head": "Blue zircon", "eyes": "Tired"},
    {"n": 6711, "ground": "#3D3E6D", "body": "Aqua green", "head": "Blue zircon", "eyes": "Sleepy"},
];
