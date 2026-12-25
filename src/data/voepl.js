/* What is on the VOEPL page. */

const DIR = '/assets/images/projects/voepl/';

/* The posts in the window: twelve of the ones published on Instagram, newest
   first. Post n is feed/<n, two digits>-<width>.webp. */
export const POSTS = [
    'Merry Christmas',
    'National Energy Conservation Day',
    'Children’s Day',
    'Unity Day',
    'Dussehra',
    'Gandhi and Shastri Jayanti',
    'One component, different cooling applications',
    'Ganesh Chaturthi',
    'Teacher’s Day',
    'Raksha Bandhan',
    'International Labour Day',
    'Women’s Day',
];

/* The V is made of all 126 that were published (checked on 25 December 2026):
   sixteen to a row on one sheet, in feed order. The twelve that land in the
   window are on a second, sharper sheet, four to a row. KEPT is where they stand
   on the first. */
export const CARDS = 126;
export const KEPT = [0, 2, 7, 11, 12, 17, 18, 22, 24, 26, 49, 61];
export const SHEETS = [`${DIR}mark-all.webp`, `${DIR}mark-few.webp`];

export const post = (i, w) => `${DIR}feed/${String(i + 1).padStart(2, '0')}-${w}.webp`;

/* The catalogues. Page n is books/<file>-<n, two digits>-<width>.webp. */
export const BOOKS = [
    { file: 'company', name: 'Company', pages: 4, ratio: 1400 / 1812 },
    { file: 'ac', name: 'Air conditioners', pages: 2, ratio: 1400 / 1812 },
    { file: 'cold', name: 'Commercial refrigeration', pages: 6, ratio: 1400 / 1812 },
    { file: 'led', name: 'LED lighting', pages: 10, ratio: 1400 / 1981 },
];

export const page = (book, n, w) => `${DIR}books/${book.file}-${String(n).padStart(2, '0')}-${w}.webp`;

export const BANNER = {
    src: `${DIR}banner-1600.webp`,
    srcSet: [900, 1600, 2560].map((w) => `${DIR}banner-${w}.webp ${w}w`).join(', '),
    zoom: `${DIR}banner-2560.webp`,
    alt: 'A VOEPL banner: a water dispenser, washing machine, visi cooler, indoor and outdoor AC units, compressor, LED lights and deep freezer on glowing blue plinths.',
};

/* What the banner shows: name, middle and reach of its light, in hundredths. */
export const LIGHTS = [
    ['Water dispensers', 12.8, 68, 15],
    ['Washing machines', 28.4, 59, 15],
    ['Compressors', 30.4, 88, 12],
    ['Visi coolers', 45, 59, 17],
    ['LED lights', 56.5, 89, 13],
    ['AC indoor units', 61.9, 36, 14],
    ['AC outdoor units', 61.8, 54, 14],
    ['Deep freezers', 79, 74, 20],
];

export const MARK = `${DIR}mark.webp`;
export const INSTAGRAM = 'https://www.instagram.com/voepl_india/';
