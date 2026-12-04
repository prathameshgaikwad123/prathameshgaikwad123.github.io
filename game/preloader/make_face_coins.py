"""Emboss the portrait onto the face-on and tilted coin sprites.
Reads the plain sprites in game/preloader/assets, writes src/preloader/assets/{face,tilt}.webp."""
import math, pathlib
import numpy as np
from PIL import Image, ImageFilter

R = pathlib.Path(__file__).parent
REPO = R.parent.parent
SS = 3                                                    # supersample, then reduce

icon = Image.open(REPO / "public/assets/icon-512.png").convert("RGB").crop((60, 60, 455, 455))
a = np.asarray(icon).astype(float)
red = (a[..., 0] > 140) & (a[..., 1] < 70) & (a[..., 2] < 80)          # the red tile behind the head
mask = Image.fromarray(((~red) * 255).astype("uint8")).filter(ImageFilter.MedianFilter(5))
P = icon.width
lum = np.asarray(icon.convert("L")).astype(float) / 255
m = np.asarray(mask).astype(float) / 255

def blur(x, r): return np.asarray(Image.fromarray((x * 255).clip(0, 255).astype("uint8")).filter(ImageFilter.GaussianBlur(r))).astype(float) / 255
# height: a raised silhouette, plus the face's own light and dark as fine modelling
h = blur(m, 5.0) * 1.3 + 0.5 * blur(lum * m, 2.4) + 0.3 * blur(lum * m, 6)
gy, gx = np.gradient(h)
LX, LY = -0.62, -0.78                                       # light from the top left
shade = -(gx * LX + gy * LY) * 17.0
shade = np.clip(shade, -1, 1)

def relief(sprite, cx, cy, a_, b_, th):
    base = Image.open(R / "assets" / sprite).convert("RGBA")
    W, H = base.size
    r = math.radians(th + 90)
    mm = P / 2 * 0.95
    c, s = math.cos(r), math.sin(r)
    # output pixel (x, y) -> portrait pixel
    def sample(arr):
        im = Image.fromarray(((arr * 0.5 + 0.5) * 255).astype("uint8"))
        co = (mm * s / b_, -mm * c / b_, P / 2 - mm * (s * cx - c * cy) / b_,
              mm * c / a_,  mm * s / a_,  P / 2 - mm * (c * cx + s * cy) / a_)
        return np.asarray(im.transform((W * SS, H * SS), Image.AFFINE, tuple(v / 1 for v in rescale(co)), Image.BICUBIC)).astype(float) / 255 * 2 - 1
    def rescale(co):                                       # affine is evaluated at supersampled coordinates
        a0, a1, a2, b0, b1, b2 = co
        return (a0 / SS, a1 / SS, a2, b0 / SS, b1 / SS, b2)
    sh = sample(shade)
    ys, xs = np.mgrid[0:H * SS, 0:W * SS] / SS
    u = ((xs - cx) * c + (ys - cy) * s) / a_
    v = (-(xs - cx) * s + (ys - cy) * c) / b_
    rr = np.sqrt(u * u + v * v)
    fade = np.clip((1.0 - rr) / .08, 0, 1)                  # keep the relief inside the flat disc
    sh = sh * fade
    big = np.asarray(base.resize((W * SS, H * SS), Image.LANCZOS)).astype(float)
    rgb = big[..., :3]
    hi = np.clip(sh, 0, 1)[..., None]; lo = np.clip(-sh, 0, 1)[..., None]
    deep = np.array([.36, .22, .06])                        # shadows stay a deep gold, never grey
    rgb = rgb * (1 - lo * (1 - deep) * .95) + hi * (255 - rgb) * .75 * np.array([1, .93, .70])
    big[..., :3] = rgb.clip(0, 255)
    out = Image.fromarray(big.astype("uint8"), "RGBA").resize((W, H), Image.LANCZOS)
    return out

dest = REPO / "src/preloader/assets"
relief("face.webp", 141, 148, 122 * .95, 84 * .95, -10).save(dest / "face.webp", quality=92, method=6)
relief("tilt.webp", 102, 140, 117 * .95, 47 * .95, -13).save(dest / "tilt.webp", quality=92, method=6)
print("done")
