"""Cuts Zen Maru Gothic (SIL OFL 1.1) down to the characters the Japanese
pages use, plus all kana, so they load kilobytes, not megabytes.

    pip install fonttools brotli
    npm pack @fontsource/zen-maru-gothic && tar xzf fontsource-zen-maru-gothic-*.tgz
    python3 scripts/subset-ja-font.py package/files

Run it again after adding a kanji that was not on the page before.
"""

import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SOURCES = ['src/data/around.ja.js', 'src/data/japan.ja.js', 'src/data/amanoya.ja.js', 'src/data/fujiline.js', 'src/data/fujisan.js']

text = ''.join((ROOT / s).read_text(encoding='utf8') for s in SOURCES)
kana = ''.join(map(chr, [*range(0x3000, 0x3020), *range(0x3041, 0x3097), *range(0x30A0, 0x3100)]))
chars = ''.join(sorted({c for c in text + kana if ord(c) >= 0x3000 or c == '…'}))

for weight in (500, 700):
    out = ROOT / f'src/fonts/zen-maru-gothic-{weight}-ja.woff2'
    subprocess.run([
        sys.executable, '-m', 'fontTools.subset',
        str(Path(sys.argv[1]) / f'zen-maru-gothic-japanese-{weight}-normal.woff2'),
        f'--text={chars}', '--layout-features=*', '--flavor=woff2', f'--output-file={out}',
    ], check=True)
    print(out.name, f'{out.stat().st_size / 1024:.0f} KB, {len(chars)} characters')
