# Content still needed

Several visible placeholders are live on the site. Each is marked in the page with
a dashed outline and a `⌇` symbol, and carries a `data-todo` attribute so you
can find it:

```bash
grep -rn "data-todo" src/
```

Nothing on this list has been guessed or filled in on your behalf.

---

## 1. Behance projects — done

The rail shows six real projects, each linking to its own Behance page. To swap
one, edit its record in `src/data/behance.js` and save a 1600×1200 cover in
`public/assets/images/behance/`. The list order is the order on the rail. Read
"A Behance plate is a crop that moves" in ASSETS.md before cropping a cover.

---

## 1b. Side quests — two hidden until their pictures are ready

Bloomkeep, Nashik Tourism, FLOWID, reimagined and Coin Jar are live, in a grid of
two by two. "Illustration doodles" and "AI experiments" are still in
`src/data/sideQuests.js` with `hidden: true`, so they are not on the page. To show
one, give it a real title, note, 1600×1200 cover and link, then delete its
`hidden` line. `href: null` renders a plate with no link. The filter above the
grid comes back by itself once there is more than one `family` to choose from.

---

## 2. Case studies for the new carousel projects

Seven projects are in `src/data/projects.js`, and all seven have a case study
page written. Six are live; `ai-video` is hidden until its videos are ready.

**The Amanoya page's wording needs a read by the owner.** The names on the
stickers, what Fuji-san says when poked, and the four notes on how the cake maps
to the mountain were written from the pictures, not from a brief. They are all in
`src/data/fujisan.js`. The role and deliverables are on the project's record.
Fuji-san's answers in the chat, and the Japanese on the stickers with its English
meaning, are in `src/data/fujiline.js`. Ask a native reader to check the Japanese
before the set is offered on LINE.
The Japanese page is in `src/data/amanoya.ja.js` and needs a native read before it
goes live. Two things to ask Amanoya: how the shop's name is written in Japanese
(it is left as "Amanoya"), and whether the mascot is ふじさん in hiragana.
The sheep on the 今年もよろしく sticker is the zodiac animal for 2027 only.

**FotoLib Kyoto, Kuwahara Lab and the VOEPL pages are now captured from the live
sites** (Nov 2026), at 3× for the phone-width FotoLib crops and 1440 px for
desktop, so nothing on them is soft any more and the Japan case study has a
Kuwahara Lab block. If a client redesigns its site, re-capture; the plates live in
`public/assets/images/projects/wordpress-japan/` and `voepl-website/`.

**The NFT project's cover is a stand-in.** `nft-projects/cover.webp` is the
Dino The Diamond artwork, the original on its flat grey. It was the artwork centred on flat grey (800px square in a
1600×1000 frame, so the card can crop it to either shape). The page text is
the owner's own wording, lightly punctuated. Replace the cover with a real
1600×1000 upload and `cover` on the record with its Cloudinary path.

**The AI-assisted video page is hidden until the videos are ready.** It is not built, not in the sitemap, and not in the home carousel (`carousel: false` on its record). To bring it back, add 'ai-video' to `slugs` in `src/data/pages.js` and its `<url>` entry to `public/sitemap.xml`; delete `carousel: false` as well to put it in the carousel. The page, its facts
and its layout are done; the three video slots are labelled placeholders
(`data-todo="ai-video-01"` and so on). Upload each video to YouTube (unlisted
is fine) or Vimeo, then in `src/data/projects.js`, on the `ai-video` record,
set each entry's `id` to the video's id (the part after `v=` in a YouTube URL),
and write its real `title` and one-line `note`. Add or remove entries to match
how many there are. Do not commit the video files themselves. Two more things
from the same record: replace the cover with a frame from one of the videos
(1600×1000, on Cloudinary), and confirm with VOEPL that the HSE videos may be
shown publicly. An unlisted video can still be opened by anyone who has the
link, and this page is that link.

Giving one a case study is three edits made together:

| File | What to add |
|---|---|
| `src/data/projects.js` | the `href`, plus `lead`, `meta`, `go`, `facts`, `gallery`, `coverCaption`, `next` — copy the shape from `voepl-website` |
| `src/case-studies/index.js` | the written body, keyed by slug |
| `src/data/pages.js` | the slug, so the page is built and prerendered |

A block's body can be pictures alone — FLOWID (`flowid-collateral`) is
written that way — and a record with `caseCover: false` skips the 16:10
cover, for a project whose first picture must not be cut.

A project can also be pointed at something that already exists instead —
an external URL is a valid `href` — in which case only the first edit is
needed.

Replace the placeholder cover in `public/assets/images/projects/<slug>/`
at the same time. The six new ones ship labelled placeholders, exactly as
the projects before them did.

---

## Decisions I made that you should confirm

**FLOWID photograph proportions.** The page reserves room for each picture
before it arrives, from `w` and `h` on the FLOWID record in
`src/data/projects.js`. The banner (2 m × 2.5 m, 4:5) and the brochure's A4
pages are known; the three expo photographs are a mix of portrait and
landscape and were not measured, so they are reserved as portrait 3:4.
Nothing is cropped or stretched if that is wrong — the block measures each
photograph when it arrives and lays the three out from their real shapes —
but entering each one's real `w` and `h` stops the page moving as they
arrive.

**Email.** The site uses `prathameshg83800@gmail.com`, taken from the old
repository. Your work address was not used — a portfolio should outlive a job.

**Résumé and phone number.** The résumé PDF, with its phone number, is published at
`public/assets/Prathamesh-Gaikwad-Resume.pdf` and linked from the Contact section
and the menu, at your request. The number is not written anywhere else on
the site or in the structured data. To update the résumé, replace that file.

**Location.** "Nashik, India" in Contact and structured data; "Based in India"
in the hero, per your brief.

**Twitter/X removed.** The old link pointed at `twitter.com/yourusername`. Add a
real one in the Contact section if you have an account worth showing.

**GitHub contribution graph — kept, but reframed.** You asked for this section
back after the first build. It lives inside the **About** band, in a block
titled *In Practice* under the heading "I build what I design", rather than as
a bare "GitHub Activity" block.

The reason for the reframing: a contribution graph is the single most recognisable
*developer*-portfolio signal, and your brief was explicit about not reading as a
software engineer. Framed as evidence that you implement your own designs, it
argues for you as a designer who can build — which is an advantage for UI/UX and
web design roles. Framed as "GitHub Activity", it invites a hiring manager to
read you as an engineer and judge the graph on engineering terms.

Two things to know about it:

- The image comes from `ghchart.rshah.org`, a third party. If it goes down, the
  figure hides itself instead of showing a broken image. It also means every
  visitor's browser makes a request to that service.
- The chart is drawn on a permanently light panel in both themes, because its
  empty-day squares are near-white and would glare against the dark palette.

To remove it, delete the `<section className="sub" id="practice">` block in
`src/sections/About.jsx`. Nothing else needs renumbering — the bands are numbered
01–06 in page order, not by how many blocks each one holds.

---

## Removed as inaccurate

For the record, everything below was in the old repository and is now gone.
None of it was carried forward in any form.

**Job history**
- "Senior Executive" at VOEPL — wrong title
- "Software Engineer" at "Previous Company"
- "Junior Developer" at "First Company"

**Fabricated achievements**
- AWS cloud infrastructure, "reducing costs by 30%"
- Node.js/Express REST APIs
- CI/CD pipelines, "reducing deployment time by 60%"
- Database optimisation, "improving response times by 40%"
- "Mentored a team of 5 junior developers"
- React + Tailwind interfaces, "85% code coverage"

**Fabricated education**
- MSc Computer Science, "University Name", GPA 3.8/4.0
- BTech Computer Engineering, "College Name", Dean's List

**Fabricated certifications**
- AWS Solutions Architect Associate
- Google Professional Cloud Developer
- "Hackathon Winner — XYZ Hackathon 2021"

**Fabricated projects**
- Project Alpha, Project Beta, Project Gamma

**Other**
- Spanish listed at "Intermediate" — unverified, and the percentage bars it used
  are ruled out by the brief
- Skill cloud: Python, TypeScript, React, Node.js, SQL, Docker, AWS, CI/CD —
  all positioning you as a software engineer
- `twitter.com/yourusername`, `your.email@example.com`
- "I design Stuff." as the bio
- "Built with ❤️"

**Education, certifications and languages have no section.** The résumé PDF is the place for them; the site only links to it.