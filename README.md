<a href="https://prathameshg.vercel.app"><img src="public/assets/og-image.png" alt="Prathamesh Gaikwad, Brand &amp; Digital Designer" width="100%"></a>

# oh, hi.

This is the portfolio of **Prathamesh Gaikwad**: brand and digital designer, based in Nashik, India, available worldwide.

The home page says *"Just a designer."* This repository contains a physics engine, a wall of rotating bricks and a cake shaped like Mount Fuji. Make of that what you will.

**→ [prathameshg.vercel.app](https://prathameshg.vercel.app)**

---

## The actual work

| | Project | What it is |
|---|---|---|
| 01 | [VOEPL](https://prathameshg.vercel.app/work/voepl-website) | A corporate website for an electronics manufacturer: designed, built, written and still looked after |
| 02 | [Gem Opalus](https://prathameshg.vercel.app/work/gem-opalus-identity) | Logo and full brand identity for a gemstone trader |
| 03 | [Amanoya](https://prathameshg.vercel.app/work/amanoya-mascot) | Fuji-san, a bakery mascot who is both a sponge cake and a mountain. You can poke it |
| 04 | [FLOWID](https://prathameshg.vercel.app/work/flowid-collateral) | A brochure, and an exhibition banner taller than you (2 m × 2.5 m) |
| 05 | [WordPress, Japan](https://prathameshg.vercel.app/work/wordpress-japan) | Client websites for businesses in Japan, from Figma to live |
| 06 | [Dino The Diamond](https://prathameshg.vercel.app/work/nft-projects) | An NFT collection of 10,000 |

## Things to poke

Nobody asked for these. That's why they're good.

- **The loading screen.** Gold coins fall into a glass jar, with real physics. It shows once per session. On a phone, tap to throw in more, or hold to pour.
- **The face, top left.** Point at it. It has opinions, 26 of them.
- **The menu.** Behind it is a wall of a few hundred bricks that turn to draw pictures. Move along the links and the wall changes.
- **The bookshelf.** Move across it and the books lean. Open one for a short review.
- **[Coin Arch](https://prathameshg.vercel.app/play/coin-arch).** Pull a coin, let go. Repeat until you remember you had work to do.
- **[Coin Jar](https://prathameshg.vercel.app/play/coin-jar).** The loading screen, minus the loading.
- **[Gravity Jar](https://prathameshg.vercel.app/play/gravity-jar).** Five rooms, and you only control which way is down.
- **[Fuji-san's chat](https://prathameshg.vercel.app/work/amanoya-mascot).** Send a sticker. It always writes back.

---

## Run it at home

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
| **WebGL2, no library** | The glass carousel (`src/carousel/`) and the brick wall (`src/wall/`) |
| **Matter.js** | Coins behaving like coins |
| **Three.js** | Coin Arch, and only Coin Arch |
| **Upstash Redis** | Two numbers in the footer |

The heavy parts load only when they're needed: the wall when you first open the menu, Three.js on Coin Arch, the loading screen on your first visit.

## House rules

1. **The page works without the show.** Every page is written to real HTML at build time (`scripts/prerender.js`), so it reads fine with JavaScript off.
2. **CSS owns the resting state.** An animation may only move something away from where the stylesheet put it, and back again.
3. **Less motion means less motion.** Ask your device for reduced motion and there's no loading screen and no scroll animation.
4. **Scroll animation is for wide screens.** Below 62rem it isn't even downloaded. The one condition lives in `src/animations/core.js`.
5. **One effect, one file.** They're all in `src/animations/`, and each cleans up after itself.

## Where things live

| Path | What's in there |
|---|---|
| `index.html`, `work/`, `play/`, `404.html` | One HTML file per page, each with its own title, description and social card |
| `src/App.jsx` | The home page: hero, Work, Behance, About, Side Quests, Contact |
| `src/sections/` | Those six, one file each |
| `src/CaseStudy.jsx` | The frame every project page shares |
| `src/case-studies/` | What each project page says |
| `src/data/` | Projects, side quests, books, stickers, the page list and the 26 opinions |
| `src/components/`, `src/hooks/` | The shared parts, and what makes them move |
| `src/preloader/` | The loading screen, which is also Coin Jar |
| `src/arch/`, `src/gravity/` | Coin Arch and Gravity Jar |
| `src/styles/style.css` | The design system: type, colour, grid, everything |
| `api/presence.js` | The only code that runs on a server |
| `public/` | Images, icons, the résumé, `sitemap.xml`, `robots.txt` |
| `game/` | The original brief and source artwork for the coin games. Not part of the site |

`src/motion/` and `src/components/Reticle.jsx` are parked: written, not in use. *I'll fix it later.*

**Adding a project?** It needs a record in `src/data/projects.js`, its words in `src/case-studies/`, a slug in `src/data/pages.js`, an HTML file in `work/` and a line in `public/sitemap.xml`. Then see [CONTENT-TODO.md](CONTENT-TODO.md) for what's unfinished and [ASSETS.md](ASSETS.md) for image sizes.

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

---

## Say hi

[prathameshg83800@gmail.com](mailto:prathameshg83800@gmail.com) · [LinkedIn](https://www.linkedin.com/in/prathamesh-gaikwad-224734171) · [Behance](https://www.behance.net/prathamgaikwad1)

There's no open-source licence here, and the client work belongs to the clients. Look around and borrow ideas, but please ask before using the artwork.

*Made from curiosity. There's probably a prototype.*
