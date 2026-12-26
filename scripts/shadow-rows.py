"""Turns outlines into rows for the shadow prototype (src/lab/shadow/).

A shape is cut into ROWS strips, and each strip is written as four stretches
[from, to] in units of the shape's height, so every shape has the same number of
parts and any one of them can slide into any other. A row the shape does not
reach is only as wide as the wire it all hangs from.

    python3 scripts/shadow-rows.py            writes src/lab/shadow/rows.json
    python3 scripts/shadow-rows.py sheet.png  also draws what it made
"""
import json, sys
import numpy as np
from PIL import Image, ImageDraw

ROWS, PARTS, WIRE = 112, 4, 0.007
SIZE = 1120
PROJECTS = 'public/assets/images/projects/'

def drawn(paint):
    im = Image.new('L', (SIZE * 2, SIZE), 0)
    paint(ImageDraw.Draw(im), lambda *p: [((x + 1) * SIZE, (1 - y) * SIZE) for x, y in p])
    return np.asarray(im) > 127

def portrait():
    a = np.asarray(Image.open('public/assets/images/portrait.webp').convert('RGBA'))[..., 3] > 127
    return fit(a[np.where(a.any(1))[0][0]:1140], 0.0)

def fit(mask, shift, tall=1.0):
    ys, xs = np.where(mask)
    im = Image.fromarray((mask[ys.min():ys.max() + 1, xs.min():xs.max() + 1] * 255).astype('uint8'))
    h = int(SIZE * tall); w = round(im.width * h / im.height)
    out = Image.new('L', (SIZE * 2, SIZE), 0); out.paste(im.resize((w, h), Image.LANCZOS), (int(SIZE - w / 2 + shift * SIZE), SIZE - h))
    return np.asarray(out) > 127

def dino():
    im = Image.open(PROJECTS + 'nft-projects/stage/2048.webp').convert('RGB').resize((600, 600))
    ImageDraw.floodfill(im, (4, 4), (255, 0, 255), thresh=34); ImageDraw.floodfill(im, (595, 4), (255, 0, 255), thresh=34)
    return im

def standing(mask):                                   # without the ground it stands on
    ys = np.where(mask.any(1))[0]; return mask[:int(ys[0] + (ys[-1] - ys[0]) * .945)]

def gem(d, at):                                       # a brilliant from the side, as it is cut: table, crown, girdle, point
    d.polygon(at((-.30, .86), (.30, .86), (.57, .63), (.57, .605), (0, 0), (-.57, .605), (-.57, .63)), fill=255)

def fuji(d, at):
    left = [(-.15 - 0.62 * (t ** 1.75), .80 - .80 * t) for t in np.linspace(0, 1, 40)]
    right = [(.13 + 0.64 * (t ** 1.70), .785 - .785 * t) for t in np.linspace(0, 1, 40)]
    d.polygon(at(*left[::-1], (-.09, .775), (-.03, .80), (.05, .77), *right), fill=255)

def vee(d, at):                                       # VOEPL's V, its two arms cut as in the logo
    d.polygon(at((-.66, .93), (-.27, .80), (0, .30), (0, 0), (-.13, 0)), fill=255)
    d.polygon(at((.66, .93), (.27, .80), (0, .30), (0, 0), (.13, 0)), fill=255)

def noren(d, on):
    at = lambda *p: on(*[(x, (y - .07) / .93 * .97) for x, y in p])
    d.polygon(at((-.70, .97), (.70, .97), (.70, .925), (-.70, .925)), fill=255)
    for i in range(4):
        x = -.62 + i * .3125
        d.polygon(at((x, .93), (x + .3025, .93), (x + .3025, .62), (x + .285, .09 + .03 * (i % 2)), (x + .012, .07 + .03 * ((i + 1) % 2)), (x, .62)), fill=255)

def flask(d, at):
    d.polygon(at((-.165, 1), (.165, 1), (.165, .955), (.115, .94), (.115, .60), (.50, .10), (.50, .05), (.45, 0), (-.45, 0), (-.50, .05), (-.50, .10), (-.115, .60), (-.115, .94), (-.165, .955)), fill=255)

def rows(mask):
    out = []
    for r in range(ROWS):                              # from the top down
        y = int((r + .5) * SIZE / ROWS); line = mask[max(0, y - 2):y + 3].mean(0) > .5
        edge = np.flatnonzero(np.diff(np.concatenate([[0], line.astype(int), [0]])))
        runs = [[(a - SIZE) / SIZE, (b - SIZE) / SIZE] for a, b in zip(edge[::2], edge[1::2]) if b - a > 3]
        if not runs: runs = [[-WIRE, WIRE]]
        while len(runs) > PARTS:
            i = min(range(len(runs) - 1), key=lambda i: runs[i + 1][0] - runs[i][1]); runs[i][1] = runs.pop(i + 1)[1]
        while len(runs) < PARTS:                       # the widest is parted, and still touches itself
            i = max(range(len(runs)), key=lambda i: runs[i][1] - runs[i][0]); a, b = runs[i]; runs[i:i + 1] = [[a, (a + b) / 2], [(a + b) / 2, b]]
        out.append([round(v, 4) for run in runs for v in run])
    for r in range(ROWS - 1, -1, -1):                  # nothing hangs below the shape
        if out[r][0] != -WIRE: break
        out[r] = [0] * PARTS * 2
    return out

if __name__ == '__main__':
    d = np.asarray(dino()); shapes = {'me': portrait(), 'gem': drawn(gem), 'voepl': drawn(vee), 'fuji': drawn(fuji), 'flask': drawn(flask), 'noren': drawn(noren), 'dino': fit(standing(~((d[..., 0] > 240) & (d[..., 1] < 20) & (d[..., 2] > 240))), 0.0)}
    made = {k: rows(m) for k, m in shapes.items()}
    json.dump(made, open('src/lab/shadow/rows.json', 'w'), separators=(',', ':'))
    if len(sys.argv) > 1:
        im = Image.new('L', (len(made) * 460, 330), 235); g = ImageDraw.Draw(im)
        for n, m in enumerate(made.values()):
            for r, line in enumerate(m):
                for a, b in zip(line[::2], line[1::2]): g.rectangle((230 + n * 460 + a * 220, 50 + r * 2, 230 + n * 460 + b * 220, 50 + r * 2 + 1), fill=30)
        im.save(sys.argv[1])
