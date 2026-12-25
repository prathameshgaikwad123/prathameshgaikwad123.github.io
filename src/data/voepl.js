/* What is on the VOEPL page. */

const DIR = '/assets/images/projects/voepl/';

/* The posts in the window: twelve of the ones published on Instagram, a special
   day and a company post by turns. Post n is feed/<n, two digits>-<width>.webp. */
export const POSTS = [
    'National Energy Conservation Day',
    'Handled with care, built to last',
    'Dussehra',
    'Engineering India’s electronics future',
    'Ganesh Chaturthi',
    'Understanding the appliance beyond the surface',
    'One component, different cooling applications',
    'Teacher’s Day',
    'Design. Manufacture. Delight.',
    'International Labour Day',
    'Behind reliable products, there’s consistent process',
    'Women’s Day',
];

/* The V is made of all 126 that were published (checked on 25 December 2026):
   sixteen to a row on one sheet, in feed order. The twelve that land in the
   window are on a second, sharper sheet, four to a row. KEPT is where they stand
   on the first. */
export const CARDS = 126;
export const KEPT = [2, 3, 12, 16, 22, 79, 18, 24, 86, 49, 104, 61];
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
