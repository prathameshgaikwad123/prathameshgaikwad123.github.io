

const plate = (file) => `/assets/images/side-quests/${file}`;

const all = [
    {
        id: 'bloomkeep',
        no: '01',
        family: 'code',
        title: 'Bloomkeep',
        type: 'Web app · 3D',
        note: 'A small, living 3D garden where every memory you plant becomes a flower. No account needed, in English and Japanese.',
        href: 'https://thebloomkeep.vercel.app/',
        cover: plate('01-bloomkeep.webp'),
        alt: 'The Bloomkeep welcome screen: “Every memory you plant here becomes a flower”, framed by painted wildflowers and a dandelion on cream paper.',
    },
    {
        id: 'nashik-tourism',
        no: '02',
        family: 'code',
        title: 'Nashik Tourism',
        type: 'Website · Travel guide',
        note: 'An independent guide to my home city and the 2027 Kumbh Mela, with a source and a last-checked date on its facts.',
        href: 'https://nashiktourism.com/',
        cover: plate('02-nashik-tourism.webp'),
        alt: 'The Nashik Tourism home page: a Kumbh Mela headline and search box over a photograph of the river ghats, with destination cards below.',
    },
    {
        id: 'flowid-reimagined',
        no: '03',
        family: 'code',
        title: 'FLOWID, reimagined',
        type: 'Website · Self-initiated concept',
        note: 'My own idea for a new FLOWID home page, following a process from lab to production along one line. Not their official site.',
        href: 'https://flowid-reimagined.netlify.app/',
        cover: plate('03-flowid-reimagined.webp'),
        alt: 'The FLOWID website concept: “Flow solutions. From lab to production.” beside a black-and-white photograph of a flow chemistry skid.',
    },
    {
        id: 'coin-jar',
        no: '04',
        family: 'code',
        title: 'Coin Jar',
        type: 'Interactive · Physics',
        note: 'It started as this site’s loading screen. I liked it too much to let it disappear after six seconds, so now you can pour the coins.',
        href: '/play/coin-jar.html',
        cover: plate('04-coin-jar-red.webp'),
        alt: 'The word Play in white italics on red, under an arch of thirteen small gold coins, each caught at a different turn and casting a soft shadow.',
    },
    {
        id: 'illustration',
        hidden: true,
        no: '05',
        family: 'visual',
        title: 'Illustration doodles',
        type: 'Drawing · In the making',
        note: 'Drawn with no brief, no deadline and no particular plan. Being collected here.',
        href: null,
        cover: plate('05-illustration.svg'),
        alt: 'In the making: a set of illustration doodles.',
    },
    {
        id: 'ai-experiments',
        hidden: true,
        no: '06',
        family: 'visual',
        title: 'AI experiments',
        type: 'Emerging tools · In the making',
        note: 'Prompt-led image and video workflows, kept when the result surprised me. Being collected here.',
        href: null,
        cover: plate('06-ai-experiments.svg'),
        alt: 'In the making: a set of AI-assisted design experiments.',
    },
];

/* A record marked `hidden` stays here but not on the page. Delete the line to show it. */
export const sideQuests = all.filter((q) => !q.hidden);
