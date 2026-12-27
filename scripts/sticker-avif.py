"""An AVIF beside each of Fuji-san's animated stickers.

The WebP keeps every frame almost whole; AVIF keeps what changes, at about a
seventh of the size. The WebP stays, for a browser that cannot show the AVIF.
Run it again after adding or changing a sticker:

    python3 scripts/sticker-avif.py
"""
from glob import glob
from multiprocessing import Pool
from os.path import getsize
from PIL import Image

LINE = 'public/assets/images/projects/amanoya-mascot/line/*.webp'

def convert(path):
    source, frames, times = Image.open(path), [], []
    for n in range(source.n_frames):
        source.seek(n)
        source.load()
        frames.append(source.convert('RGBA'))
        times.append(source.info['duration'])
    out = path[:-5] + '.avif'
    frames[0].save(out, 'avif', save_all=True, append_images=frames[1:], duration=times, quality=54, speed=5, max_threads=1)
    assert Image.open(out).n_frames == len(frames), path
    return getsize(path), getsize(out)

if __name__ == '__main__':
    with Pool(4) as pool:
        sizes = pool.map(convert, sorted(p for p in glob(LINE) if not p.endswith('-still.webp')), chunksize=1)
    print(f'{len(sizes)} stickers, {sum(a for a, b in sizes) / 1e6:.1f} MB to {sum(b for a, b in sizes) / 1e6:.1f} MB')
