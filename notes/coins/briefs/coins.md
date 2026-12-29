# The coins themselves (for the coin maker)
The front page is a heap of 25 strange coins, one for each world, tumbling on to the big words "Not legal tender" on the site's red (#cb132f). Each is a different shape, colour and material. Someone else is writing the heap (physics, dragging, opening). **You make the coins: what they look like and the code that draws them.** This is the first thing anybody sees and the picture that will be shared, so each coin has to be a small, irresistible object you want to pick up, and the 25 together have to look like one collector's impossible hoard. They are seen at about 120 px across on a desktop, 76 on a phone, and up to 300 when opened, on red and on each other.

## What to deliver
1. `src/tender/coins/coins.js`: `export async function makeCoins(g)` where g is a gl.js context (see src/tender/gl.js) on a canvas as big as the screen with alpha. It resolves to:
   - `draw(list, { w, h, light: { x, y }, t })`: draws them in order, later ones on top. Each item: `{ id, x, y, r, a, turn, lift, hot, look: { x, y }, alpha }`. x, y, r in CSS px (w, h: the screen in CSS px); a: how far it has rolled round (radians); turn: rotation about its upright axis, for a toss (0 facing us, PI/2 edge on, PI its back, which may be the plain back of the same coin); lift: 0 lying in the heap to 1 picked up (shadow falls further away and softer, coin slightly bigger); hot: 0 to 1, pointed at (a glint, a glow, or something of its own); look: where eyes should look, in screen px; alpha.
     Before each coin draw its soft shadow (on whatever is under it), falling down and to the right.
   - `picture(id, size)`: a 2D canvas with that one coin, clear ground, for buttons and share images.
   - `fit(id)`: how big a circle to use for bumping into things, as a share of r (about 1 for a round coin, 0.9 for a scalloped one).
   **The light stays still while a coin turns**: relief must be lit in real time (normals turned by a), never baked in. light is where the lamp is, in screen px (it follows the hand a little).
2. The art, as two atlases (webp, together under about 700 KB), in the same folder, e.g. 5 by 5 cells of 320 px: one with colour and the cut-out shape, one with the relief (normal x, y, and height or shade) and how shiny it is. Plus the code that draws them, in `scripts/coins/` (a browser module is fine; say at the top how to run it again). Draw at 4 times the size and scale down so edges are clean. If a coin is better done entirely in the shader (liquid, glass, eyes), do that.
3. `src/tender/coins/proof.js`: a proof sheet with the same interface as a world, `(host) => controller`, laying the 25 out on red at 120 px and a few at 300, slowly turning, one in the middle of a toss. See it with `node shot.cjs coins -- "run 1; shot all"` (also --phone, --dpr 2).

## Materials
The site's look is glossy: use ROOM, gold(), red(), chrome() from src/tender/glsl.js so metals look like the metals elsewhere on the site. Each material must be told apart at a glance: polished gold, foil, chrome, copper with green in the hollows, brass brushed in circles, black lacquer, enamel (thick glossy colour with metal edges), porcelain, matte clay, denim, paper, terracotta, stone, glass. Every coin has thickness: a bright bevel at the upper left, a dark one lower right, a hint of its edge below.

## The 25 (id: shape and stuff)
inflation: gold party-balloon foil, blown up: puckered round the seam, a tiny knot at the bottom, domed, a raised soft "1".
ends-meet: a red enamel reeded ring that is not quite closed, gold tips almost touching; you see straight through the middle.
cheque: an oblong porcelain tablet, white, rounded, with a looping signature in raised red enamel.
drain: a dished coin in black-wine lacquer, gold spiral groove running down into a real hole in the middle.
problem: a coin made of black scribbled wire, ragged edge, two white eyes that follow look.
sound: a small brass cymbal: turned grooves, raised cup, hole, light fanning round it.
tender: a pink porcelain bear's head: round face with two round ears breaking the outline, eyes shut.
pocket: a copper jeans button on a torn disc of indigo denim with gold stitches, one side of it glowing hot like an ember.
penny-drops: an old copper penny, green in the hollows, with ripple rings for its relief and one drop of water sitting on it.
corners: thick red card cut into an octagon, flat, matte, two of its corners freshly cut and paler, a dashed line printed across the next one.
moonlighting: the moon: pale pitted stone lit as a crescent, faint dark seas, a thin gold rim.
world: a terracotta disc painted with white stick dancers holding hands in a ring round a white sun (two triangles for a body, round heads).
liquid: a blob of mercury that never quite keeps its outline, one droplet beside it.
plant: a heart-shaped green leaf, thick and glossy, marbled with butter yellow, gold veins.
black-market: gloss black, plain, almost nothing but its highlights; when pointed at (hot), two eyes open in it.
pennies: a centipede of tiny gold coins rolled up into a spiral, red legs sticking out all round.
interest: a red and gold spiral of rims, each with its beads, running into the middle for ever.
shadow: a perfectly plain polished gold coin. But its shadow has two rabbit ears.
phrase: fresh-struck steel, still orange-hot at the rim, with "1 OF 1" struck large in it.
centred: a flat round of the site's red with a white ring round it and a white dot that is very slightly not in the middle. On red ground it needs the ring.
pretty: a twelve-lobed flower of coloured powder in rings: marigold, magenta, white, green.
attract: dark iron, half painted red, bristling with fine filings standing up round one side.
rich-text: a fat, inflated gold letter "R". The coin is the letter. Bold sans, no slant.
happiness: a face of soft pinkish grey clay: two little black eyes that follow look, a straight mouth. When pointed at (hot) the mouth starts to smile.
time: a clear glass coin with coloured grains lying in the bottom of it: they lie level whatever way the coin is turned.
