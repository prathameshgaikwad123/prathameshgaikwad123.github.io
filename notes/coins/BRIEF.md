# Not legal tender: the brief

## What it is
A new page on a designer's portfolio (Prathamesh Gaikwad, brand designer, Nashik, India): `/play/not-legal-tender`.
It is a React shell with plain JS engines, built by Vite. India prints its banknotes in Nashik, where the owner lives. These coins are not from there.

A heap of strange coins. **Every coin is a saying about money, taken far too literally**, and every coin opens into its own world that fills the screen. The heap, the way in and out, the sound button and the "next" coin in the corner are there already.

The owner asked for: bold, abstract, playful, strange, cinematic; different art styles, materials, moods and typography; trails that feel alive; things that react in ways you do not expect; hidden details; motion with personality; "wait, we can do that too?" One incredibly simple idea can beat twenty effects. It is posted publicly, so it must be original: do not imitate a known demo, brand campaign or website.

## The look
- Yes: gloss, big confident shapes, perfect smooth curves, deep red (#cb132f), real-looking gold, bold clean type, things that feel physical, dry humour, sound, one big idea to a screen.
- No: italics, serifs or script type; anything that looks like a template, a stock effect or somebody else's work; scratch-card reveals; timid compositions, clutter, tiny decorative labels, neon gradients, glassmorphism, particles for the sake of it.
- It is judged in two seconds, from a screenshot, at full screen. A world must look like a finished poster BEFORE anyone touches it, and must be big: the main thing fills most of the screen and may run off its edges.

## What makes a world good enough
1. **The idea is the saying.** Someone who knows the saying should smile within three seconds. If a detail does not serve the joke, cut it.
2. **It is alive before it is touched.** It arrives in its own way (about a second), then idles with character. Never a still picture waiting.
3. **It answers the hand at once** (the very next frame), physically: weight, springs, overshoot, friction. No linear moves, no stock ease-in-out.
4. **It goes somewhere.** First touch, then it builds, then a payoff that changes the scene, then something unexpected afterwards. And it can be done again.
5. **One thing to find by accident.**
6. **It sounds right.** Use the sound box. Sounds are physical, short and quiet enough to live with, and follow what the hand does. Musical notes come from sound.note(i), so nothing ever clashes.
7. **It looks made by an art director**: one strong composition, few colours, real light and shadow, crisp edges, type used at scale. Check spacing and alignment by eye. If something looks cheap, remove it or do it properly.

## Words
The name is set in the site's bold sans by default. The voice is dry, warm, short and concrete, like a friend who is a bit funnier than you expected. Sentence case, full stops. Use ’ not '. Indian money: host.rupees(150000) gives ₹1,50,000. No exclamation marks, no emoji, no italics, no dashes used as decoration, no "Click here", no marketing words, no lists of three. Never explain the joke. The line under the name (host.say) is the narrator: it changes as things happen, a few words at a time, and never faster than it can be read (about 1.5 s apart). Lines given in a world's brief are good; you may improve on them, in the same voice.

## How a world is built
One file `src/tender/worlds/<id>.js` whose default export is `(host) => controller` (it may be async), and one `src/tender/worlds/<id>.css` which it imports (`import './<id>.css'`), every rule in it starting with `.w-<id>`.
READ THESE FIRST, they are short and commented: `src/tender/host.js` (everything you are given), `src/tender/gl.js` (WebGL2 helper), `src/tender/glsl.js` (noise, the studio light and the gold, red and chrome metals, the PG coin), `src/tender/sound.js` (the sound box), `src/tender/session.js` (what the visit remembers), `src/styles/tender.css` (the `.world` rules).
Then read the two finished worlds, which set the standard for looks, code and wit: `src/tender/worlds/corners.js` (2D canvas) and `src/tender/worlds/interest.js` (one shader). Look at them: `node shot.cjs corners -- "run 1.4; shot a"`.

The controller you return may have:
```
size()            the screen changed; host.w, host.h, host.narrow are new. Also called once right after your function returns: do layout here
step(dt, t)       move everything. dt in seconds (up to 0.04), t since the world opened. No drawing in here
draw(t)           paint
down(p) move(p) up(p, cancelled) hover(p)     the hand; p is described in host.js. host.hand is always the latest
key(e)            return true if you used the key. Otherwise arrows go to the next world and Escape leaves
close()           anything host.after() does not cover
```
- `host.name` (h2) and `host.line` (p) are real text at the bottom left. Move or resize them in your css if your composition is better for it. If you draw the name yourself in the picture, add the class `visually-hidden` to host.name.
- Keep clear: top left 230x64 px, top right 150x64 px, and the bottom right corner, a circle of `--dock` (about 100 px, 72 on a phone) plus its margin. The dev page shows them. Art may run under them; words and controls may not.
- Give a keyboard and a screen reader the same power with host.button('Pump', ...) (it goes under the line). One or two buttons at most; they should read as part of the joke.
- `host.calm` (less motion asked for): no shaking, no camera moves, no self-running motion beyond something very gentle; everything still works when touched.
- No WebGL (`host.gl()` returns null, or host.noGl): show a decent flat version with 2D canvas or CSS. It must not throw. It can be simple.
- Phones: 390x844 is as important as 1440x900. Compose it again for host.narrow, do not just shrink it. Fingers hide what is under them; targets are at least 44 px. Also try 1024x700 and 1920x1080 once.
- The random numbers: host.rand(a, b), never Math.random() in anything that shows, so tests repeat.
- Timers: host.later(seconds, fn), not setTimeout.

## Fast enough
It must hold 60 frames a second on an ordinary phone.
- step(): under 4 ms in the test tool. No garbage in hot loops: reuse arrays and objects, use typed arrays for many things.
- Shaders: one full-screen pass with a modest number of noise calls (about 8 a pixel at most), simulations at a quarter size or less (512 across at most), loops of at most about 24 steps. Precompute what does not change into a texture. fwidth-based edges so everything is crisp.
- 2D canvas: no ctx.filter, no big shadowBlur and no getImageData in every frame: draw soft things once into a small canvas and reuse it. Up to about 2,000 simple strokes or 300 sprites a frame.
- Nothing downloads. No new packages (three is there if you truly need 3D meshes: `import * as T from 'three'`; for one or two shapes gl.js is lighter). No new image files: make textures in code.

## How to look at what you made
Start the dev server once (`node notes/coins/tools/dev.mjs &`), then from `notes/coins/tools`, run e.g.
`node shot.cjs inflation -- "run 1; shot rest; hold .5 .45 2; shot pumping; up; run .4; shot escape; said"`
Read the top of shot.cjs for all the steps and options (`--phone`, `--calm`, `--nogl`, `--size 1920x1080`, `--dpr 2`, `--out`). It moves a simulated clock, so it is quick (2 to 10 s), and it writes one contact sheet, `out/<id>.png`, which you then open with the Read tool. `strip 1.2 6 name` shows motion as six frames. Write debugging output under `out/` with your world's name in it. The dev server picks up edits and never reloads an open page.
Rendering here is done in software, so frames are slow to draw; that is expected. Judge cost by the rules above.

## Work like this
1. Read the files above and your briefs. Decide the picture first: what would the poster be?
2. Build the first version of a world, look at it, then be the harshest art director you know. Write down (for yourself) the five weakest things about the picture, fix them, look again. Do that at least three times. Zoom in: take a --dpr 2 shot and look at edges, light and type.
3. Play it through like a visitor who has read nothing: is it obvious what to do? Is the payoff worth it? Look at strips of the motion and check timing and weight.
4. Then the phone, --calm, --nogl, a small and a large window, and the keyboard button.
5. Clean code in the style of the reference worlds: 2-space indents, a short plain-English comment at the top saying what it is and why, comments where something is not obvious, no dead code, no console output.
Do your worlds one after the other, each to a finished standard.

## Rules
- Nothing may resemble a real banknote or coin of any country, and no state emblem, real person, brand or logo (the PG coin is the owner's own).
- Never send anything anywhere: no requests, no storage except host.session.
