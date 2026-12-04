# Gravity Jar: saved assets

Assets and brief for the portfolio micro-game. Nothing here is wired into the
site yet; see `BRIEF.md` for the full spec.

| File | What it is |
| --- | --- |
| `assets/coins/coin-master.webp` | Master gold coin, tilted, on black (1254 x 1254) |
| `assets/coins/coin-angle-02.webp` | Second tilted angle, on black (1145 x 1374) |
| `assets/coins/coin-edge.webp` | Coin almost edge-on, on black (1145 x 1374) |
| `assets/coins/coin-transparent.webp` | Tilted coin with a transparent background (RGBA, 1145 x 1374) |
| `assets/coins/coin-glow.webp` | Coin with the soft golden rim illumination, on black (1672 x 941) |
| `assets/coins/coin-master-trace.svg` | Vector trace of the master coin (2.4 MB, not optimised) |
| `assets/coins/coin-angle-trace.svg` | Vector trace of the second angle (1 MB, not optimised) |
| `assets/jar/jar-empty.png` | Empty glass jar with blue glow and reflection, on black (1672 x 941) |
| `assets/reference/jar-with-falling-coin.webp` | Reference frame: coin falling into the jar |

The coin and jar images are opaque (black background) except
`coin-transparent.webp`. Before use in the game, the black backgrounds need to
be keyed out or blended (for example `mix-blend-mode: screen` on a black scene).
