export const BEHANCE_PROFILE = 'https://www.behance.net/prathamgaikwad1';

const plate = (file) => `/assets/images/behance/${file}`;
const gallery = (path) => `https://www.behance.net/gallery/${path}`;

export const behance = [
    {
        id: 'modern-odyssey',
        no: '01',
        title: 'Modern Odyssey',
        type: 'Illustration · Art Direction',
        href: gallery('230228679/Modern-Odyssey'),
        cover: plate('01-modern-odyssey.webp'),
        alt: 'Small black silhouetted figures walk, run and swing between floating steps and thin lines on pale grey, beneath two tall red ovals.',
    },
    {
        id: 'gem-opalus',
        no: '02',
        title: 'Gem Opalus',
        type: 'Logo Design · Brand Identity',
        href: gallery('259567605/Gem-Opalus-Logo-Design-Brand-Identity'),
        cover: plate('02-gem-opalus.webp'),
        alt: 'A gold signet ring with the Gem Opalus G symbol raised on its face, on dark leather.',
    },
    {
        id: 'mess-chaos',
        no: '03',
        title: 'Mess / Chaos',
        type: 'Illustration · Digital Art',
        href: gallery('126316775/M-e-s-s-C-H-A-O-S'),
        cover: plate('03-mess-chaos.webp'),
        alt: 'A figure with a tangled black scribble for a head holds a cup of decaf, with ctrl, alt and delete keys on its shirt, against a blue sky.',
    },
    {
        id: 'unseen',
        no: '04',
        title: 'UNSEEN',
        type: 'Conceptual Brand Identity',
        href: gallery('242540675/UNSEEN-A-Brand-Identity-for-Quiet-Builders'),
        cover: plate('04-unseen.webp'),
        alt: 'The word UNSEEN in pale grey capitals on white, under one small line: a brand identity for quiet builders.',
    },
    {
        id: 'unwavering-gaze',
        no: '05',
        title: 'The Girl’s Unwavering Gaze',
        type: 'Illustration · Digital Art',
        href: gallery('162843279/The-girls-unwavering-gaze'),
        cover: plate('05-unwavering-gaze.webp'),
        alt: 'Portrait of a woman with dark tied-back hair, dark red lips and a silver drop earring, against deep red.',
    },
    {
        id: 'lychee',
        no: '06',
        title: 'Lychee',
        type: 'Illustration · Character Design',
        href: gallery('99643317/Lychee-'),
        cover: plate('06-lychee.webp'),
        alt: 'Illustration of a smiling woman with long black hair, orange lips and a crown of colourful flowers, on cream.',
    },
];
