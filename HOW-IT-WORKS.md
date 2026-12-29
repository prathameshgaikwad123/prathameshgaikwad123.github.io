# How it works

The technical notes. The fun version is the [README](README.md).

## Running it

You need Node 20.19+ or 22.12+.

```bash
npm install
npm run dev      # development server
npm run build    # production build, into dist/
npm run preview  # look at the production build
```

No keys or accounts needed. The visitor counter in the footer simply stays hidden.

## What it's made of

| Ingredient | What it does here |
|---|---|
| **React + Vite** | The pages. Each one is its own HTML document, not a single-page app |
| **One stylesheet** | Plain CSS, about 5,000 lines. No UI kit |
| **GSAP** | Scroll animation, the menu and the loading screen |
| **WebGL, no library** | The glass carousel (`src/carousel/`), the cake (`src/amanoya/`), the exhibition hall (`src/flowid/`), the crystal and the drawing (`src/dino/`), and the V made of posts (`src/voepl/`) |
| **Matter.js** | Coins behaving like coins |
| **Three.js** | Coin Arch and Coin Cards |
| **Upstash Redis** | Two numbers in the footer |

The heavy parts load only when they're needed: Three.js on Coin Arch and Coin Cards, the loading screen on your first visit, the jar in the menu when you first open it. The loading screen's empty jar is in the page itself, so it is there at the first paint, and the build lists what the rest of it needs so that it is all asked for at once (`scripts/prerender.js`). It can be skipped (the button, Escape, or scrolling), and it is left out if it could not start within six seconds. It plays once; after that the same jar stands in the menu beside the time and gets a coin each time the clock turns to a new minute while you're here (counted in your own tab, sent nowhere), and runs only while the menu is open.

## House rules

1. **The page works without the show.** Every page is written to real HTML at build time (`scripts/prerender.js`), so it reads fine with JavaScript off.
2. **CSS owns the resting state.** An animation may only move something away from where the stylesheet put it, and back again.
3. **Less motion means less motion.** Ask your device for reduced motion and there's no loading screen and no scroll animation.
4. **Scroll animation is for wide screens.** Below 62rem it isn't even downloaded. The one condition lives in `src/animations/core.js`. The exceptions are the walk on the FLOWID page and the V and the banner on the VOEPL page, which are the content rather than an effect.
5. **One effect, one file.** They're all in `src/animations/`, and each cleans up after itself.

## Where things live

| Path | What's in there |
|---|---|
| `index.html`, `work/`, `play/`, `404.html` | One HTML file per page, each with its own title, description and social card |
| `src/App.jsx` | The home page: hero, Work, Behance, About, Side Quests, Books, Contact |
| `src/sections/` | Those seven, one file each |
| `src/CaseStudy.jsx` | The frame every project page shares |
| `src/case-studies/` | What each project page says |
| `src/data/` | Projects, side quests, books, stickers, the page list and what the face in the corner says |
| `src/components/`, `src/hooks/` | The shared parts, and what makes them move |
| `src/preloader/` | The loading screen, which is also Coin Jar, the jar in the menu and Coin Clock |
| `src/books/` | *Books I've read*: a custom element with its own styles, its drawings and the printable bookmark |
| `src/amanoya/` | The cake you can bake, on the Amanoya page. Its layers come from `scripts/cake-layers.py` |
| `src/voepl/` | The VOEPL page's two scenes, both drawn by the graphics card so the page itself is never repainted while they run: the company's V made of every Instagram post, which breaks open and lands a dozen in the window (`mark.js`), and the banner, whose product names turn the lights to one product (`lights.js`). When they run is in `src/case-studies/voepl-website.jsx`; what they show is in `src/data/voepl.js` |
| `src/dino/` | The Dino The Diamond page: the slanted cut between two Dinos in the same pose (`useCut.js`), the crystal that breaks and grows again (`crack.js`, all on the graphics card), and the first picture that becomes the drawing as the page is scrolled (`draw.js`). The Dinos are in `src/data/dino.js` |
| `src/japan/` | The Japan page's noren, the cloth over each door (`noren.js`): points joined by threads, worked out on the processor and drawn by the graphics card. The street's light follows the hour in Japan (`src/case-studies/wordpress-japan.jsx`) |
| `src/opalus/` | The Gem Opalus page's stones. There are no pictures of them: `gem.js` follows light through a cut stone on the graphics card, `stones.js` has the six cuts as planes with each mineral's real optics, and `scene.js` puts the chosen one large on the page, in the top of the letter, on its certificate and in its box |
| `src/flowid/` | The FLOWID page's opening, one shot from across a hall to the hand: the hall and the walk (`walk.js`) and the brochure that ends in your hand (`leaf.js`). Where you stand and what each stop says are in `src/data/flowid.js` |
| `src/arch/`, `src/gravity/` | Coin Arch and Gravity Jar |
| `src/cards/` | Coin Cards: the ribbon, and what moves on each card |
| `src/tender/` | Not legal tender: a heap of coins, each a saying about money taken literally, each opening into its own full-screen world. `list.js` names them, `worlds/` has one file each, `host.js` is what a world is given to work with, `gl.js`, `glsl.js` and `sound.js` are shared, `coins.js` and `pile.js` are the front page, `app.js` is the way in and out, `session.js` is what the visit remembers (in the tab only) |
| `src/Play.jsx` | The four coin games side by side: moving between them slides, and only one runs at a time |
| `src/styles/style.css` | The design system: type, colour, grid, everything |
| `api/presence.js` | The only code that runs on a server |
| `public/` | Images, icons, the résumé, `sitemap.xml`, `robots.txt` |
| `notes/coins/` | Where Coin Cards and Not legal tender stand, what is still open, the briefs and the test tools. Not part of the site |
| `game/` | The original brief and source artwork for the coin games. Not part of the site |

`src/motion/` and `src/components/Reticle.jsx` are parked: written, not in use.

**Adding a project?** It needs a record in `src/data/projects.js`, its words in `src/case-studies/`, a slug in `src/data/pages.js`, an HTML file in `work/` and a line in `public/sitemap.xml`. Then see [CONTENT-TODO.md](CONTENT-TODO.md) for what's unfinished and [ASSETS.md](ASSETS.md) for image sizes.

**The Japanese pages** (`work/amanoya-mascot-ja.html` and `work/wordpress-japan-ja.html`) are the English pages with their words swapped. Each one's words are in `src/data/amanoya.ja.js` or `japan.ja.js`, keyed by the English, with what is round every page in `around.ja.js`, and the build warns about any it can't find while writing the page. The slugs are listed in `src/data/pages.js`, and `inJapanese` on a project's record puts the link on the English page. Their font is cut down to the characters used, so run `scripts/subset-ja-font.py` after adding a new kanji.

## The footer that counts people

The last lines of the footer say how many people are here now and how many visits there have been. If it's only you, it says *"Just you, for now."*

- **What it knows about you:** a random id that your browser makes up for that tab. No name, no cookies, no fingerprint.
- **How it works:** while you're looking at it, the page checks in every 12 seconds (`src/hooks/usePresence.js`), and `api/presence.js` counts everyone seen in the last 30.
- **If it can't connect:** the lines never appear, and nothing else changes. Open `/api/presence` to see what's wrong.

## Deployment

Every push to `main` goes to two places:

| Where | Role |
|---|---|
| [prathameshg.vercel.app](https://prathameshg.vercel.app) | The main address, with the visitor counter |
| [prathameshgaikwad123.github.io](https://prathameshgaikwad123.github.io) | A copy, which tells search engines that Vercel is the original |

**Vercel.** Three settings in `vercel.json` matter:

- `buildCommand` runs the whole build. Vercel's own default skips the step that writes the HTML, and the pages would arrive empty.
- `outputDirectory` is `dist`.
- `cleanUrls` gives `/work/amanoya-mascot` instead of `/work/amanoya-mascot.html`, and redirects old links. The résumé uses some, so leave it on.

The counter needs `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` in the project's environment variables. Redeploy after adding them. [`.env.example`](.env.example) explains the rest.

**GitHub Pages.** `.github/workflows/deploy.yml` builds and publishes `dist/`. Set **Settings → Pages → Source** to **GitHub Actions**. Pages can't run server code, so the counter stays hidden there. To show it, set `PRESENCE_ALLOWED_ORIGIN` on Vercel and the repository variable `VITE_PRESENCE_ENDPOINT` to the full address of `/api/presence`.

**Changing the domain?** The address is written into every page's `<head>`, `sitemap.xml`, `robots.txt` and `src/GravityJar.jsx`. Search for `prathameshg.vercel.app` and change them all together.
