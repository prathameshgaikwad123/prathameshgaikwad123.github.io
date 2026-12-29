# Coins: where this stands

Working notes for Coin Cards and Not legal tender, so that work can be picked up from here with nothing else to go on. Not part of the site. Last touched 29 December 2026.

## What there is

| Page | What it is | Code |
|---|---|---|
| `/play/not-legal-tender` | A heap of strange coins on the words. Each is a saying about money taken literally, and opens into a full-screen world. Fifteen of them | `src/tender/`, `src/Tender.jsx`, `src/styles/tender.css` |
| `/play/coin-cards?gold` | Sixteen cards in glossy red ribbon with a gold back and the PG coin. **This is the approved look** | `src/cards/`, `src/CoinCards.jsx`, `src/styles/cards.css` |
| `/play/coin-cards` | The earlier look, thirteen cards on black | the same files |
| `/play/coin-cards?ink` | An experiment: two cards engraved until touched | the same files, `drafts/notes/` |

On the site: Not legal tender is the fifth Side Quest (`src/data/sideQuests.js`). Its first screen has a link to Coin Cards. Coin Arch links to Coin Cards too.

Both pages say `noindex`, because they are still being worked on, and neither is in `public/sitemap.xml`.

## How Not legal tender is made
- `list.js`: every world's address, name, first line and colours, in the order they follow one another. The page is written to HTML from it.
- `worlds/<id>.js`: one world each, `(host) => controller`. `host.js` explains everything a world is given. `corners.js` (2D) and `interest.js` (one shader) are the ones to read first.
- `coins.js` draws the fifteen coins, `pile.js` is their physics and the solid letters, `app.js` is going in, out and on to the next, the address, the keyboard and the visitors.
- `session.js` is what the visit remembers, in the tab only. It is how the worlds affect one another:
  - Inflation's price raises the prices in Black market.
  - Every second spent anywhere is a grain in Time is money, in that place's colour.
  - Penny, once she has a hundred legs, walks through other worlds.
  - The bad penny turns up after three worlds, about six seconds in. Flick it away and it comes back somewhere else.

**To add a world:** write `worlds/<id>.js` and `.css`, add its line to `list.js`, and give it a coin in `COINS` in `coins.js` (there is room for sixteen in the sheet: raise `ACROSS`, the `4.`s in the shaders and the `[16]`s for more). The sizes in `pile.js` are a list of fifteen, so add one there. "Fifteen" is written in `src/data/sideQuests.js` and `play/not-legal-tender.html`.

## Decided, so not to be reopened without a reason
- Bold Google Sans only. No italics, serifs or script anywhere on these pages.
- Glossy rather than engraved. Deep red, real gold, one big idea to a screen.
- No scratch cards. No poster look-alikes. Everything has to be our own idea.
- The coin is used where it means something, never as decoration.
- Coin Arch must keep looking and feeling exactly as it does.
- Nothing may look like a real banknote or coin of any country.
- The line about Nashik is true: the Currency Note Press there is one of the four presses that print India's banknotes.

## Still open
1. Whether `?gold` becomes the normal look of Coin Cards. If so: make it the default in `src/cards/mount.js`, and replace `public/assets/coin-cards-og.jpg`, which shows the older one.
2. Whether to take off `noindex` and add the pages to the sitemap.
3. Ten worlds that are designed but not built. Their briefs are in `briefs/`: `phrase` (type a phrase and strike it into a coin), `plant` (a money plant that climbs over everything and grows best when stolen), `liquid`, `rich-text`, `tender` (a bear drawn in engraving), `pocket`, `pretty` (a rangoli), `world` (a village that dances to your drum), `centred` (put the cent in the middle by eye) and `attract` (magnets). `phrase` and `plant` are probably the best two to do next.
4. Trimming Coin Cards: Midnight, Calling card and Admit one are the weakest.

## Never checked
- How smoothly either page runs on a real phone. It steps its own sharpness down when frames are slow (`coarser()` in `host.js`), but that has only been seen in software.
- What the sounds are like to a real ear.
- Safari and Firefox. Two canvas features are missing or late in Safari (`ctx.filter`, `letterSpacing`): letters in Compound interest and Black market would have harder edges, and some drawn type would sit wider.

## Tools (`tools/`)
They need Playwright with Chromium.
- `node tools/dev.mjs &` starts a dev server on port 4200 that never reloads an open page.
- `node tools/shot.cjs inflation -- "run 1; shot rest; hold .5 .45 2; shot pumping"` looks at one world with its clock moved by hand, and writes one sheet of pictures to `tools/out/`. The top of the file lists every step and option (`--phone`, `--calm`, `--nogl`).
- `node tools/app.cjs dive` plays the whole page. The flows are in `flows.cjs`: `pile`, `dive`, `walk-0 from0` (then `from5`, `from10`), `keys`, `wheel`, `plain-nogl nogl`, `plain-calm calm`, `guest`, `save`, `lost`, `og`. Add `phone` for a phone. `keys`, `walk` and `others` can also be run on a built site: `BASE=http://127.0.0.1:4199/play/not-legal-tender`.
- `tools/cover.cjs` makes the Side Quests cover, `tools/tumble.cjs` the sheet of the PG coin turning.
- `tools/coin-cards/` are the checks for Coin Cards. They want `npx vite preview --port 4199`.

`BRIEF.md` is the art direction and the rules a world is built to.

## Vercel
The Hobby plan keeps only the last few deployments, so preview links die. Every push makes another copy of the site (about 66 MB), so push seldom. The largest things in it are `public/assets/images/projects/amanoya-mascot/line` (25 MB) and `public/assets/gem-opalus-brand-identity.pdf` (12 MB).
