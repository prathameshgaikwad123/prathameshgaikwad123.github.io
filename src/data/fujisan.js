/* Fuji-san, the Amanoya mascot. The pictures are cut from the original pose
   sheets, four to a sheet, with a white die-cut edge; see ASSETS.md. */

const BASE = '/assets/images/projects/amanoya-mascot';

export const sticker = (file) => `${BASE}/stickers/${file}.webp`;
export const clip = (file, ext) => `${BASE}/motion/${file}.${ext}`;

/* The stage at the top of the page. A poke moves to the next one. */
export const MOODS = [
    { file: 'overjoyed', name: 'Overjoyed', say: 'Hello! I’m Fuji-san. Poke me.', w: 624, h: 430 },
    { file: 'shocked', name: 'Shocked', say: 'You actually poked me.', w: 560, h: 416 },
    { file: 'cross', name: 'Cross', say: 'I am a sacred mountain, you know.', w: 597, h: 436 },
    { file: 'shy', name: 'Shy', say: '…fine. Do it again.', w: 544, h: 429 },
    { file: 'baker', name: 'The baker', say: 'Fresh out of the oven.', w: 417, h: 418 },
    { file: 'dancing', name: 'Dancing', say: 'This is my good side.', w: 600, h: 438 },
    { file: 'wink', name: 'With love', say: 'See you at the bakery.', w: 594, h: 402 },
    { file: 'asleep', name: 'Asleep', say: 'Five more minutes.', w: 554, h: 409 },
];

/* `x` and `y` place the pin on the picture, in per cent of it. `ground` is the
   colour the stage turns. What each one does is a scene in src/amanoya/cake.js,
   in this order. */
export const PARTS = [
    { name: 'Icing sugar', text: 'Dusted over the top, where the snow sits.', x: 50, y: 11, ground: '#CFE4F4' },
    { name: 'Baked crust', text: 'Dark brown at the peak, fading down the slopes.', x: 64, y: 30, ground: '#F6D2B0' },
    { name: 'Soft sponge', text: 'The body of the mountain, crumb and all.', x: 77, y: 72, ground: '#FFE59A' },
    { name: 'A small face', text: 'Kept low and simple, so one change reads as a new mood.', x: 45, y: 47, ground: '#D9C6EA' },
];

/* What the caption says for each face the cake pulls. */
export const LOOKS = {
    delighted: 'Delighted', shocked: 'Shocked', cross: 'Cross', overjoyed: 'Overjoyed',
    wink: 'With love', asleep: 'Asleep', tears: 'In tears', touched: 'Touched',
};

export const SEASONS = [
    { file: 'spring', kanji: '春', name: 'Spring', text: 'Cherry blossom, and a petal on the nose.', w: 613, h: 461, alt: 'Fuji-san sitting on a blue picnic sheet under cherry blossom, a petal on its nose.' },
    { file: 'summer', kanji: '夏', name: 'Summer', text: 'A yukata, a water balloon and dango at the festival.', w: 549, h: 435, alt: 'Fuji-san in a blue floral yukata, holding a water balloon and a stick of dango.' },
    { file: 'autumn', kanji: '秋', name: 'Autumn', text: 'Moon-viewing, in rabbit ears.', w: 679, h: 436, alt: 'Fuji-san in rabbit ears under a full moon, eating a rice dumpling.' },
    { file: 'winter', kanji: '冬', name: 'Winter', text: 'Under the kotatsu, mandarin on top.', w: 741, h: 501, alt: 'Fuji-san snug in a red kotatsu table with a mandarin on its head.' },
];

/* file, name, width, height, alternative text */
export const GROUPS = [
    {
        key: 'feelings',
        name: 'Feelings',
        stickers: [
            ['overjoyed', 'Overjoyed', 624, 430, 'Fuji-san both arms in the air, eyes squeezed shut, laughing.'],
            ['proud', 'Proud', 540, 436, 'Fuji-san standing with a hand on its hip and a fist raised.'],
            ['shy', 'Shy', 544, 429, 'Fuji-san blushing, with its hands held together.'],
            ['cross', 'Cross', 597, 436, 'Fuji-san puffing steam, with an anger mark on its forehead.'],
            ['in-tears', 'In tears', 590, 388, 'Fuji-san crying under a scribbled cloud.'],
            ['shocked', 'Shocked', 560, 416, 'Fuji-san wide white eyes and an open mouth.'],
            ['gloomy', 'Gloomy', 565, 404, 'Fuji-san frowning under a small rain cloud.'],
            ['touched', 'Touched', 575, 409, 'Fuji-san teary-eyed and smiling, surrounded by hearts.'],
            ['wink', 'With love', 594, 402, 'Fuji-san winking and throwing a heart.'],
        ],
    },
    {
        key: 'food',
        name: 'Food',
        stickers: [
            ['baker', 'The baker', 417, 418, 'Fuji-san wearing a chef’s hat and holding a wooden spoon.'],
            ['icing-sugar', 'Icing sugar', 502, 489, 'Fuji-san being dusted with sugar from a sieve.'],
            ['cake', 'Taste test', 496, 381, 'Fuji-san eating a slice of sponge cake with a spoon.'],
            ['cookie', 'Cookie break', 609, 434, 'Fuji-san biting into a chocolate chip cookie.'],
            ['ramen', 'Ramen', 565, 420, 'Fuji-san eating noodles with steamed-up glasses.'],
            ['rice', 'Extra rice', 569, 427, 'Fuji-san hugging a bowl piled high with rice.'],
            ['cocoa', 'Hot cocoa', 504, 480, 'Fuji-san soaking in a mug of cocoa with marshmallows.'],
            ['tea', 'Tea time', 588, 438, 'Fuji-san holding a green cup of tea.'],
            ['skewer', 'Secret snack', 582, 413, 'Fuji-san hiding a skewer of fried chicken behind its back.'],
        ],
    },
    {
        key: 'japan',
        name: 'Japan',
        stickers: [
            ['samurai', 'Samurai', 625, 438, 'Fuji-san wearing a gold-horned helmet and holding a sword.'],
            ['shrine', 'At the shrine', 557, 419, 'Fuji-san dressed as a shrine maiden, holding a wooden wish plaque.'],
            ['sumo', 'Sumo', 617, 418, 'Fuji-san throwing salt, with a sumo rope around its middle.'],
            ['onsen', 'Onsen', 674, 396, 'Fuji-san soaking in a wooden tub with a towel on its head.'],
            ['superfan', 'Superfan', 566, 448, 'Fuji-san waving light sticks in glasses, a headband and a checked shirt.'],
            ['gachapon', 'Gachapon', 661, 425, 'Fuji-san turning the handle of a capsule-toy machine.'],
            ['station-master', 'Station master', 545, 425, 'Fuji-san pointing ahead in a navy uniform and cap.'],
            ['commute', 'The commute', 672, 435, 'Fuji-san asleep on a crowded train, in a tie and lanyard.'],
            ['mochi', 'Mochi', 574, 404, 'Fuji-san stretching a piece of grilled mochi beside a New Year display.'],
        ],
    },
    {
        key: 'everyday',
        name: 'Everyday',
        stickers: [
            ['music', 'Good song', 538, 404, 'Fuji-san eyes closed, listening on green headphones.'],
            ['reading', 'Reading', 532, 431, 'Fuji-san in round glasses, behind a green book with a mountain on the cover.'],
            ['rain', 'Rainy day', 645, 442, 'Fuji-san under a yellow umbrella in a puddle.'],
            ['painter', 'Painter', 545, 388, 'Fuji-san in a beret, with a brush and palette.'],
            ['workout', 'Workout', 489, 354, 'Fuji-san lifting blueberry dumbbells in a sweatband.'],
            ['gardening', 'Gardening', 575, 431, 'Fuji-san in a straw hat, watering a pink flower.'],
            ['bubble-bath', 'Bubble bath', 535, 463, 'Fuji-san bathing in a teacup full of foam.'],
            ['asleep', 'Asleep', 554, 409, 'Fuji-san in a starry nightcap, on a pillow.'],
            ['ghost', 'Ghost', 620, 422, 'Fuji-san dressed up in a white sheet.'],
        ],
    },
];

export const CLIPS = [
    { file: 'summit-nap', name: 'The summit.', text: 'Climbs the logo, then naps on top.', alt: 'Fuji-san climbs the Amanoya mountain logo and falls asleep on its peak.' },
    { file: 'logo-snack', name: 'The snack.', text: 'Takes a bite out of the corner.', alt: 'Fuji-san bites a corner off the mountain logo and eats it.' },
    { file: 'lap', name: 'The lap.', text: 'Runs across, turns, runs back.', alt: 'Fuji-san runs across the mountain logo and back again.' },
    { file: 'float-over', name: 'The leap.', text: 'Floats over to the other side.', alt: 'Fuji-san leaps over the mountain logo and lands on the other side.' },
    { file: 'hide-and-seek', name: 'Hide and seek.', text: 'Peeks out, then vanishes.', alt: 'Fuji-san peeks out from behind the mountain logo and then hides.' },
    { file: 'hug', name: 'The hug.', text: 'Holds on tight, then tumbles off.', alt: 'Fuji-san hugs the side of the mountain logo and then rolls away.' },
];
