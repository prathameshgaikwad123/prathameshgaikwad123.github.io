# Assets you need to provide

Every image on the site is currently a **labelled SVG placeholder**. Each one
states, on the image itself, the path it lives at and the size it should be —
so you can find and replace them without reading this file. They live in
`public/`, which is copied to the site root untouched, so the paths below are
also the URLs they are served at.

Nothing here is a stock photo or a fake screenshot of client work. Placeholders
are neutral on purpose.

---

## How to replace an image

1. Export your image at the size in the table below.
2. Save it in the same folder, keeping the same base name — e.g.
   `cover.svg` becomes `cover.jpg`.
3. Update the extension where the image is referenced, then write a real
   `alt` description.
4. Delete the `.svg` placeholder.

Project images are named from the project record, so a cover and its three
gallery plates are described in one place: `src/data/projects.js`, where the
`coverAlt` and `gallery` alt text lives. The components that place them carry a
`REPLACE:` comment, so searching for it finds every one.

```bash
grep -rn "REPLACE:" src/
```

The Behance rail and the Side Quests wall name their images the same way,
from their own records: `src/data/behance.js` and `src/data/sideQuests.js`.
Their plates live in `public/assets/images/behance/` (1600×1200, 4:3) and
`public/assets/images/side-quests/` (1600×1200, 4:3).

**A Behance plate is a crop that moves.** The rail sits the picture behind its
own frame and pans it as the plate crosses the stage, so at any moment about
three quarters of the export is showing and the window travels roughly a
twelfth of the width either side of centre. The shape and the size do not
change — still 1600×1200 — but the composition should: keep the subject, and
anything that has to be read, clear of the outer eighth of the frame. A logo
tight into a corner will leave the plate at one end of the rail and come back
at the other.

**Formats.** Prefer WebP for photography and screenshots (smaller than JPEG at
the same quality); JPEG is a fine fallback. Use PNG only for images that need
hard edges or transparency. Keep each file under about 300 KB.

**Do not change `width` and `height`** on the image unless your replacement
has a different aspect ratio. Those attributes are what stop the page jumping
around while images load.

---

## Project images

Seven projects. Some have a case study and so carry more than a cover; the
rest are covers only, and gain a page if and when they gain a case study.

| Path | Size | Ratio | Used on |
|---|---|---|---|
| `public/assets/images/projects/voepl-website/cover.*` | 1600 × 1000 | 16:10 | Home + case study |
| `public/assets/images/projects/voepl/feed/*.webp` | 480 × 600 and 900 × 1125 | 4:5 | The twelve Instagram posts in the window, a special day and a company post by turns; names in `src/data/voepl.js`. Exported from the owner's Canva in December 2026 |
| `public/assets/images/projects/voepl/mark-all.webp`, `mark-few.webp` | 1792 × 1120 and 1600 × 1500 | — | The V: all 126 published posts, sixteen to a row, and the same twelve again, sharper, four to a row |
| `public/assets/images/projects/voepl/books/*.webp` | 700 and 1400 wide | — | The four catalogues, a file a page |
| `public/assets/images/projects/voepl/banner-*.webp` | 900, 1600 and 2560 wide | — | The product range banner |
| `public/assets/voepl-og.jpg` | 1200 × 630 | — | The VOEPL page's social card |
| `public/assets/images/projects/gem-opalus-identity/cover.*` | 1600 × 1000 | 16:10 | Not used while `cover` on the record points at Cloudinary |
| `public/assets/images/projects/gem-opalus-identity/lockup.webp` | 1500 × 1251 | — | Case study. The symbol and the wordmark, cut out, with the gold of the leaf on PDF page 23. The stone is set in it by its place in the picture (`FACET` in `src/opalus/scene.js`) |
| `public/assets/images/projects/gem-opalus-identity/cert-cover.webp`, `cert-inside.webp` | 900 wide | — | Case study. The two sides of the certificate of authenticity, from PDF page 19; the page writes on its lines |
| `public/assets/images/projects/gem-opalus-identity/signet.webp`, `use-hand.webp`, `use-sign.webp` | 1308, 896 and 1568 wide | — | Case study. The signet ring, the citrine ring on a hand and the shop sign, from PDF pages 25, 16 and 26 |
| `src/fonts/aboreto-*.woff2`, `cormorant-garamond-*.woff2` | latin | — | The Gem Opalus page only. The brand's own typefaces, SIL OFL 1.1, from Fontsource |
| `public/assets/gem-opalus-og.jpg` | 1200 × 630 | — | The Gem Opalus page's social card |
| `public/assets/gem-opalus-brand-identity.pdf` | 27 pages, 12 MB | A4 landscape | Case study. The full guidelines, offered as a download in the facts and at the foot of the page |
| `public/assets/images/projects/amanoya-mascot/cover.webp` | 1600 × 1000 | 16:10 | The project's cover, when `tile` is not set |
| `public/assets/images/projects/amanoya-mascot/stickers/*.webp` | about 600 wide, transparent | — | Case study. Cut from the pose sheets (four poses to a sheet) with a white die-cut edge, so they need a coloured ground |
| `public/assets/images/projects/amanoya-mascot/cake/*.webp` | 566 × 410 and sheets, transparent | — | Case study. The cake that bakes, taken apart from `stickers/anatomy.webp` and the other poses by `scripts/cake-layers.py`; run it again rather than editing these. The crust under the sugar and the pale dough are made by the script, not drawn |
| `public/assets/images/projects/amanoya-mascot/motion/*.mp4`, `*.webp` | 960 × 540 | 16:9 | Case study. Six silent logo loops, each under 400 KB, and a poster for each |
| `public/assets/images/projects/amanoya-mascot/line/*.webp`, `*-still.webp` | 440 × 371, transparent | — | Case study. The 32 animated chat stickers and a still of each one's first frame. Beside each is an `.avif` of the same animation at about a seventh of the size, made by `scripts/sticker-avif.py`, which is what browsers use. Eight load as the section nears and the rest only when sent in the chat |
| `public/assets/images/projects/amanoya-mascot/emoji/*.webp` | 180 × 180, transparent | 1:1 | Case study. Sixteen emoji for the chat |
| `public/assets/amanoya-mascot-og.jpg` | 1200 × 630 | — | The Amanoya page's social card |
| `public/assets/images/projects/flowid-collateral/cover.*` | 1600 × 1000 | 16:10 | Home |
| `public/assets/images/projects/flowid-collateral/banner-*.webp`, `brochure-N-*.webp` | 800, 1280 and 2133 or 1810 wide | 5:6, A4 | Case study. The banner and the four brochure pages. The opening scene draws from the same files. The text differs from the first printing: four typing slips are put right |
| `public/assets/images/projects/flowid-collateral/banner-close.webp` | 1588 × 1667 | — | Case study. The banner's lower right corner (from 60% across and 65% down) at higher resolution, for the last metre of the walk |
| `public/assets/images/projects/flowid-collateral/icons-*.webp` | 1300 × 260, five squares | — | Case study. The same five icons cut from the banner and from brochure page 3, in the brochure's order |
| `public/assets/flowid-og.jpg` | 1200 × 630 | — | The FLOWID page's social card |
| `public/assets/images/projects/wordpress-japan/cover.webp` | 1600 × 1000 | 16:10 | The three doors at night |
| `public/assets/images/projects/wordpress-japan/door-*.webp`, `door-*-pc.webp` | 750 and 1440 wide | — | Case study. Each site on a phone and on a desktop, from the top down, captured from the live site in December 2026; seen behind its noren. The clinic's slider is on its first slide |
| `public/assets/images/projects/wordpress-japan/mark-*.webp` | 640 × 640 | 1:1 | Case study. Each client's own logo as white dye (alpha only), placed on the whole cloth |
| `public/assets/images/projects/wordpress-japan/drawn-*.webp`, `built-*.webp` | 1440 wide | — | Case study. Four parts of the clinic's home page, in the Figma file and on the live site, cut so that they lie on each other |
| `public/assets/japan-og.jpg` | 1200 × 630 | — | The Japan page's social card |
| `public/assets/images/projects/nft-projects/cover.webp` | 1600 × 1000 | 16:10 | The page's opening, two Dinos either side of the cut |
| `public/assets/images/projects/nft-projects/inspiration.webp` | 1024 × 1024 | 1:1 | The first picture as it was made. Not shown itself: `first.webp` is cut from it |
| `public/assets/images/projects/nft-projects/first.webp`, `drawing.webp` | 1200 × 1200 | 1:1 | Case study. The first picture and the drawing, cropped so that the eyes of one lie on the eyes of the other |
| `public/assets/images/projects/nft-projects/stage/*.webp` | 1200 × 1200 | 1:1 | Case study, the opening. Named by the Dino's number; each on its own flat ground, which is `ground` in `src/data/dino.js` |
| `public/assets/images/projects/nft-projects/stage/*-crystal.webp`, `head-mask.webp` | 1200 × 1200 | 1:1 | Case study, the opening. The crystal of each Dino on its own, and the one mask that takes it off any of them: every Dino is the same drawing. Made from the stage pictures |
| `public/assets/images/projects/nft-projects/ink.webp` | 1000 × 1000 | 1:1 | Case study. Not a picture: when each bit of the drawing's line goes down (red) and how much ink there is (green). Must stay lossless |
| `public/assets/images/projects/nft-projects/crowd.webp` | 1800 × 1043 | — | Case study. The crowd artwork from the launch |
| `public/assets/dino-og.jpg` | 1200 × 630 | — | The Dino page's social card |
| `public/assets/images/projects/<slug>/tile.webp` | 1600 × 1000 (stored 2400 × 1500) | 16:10 | Home carousel only. Brand-coloured placeholder with the project's name in white, set in the Amanoya lockup (heavy lowercase Inter, accent full stop, tracked-caps line); logo kept inside the central 4:5. Set by `tile` on the record in `src/data/projects.js` — delete that line to show the project's `cover` again |
| `public/assets/images/projects/ai-video/cover.*` | 1600 × 1000 | 16:10 | Home. Not used while `cover` on the record points at Cloudinary |
| Video posters (optional) | 1600 × 900 | 16:9 | AI video case study. YouTube supplies its own still, so a poster is only needed for Vimeo or a direct file; set `poster` on the video's entry in `src/data/projects.js` |

The AI video page's **videos are not images and are not stored here.** They are
hosted on YouTube (unlisted) or Vimeo and named by id on the `ai-video` record;
see `src/components/CaseVideo.jsx`.

Each cover appears in the **glass carousel** that is the whole of
Selected Work it is cropped from the centre to 4:3 or 4:5 — the strip
alternates, which is where its rhythm comes from — and drawn up to about
500 px tall, so keep the subject away from the left and right thirds or a
portrait slot will cut it. It is also the link to the project, so it has to
read instantly at that size. On the **case study** it runs the full content
width, up to 1264 px. Choose it for both: a cropped detail usually survives
the small size better than a whole squeezed-down screen.

### What each cover wants to be

| Project | Suggested cover |
|---|---|
| 01 VOEPL website | A wide view of the site, or a few key pages together |
| 02 VOEPL visual system | Several touchpoints side by side, so the *system* reads first |
| 03 Safety Dojo | The poster series together, not one poster |
| 04 Digital communication | A grid of posts, showing the visual consistency |
| 05 Search & AI discovery | A structure or hierarchy diagram — better than a screenshot |
| 06 Selected archive | A composite of several earlier pieces |

### The first gallery image is wider

In each gallery the **first** image spans the full width at 16:9, and images two
and three sit side by side. Put your strongest overview first.

---

## Book covers

*Books I've read* sits between Side Quests and Contact. The covers on the strip
itself are drawn in code (`src/books/art.js`). The photographed covers open from
*What I thought*, inside each book. They are delivered from Cloudinary and are
set in `cover` in `src/data/books.js`.

| Book | Cover | Used on |
|---|---|---|
| The Immortals of Meluha | `v1790162147/IM_icierl.png` | Books |
| Metamorphosis | `v1790162147/Kafka_fljx2q.png` | Books |
| Ghachar Ghochar | `v1790162147/Shanbhag_pfom66.png` | Books |
| How I Braved Anu Aunty | `v1790162147/HIBAACAMDC_adzo4d.png` | Books |

The URLs carry no Cloudinary transformation (nothing between `upload/`
and the version), so each cover is served as the original upload, at
its own resolution and without recompression. Keep it that way: the
cover opens at up to 80% of the window height, so it is seen closer
than anything else on the page bar the carousel. To replace one, upload
the new file and change its path in `cover`. Check `alt` still reads
correctly against the picture whenever a cover changes.

The words are all in `src/data/books.js` too: the phrase in the sentence, the
line shown when a book opens, the hint and the review.

A fifth book is more than a new record. Each of the four has its own drawing in
`src/books/art.js` and its own piece of moving type in
`src/books/reading-footnotes.js`, and the bookmark is laid out for four (24
possible orders). Swapping a book means changing those as well.

---

## Site-level assets

| Path | Size | Status |
|---|---|---|
| `public/favicon.ico` | 16 / 32 / 48 | **Done** — the portrait, for a browser tab |
| `public/assets/icon-192.png` | 192 × 192 | **Done** — the portrait, for anything that wants a PNG |
| `public/assets/icon-512.png` | 512 × 512 | **Done** — the portrait, for an Android home screen |
| `public/assets/apple-touch-icon.png` | 180 × 180 | **Done** — the portrait, for an iOS home screen |
| `public/site.webmanifest` | — | **Done** — name, colours and the two icons above |
| `public/assets/og-card-arch.jpg` | 1200 × 630 | **Done** — the portrait under an arc of coins, with *Just a designer.* |
| `public/assets/images/avatar.png` | 128 × 128 (1:1) | **Done** — the mark at the left of the header |
| `public/assets/images/avatar.webp` | 128 × 128 (1:1) | **Done** — the same square as WebP (q85), which the header serves first; re-export it whenever `avatar.png` changes |
| `public/assets/images/portrait.webp` | 1000 × 1250 (4:5) | **Done** — the header's identity-chip artwork, cut from its ground and given room, rather than a second portrait |

`og-card-arch.jpg` is what appears when the site is shared on LinkedIn, Slack or
WhatsApp, for the home page and every project without a card of its own. It must
stay a **PNG or JPEG**, as most link previewers will not render an SVG. They also
keep what they fetched: give a new card a new file name, change it in each page's
`<head>`, then run the page through LinkedIn's Post Inspector.

`avatar.png` is the identity at the left of the header: the portrait, cropped
square around the head and sized down to 128 × 128 — four times the chip it is
drawn in, so it stays sharp on any display, at 23 KB. The chip crops and sizes
whatever it is given, so the file can be swapped for another square crop
without touching anything.

### The icons are the same portrait

There is no separate mark. The four icon files are the *same* square as
`avatar.png` — the head crop of `public/pNG.png` at `(205, 14)`, 873 × 873 —
reduced to each size with Lanczos and reduced to a 256-colour palette, which
is indistinguishable on this artwork and roughly halves each file. The "PG"
monogram that used to be the favicon is gone: one site, one face.

To replace them, crop your new portrait square, then export it at 180, 192 and
512 and as a 16/32/48 `.ico`. Keep the paths — every page's `<head>` and the
manifest name them, and Android reads the two larger sizes from the manifest
rather than from the markup.

`site.webmanifest` also declares `"display": "standalone"`, which is what makes
a saved copy open without browser chrome. Change it to `"browser"` if you would
rather a home-screen shortcut opened in the browser as an ordinary tab.

Its `name` and `short_name` are both **PG**, and that is deliberate. Android
prints `name` under the icon on the launch screen every time a saved copy is
opened — there is no way to ask it not to — and a full name plus a job title
set under a portrait reads as a caption on a face. Initials leave the icon to
carry itself. `apple-mobile-web-app-title` in every page's `<head>` is the same
two letters, for the label under the icon on an iOS home screen. None of this
touches how the site names itself to a reader or a crawler: that is the
document's `<title>`, its Open Graph tags and its structured data, all of which
still say Prathamesh Gaikwad in full.

The portrait is optional. To drop it, delete the `<figure className="about__portrait">`
block in `src/sections/About.jsx`.

---

## Not provided, and deliberately so

**A CV.** There is no CV file, so there is no CV link — a link leading to a
404 is worse than no link. To enable it: save your PDF as
`public/assets/prathamesh-gaikwad-cv.pdf`, then uncomment the row marked
`CV` in the **Elsewhere** list in `src/components/Menu.jsx` — the navigation
panel, which is where every link on the site now lives.

---

## Before you publish

- Check you have the right to publish each piece of client work.
- Redact anything commercially sensitive in screenshots — pricing, unreleased
  products, customer names, internal notes.
- Write real `alt` text. The placeholder alt text describes a placeholder, which
  is useless to a screen reader once the real image is in place.
