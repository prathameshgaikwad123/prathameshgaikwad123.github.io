/* The Coin Cards (play/coin-cards.html): one coin, cropped a different way on each.

   words   big: the one large phrase; small: the one small line
   scene   what arch/arch.js is asked for. Sizes are shares of the card, so a card
           is the same picture at any width. */
export const CARDS = [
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
];
