prathameshgaikwad123.github.io

Portfolio of **Prathamesh Gaikwad** — brand and digital designer.
UI/UX · Web · Brand · Digital Experiences.

Live at <https://prathameshg.vercel.app/>, the main address. The copy at
<https://prathameshgaikwad123.github.io/> names it as canonical.

---

## Running it

```bash
npm install
npm run dev      # development server
npm run build    # production build into dist/
npm run preview  # serve the production build
```

React with Vite, and four kinds of motion that never overlap.

**Framer Motion** handles component motion — anything that answers a pointer,
a focus ring or a press. Its shared patterns live in `src/motion/`. One thing is
built on it: the reticle, the register mark that follows the pointer over the
site's pictures (`src/components/Reticle.jsx`). It is the only spring on the
site, and the library is fetched rather than imported — `lazy()` behind a gate
that asks for a fine pointer and a reader who has not asked for less motion, so
a phone never downloads it. `vite.config.js` already gave it a chunk of its
own.

**GSAP with ScrollTrigger** handles scroll choreography — anything whose
progress is the reader's own progress down the page. Every effect is one file
in `src/animations/`, and every one of them is written against the same rule:
the stylesheet holds the resting composition, and the effect may only move
things away from it and back. Nothing on the page depends on an animation
having run.

**WebGL2, by hand**, draws two things, and neither pulls in a library. The
glass carousel at the top of Selected Work is in `src/carousel/`, and every
constant in it was measured off a recording rather than chosen —
`src/carousel/config.js` says what each number was fitted against, and
`src/carousel/warp.js` explains the one piece of the maths that is not obvious.

The other is the wall in the navigation panel, in `src/wall/`: a few hundred
bricks that turn about their long axis, with a paper face, an ink face a
quarter turn on and a glazed face behind. A brick stopped part way shows some
of each, so the wall draws in greys — a word in Google Sans, a pen path, the colours
of the project tiles. The rows of the navigation are its
switches: the row under the pointer turns the wall to what is behind that row.
It is one instanced draw and a shadow pass, every brick turns on a spring, and
the head of `src/wall/index.js` says who gets to tell it what. None of it is
in any page's first load — the chunk is fetched the first time the panel
opens.

**Plain DOM transforms** drive the second moving strip: the plate rail in
Selected Behance Work (`src/hooks/usePlateRail.js`). It has no library at all —
one transform per plate per frame, written straight to the element — and it
borrows the carousel's scroll model (`src/carousel/scroll.js`) rather than
copying it, so the two strips coast with the same weight. The plates stay real
links in the document the whole time, which is what the wrap is arranged
around; see the head of the hook.

No two of the four ever touch the same element. Where the boundary matters it
is written down at the point it matters — the top of stylesheet sections 9 and
9.1.

## Structure

| Path | What it is |
|---|---|
| `index.html`, `work/*.html`, `404.html` | One HTML entry per published page. Each carries its own `<head>` — title, description, canonical, Open Graph, structured data — and the small script that settles the theme and the intro before the first paint. The body is a mount point. |
| `src/App.jsx` | The home page: hero, then five bands — Selected Work, Selected Behance Work, About, Side Quests, Contact. One scrolling document; each band is an anchor (`/#work`, `/#behance`, …). Four of the five are in the navigation panel; Behance is arrived at by reading. |
| `src/CaseStudy.jsx` | The shell every case study shares. |
| `src/CoinJar.jsx` | The playable Coin Jar at `play/coin-jar.html`. The scene is the preloader's engine in its play mode (`mountJar` in `src/preloader/engine.js`); the preloader itself never enters that mode. |
| `src/CoinArch.jsx`, `src/arch/` | Coin Arch at `play/coin-arch.html`, which the Coin Jar card in Side Quests opens: a loop of 3D coins on an arch, each on its own elastic. `arch.js` is the scene, in Three.js, loaded only by that page; the numbers worth tuning are in `FEEL` at its top. |
| `src/GravityJar.jsx`, `src/gravity/` | Gravity Jar at `play/gravity-jar.html`: the page, the engine, the five rooms (`rooms.js`, plain data) and the input (mouse, touch, tilt, keys). The player only sets the direction of gravity. |
| `src/sections/` | The six bands of the home page. |
| `src/components/` | The masthead's two plates, the navigation panel fixed under the page, the overlay that travels with the page, the loader, the glass carousel's document half, the plate rail's, the image lightbox, the reticle, the grid overlay, the shared page furniture. |
| `src/carousel/` | The glass carousel: the virtual axis, the scroll model, the warp table, the shaders and the WebGL2 renderer. No dependencies. |
| `src/wall/` | The wall in the navigation panel: the bricks and their springs, the pictures it is told to draw, the crew that lays it, the shaders and the WebGL2 renderer. No dependencies. |
| `src/case-studies/` | The written body of each case study. |
| `src/data/` | Project records, site constants, the page list. |
| `src/hooks/` | Theme, scroll chrome and the section spy, the navigation's state and its reveal choreography, what the identity chip says when it is pointed at, entrance reveals, the carousel's frame loop and input, and the plate rail's. |
| `src/motion/` | The Framer Motion foundation: `fade`, `fadeUp`, `stagger`, `imageReveal`, and the `Reveal` wrapper. |
| `src/animations/` | The scroll system. `core.js` is the loader, the one media condition and the shared helpers; every other file is a single effect. See below. |
| `src/styles/style.css` | The single stylesheet, and the design system: tokens, twelve-column grid, UI language, motion. Google Sans for everything. |
| `public/` | Assets served as-is: images, the icon set cut from the portrait, `site.webmanifest`, `robots.txt`, `sitemap.xml`. |
| `scripts/prerender.js` | Writes each page's markup into its built HTML file. |
| `api/presence.js` | The only server-side code the site has: the live-presence counter behind the footer. See below. |

The site is built as separate documents rather than one client-routed page.
That keeps the published URLs exactly as they are, and it keeps the
cross-document view transition on the project covers — which is a navigation,
not a state change.

Every page is written to static HTML at build time and picked up again in the
browser, so with JavaScript disabled the page is still a complete, readable
document — the entrance motion and the travelling preview plate are
enhancements, and each project keeps its preview image in the flow.

Navigable, too, and that rests on one attribute: the panel's `inert` is
written on the client rather than into the markup, so the prerendered
document ships a navigation whose links work. Without it the panel would
arrive readable and dead, and since the header carries no section list of its
own, that would be the whole of the site's navigation gone. `src/components/Menu.jsx`.

## The scroll system

The spine, in scroll order. Each line is one file in `src/animations/`, one
block in the stylesheet, and one section of the page.

| # | Section | Effect | File |
|---|---|---|---|
| 1 | About | One paragraph filling word by word as it is read | `wordReveal.js` |
| 2 | About | The one hand-drawn annotation — an entrance, not choreography, so it lives in `useReveal` and costs no library | *(stylesheet §6)* |
| 3 | Work | Six covers as one rigid strip behind a pane of glass: neutral across the middle, refracting hard at the rims | `src/carousel/` *(WebGL2)* |
| 4 | Work | Every cover a link: the card under the pointer is found by taking the click back through the lens | `src/carousel/layout.js` |
| 5 | Behance | Six plates as one endless rail, thrown by hand, each picture lagging its own crop — and drifting with the page's own scrolling while the section is on screen | `src/hooks/usePlateRail.js` |
| 6 | Contact | The last band arriving as a contained panel and opening to the edges | `closePanel.js` |
| 7 | Work · Behance · About · Contact | Each band's opening statement arriving a line at a time out of a mask | `lineReveal.js` |
| 8 | Case study | The same ending as the home page: the plate at the foot of the page arriving as a panel and opening out | `closePanel.js` *(reused)* |

Three rules hold the whole thing together, and they are worth knowing before
changing any of it:

1. **The stylesheet owns the resting state.** An effect may only move an
   element away from where CSS already put it, and back. That is one fallback
   covering three cases — reduced motion, a script that never arrives, and the
   prerendered document — rather than three separate ones.
2. **One condition, in one place.** `RUNS` in `core.js` is the only answer to
   "does the scroll system exist here", and the stylesheet asks the same
   question in the same words. Below 62rem, or for a reader who has asked for
   less motion, no timeline is built and ScrollTrigger is never fetched. GSAP
   core still is, on every page at every width, because the navigation's own
   loader asks for it — which is why the two loaders are separate.
3. **One file per effect, and `mm.revert()` cleans up after it.** Every
   timeline is built inside a `gsap.matchMedia` scoped to its own section, so
   unmounting — or the condition ceasing to match — removes every trigger and
   every inline style it wrote.

To tune, change `end`, `scrub` and `ease` in one file at a time, and the
distances in the tokens at the top of the stylesheet. To add an effect: a new
file in `src/animations/`, a `useScrollEffect(...)` call in its section, and a
resting state in the stylesheet first.

## The small instruments

Four things that are chrome rather than content, and are worth knowing about
because none of them is discoverable by reading the markup.

**The folio.** The line across the top of the window still fills with the
reader's progress, but it carries one tick per band now — placed at the scroll
position where that band becomes the one being read — and a running head in the
left margin names it: `03 — About`. Both are written straight to the DOM by
`src/hooks/useChrome.js`, from the bands' own tags, so the names cannot drift
out of step with the page. The running head is shown from 75rem, where the
margin is wide enough to hold it, and hidden while the navigation is open. A
case study has no bands, so it has no folio.

**The reticle.** Over a picture — the carousel, a Behance plate, a side quest, a
portrait, a case study's figures — the pointer carries the same crop mark the
stylesheet draws on every frame, and it says `Open` where the picture leads
somewhere. Over everything else there is no reticle at all. It is differenced
rather than painted (`--invert`, section 1), because it has to be legible over
photographs nobody has chosen yet.

**Press `G`.** The grid the page is set on, drawn over it: twelve columns, the
gaps, and the two edges where the shell stops. It is built from the layout's own
`.shell` and `.grid` rather than from a picture of them, so it cannot disagree
with the real thing. Nothing on the page advertises it. The state is kept for
the session, because the reason to have it open is to walk the site with it.

**The theme wipe.** The toggle swaps the theme inside a view transition, with
the new theme revealed by a circle opening from the button itself. It stands
down where the API is missing, where a transition is already running, and for a
reader who has asked for less motion — all three fall back to the instant swap
the site has always had. A theme that changes because the operating system
changed is not wiped: there is no point on the page for the circle to open from.


## The presence line

The last line of both footers says how many people are reading the site
right now and how many have ever opened it. It is the only thing on the
site that is not a static file, and the only thing that changes without
a gesture.

| Piece | What it does |
|---|---|
| `api/presence.js` | One serverless function. One `EVAL` per request against Upstash Redis: sweep the sessions older than the window, refresh this one, count what is left, and claim a footstep if this session has never been seen. |
| `src/hooks/usePresence.js` | The browser half. An anonymous id per tab, a heartbeat every twelve seconds, and nothing at all while the tab is not being looked at. |
| `src/components/Presence.jsx` | Two lines of the footer's own micro type, rendered only once there is a real answer. |
| stylesheet §13 | `.presence`, and the one repeating animation on the site. |

**It is off until it is configured, and off is not broken.** Without a
usable store the endpoint answers 503, the hook's first request fails,
and the footer renders exactly as it always has — no placeholder, no
zero, no gap. The same is true of a build served from somewhere with no
`/api` at all, which is what GitHub Pages is.

**Off is not silent, though.** `GET /api/presence` is a health check
meant to be opened in a browser: it either names the variable it took
its credentials from and returns the two current numbers, or it says
which variables it looked for and which it can actually see. The same
answer reaches the browser console on any page where the line does not
appear. Variable *names* are named; a value never is.

**The credential names are discovered, not assumed.** Upstash writes one
pair, Vercel's integration has written another, and a marketplace
connection can be given a prefix of its own. `api/presence.js` takes any
`<PREFIX>_REST_URL` with a matching `<PREFIX>_REST_TOKEN` beside it (or
the `_REST_API_` form), preferring a real `.upstash.io` host, then
Upstash's naming, then Vercel's. A `redis://` url is the TCP endpoint
and is not one of these — the REST pair is what this needs.

**No personal data is involved.** The id is sixteen random bytes the
browser makes up for itself and forgets when the tab closes. No address,
no header and no fingerprint is read, stored or logged, and the two
numbers the endpoint returns are the whole of what comes back.

Copy `.env.example` for the variable names. `UPSTASH_REDIS_REST_URL` and
`UPSTASH_REDIS_REST_TOKEN` are the two that matter; the other two are for
the arrangement where the pages and the function are not on the same
origin.

## Deployment

`.github/workflows/deploy.yml` builds on every push to `main` and publishes
`dist/`. GitHub Pages must be set to **Settings → Pages → Build and deployment
→ Source: GitHub Actions** for it to take effect.

GitHub Pages serves files and nothing else, so the presence endpoint cannot
run there. `vercel.json` is what makes the same repository deploy on Vercel,
where it can. Three lines, and each of them is load-bearing:

- `buildCommand` — Vercel's Vite preset would run `vite build` alone, which
  is the client bundle without the SSR pass or the prerender step behind it.
  The published pages would arrive as an empty mount point.
- `outputDirectory` — the same value the preset would infer, written down.
- `cleanUrls: true` — pages are linked without `.html`, as `/work/<slug>`.
  GitHub Pages answers that address on its own; Vercel needs this setting,
  which also redirects the old `/work/<slug>.html` links, the résumé's among
  them. Every canonical, `og:url` and `<loc>` in `sitemap.xml` is written
  without the extension, so a new page should be too.

The two arrangements that work, and what each needs:

**Everything on Vercel.** Set `UPSTASH_REDIS_REST_URL` and
`UPSTASH_REDIS_REST_TOKEN` in the project's environment variables and
redeploy — Vercel does not hand new variables to a function that was built
before them. Nothing else is needed: the pages and `/api/presence` are on
one origin. This is the site's main address: the canonical URL, `og:url`,
the social images, the JSON-LD `@id`s, `robots.txt` and `sitemap.xml` all
name `prathameshg.vercel.app`, on both hosts. A custom domain would mean
rewriting all of them.

**Pages here, endpoint on Vercel.** Add `PRESENCE_ALLOWED_ORIGIN` to the
Vercel project so the function answers this origin, and set the repository
variable `VITE_PRESENCE_ENDPOINT` (Settings → Secrets and variables →
Actions → Variables) to the function's absolute URL so the Pages build
knows where to ask. Both are already wired; they are simply unset.
