/* The FLOWID brochure as paper: one sheet folded once, so two leaves on a fold.

   A page is 1 wide and 1.414 tall. x runs from the fold, z up off the sheet.
   Each leaf is a strip whose angle grows from the fold to its free edge, which
   is what makes it bend like paper instead of swinging like a door.

   makeBrochure(gl) resolves to { draw, go, hover, grab, drag, release, step,
   open }. The hall decides where it is; this decides what shape it is in. */

import { clamp, mix, picture, program, smooth, texture } from './gl.js';

const TALL = Math.SQRT2;
const COLS = 40;
const ROWS = 10;
const STEPS = 8;

/* From the page to the hall, then through the hall's own camera. */
const PLACE = `
uniform vec3 at0, X, Y, Z, eye;
uniform mat3 cam;
uniform vec4 lens;
uniform float middle, size;
vec4 place(vec3 p) {
    vec3 q = at0 + size * ((p.x - middle) * X + p.y * Y + p.z * Z) - eye;
    q = q * cam;
    float w = -q.z;
    return vec4(q.x * 2. / lens.x + w * lens.z, q.y * 2. / lens.y + w * lens.w, w * .98 - .02, w);
}`;

const SHADOW = `
uniform vec2 leafA[${STEPS + 1}], leafB[${STEPS + 1}];
float ramp(float x, float s) { return smoothstep(-s, s, x); }
float strip(vec2 a, vec2 b, vec3 p) {
    a.y = max(a.y - p.z, 0.); b.y = max(b.y - p.z, 0.);
    float z = (a.y + b.y) * .5, s = .014 + z * .34;
    float x0 = a.x + a.y * .22, x1 = b.x + b.y * .22;
    float y = p.y + z * .2;
    float in_ = abs(ramp(p.x - x0, s) - ramp(p.x - x1, s));
    return in_ * ramp(y + ${(TALL / 2).toFixed(4)}, s) * ramp(${(TALL / 2).toFixed(4)} - y, s) * smoothstep(.0, .004, z) / (1. + z * 1.5);
}
float under(vec2 leaf[${STEPS + 1}], vec3 p) {
    float s = 0.;
    for (int i = 0; i < ${STEPS}; i++) s += strip(leaf[i], leaf[i + 1], p);
    return min(s, 1.);
}`;

const PAPER_VERTEX = `
layout(location = 0) in vec3 a;
layout(location = 1) in vec3 n;
layout(location = 2) in vec2 st;
out vec3 at, up;
out vec2 uv;
${PLACE}
void main() { at = a; up = n; uv = st; gl_Position = place(a); }`;

const PAPER_FRAGMENT = `
in vec3 at, up;
in vec2 uv;
uniform sampler2D front, back;
uniform float which, lit;
out vec4 ink;
${SHADOW}
void main() {
    vec3 n = normalize(up);
    bool face = gl_FrontFacing;
    vec3 c = face ? texture(front, uv, -.6).rgb : texture(back, vec2(1. - uv.x, uv.y), -.6).rgb;
    if (!face) n = -n;

    vec3 l = normalize(vec3(-.32, .30, 1.));
    float shade = mix(.58, 1., clamp(max(dot(n, l), 0.) / l.z, 0., 1.05));
    shade += pow(max(dot(n, normalize(l + vec3(0, -.2, 1))), 0.), 26.) * .035 - .035;

    /* Dark in the fold, and under whatever is held above it. */
    shade *= 1. - .20 * exp(-uv.x * 16.);
    float other = which < .5 ? under(leafB, at) : under(leafA, at);
    shade *= 1. - other * .42;

    /* On the stand it has only the banner to light it, from its left. */
    vec3 hall = vec3(1., .93, .86) * mix(.72, .90, clamp(.5 - at.x * .5, 0., 1.));
    ink = vec4(c * shade * mix(hall, vec3(1), lit), 1);
}`;

const TABLE_VERTEX = `
layout(location = 0) in vec2 a;
out vec3 at;
${PLACE}
void main() { at = vec3(a * 1.9, 0); at.x += middle; gl_Position = place(at); }`;

const TABLE_FRAGMENT = `
in vec3 at;
uniform float dark;
out vec4 ink;
${SHADOW}
void main() {
    /* A tight shadow at the edge of the paper and a wide one round it. */
    vec3 low = at - vec3(-.02, .025, .0), wide = at - vec3(.0, -.03, .22);
    float s = max(under(leafA, low), under(leafB, low));
    float w = max(under(leafA, wide), under(leafB, wide));
    float a = (1. - (1. - s * .42) * (1. - w * .34)) * dark;
    ink = vec4(vec3(.30, .08, .01) * a, a);
}`;

/* Points along a leaf, from the fold to the free edge. */
const curve = (from, to, z) => {
    const out = [[0, z]];
    let x = 0;
    let y = z;
    for (let i = 0; i < COLS; i += 1) {
        const s = (i + 0.5) / COLS;
        const angle = mix(from, to, smooth(s) * 0.7 + s * 0.3);
        x += Math.cos(angle) / COLS;
        y += Math.sin(angle) / COLS;
        out.push([x, y]);
    }
    return out;
};

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const land = (t) => 1 - (1 - t) ** 3;

export async function makeBrochure(gl, { unit, width, onAt }) {
    const pages = await Promise.all([1, 2, 3, 4].map((n) => picture(`brochure-${n}-${width}.webp`)));
    const paper = program(gl, PAPER_VERTEX, PAPER_FRAGMENT);
    const table = program(gl, TABLE_VERTEX, TABLE_FRAGMENT);
    if (!paper || !table) return null;

    pages.forEach((im, i) => texture(gl, unit + i, im));

    /* One grid, refilled for each leaf as it moves. */
    const across = COLS + 1;
    const mesh = new Float32Array(across * (ROWS + 1) * 8);
    const index = [];
    for (let r = 0; r < ROWS; r += 1) {
        for (let c = 0; c < COLS; c += 1) {
            const i = r * across + c;
            index.push(i, i + across, i + 1, i + 1, i + across, i + across + 1);
        }
    }
    const sheet = gl.createVertexArray();
    gl.bindVertexArray(sheet);
    const points = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, points);
    gl.bufferData(gl.ARRAY_BUFFER, mesh.byteLength, gl.DYNAMIC_DRAW);
    [[3, 0], [3, 12], [2, 24]].forEach(([n, off], i) => {
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i, n, gl.FLOAT, false, 32, off);
    });
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(index), gl.STATIC_DRAW);

    const top = gl.createVertexArray();
    gl.bindVertexArray(top);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);

    /* How far over each leaf is, 0 on the right to 1 on the left. */
    const leaf = [{ t: 0, lift: 0, up: 0 }, { t: 0, lift: 0, up: 0 }];
    let at = 0;
    let moves = [];
    let held = null;

    const shapeOf = (i) => {
        const { t, lift } = leaf[i];
        /* The free edge leads and the fold follows. */
        let from = Math.PI * smooth(clamp(t * 1.3 - 0.3));
        let to = Math.PI * smooth(clamp(t * 1.3));
        const stack = i === 0 ? 0.007 * (1 - t) : 0.007 * t;
        const rest = 0.02 + lift * 0.2;
        const open = i === 0 ? 1 - t : t;
        if (i === 0 && t < 0.5) { from += rest * open; to += rest * open * 0.6; }
        if (i === 1 && t > 0.5) { from -= rest * open; to -= rest * open * 0.6; }
        if (i === 1 && t < 0.5) { from += lift * 0.12; to += lift * 0.2; }
        if (i === 0 && t > 0.5) { from -= lift * 0.12; to -= lift * 0.2; }
        return { from, to, z: 0.003 + stack };
    };

    const fill = ({ from, to, z }, twist) => {
        const lines = [];
        for (let r = 0; r <= ROWS; r += 1) {
            const v = r / ROWS;
            const skew = twist * (v - 0.5);
            lines.push(curve(clamp(from + skew * 0.3, 0, Math.PI), clamp(to + skew, 0, Math.PI), z));
        }
        let k = 0;
        for (let r = 0; r <= ROWS; r += 1) {
            for (let c = 0; c <= COLS; c += 1) {
                const [x, h] = lines[r][c];
                const y = TALL * (0.5 - r / ROWS);
                const a = lines[r][Math.max(0, c - 1)];
                const b = lines[r][Math.min(COLS, c + 1)];
                const o = lines[Math.max(0, r - 1)][c];
                const q = lines[Math.min(ROWS, r + 1)][c];
                const tx = b[0] - a[0];
                const tz = b[1] - a[1];
                const sy = TALL / ROWS * (Math.min(ROWS, r + 1) - Math.max(0, r - 1));
                const sx = o[0] - q[0];
                const sz = o[1] - q[1];
                /* (tx,0,tz) x (sx,sy,sz) */
                mesh[k] = x; mesh[k + 1] = y; mesh[k + 2] = h;
                mesh[k + 3] = -tz * sy; mesh[k + 4] = tz * sx - tx * sz; mesh[k + 5] = tx * sy;
                mesh[k + 6] = c / COLS; mesh[k + 7] = r / ROWS;
                k += 8;
            }
        }
        return lines[ROWS >> 1];
    };

    const thin = (line) => {
        const out = new Float32Array((STEPS + 1) * 2);
        for (let i = 0; i <= STEPS; i += 1) {
            const p = line[Math.round((i / STEPS) * COLS)];
            out[i * 2] = p[0];
            out[i * 2 + 1] = p[1];
        }
        return out;
    };

    /* How open it is, and where its middle falls, so the hall can frame it. */
    const spread = () => {
        const [a, b] = leaf.map((l) => smooth(l.t));
        return { open: clamp(a - b), middle: 0.5 - a * 0.5 - b * 0.5 };
    };

    const draw = (set) => {
        const { middle } = spread();
        const shapes = [shapeOf(0), shapeOf(1)];
        const curves = shapes.map((s) => thin(curve(s.from, s.to, s.z)));

        const common = ({ p, uniform: u }) => {
            gl.useProgram(p);
            gl.uniform3fv(u('at0'), set.at);
            gl.uniform3fv(u('X'), set.X);
            gl.uniform3fv(u('Y'), set.Y);
            gl.uniform3fv(u('Z'), set.Z);
            gl.uniform3fv(u('eye'), set.eye);
            gl.uniformMatrix3fv(u('cam'), false, set.cam);
            gl.uniform4fv(u('lens'), set.lens);
            gl.uniform1f(u('middle'), middle);
            gl.uniform1f(u('size'), set.size);
            gl.uniform2fv(u('leafA'), curves[0]);
            gl.uniform2fv(u('leafB'), curves[1]);
        };

        if (set.dark > 0.004) {
            gl.enable(gl.BLEND);
            gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
            gl.bindVertexArray(top);
            common(table);
            gl.uniform1f(table.uniform('dark'), set.dark);
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
            gl.disable(gl.BLEND);
        }

        gl.enable(gl.DEPTH_TEST);
        gl.depthFunc(gl.LEQUAL);
        gl.clear(gl.DEPTH_BUFFER_BIT);
        gl.bindVertexArray(sheet);
        gl.bindBuffer(gl.ARRAY_BUFFER, points);
        common(paper);
        gl.uniform1f(paper.uniform('lit'), set.lit);
        for (let i = 1; i >= 0; i -= 1) {
            const twist = held && held.leaf === i ? held.twist * Math.sin(Math.PI * leaf[i].t) : 0;
            fill(shapes[i], twist);
            gl.bufferSubData(gl.ARRAY_BUFFER, 0, mesh);
            gl.uniform1i(paper.uniform('front'), unit + i * 2);
            gl.uniform1i(paper.uniform('back'), unit + i * 2 + 1);
            gl.uniform1f(paper.uniform('which'), i);
            gl.drawElements(gl.TRIANGLES, index.length, gl.UNSIGNED_SHORT, 0);
        }
        gl.disable(gl.DEPTH_TEST);
        gl.bindVertexArray(null);
    };

    /* Moves on by dt seconds, and says whether there is more to come. */
    const step = (dt) => {
        moves = moves.filter((m) => {
            m.now += dt;
            const k = clamp((m.now - m.wait) / m.over);
            leaf[m.leaf].t = mix(m.from, m.to, m.curve(k));
            return k < 1;
        });
        const k = 1 - Math.exp(-dt * 10);
        let busy = moves.length > 0 || Boolean(held);
        leaf.forEach((l) => {
            l.lift += (l.up - l.lift) * k;
            if (Math.abs(l.up - l.lift) > 0.004) busy = true;
        });
        return busy;
    };

    const go = (to, curveOf = ease, over = 1.05) => {
        const next = clamp(to, 0, 2);
        const goals = [next > 0 ? 1 : 0, next > 1 ? 1 : 0];
        const order = next >= at ? [0, 1] : [1, 0];
        let wait = 0;
        moves = [];
        order.forEach((i) => {
            const from = leaf[i].t;
            const far = Math.abs(from - goals[i]);
            if (far < 1e-4) return;
            moves.push({ leaf: i, from, to: goals[i], now: 0, wait, over: over * (0.45 + 0.55 * far), curve: curveOf });
            wait += 0.28;
        });
        leaf.forEach((l) => { l.up = 0; });
        if (next !== at) {
            at = next;
            onAt(at);
        }
    };

    /* Which leaf a press on this side of the fold would take, and which way. */
    const reach = (right) => {
        if (at === 0) return { leaf: 0, back: false };
        if (at === 2) return { leaf: 1, back: true };
        return right ? { leaf: 1, back: false } : { leaf: 0, back: true };
    };

    const hover = (right) => {
        const got = right === null ? null : reach(right);
        leaf.forEach((l, i) => { l.up = got && i === got.leaf ? 1 : 0; });
    };

    const grab = (e, right, room, twist) => {
        const got = reach(right);
        moves = [];
        held = { ...got, x: e.clientX, y: e.clientY, px: e.clientX, time: e.timeStamp, from: leaf[got.leaf].t, room, far: 0, speed: 0, twist };
    };

    const drag = (e) => {
        if (!held) return;
        const dx = e.clientX - held.x;
        held.far = Math.max(held.far, Math.hypot(dx, e.clientY - held.y));
        held.speed = mix(held.speed, (e.clientX - held.px) / Math.max(1, e.timeStamp - held.time), 0.5);
        held.px = e.clientX;
        held.time = e.timeStamp;
        leaf[held.leaf].t = clamp(held.from - dx / held.room);
    };

    /* Let go: a tap turns it, a flick carries it, anything else falls to the
       nearer side. A press the browser took for scrolling puts it back. */
    const release = (e) => {
        if (!held) return;
        const h = held;
        held = null;
        const speed = e.timeStamp - h.time > 90 ? 0 : h.speed;
        const tapped = h.far < 7;
        let over;
        if (e.type === 'pointercancel') over = h.from > 0.5;
        else if (tapped) over = !h.back;
        else if (Math.abs(speed) > 0.35) over = speed < 0;
        else over = leaf[h.leaf].t > 0.5;
        go(h.leaf + (over ? 1 : 0), tapped ? ease : land, tapped ? 1.05 : 0.8);
    };

    return { draw, step, spread, go, hover, grab, drag, release, isHeld: () => Boolean(held), at: () => at };
}
