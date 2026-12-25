/* The stones. What they are made of is what the books give: the refractive index,
   the specific gravity, the hardness on Mohs' scale, the crystal family. `ink` is
   how much of red, green and blue each unit of the way through takes away.

   A cut is a list of planes round a middle, [nx, ny, nz, distance]; y is up, and
   half the narrower width is 1, which is 4 mm here. The sizes and the weights are
   measured from the cuts themselves. */

const D = Math.PI / 180;
const plane = (tilt, turn, d, up = 1) => [Math.sin(tilt * D) * Math.cos(turn * D), Math.cos(tilt * D) * up, Math.sin(tilt * D) * Math.sin(turn * D), d];
const GIRDLE = 0.035;

/* a round brilliant, and drawn out sideways, an oval */
function brilliant(long = 1) {
    const out = [], table = 0.56, high = GIRDLE + (1 - table) * Math.tan(34 * D);
    out.push([0, 1, 0, high]);
    for (let i = 0; i < 8; i++) out.push(plane(34, i * 45, Math.sin(34 * D) + GIRDLE * Math.cos(34 * D)));
    for (let i = 0; i < 8; i++) out.push(plane(20.5, 22.5 + i * 45, Math.sin(20.5 * D) * table * Math.cos(22.5 * D) + high * Math.cos(20.5 * D)));
    for (let i = 0; i < 16; i++) out.push(plane(40.2, 11.25 + i * 22.5, Math.sin(40.2 * D) * 0.992 + GIRDLE * Math.cos(40.2 * D)));
    for (let i = 0; i < 8; i++) out.push(plane(41, i * 45, Math.sin(41 * D) + GIRDLE * Math.cos(41 * D), -1));
    for (let i = 0; i < 16; i++) out.push(plane(42.4, 11.25 + i * 22.5, Math.sin(42.4 * D) * 0.992 + GIRDLE * Math.cos(42.4 * D), -1));
    for (let i = 0; i < 16; i++) out.push(plane(90, 11.25 + i * 22.5, 0.99));
    return out.map(([x, y, z, d]) => { const nx = x / long, l = Math.hypot(nx, y, z); return [nx / l, y / l, z / l, d / l]; });
}

/* a step cut: an oblong with its corners off, three steps up and three down */
function step(long = 1.38, corner = 0.36) {
    const out = [], sides = [];
    for (const [turn, d] of [[0, long], [90, 1], [180, long], [270, 1]]) sides.push([turn, d]);
    const c = (long + 1 - corner) / Math.SQRT2;
    for (const turn of [45, 135, 225, 315]) sides.push([turn, c]);
    const up = [[47, 0], [37, 0.13], [27, 0.26]], down = [[56, 0], [47, 0.30], [40, 0.60]];
    let high = 0;
    for (const [turn, d] of sides) {
        let y = GIRDLE, at = 0;
        up.forEach(([tilt, inset], i) => { if (i) { y += (inset - at) / 1 * Math.tan(up[i - 1][0] * D); at = inset; } out.push(plane(tilt, turn, Math.sin(tilt * D) * (d - inset) + Math.cos(tilt * D) * y)); });
        high = Math.max(high, y + 0.09 * Math.tan(27 * D));
        y = GIRDLE; at = 0;
        down.forEach(([tilt, inset], i) => { if (i) { y += (inset - at) * Math.tan(down[i - 1][0] * D); at = inset; } out.push(plane(tilt, turn, Math.sin(tilt * D) * (d - inset) + Math.cos(tilt * D) * y, -1)); });
        out.push(plane(90, turn, d));
    }
    out.push([0, 1, 0, high]);
    return out;
}

/* a cushion: a square with full sides, cut like a brilliant */
function cushion() {
    const out = [], r = (turn) => { const a = turn * D; return 1 / (Math.abs(Math.cos(a)) ** 3.1 + Math.abs(Math.sin(a)) ** 3.1) ** (1 / 3.1); };
    const high = GIRDLE + 0.40 * Math.tan(35 * D);
    out.push([0, 1, 0, high]);
    for (let i = 0; i < 8; i++) { const t = i * 45, q = r(t); out.push(plane(35, t, Math.sin(35 * D) * q + GIRDLE * Math.cos(35 * D)), plane(42, t, Math.sin(42 * D) * q + GIRDLE * Math.cos(42 * D), -1)); }
    for (let i = 0; i < 8; i++) out.push(plane(21, 22.5 + i * 45, Math.sin(21 * D) * 0.60 * r(22.5 + i * 45) + high * Math.cos(21 * D)));
    for (let i = 0; i < 16; i++) { const t = 11.25 + i * 22.5, q = r(t) * 0.985; out.push(plane(41.5, t, Math.sin(41.5 * D) * q + GIRDLE * Math.cos(41.5 * D)), plane(44.5, t, Math.sin(44.5 * D) * q + GIRDLE * Math.cos(44.5 * D), -1), plane(90, t, q)); }
    return out;
}

export const STONES = [
    { key: 'citrine', mm: '10.8 × 7.9 × 5.7', carats: '3.56', name: 'Citrine', cut: 'Step cut', planes: step(), n: 1.549, fire: 0.013, ink: [0.02, 0.27, 1.18], swatch: '#D98A1F', colour: 'Golden orange', family: 'Quartz', hardness: '7', gravity: 2.65 },
    { key: 'emerald', mm: '9.7 × 7.9 × 5.7', carats: '3.16', name: 'Emerald', cut: 'Step cut', planes: step(1.24, 0.40), n: 1.579, fire: 0.014, ink: [1.55, 0.20, 0.55], swatch: '#0E8F5B', colour: 'Bluish green', family: 'Beryl', hardness: '7.5 to 8', gravity: 2.72 },
    { key: 'sapphire', mm: '8.1 × 8.1 × 4.8', carats: '2.51', name: 'Sapphire', cut: 'Cushion', planes: cushion(), n: 1.766, fire: 0.018, ink: [1.10, 0.62, 0.09], swatch: '#1E3FB0', colour: 'Cornflower blue', family: 'Corundum', hardness: '9', gravity: 4.0 },
    { key: 'garnet', mm: '7.9 × 7.9 × 4.8', carats: '2.19', name: 'Garnet', cut: 'Round brilliant', planes: brilliant(), n: 1.77, fire: 0.024, ink: [0.13, 1.35, 1.05], swatch: '#A3122E', colour: 'Deep red', family: 'Garnet', hardness: '6.5 to 7.5', gravity: 3.93 },
    { key: 'peridot', mm: '10.3 × 7.9 × 4.8', carats: '2.42', name: 'Peridot', cut: 'Oval', planes: brilliant(1.3), n: 1.67, fire: 0.020, ink: [0.36, 0.13, 1.20], swatch: '#8DB524', colour: 'Yellowish green', family: 'Olivine', hardness: '6.5 to 7', gravity: 3.34 },
    { key: 'amethyst', mm: '9.7 × 7.9 × 4.8', carats: '1.80', name: 'Amethyst', cut: 'Oval', planes: brilliant(1.22), n: 1.549, fire: 0.013, ink: [0.34, 0.86, 0.12], swatch: '#7B3FB5', colour: 'Violet', family: 'Quartz', hardness: '7', gravity: 2.65 },
];
