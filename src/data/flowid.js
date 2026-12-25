/* The banner, from across the hall to arm's length. `far` is metres from it,
   and `look` is the point of the artwork that is faced, from its top left.
   The letter heights were measured on the artwork at two metres wide. */
export const STOPS = [
    {
        far: 9,
        look: [0.5, 0.5],
        name: 'From across the hall, the name.',
        text: 'The banner is the brightest thing in sight. The letters in FLOWID are 8 cm tall.',
    },
    {
        far: 5,
        look: [0.5, 0.5],
        name: 'Closer, the machines.',
        text: 'Four SpinPro reactors in a row, smallest to largest. The word SpinPro is 11 cm tall.',
    },
    {
        far: 2,
        look: [0.785, 0.44],
        name: 'At the table, five reasons.',
        text: 'Each has one icon, one heading and one short line. The headings are 3 cm tall.',
    },
    {
        far: 1,
        look: [0.8, 0.84],
        lookNarrow: [0.735, 0.93],
        name: 'Up close, the details.',
        text: 'A web address and a code to scan. Even the smallest lettering is 2 cm tall.',
    },
];

/* The brochure is one folded sheet: a cover, two pages inside, and a back. */
export const PAGES = [
    { name: 'Cover', alt: 'Brochure cover: “Expect more from your chemistry” beside a steel SpinPro reactor on an orange circle.' },
    { name: 'About Flowid', alt: 'Page 2: about Flowid, with a photograph of its building, four strengths and four figures.' },
    { name: 'SpinPro', alt: 'Page 3: SpinPro flow technology, its five benefits, and the steps from batch tank to finished skid.' },
    { name: 'Back', alt: 'Page 4: custom flow skids, five reasons to choose one, and contact details for both offices.' },
];

export const VIEWS = ['The cover', 'Inside, pages 2 and 3', 'The back'];

/* In the order the brochure sets them, and as they sit in the two icon strips. */
export const REASONS = [
    'Mass transfer',
    'Heat transfer',
    'Residence time',
    'Throughput',
    'Safety',
];
