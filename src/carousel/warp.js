import { QUAD, STRENGTH, PIVOT_NEAR, PIVOT_RIM, BEND_MIN, BEND_MAX, LUT_SIZE, LUT_ROWS } from './config.js';

const mix = (a, b, t) => a + (b - a) * t;

/* The field. Flat across the middle, then a ramp to the rim that leaves the flat
   gently: a card lying across the start of it is curved there, never creased.
   A bend that starts late has less room, so it climbs a little sooner. */
export function fieldAt(u, onset) {
    const s = Math.min(Math.max((Math.abs(u) - onset) / (1 - onset), 0), 1);
    return Math.pow(s, 2 - 0.4 * Math.min(Math.max((onset - 0.49) / 0.31, 0), 1));
}

/* The lookup the glass is drawn from. Across: how far each point of the stage is
   moved sideways, and the field there. Down: the same for every place the bend
   can start, BEND_MIN to BEND_MAX, so it can slide from one to another. */
let table = null;

export function warpTable() {
    if (table) return table;
    const size = LUT_SIZE;
    const mid = size / 2;
    const h = 1 / size;
    table = new Float32Array(size * LUT_ROWS * 2);

    for (let row = 0; row < LUT_ROWS; row++) {
        const onset = mix(BEND_MIN, BEND_MAX, row / (LUT_ROWS - 1));
        const inverse = (x) => {
            const u = (x - 0.5) * 2;
            return 1 / (1 + QUAD * u * u + STRENGTH * fieldAt(u, onset));
        };
        /* out from the middle; the other half is its mirror */
        let sum = 0;
        let from = inverse(0.5);
        for (let i = 0; i < mid; i++) {
            const x = 0.5 + (i + 0.5) * h;
            const step = i ? h : h / 2;
            const to = inverse(x);
            sum += ((from + 4 * inverse(x - step / 2) + to) / 6) * step;
            from = to;
            const shift = 0.5 + sum - x;
            const e = fieldAt((x - 0.5) * 2, onset);
            const right = (row * size + mid + i) * 2;
            const left = (row * size + mid - 1 - i) * 2;
            table[right] = shift;
            table[left] = -shift;
            table[right + 1] = e;
            table[left + 1] = e;
        }
    }
    return table;
}

/* Which row of the table an onset is, as a texture coordinate. */
export function rowOf(onset) {
    return (((onset - BEND_MIN) / (BEND_MAX - BEND_MIN)) * (LUT_ROWS - 1) + 0.5) / LUT_ROWS;
}

function read(nx, row, channel) {
    const data = warpTable();
    const at = Math.min(Math.max(nx * LUT_SIZE - 0.5, 0), LUT_SIZE - 1);
    const lo = Math.floor(at);
    const hi = Math.min(lo + 1, LUT_SIZE - 1);
    const top = Math.floor(row);
    const low = Math.min(top + 1, LUT_ROWS - 1);
    const across = (r) => mix(data[(r * LUT_SIZE + lo) * 2 + channel], data[(r * LUT_SIZE + hi) * 2 + channel], at - lo);
    return mix(across(top), across(low), row - top);
}

/* A point on the stage, back to the point of the flat row it shows. */
export function unwarpPoint(nx, ny, onset, out = {}) {
    const row = Math.min(Math.max(rowOf(onset) * LUT_ROWS - 0.5, 0), LUT_ROWS - 1);
    const e = read(nx, row, 1);
    const u = (nx - 0.5) * 2;
    const m = 1 + QUAD * u * u + STRENGTH * e;
    const pivot = PIVOT_NEAR + (PIVOT_RIM - PIVOT_NEAR) * Math.sqrt(e);

    out.x = nx + read(nx, row, 0);
    out.y = pivot + (ny - pivot) / m;
    return out;
}
