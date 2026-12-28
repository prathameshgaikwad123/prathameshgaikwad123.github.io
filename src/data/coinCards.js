/* The Coin Cards (play/coin-cards.html). Each is one large struck coin, one phrase as big
   as the card, and one thing a hand does.

   words   big: the phrase, a line at a time; small: what to do
   scene   what arch/hand.js is asked for. Sizes are shares of the card, so a card is the
           same picture at any width. */
export const CARDS = [
    {
        id: '2027',
        title: '2027',
        ground: 'red',
        words: {},
        year: true,
        after: '2027-after',         /* its picture once the year is over */
        press: 'Scratch the card',
        alt: 'A red scratch card with 2026 across it as large as it will go, a gold coin for the nought. Where the red has been scratched off, 2027 is moving underneath in molten gold and white.',
        /* where the coin goes and how large it is: scripts/year-numbers.py */
        scene: { act: 'scratch', size: 0.3160, at: [0.3742, 0.5], medal: { room: [0.8, 0.05, 0.1], studio: 1.75, sides: 'rays' }, enter: true },
    },
    {
        id: 'call-it',
        title: 'Call it',
        ground: 'red',
        words: { big: 'Call it.', small: 'Flick the coin' },
        says: { heads: 'Heads.', tails: 'Tails.' },
        press: 'Toss the coin',
        alt: 'The words Call it across a red card, and a struck gold coin standing in front of them, ready to be tossed.',
        scene: { act: 'toss', size: 0.45, at: [0.5, 0.8], medal: { room: [0.80, 0.05, 0.10], studio: 1.5 }, enter: true },
    },
    {
        id: 'excuse-me',
        title: 'Excuse me',
        ground: 'paper',
        words: { small: 'Throw the coin' },
        letters: ['Excuse', 'me.'],
        press: 'Shove the coin',
        alt: 'The words Excuse me, filling a white card in black. A large gold coin has pushed its way into the middle of them, and the letters lean out of its way.',
        scene: { act: 'shove', size: 0.4, at: [0.63, 0.6], medal: { room: [0.55, 0.48, 0.38], studio: 1.75 }, letters: '.card__letter', enter: true },
    },
    {
        id: 'find-me',
        title: 'Find me',
        ground: 'black',
        words: { big: 'Find me.', small: 'Move the light' },
        press: 'Flare the light',
        alt: 'A gold coin wider than the card, almost lost in the dark. One small light moves over it, and the words Find me show black against the gold wherever it falls.',
        scene: { act: 'lamp', size: 1.22, at: [0.5, 0.5], shade: false, medal: { room: [0, 0, 0], studio: 0, lamp: 3, sides: 'rays' }, enter: true },
    },
];

/* The first ten, made to a layout sheet and put aside. They are not on the page; their
   scenes are arch/arch.js, and the clock card is the jar's own engine. */
export const FIRST_TEN = [
    {
        id: 'arch-title',
        title: 'Arch title',
        ground: 'red',
        words: { big: 'Play' },
        press: 'Play: bounce the arch of coins',
        alt: 'The word Play on red, under an arch of gold coins.',
        scene: { layout: 'arch', size: 0.066, bow: { top: 0.285, drop: 0.235 }, enter: 'drop' },
    },
    {
        id: 'off-the-edge',
        title: 'Off the edge',
        ground: 'split',
        words: { big: 'Pull one.', small: 'Coin Arch' },
        press: 'Nudge the coin',
        alt: 'One huge gold coin on red, running off the top, right and bottom of the card. Beside it, on white: Pull one.',
        scene: {
            layout: 'single', size: 0.76, crop: { x: 0.38 }, fine: true, enter: 'roll',
            pose: { lean: 0.31, turn: 1, sway: 0.09, roll: 0.09 },
        },
    },
    {
        id: 'reeded-edge',
        title: 'Reeded edge',
        ground: 'black',
        words: { big: 'On its edge', small: 'Coin Arch' },
        press: 'Nudge the coin',
        alt: 'A gold coin seen from its edge, as wide as the card, its ridges filling it from side to side, on black.',
        scene: {
            layout: 'single', size: 1.02, crop: { y: -0.025 }, fine: true, light: [1, 0], shade: false, enter: 'roll',
            pose: { tilt: 1.45, sway: 0.02, roll: 0.11, rush: 22 },
        },
    },
    {
        id: 'two-posters',
        title: 'One arch, two posters',
        ground: 'grey',
        words: {},
        posters: [{ big: 'Left', small: ['prathameshg', '.vercel.app'] }, { big: 'Right', small: ['prathameshg', '.vercel.app'] }],
        press: 'Bounce the arch of coins',
        alt: 'Two posters side by side, one red and one white, reading Left and Right. One arch of gold coins runs behind both, seen through them.',
        /* one scene, seen through two openings: a coin that leaves one poster arrives in the other */
        scene: { layout: 'arch', size: 0.077, bow: { top: 0.225, drop: 0.42 }, through: '.card__poster', enter: 'run' },
    },
    {
        id: 'coin-window',
        title: 'Coin window',
        ground: 'black',
        words: { big: ['Look', 'through'] },
        hole: true,
        press: 'Bounce the arch of coins',
        alt: 'A round hole in black, the shape of a coin, with an arch of gold coins on red drifting past behind it. Beside it: Look through.',
        scene: { layout: 'arch', size: 0.094, gap: 1.06, bow: { top: 0.165, drop: 0.72 }, crop: { x: 0.206 }, through: '.card__hole' },
    },
    {
        id: 'a-minute-lands',
        title: 'A minute lands',
        ground: 'black',
        words: { small: 'Coin Clock' },
        jar: true,
        press: 'Throw a coin from the jar',
        alt: 'A glass jar lit blue in the dark, and the time. A gold coin falls into the jar each time the minute changes.',
    },
    {
        id: 'turn-chart',
        title: 'Turn chart',
        ground: 'paper',
        words: { big: 'One coin, turning' },
        labels: ['0°', '30°', '60°', '90°', '120°', '150°'],
        press: 'Bounce the coins',
        alt: 'Six gold coins in a row on white, each turned 30 degrees further than the last, from 0 to 150.',
        scene: { layout: 'row', count: 6, span: 0.9, size: 0.121, crop: { y: -0.046 }, spin: 'chart', float: 0, enter: 'grow' },
    },
    {
        id: 'struck',
        title: 'Struck',
        ground: 'red',
        words: {},
        press: 'Spin the coin',
        alt: 'A gold coin, face on, with the letters PG struck into it, on red.',
        scene: {
            layout: 'single', size: 0.476, fine: true, struck: true, enter: 'spin',
            pose: { sway: 0.05, follow: 0.42 },
        },
    },
    {
        id: 'quiet',
        title: 'Quiet',
        ground: 'paper',
        words: { big: 'One coin.' },
        press: 'Spin the coin',
        alt: 'One small gold coin on an almost empty white card. Beside it: One coin.',
        scene: { layout: 'single', size: 0.085, crop: { x: 0.3 }, spin: 'once', float: 0, enter: 'bounce', pose: { turn: -0.95, tilt: 0.12, lean: 0.06 } },
    },
    {
        id: 'through-the-panel',
        title: 'Through the panel',
        ground: 'red',
        words: {},
        panel: ['In front,', 'behind'],
        press: 'Bounce the arch of coins',
        alt: 'An arch of gold coins on red weaving through a white panel, in front of it and behind it. The panel reads: In front, behind.',
        scene: { layout: 'arch', size: 0.095, gap: 1.36, bow: { top: 0.215, drop: 0.31 }, panel: { x: 0, y: -0.002, w: 0.376, h: 0.735, deep: 0.09 }, enter: 'both' },
    },
];
