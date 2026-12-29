import sys
from PIL import Image, ImageDraw
out, cols, rest = sys.argv[1], int(sys.argv[2]), sys.argv[3:]
ims = [(rest[i], Image.open(rest[i+1]).convert('RGB')) for i in range(0, len(rest), 2)]
w, h = ims[0][1].size
one = len(ims) == 1
cw = min(w, 1440) if one else max(300 if h > w else 620, min(w, 1900 // cols)); ch = round(h * cw / w); g = 8
rows = -(-len(ims) // cols); s = Image.new('RGB', (cols * (cw + g) + g, rows * (ch + g + 16) + g), '#888'); d = ImageDraw.Draw(s)
for i, (n, im) in enumerate(ims):
    x, y = g + (i % cols) * (cw + g), g + (i // cols) * (ch + g + 16); s.paste(im.resize((cw, ch), Image.LANCZOS), (x, y)); d.text((x + 2, y + ch + 2), n, fill='#fff')
s.save(out)
