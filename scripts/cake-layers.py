"""Takes the front view of Fuji-san apart, for the cake on the Amanoya page.

    pip install opencv-python-headless numpy
    python3 scripts/cake-layers.py

Reads the stickers and writes, to amanoya-mascot/cake/:

    full.webp    sugar on, no face        faces.webp   eight faces, 4 x 2
    baked.webp   the crust under it       marks.webp   what floats beside each face
    pale.webp    before the oven          sieve.webp   cut from the icing-sugar sticker

and src/amanoya/surface.json, the height of the cake's surface every 4 pixels.

The faces and marks are the original drawings, moved. The crust under the sugar,
the pale dough and the sponge behind the face are made here, from the colours
and texture around them. All coordinates are pixels of the 566 x 410 picture. """

import json
from pathlib import Path

import cv2
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
ART = ROOT / 'public/assets/images/projects/amanoya-mascot'
OUT = ART / 'cake'
OUT.mkdir(exist_ok=True)
rng = np.random.default_rng(4)


def read(name):
    return cv2.imread(str(ART / f'stickers/{name}.webp'), cv2.IMREAD_UNCHANGED).astype(np.float32)


def write(name, bgr, alpha):
    im = np.dstack([np.clip(bgr, 0, 255), np.clip(alpha, 0, 255)]).astype(np.uint8)
    cv2.imwrite(str(OUT / f'{name}.webp'), im, [cv2.IMWRITE_WEBP_QUALITY, 90])


def blur(im, s):
    return cv2.GaussianBlur(im, (0, 0), s)


def step(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def grey(im):
    return cv2.cvtColor(np.clip(im, 0, 255).astype(np.uint8), cv2.COLOR_BGR2GRAY).astype(np.float32)


def spread(im, w, s):
    """Blur, counting only the pixels w allows: fills the rest from around them."""
    return blur(im * w[..., None], s) / (blur(w, s)[..., None] + 1e-4)


def disc(mask, cx, cy, rx, ry, angle=0):
    cv2.ellipse(mask, (int(cx), int(cy)), (int(rx), int(ry)), angle, 0, 360, 255, -1)


src = read('anatomy')
rgb, alpha = src[..., :3], src[..., 3]
H, W = alpha.shape
Y, X = np.mgrid[0:H, 0:W].astype(np.float32)

# ---- the outline of the cake, traced at 3x
EDGE = np.array([
    (575, 140), (603, 104), (630, 88), (662, 78), (700, 72), (735, 75), (762, 60), (800, 48), (850, 41), (900, 50),
    (940, 72), (988, 74), (1040, 92), (1078, 126), (1105, 158), (1195, 270), (1295, 420), (1405, 590), (1485, 720),
    (1540, 880), (1535, 960), (1480, 1055), (1350, 1112), (1100, 1147), (800, 1147), (500, 1115), (290, 1075),
    (208, 995), (180, 910), (200, 810), (256, 680), (336, 540), (436, 370), (526, 200),
], np.float32) / 3
body = np.zeros((H, W), np.uint8)
cv2.fillPoly(body, [np.round(EDGE).astype(np.int32)], 255)
inside = body > 0
depth = cv2.distanceTransform(body, cv2.DIST_L2, 5)

# ---- 1. no face: the light from around it, the crumb from above it
arms = np.zeros((H, W), np.uint8)
disc(arms, 161, 302, 36, 27, -35)
disc(arms, 346, 304, 38, 27, 35)
arms = blur((arms / 255).astype(np.float32), 1)

features = np.zeros((H, W), np.uint8)
for f in [(195, 231, 20, 21), (319, 232, 21, 21), (167, 254, 20, 14), (346, 256, 22, 15)]:
    disc(features, *f)
cv2.rectangle(features, (228, 241), (278, 303), 255, -1)

near = cv2.dilate(features, np.ones((5, 5)))
plain = ((near == 0) & inside & (arms < 0.02) & (rgb[..., 0] < 150) & (grey(rgb) > 90)).astype(np.float32)
light = spread(rgb, plain, 11)
patch = rgb[175:209, 217:307]
patch = patch - blur(patch, 9)
tile = np.vstack([np.hstack([patch, patch[:, ::-1]]), np.hstack([patch[::-1], patch[::-1, ::-1]])])
crumb = np.roll(np.tile(tile, (8, 5, 1))[:H, :W], (11, 37), (0, 1))
m = blur((features / 255).astype(np.float32), 1.3)[..., None] * (1 - arms[..., None])
full = np.clip(rgb * (1 - m) + (light + crumb * 0.9) * m, 0, 255)

# ---- 2. no sugar
L = grey(full)
B = full[..., 0]
zone = (1 - step(222, 250, Y)) * inside
sugar = step(110, 175, B) * zone
sugar = np.maximum(sugar, cv2.dilate(sugar, np.ones((3, 3))) * 0.9).astype(np.float32)
bare = ((1 - sugar) * (L > 62) * inside * (B < 105)).astype(np.float32)
sure = np.clip(blur(bare, 7) * 3, 0, 1)[..., None]
base = spread(full, bare, 7) * sure + spread(full, bare, 26) * (1 - sure)
top = (1 - step(45, 135, Y))[..., None]
base = base * (1 - 0.7 * top) + np.array([36, 80, 152], np.float32) * 0.7 * top


def noise(size, seed):
    n = np.random.default_rng(seed).random((H // size + 3, W // size + 3)).astype(np.float32)
    return cv2.resize(n, (W, H), interpolation=cv2.INTER_CUBIC)


def bubbles(count, reach):
    """Distance to the wall between the two nearest points: a foam."""
    a, b = np.full((H, W), 1e9, np.float32), np.full((H, W), 1e9, np.float32)
    for px, py in rng.uniform([0, 0], [W, 250], (count, 2)):
        s = np.s_[max(0, int(py) - reach):int(py) + reach + 1, max(0, int(px) - reach):int(px) + reach + 1]
        d = (X[s] - px) ** 2 + (Y[s] - py) ** 2
        b[s] = np.where(d < a[s], a[s], np.minimum(b[s], d))
        a[s] = np.minimum(a[s], d)
    return np.sqrt(np.clip(b, 0, reach ** 2)) - np.sqrt(np.clip(a, 0, reach ** 2))


# Fine and coarse foam in patches, scorched unevenly, creased where the sugar was.
patchy = step(0.35, 0.65, noise(26, 1))
fine = 0.62 + 0.5 * np.clip(bubbles(4600, 16) / 4, 0, 1) ** 0.8
coarse = 0.52 + 0.66 * np.clip(bubbles(1150, 26) / 8, 0, 1) ** 0.7
foam = blur(fine * (1 - patchy) + coarse * patchy, 0.65)
scorch = 0.74 + 0.5 * (0.6 * noise(34, 2) + 0.4 * noise(13, 3))
crease = np.clip(blur(L, 1.6) / (blur(L, 13) + 1), 0.62, 1.16) ** 2.1
shade = np.clip(blur(L, 1.6) / 238, 0.5, 1.06) ** 1.9
pores = np.ones((H, W), np.float32)
for px, py in rng.uniform([90, 20], [480, 200], (430, 2)):
    cv2.circle(pores, (int(px * 8), int(py * 8)), int(rng.uniform(0.8, 1.9) * 8), 0.34, -1, cv2.LINE_AA, 3)
pores = blur(pores, 0.5)

rough = 1 - step(105, 175, Y)
tone = foam * pores * scorch * crease * (0.3 + 0.8 * shade)
crust = base * (tone * rough + (1 - rough))[..., None]
crust += np.array([10, 34, 62], np.float32) * (step(1.0, 1.18, foam * scorch) * rough * 0.7)[..., None]
s = blur(sugar, 0.8)[..., None]
baked = full * (1 - s) + crust * s
ink = blur(((depth < 8) & (L < 125) & inside).astype(np.float32), 0.6)[..., None]
baked = baked * (1 - ink) + full * ink

# ---- 3. before the oven: the same crumb in the yellow of the sponge below
rows = np.arange(H)
left = np.interp(rows, EDGE[[28, 29, 30, 31, 32, 33, 0]][::-1, 1], EDGE[[28, 29, 30, 31, 32, 33, 0]][::-1, 0])
right = np.interp(rows, EDGE[13:20, 1], EDGE[13:20, 0])
across = np.clip((X - left[:, None]) / (right - left)[:, None], 0, 1)
stops = np.linspace(0, 1, 41)
soft = blur(full, 2)
yellow = np.full((41, 3), np.nan, np.float32)
for i, u in enumerate(stops):
    band = (abs(across - u) < 0.02) & (Y > 205) & (Y < 262) & (depth > 10)
    if band.any():
        yellow[i] = np.median(soft[band], 0)
for c in range(3):
    ok = ~np.isnan(yellow[:, c])
    yellow[:, c] = np.interp(stops, stops[ok], yellow[ok, c])
yellow = cv2.GaussianBlur(yellow[:, None], (1, 5), 0)[:, 0]
dough = np.stack([np.interp(across, stops, yellow[:, c]) for c in range(3)], -1).astype(np.float32)
Lb = grey(baked)
relief = np.clip((Lb + 30) / (blur(Lb, 7) + 30), 0.55, 1.25) ** 0.55
pale = dough * np.stack([relief ** 1.7, relief ** 1.12, relief ** 0.7], -1)
pale = pale * 0.86 + np.array([150, 226, 252], np.float32) * 0.14
low = step(150, 235, Y)[..., None]
pale = pale * (1 - low) + baked * low
pale = pale * (1 - ink) + full * ink

# ---- the die-cut edge, without the marks that share it
ground = ((alpha > 200) & (Y > 338) & (X > 40) & (X < 556) & (rgb.min(-1) < 244)).astype(np.uint8)
ground = cv2.morphologyEx(ground, cv2.MORPH_OPEN, np.ones((3, 3)))
shape = ((body > 0) | (ground > 0)).astype(np.uint8)
cut = blur(cv2.dilate(shape, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (21, 21))).astype(np.float32), 2.2)
cut = step(0.35, 0.65, cut)
within = blur((shape > 0).astype(np.float32), 0.7)[..., None]
skin = blur(inside.astype(np.float32), 0.6)[..., None]
for name, layer in (('full', full), ('baked', baked), ('pale', pale)):
    layer = layer * skin + rgb * (1 - skin)
    write(name, layer * within + 255 * (1 - within), cut * 255)

# ---- 4. the faces: file, left eye, right eye, and where to look for small ones
FACES = {
    'delighted': ('anatomy', (195, 231), (319, 232)),
    'shocked': ('shocked', (183, 242), (309, 247)),
    'cross': ('cross', (184, 275), (297, 275)),
    'overjoyed': ('overjoyed', (211, 231), (334, 238)),
    'wink': ('wink', (225, 201), (335, 222)),
    'asleep': ('asleep', (179, 240), (287, 260)),
    'tears': ('in-tears', (188, 277), (313, 278)),
    'touched': ('touched', (188, 229), (303, 235)),
}
CHEEKS = {
    'shocked': [(178, 249, 17, 13), (346, 250, 17, 12)],
    'asleep': [(175, 239, 22, 13), (343, 243, 23, 13)],
    'tears': [(174, 248, 21, 12), (338, 250, 25, 13)],
    'wink': [(174, 255, 19, 17), (347, 256, 24, 17)],
}
EYES = np.array([[195, 231], [319, 232]], np.float32)
tiles = []
for name, (file, a, b) in FACES.items():
    im = read(file)[..., :3]
    a, b = np.array(a, np.float32), np.array(b, np.float32)
    want, have = EYES[1] - EYES[0], b - a
    scale = np.clip(np.hypot(*want) / np.hypot(*have), 0.9, 1.12)
    turn = np.arctan2(want[1], want[0]) - np.arctan2(have[1], have[0])
    if name == 'wink':
        turn *= 0.55
    c, n = scale * np.cos(turn), scale * np.sin(turn)
    R = np.array([[c, -n], [n, c]])
    M = np.hstack([R, (EYES.mean(0) - R @ ((a + b) / 2))[:, None]]).astype(np.float32)
    S = cv2.warpAffine(im, M, (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    b_, g_, r_ = S[..., 0], S[..., 1], S[..., 2]
    sponge = (r_ > 185) & (g_ > 165) & (b_ < 150) & (r_ - b_ > 75) & (g_ > r_ * 0.8)
    sponge = cv2.erode(sponge.astype(np.uint8), np.ones((3, 3))).astype(np.float32)
    theirs = blur(S * sponge[..., None], 12) / (blur(sponge, 12)[..., None] + 1e-3)

    small = name in ('asleep', 'tears', 'touched')
    look = np.zeros((H, W), np.uint8)
    for cx, cy in EYES:
        disc(look, cx, cy - 1, 29, 27)
    disc(look, *((253, 248, 24, 15) if small else (253, 272, 31, 36)))
    for cheek in CHEEKS.get(name, [(167, 256, 27, 18), (347, 256, 27, 18)]):
        disc(look, *cheek)
    if small or name == 'shocked':
        look[264:, :222] = 0
        look[264:, 288:] = 0

    differs = np.abs(S - theirs).max(-1)
    drawn = ((sponge < 0.5) & (differs > 26)).astype(np.uint8)
    drawn = cv2.morphologyEx(drawn, cv2.MORPH_OPEN, np.ones((3, 3)))
    count, labels, stats, _ = cv2.connectedComponentsWithStats(drawn)
    drawn = np.isin(labels, [i for i in range(1, count) if stats[i, 4] > 38]).astype(np.uint8)
    drawn = cv2.morphologyEx(drawn, cv2.MORPH_CLOSE, np.ones((5, 5)))
    drawn = cv2.dilate(drawn, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)))
    a_ = blur(((drawn > 0) & (look > 0)).astype(np.float32), 1.6) * (1 - arms)
    matched = S + (blur(full, 12) - theirs) * np.clip(1 - (differs[..., None] - 30) / 60, 0, 1)
    tiles.append(np.dstack([np.clip(matched, 0, 255), a_ * 255])[196:312, 132:388])
sheet = np.vstack([np.hstack(tiles[:4]), np.hstack(tiles[4:])])
write('faces', sheet[..., :3], sheet[..., 3])

# ---- 5. the marks beside each face: everything drawn that is not the cake
CELL = 168
columns = []
for name, (file, *_) in FACES.items():
    im = np.pad(read(file), ((14, 14), (14, 14), (0, 0)))
    h, w = im.shape[:2]
    drawn = ((im[..., 3] > 200) & (im[..., :3].min(-1) < 240)).astype(np.uint8)
    # a pale halo joins some marks to nothing; the cake is simply the largest piece
    count, labels, stats, mid = cv2.connectedComponentsWithStats(drawn, connectivity=8)
    cake = 1 + int(np.argmax(stats[1:, 4]))
    # specks of sugar inside its outline are part of it
    points = cv2.findNonZero((labels == cake).astype(np.uint8))
    near = np.zeros((h, w), np.uint8)
    cv2.fillConvexPoly(near, cv2.convexHull(points), 1)
    near = cv2.dilate(near, np.ones((13, 13)))
    halves = [np.zeros((h, w), np.uint8), np.zeros((h, w), np.uint8)]
    for i in range(1, count):
        mine = labels == i
        if i == cake or stats[i, 4] < 14 or np.ptp(im[mine][:, :3].mean(0)) < (32 if stats[i, 4] < 60 else 9) or mid[i][1] > h * 0.62 or near[mine].mean() > 0.5:
            continue
        halves[int(mid[i][0] > w / 2)][mine] = 1
    column = []
    for side in halves:
        cell = np.zeros((CELL, CELL, 4), np.float32)
        cell[..., :3] = 255
        if side.any():
            round_ = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (17, 17))
            grown = cv2.dilate(side, round_)
            outlines, _h = cv2.findContours(grown, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
            cv2.drawContours(grown, outlines, -1, 1, -1)
            edge = step(0.35, 0.65, blur(grown.astype(np.float32), 1.8))
            show = blur(cv2.dilate(side, np.ones((3, 3))).astype(np.float32), 0.6)
            held = cv2.erode(grown, round_).astype(np.float32)
            show = np.maximum(show, held * (im[..., 3] > 200))[..., None]
            piece = np.dstack([im[..., :3] * show + 255 * (1 - show), edge * 255])
            ys, xs = np.where(edge > 0.01)
            piece = piece[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
            k = min(1, CELL / max(piece.shape[:2]))
            piece = cv2.resize(piece, None, fx=k, fy=k, interpolation=cv2.INTER_AREA)[:CELL, :CELL]
            ph, pw = piece.shape[:2]
            y, x = (CELL - ph) // 2, (CELL - pw) // 2
            cell[y:y + ph, x:x + pw] = piece
        column.append(cell)
    columns.append(np.vstack(column))
sheet = np.hstack(columns)
write('marks', sheet[..., :3], sheet[..., 3])

# ---- 6. the sieve
im = read('icing-sugar')
rim = np.array([
    (57, 15), (62, 30), (63, 44), (54, 70), (52, 92), (58, 110), (72, 125), (96, 134), (128, 137), (170, 135),
    (215, 128), (262, 114), (305, 97), (342, 78), (368, 58), (383, 38), (388, 22), (386, 15)], np.int32)
mask = np.zeros(im.shape[:2], np.uint8)
cv2.fillPoly(mask, [rim * 8], 255, cv2.LINE_AA, 3)
write('sieve', im[15:139, 50:390, :3], mask[15:139, 50:390])

surface = [int(np.argmax(inside[:, x])) if inside[:, x].any() else -1 for x in range(0, W, 4)]
out = ROOT / 'src/amanoya/surface.json'
out.parent.mkdir(exist_ok=True)
out.write_text(json.dumps(surface, separators=(',', ':')) + '\n')
