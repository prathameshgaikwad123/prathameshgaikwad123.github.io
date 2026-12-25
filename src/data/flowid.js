/* The walk: the title, then from across the hall to the hand. `eye` is where
   you stand and `aim` is what you face, in metres, with the banner's foot at the
   middle of the floor. A phone sees less at once, so it has its own aim for some.
   The letter heights were measured on the artwork at two metres wide, and on
   the brochure at A4. */
export const STAND = { x: 2.05, y: 0.94, z: 0.75 };

export const STOPS = [
    { eye: [0, 1.5, 12.5], aim: [0, 1.5, 0] },
    {
        far: 8,
        eye: [0, 1.5, 8],
        aim: [0, 1.42, 0],
        name: 'From across the hall, the name.',
        text: 'The banner is the brightest thing in sight. The letters in FLOWID are 8 cm tall.',
    },
    {
        far: 5,
        eye: [0, 1.4, 5],
        aim: [0, 1.24, 0],
        name: 'Closer, the machines.',
        text: 'Four SpinPro reactors in a row, smallest to largest. The word SpinPro is 11 cm tall.',
    },
    {
        far: 2,
        eye: [0.57, 1.38, 2],
        aim: [0.57, 1.36, 0],
        name: 'Nearer, five reasons.',
        text: 'Each has one icon, one heading and one short line. The headings are 3 cm tall.',
    },
    {
        far: 1,
        eye: [0.6, 0.5, 1],
        aim: [0.6, 0.41, 0],
        aimNarrow: [0.47, 0.2, 0],
        name: 'Up close, the details.',
        text: 'A web address and a code to scan. Even the smallest lettering is 2 cm tall.',
    },
    {
        far: 0.4,
        eye: [2.05, 1.5, 1.6],
        aim: [2.05, 0.95, 0.75],
        name: 'In your hand, the brochure.',
        text: 'One folded sheet, four pages. The small text is 2 mm tall, a tenth of the banner’s. Drag to open it.',
    },
];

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
