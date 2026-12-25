/* What is on the VOEPL page. Every picture is <file>-<width>.webp, in the two
   widths given; `w` and `h` are its shape. */
const POST = { widths: [540, 1080], w: 1080, h: 1350 };
const PAGE = { widths: [560, 1159], w: 1159, h: 1499 };

/* The opening: one frame that changes shape. `size` is how much of the room a
   piece takes, so a card and a banner do not look the same height. */
export const PIECES = [
    { file: 'ganesha', ...POST, size: 0.8, name: 'A post.', text: 'Ganesha in copper pipe, which is one of the things VOEPL makes.', alt: 'A Ganesh Chaturthi post: the outline of Ganesha made of one bent copper pipe, on pale plaster.' },
    { file: 'slides', widths: [720, 1440], w: 1440, h: 810, size: 0.92, name: 'A presentation.', text: 'The company deck, for customers.', alt: 'The first slide of the company presentation: the head office in white and blue, with the company name on a glass panel.' },
    { file: 'cold-1', ...PAGE, size: 0.86, name: 'A catalogue.', text: 'Commercial refrigeration, for the ACREX 2026 show in Mumbai.', alt: 'A catalogue cover: white freezers and glass-door coolers standing in front of snowy mountains at dusk.' },
    { file: 'invitation', widths: [540, 1050], w: 1050, h: 1399, size: 0.74, name: 'An invitation.', text: 'For the Refcold India 2025 show in New Delhi.', alt: 'An invitation to Refcold India 2025: gold lines and circuit tracks on navy, with the stand number and date.' },
    { file: 'standee', widths: [375, 750], w: 750, h: 1498, size: 1, name: 'A banner.', text: 'Six feet tall, for the night the company celebrated its stock exchange listing.', alt: 'A tall blue banner reading Together Towards Tomorrow, with a glass tower and a road curving into a sunrise.' },
    { file: 'evening', widths: [990, 1986], w: 1986, h: 1019, size: 1, name: 'The night itself.', text: 'Photographed, then turned into one picture across two posts.', alt: 'A full banquet hall seen from the stage behind two speakers, with the words Together Towards Tomorrow set across the photograph.' },
];

/* The same day, two years apart. */
export const YEARS = [
    { name: 'Raksha Bandhan', then: 'rakhi-2024', now: 'rakhi-2026' },
    { name: 'Dussehra', then: 'dussehra-2024', now: 'dussehra-2026' },
    { name: 'Diwali', then: 'diwali-2024', now: 'diwali-2026' },
];

export const POSTS = [
    ['copper', 'A copper pipe, lit like a product launch', 'A post about copper pipes: two polished pipes against black, with the words One component, different cooling applications.'],
    ['women', 'Women’s Day, made of the women who work there', 'A Women’s Day post: a large figure 8 filled with black and white photographs of women at work in the factory.'],
    ['teachers', 'Teachers’ Day, from the tip of a pen', 'A Teachers’ Day post: a fountain pen whose blue ink opens into a teacher and her class.'],
    ['energy', 'Energy Conservation Day, with an off switch', 'An Energy Conservation Day post: a light bulb full of green leaves, standing on a power button that a finger is about to press.'],
    ['gandhi', 'Two leaders born on one day', 'A post for Gandhi and Shastri Jayanti: the two in profile, facing away from each other, in orange and green.'],
    ['labour', 'Labour Day, in a hard hat', 'A Labour Day post: a large figure 1 filled with a blue photograph of workers, wearing a hard hat.'],
];

/* Eleven versions of one cover. The last is the final one. */
export const COVERS = Array.from({ length: 11 }, (_, i) => `cover-${String(i + 1).padStart(2, '0')}`);

export const BOOKS = [
    { file: 'company-1', ...PAGE, name: 'Company, cover', alt: 'The company catalogue cover: a circuit board in deep teal with the company name in white and a row of product icons.' },
    { file: 'company-3', ...PAGE, name: 'Company, products', alt: 'A page of the company catalogue: six product families, each a grey panel of cut-out photographs beside a numbered list.' },
    { file: 'ac-1', ...PAGE, name: 'Air conditioners, cover', alt: 'The air conditioner catalogue cover: a white unit on a deep blue wall above two armchairs, with the words Built to last, built to scale.' },
    { file: 'cold-5', ...PAGE, name: 'Refrigeration, specifications', alt: 'A specification page: a long table in quiet grey stripes above four glass-door coolers.' },
];

export const EVENT = [
    { file: 'standee', widths: [375, 750], w: 750, h: 1498, alt: PIECES[4].alt },
    { file: 'milestone', ...POST, alt: 'A post from the evening: a speaker at a lectern faces the hall, with the Together Towards Tomorrow artwork on the screen at his feet.' },
];

export const RULES = { file: 'guide-clear', widths: [720, 1440], w: 1440, h: 810, alt: 'A page of the brand guidelines: the space to be kept clear round the logo, measured on all sides, for the full logo and for the V alone.' };
