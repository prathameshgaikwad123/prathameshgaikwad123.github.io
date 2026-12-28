'''The numbers of the 2027 card: src/arch/assets/year-numbers.webp.

    pip install opencv-python-headless pillow fonttools brotli
    python3 scripts/year-numbers.py

Two pictures in one, both the shape of the card: the old year in red and the new one in
green, each as how far every place is from the edge of the number (128 is the edge). There
is no nought in either. That is the coin, and this prints where it goes and how large.'''
import tempfile
from pathlib import Path
import cv2, numpy as np
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from PIL import Image, ImageDraw, ImageFont

R = Path(__file__).resolve().parent.parent
f = Path(tempfile.mkdtemp()) / 'bold.ttf'
t = TTFont(R / 'src/fonts/google-sans-normal-latin.woff2'); t.flavor = None
instancer.instantiateVariableFont(t, {'wght': 700}).save(f)

W, H, S = 1600, 900, 2
TALL, FAT, GAP, REACH = .290, .013, .006, .06          # shares of the card's width: height, extra weight, space, how far a distance is kept
w, h = W * S, H * S
font = ImageFont.truetype(str(f), 1000); box = {c: font.getbbox(c) for c in '2067'}
k = TALL * w / (box['2'][3] - box['2'][1]); font = ImageFont.truetype(str(f), int(1000 * k)); box = {c: font.getbbox(c) for c in '2067'}
fat, gap = FAT * w, GAP * w; coin = TALL * w + 2 * fat
wide = lambda c: coin if c == '0' else box[c][2] - box[c][0] + 2 * fat

def year(digits, x):
    im = Image.new('L', (w, h)); d = ImageDraw.Draw(im); at = None
    for c in digits:
        if c == '0': at = x + coin / 2
        else: d.text((x + fat - box[c][0], h / 2 - (box[c][1] + box[c][3]) / 2), c, font=font, fill=255)
        x += wide(c) + gap
    m = (np.array(im) > 127).astype(np.uint8)
    away = cv2.distanceTransform(m, cv2.DIST_L2, 5) - cv2.distanceTransform(1 - m, cv2.DIST_L2, 5) + fat
    away = cv2.GaussianBlur(away, (0, 0), 3) / w / REACH
    return cv2.resize(np.clip(.5 + away / 2, 0, 1), (W, H), interpolation=cv2.INTER_AREA), at / w

start = (w - sum(wide(c) for c in '2027') - 3 * gap) / 2
old, at = year('2026', start); new, _ = year('2027', start)
Image.fromarray((np.stack([old, new, new * 0], 2) * 255).round().astype(np.uint8)).save(R / 'src/arch/assets/year-numbers.webp', lossless=True, quality=100, method=6)
print(f'the coin: at {at:.4f}, size {coin / w:.4f} of the width; the number runs from {start / w:.3f} to {1 - start / w:.3f}')
