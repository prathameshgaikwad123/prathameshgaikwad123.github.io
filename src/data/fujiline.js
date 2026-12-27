/* Fuji-san as a chat sticker set. Each has an animated file and a still of its
   first frame, 440 x 371; the emoji are single pictures, 180 x 180. */

const BASE = '/assets/images/projects/amanoya-mascot';

export const moving = (file) => `${BASE}/line/${file}.webp`;
export const movingAvif = (file) => `${BASE}/line/${file}.avif`;    /* a seventh of the size: scripts/sticker-avif.py */
export const still = (file) => `${BASE}/line/${file}-still.webp`;
export const emoji = (file) => `${BASE}/emoji/${file}.webp`;

/* file, name, what it shows, what Fuji-san answers */
export const MOVING = [
    { file: 'overjoyed', name: 'Overjoyed', alt: 'Fuji-san jumps for joy, both arms up.', reply: 'Best day ever!' },
    { file: 'in-tears', name: 'In tears', alt: 'Fuji-san cries big tears.', reply: 'There, there. Have some cake.' },
    { file: 'cross', name: 'Cross', alt: 'Fuji-san turns red and puffs steam.', reply: 'I’ll wait until you’ve eaten.' },
    { file: 'wink', name: 'With love', alt: 'Fuji-san winks and throws a heart.', reply: 'Caught it!' },
    { file: 'asleep', name: 'Asleep', alt: 'Fuji-san breathes slowly in a nightcap, Zs floating up.', reply: 'Shh. Dough is resting too.' },
    { file: 'music', name: 'Good song', alt: 'Fuji-san sways to music in green headphones.', reply: 'Turn it up!' },
    { file: 'icing-sugar', name: 'Icing sugar', alt: 'Fuji-san wriggles as sugar falls from a sieve.', reply: 'It’s snowing on the summit!' },
    { file: 'onsen', name: 'Onsen', alt: 'Fuji-san bobs in a hot spring tub as steam rises.', reply: 'Ahh… five more minutes.' },
];

/* `ja` is what is lettered on the sticker; `name` is what it means. */
export const REPLIES = [
    { file: 'ohayou', ja: 'おはよう', name: 'Good morning', alt: 'Fuji-san throws both arms up with a big laughing smile under bouncy orange lettering.', reply: 'Morning! The oven’s already warm.' },
    { file: 'arigatou', ja: 'ありがとう', name: 'Thank you', alt: 'Fuji-san clasps its hands, happy tears in its eyes, above pink lettering.', reply: 'No, thank you!' },
    { file: 'otsukaresama', ja: 'おつかれさま', name: 'Good work today', alt: 'Fuji-san offers a warm cup of green tea under rounded matcha-green lettering.', reply: 'You too. Tea?' },
    { file: 'oyasumi', ja: 'おやすみ', name: 'Good night', alt: 'Fuji-san sleeps on a pillow in a starry nightcap above soft purple lettering.', reply: 'Sweet dreams. Very sweet.' },
    { file: 'gomenne', ja: 'ごめんね', name: 'Sorry', alt: 'Fuji-san looks up with teary eyes under a little rain cloud, above wobbly blue lettering.', reply: 'All forgiven.' },
    { file: 'ittekimasu', ja: 'いってきます', name: 'I’m off!', alt: 'Fuji-san dashes off, trailing puffs of dust, with slanted sky-blue lettering racing alongside.', reply: 'Take care! Take a snack!' },
    { file: 'ryoukai', ja: '了解！', name: 'Got it!', alt: 'Fuji-san in a station master uniform points the way above bold yellow lettering.', reply: 'Reporting for cake duty.' },
    { file: 'daisuki', ja: 'だいすき', name: 'Love you', alt: 'Fuji-san hugs a big pink heart under plump rose-pink lettering.', reply: 'I’m blushing. Look.' },
];

export const BAKERY = [
    { file: 'yakitate', ja: '焼きたて！', name: 'Fresh from the oven!', alt: 'Fuji-san as a winking baker raises a wooden spoon above steaming golden-brown lettering dusted with sugar.', reply: 'Quick, while it’s warm!' },
    { file: 'honjitsu-open', ja: '本日オープン', name: 'Open today', alt: 'Fuji-san cheers with both arms up above a pink rosette and big matcha-green lettering announcing the shop is open.', reply: 'On my way!' },
    { file: 'urikire', ja: '売り切れました', name: 'Sold out', alt: 'Fuji-san cries because everything has sold out, above drooping purple lettering.', reply: 'Oh no. Not again.' },
    { file: 'mata-ashita', ja: 'また明日', name: 'See you tomorrow', alt: 'Fuji-san looks out at the moon through a night window, with moonlight-yellow lettering running down the side.', reply: 'Same time tomorrow!' },
    { file: 'irasshaimase', ja: 'いらっしゃいませ', name: 'Welcome!', alt: 'Fuji-san smiles behind a paper fan beneath a matcha-green noren shop curtain that says welcome.', reply: 'Coming in!' },
    { file: 'omedetou', ja: 'おめでとう', name: 'Congratulations', alt: 'Fuji-san cheers among flowers under a rainbow arch of candy-coloured lettering.', reply: 'Cake for everyone!' },
    { file: 'shinsaku', ja: '新作できました', name: 'New item is ready', alt: 'Fuji-san proudly shows off a fresh slice of cake under sugar-topped lettering announcing a new item.', reply: 'One of everything, please.' },
    { file: 'gochisousama', ja: 'ごちそうさま', name: 'Thank you for the meal', alt: 'Fuji-san pats its full round tummy, sauce still around its mouth, above cheerful orange lettering.', reply: 'Full. Happy. Round.' },
];

/* Christmas and New Year. The sheep is for 2027. */
export const HOLIDAYS = [
    { file: 'merry', ja: 'メリークリスマス', name: 'Merry Christmas', alt: 'Fuji-san jumps in a Santa hat as snow falls.', reply: 'And a merry cake to you!' },
    { file: 'present', ja: 'プレゼントだよ', name: 'A present for you', alt: 'Fuji-san shakes a gift box until the lid pops open.', reply: 'For me? Is it cake?' },
    { file: 'cake-yet', ja: 'ケーキまだ？', name: 'Is the cake here yet?', alt: 'Fuji-san taps its feet, dreaming of strawberry cake.', reply: 'Two more minutes. Promise.' },
    { file: 'tree', name: 'Merry Christmas', alt: 'Fuji-san is dressed as a Christmas tree, with blinking lights and a star.', reply: 'You put a star on me!' },
    { file: 'yoi-otoshi', ja: 'よいお年を', name: 'Have a good new year', alt: 'Fuji-san dozes in a kotatsu with a mandarin on its head.', reply: 'You too. Stay warm.' },
    { file: 'akemashite', ja: 'あけましておめでとう', name: 'Happy New Year', alt: 'Fuji-san jumps in front of the first sunrise of the year.', reply: 'Happy New Year! Up early?' },
    { file: 'yoroshiku', ja: '今年もよろしく', name: 'Looking forward to this year with you', alt: 'Fuji-san bows in a sheep’s wool and horns, for the Year of the Sheep.', reply: 'Baa. I mean, likewise!' },
    { file: 'hatsuyume', ja: 'いい初夢を', name: 'Have a lucky first dream', alt: 'Fuji-san sleeps, dreaming of a hawk, Mount Fuji and an aubergine.', reply: 'I dreamt of me. Lucky!' },
];

export const EMOJI = ['happy', 'laughing', 'love', 'wink', 'shy', 'crying', 'sad', 'angry', 'shocked', 'sleepy', 'proud', 'thinking', 'cool', 'eating', 'cold', 'dizzy'];
