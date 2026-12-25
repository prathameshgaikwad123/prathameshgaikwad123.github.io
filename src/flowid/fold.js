/* The FLOWID brochure as paper: one sheet folded once, so two leaves on a fold.
   It is opened and turned over by hand, or from the buttons.

   A page is 1 wide and 1.414 tall. x runs from the fold, z up off the table.
   Each leaf is a strip whose angle grows from the fold to its free edge, which
   is what makes it bend like paper instead of swinging like a door.

   mountFold(stage, options) resolves to { go, destroy }, or to null where there
   is no WebGL2, and the page keeps its still picture. */

import { clamp, mix, picture, program, smooth, texture } from './gl.js';

const TALL = Math.SQRT2;
const COLS = 40;
const ROWS = 10;
const STEPS = 8;
const TILT = 0.36;
const F = 0.5;

const PLACE = `
uniform vec4 view;
uniform vec2 turn;
vec4 place(vec3 p) {
    p.x -= view.x;
    p.xz = mat2(cos(turn.x), -sin(turn.x), sin(turn.x), cos(turn.x)) * p.xz;
    p.yz = mat2(cos(turn.y), -sin(turn.y), sin(turn.y), cos(turn.y)) * p.yz;
    float w = view.y - p.z;
    return vec4(p.x * 2. / view.z, (p.y + view.w) * 2. / ${F}, w * .2 - .2, w);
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
in vec3 a;
in vec3 n;
in vec2 st;
out vec3 at, up;
out vec2 uv;
${PLACE}
void main() { at = a; up = n; uv = st; gl_Position = place(a); }`;

const PAPER_FRAGMENT = `
in vec3 at, up;
in vec2 uv;
uniform sampler2D front, back;
uniform float which;
out vec4 ink;
${SHADOW}
void main() {
    vec3 n = normalize(up);
    bool face = gl_FrontFacing;
    vec3 c = face ? texture(front, uv, -.6).rgb : texture(back, vec2(1. - uv.x, uv.y), -.6).rgb;
    if (!face) n = -n;

    vec3 l = normalize(vec3(-.32, .30, 1.));
    float lit = max(dot(n, l), 0.) / l.z;
    float shade = mix(.58, 1., clamp(lit, 0., 1.05));
    shade += pow(max(dot(n, normalize(l + vec3(0, -.2, 1))), 0.), 26.) * .035 - .035;

    /* Dark in the fold, and under whatever is held above it. */
    shade *= 1. - .20 * exp(-uv.x * 16.);
    float other = which < .5 ? under(leafB, at) : under(leafA, at);
    shade *= 1. - other * .42;
    ink = vec4(c * shade, 1);
}`;

const TABLE_VERTEX = `
in vec2 a;
out vec3 at;
${PLACE}
void main() { at = vec3(a * 2.6, 0); gl_Position = place(at); }`;

const TABLE_FRAGMENT = `
in vec3 at;
out vec4 ink;
${SHADOW}
void main() {
    /* A tight shadow at the edge of the paper and a wide one round it. */
    vec3 low = at - vec3(-.02, .025, .0), wide = at - vec3(.0, -.03, .22);
    float s = max(under(leafA, low), under(leafB, low));
    float w = max(under(leafA, wide), under(leafB, wide));
    float a = 1. - (1. - s * .42) * (1. - w * .34);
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

export async function mountFold(stage, { onAt, onLost }) {
    const canvas = stage.querySelector('canvas');
    const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: true });
    if (!gl || gl.isContextLost()) return null;

    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const file = stage.clientHeight * Math.min(2, window.devicePixelRatio || 1) > 1250 ? 1810 : 1280;
    const pages = await Promise.all([1, 2, 3, 4].map((n) => picture(`brochure-${n}-${file}.webp`)));

    const paper = program(gl, PAPER_VERTEX.replace('in vec3 a;', 'layout(location=0) in vec3 a;')
        .replace('in vec3 n;', 'layout(location=1) in vec3 n;')
        .replace('in vec2 st;', 'layout(location=2) in vec2 st;'), PAPER_FRAGMENT);
    const table = program(gl, TABLE_VERTEX, TABLE_FRAGMENT);
    if (!paper || !table) return null;

    pages.forEach((im, i) => texture(gl, i, im));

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

    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    /* How far over each leaf is, 0 on the right to 1 on the left. */
    const leaf = [{ t: 0, lift: 0, up: 0 }, { t: 0, lift: 0, up: 0 }];
    let at = 0;
    let moves = [];
    let held = null;
    const look = { x: 0, y: 0, tx: 0, ty: 0 };
    let frame = 0;
    let last = 0;
    let seen = false;
    let gone = false;
    let view = null;

    const measure = () => {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = Math.max(1, Math.round(stage.clientWidth * dpr));
        const h = Math.max(1, Math.round(stage.clientHeight * dpr));
        if (canvas.width !== w || canvas.height !== h) {
            canvas.width = w;
            canvas.height = h;
            gl.viewport(0, 0, w, h);
        }
    };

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

    const draw = () => {
        const [a, b] = leaf.map((l) => smooth(l.t));
        const aspect = canvas.width / canvas.height;
        const open = clamp(a - b);
        const middle = 0.5 - a * 0.5 - b * 0.5;
        const wide = mix(1.3, 2.35, open);
        const far = Math.max((TALL * 1.17) / F, wide / (F * aspect));

        const shapes = [shapeOf(0), shapeOf(1)];
        const curves = shapes.map((s) => thin(curve(s.from, s.to, s.z)));

        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

        const common = ({ p, uniform: u }) => {
            gl.useProgram(p);
            gl.uniform4f(u('view'), middle, far, F * aspect, 0.02);
            gl.uniform2f(u('turn'), look.x * 0.07, TILT - look.y * -0.04);
            gl.uniform2fv(u('leafA'), curves[0]);
            gl.uniform2fv(u('leafB'), curves[1]);
        };

        gl.disable(gl.DEPTH_TEST);
        gl.enable(gl.BLEND);
        gl.bindVertexArray(top);
        common(table);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        gl.disable(gl.BLEND);
        gl.enable(gl.DEPTH_TEST);

        gl.bindVertexArray(sheet);
        gl.bindBuffer(gl.ARRAY_BUFFER, points);
        common(paper);
        for (let i = 1; i >= 0; i -= 1) {
            const twist = held && held.leaf === i ? held.twist * Math.sin(Math.PI * leaf[i].t) : 0;
            fill(shapes[i], twist);
            gl.bufferSubData(gl.ARRAY_BUFFER, 0, mesh);
            gl.uniform1i(paper.uniform('front'), i * 2);
            gl.uniform1i(paper.uniform('back'), i * 2 + 1);
            gl.uniform1f(paper.uniform('which'), i);
            gl.drawElements(gl.TRIANGLES, index.length, gl.UNSIGNED_SHORT, 0);
        }
        view = { far, aspect };
    };

    const tick = (time) => {
        frame = 0;
        if (gone || !seen) return;
        const dt = Math.min(0.05, last ? (time - last) / 1000 : 0.016);
        last = time;

        moves = moves.filter((m) => {
            m.now += dt;
            const k = clamp((m.now - m.wait) / m.over);
            leaf[m.leaf].t = mix(m.from, m.to, m.curve(k));
            return k < 1;
        });

        const k = 1 - Math.exp(-dt * 10);
        let busy = moves.length > 0;
        leaf.forEach((l) => {
            l.lift += (l.up - l.lift) * k;
            if (Math.abs(l.up - l.lift) > 0.004) busy = true;
        });
        look.x += (look.tx - look.x) * k * 0.6;
        look.y += (look.ty - look.y) * k * 0.6;
        if (Math.abs(look.tx - look.x) + Math.abs(look.ty - look.y) > 0.004) busy = true;

        draw();
        if (busy || held) frame = requestAnimationFrame(tick);
        else last = 0;
    };
    const wake = () => { if (!frame && seen && !gone) frame = requestAnimationFrame(tick); };

    const settle = (next, curveOf = ease, over = 1.05) => {
        const goals = [next > 0 ? 1 : 0, next > 1 ? 1 : 0];
        moves = [];
        let wait = 0;
        const order = next >= at ? [0, 1] : [1, 0];
        order.forEach((i) => {
            const from = leaf[i].t;
            if (Math.abs(from - goals[i]) < 1e-4) return;
            if (still) { leaf[i].t = goals[i]; return; }
            moves.push({ leaf: i, from, to: goals[i], now: 0, wait, over: over * (0.45 + 0.55 * Math.abs(from - goals[i])), curve: curveOf });
            wait += 0.28;
        });
        leaf.forEach((l) => { l.up = 0; });
        if (next !== at) {
            at = next;
            onAt(at);
        }
        wake();
    };

    /* ---- by hand ---- */

    /* Which leaf a press on this side would take, and which way. */
    const reach = (x) => {
        const right = x > 0;
        if (at === 0) return { leaf: 0, back: false };
        if (at === 2) return { leaf: 1, back: true };
        return right ? { leaf: 1, back: false } : { leaf: 0, back: true };
    };
    const side = (e) => {
        const box = stage.getBoundingClientRect();
        return ((e.clientX - box.left) / box.width) * 2 - 1;
    };

    const onDown = (e) => {
        if (e.button) return;
        const box = stage.getBoundingClientRect();
        const pageWide = box.width / (view.far * F * view.aspect);
        moves = [];
        const got = reach(side(e));
        held = {
            ...got,
            id: e.pointerId,
            x: e.clientX,
            y: e.clientY,
            from: leaf[got.leaf].t,
            room: pageWide * 1.7,
            far: 0,
            speed: 0,
            px: e.clientX,
            time: e.timeStamp,
            twist: (((e.clientY - box.top) / box.height) - 0.5) * -1.1,
        };
        canvas.setPointerCapture(e.pointerId);
        stage.dataset.held = '';
        wake();
    };
    const onMove = (e) => {
        if (!held) {
            if (e.pointerType !== 'mouse') return;
            const box = stage.getBoundingClientRect();
            look.tx = side(e);
            look.ty = ((e.clientY - box.top) / box.height) * 2 - 1;
            const got = reach(look.tx);
            leaf.forEach((l, i) => { l.up = i === got.leaf ? 1 : 0; });
            wake();
            return;
        }
        if (e.pointerId !== held.id) return;
        const dx = e.clientX - held.x;
        held.far = Math.max(held.far, Math.hypot(dx, e.clientY - held.y));
        const dt = Math.max(1, e.timeStamp - held.time);
        held.speed = mix(held.speed, (e.clientX - held.px) / dt, 0.5);
        held.px = e.clientX;
        held.time = e.timeStamp;
        leaf[held.leaf].t = clamp(held.from - dx / held.room);
        wake();
    };
    const onUp = (e) => {
        if (!held || e.pointerId !== held.id) return;
        const h = held;
        held = null;
        delete stage.dataset.held;
        const base = h.leaf;
        const stale = e.timeStamp - h.time > 90;
        const speed = stale ? 0 : h.speed;
        let over;
        if (e.type === 'pointercancel') over = h.from > 0.5;
        else if (h.far < 7) over = !h.back;
        else if (Math.abs(speed) > 0.35) over = speed < 0;
        else over = leaf[h.leaf].t > 0.5;
        const tapped = h.far < 7;
        settle(base + (over ? 1 : 0), tapped ? ease : (t) => 1 - (1 - t) ** 3, tapped ? 1.05 : 0.8);
    };
    const onLeave = () => {
        look.tx = 0;
        look.ty = 0;
        leaf.forEach((l) => { l.up = 0; });
        wake();
    };

    const onResize = () => { measure(); draw(); };
    const watch = new IntersectionObserver(([entry]) => {
        seen = entry.isIntersecting;
        if (seen) wake(); else last = 0;
    });

    const destroy = () => {
        gone = true;
        cancelAnimationFrame(frame);
        watch.disconnect();
        window.removeEventListener('resize', onResize);
        canvas.removeEventListener('pointerdown', onDown);
        canvas.removeEventListener('pointermove', onMove);
        canvas.removeEventListener('pointerup', onUp);
        canvas.removeEventListener('pointercancel', onUp);
        canvas.removeEventListener('pointerleave', onLeave);
        canvas.removeEventListener('webglcontextlost', onGone);
    };
    function onGone() { destroy(); onLost(); }

    measure();
    draw();
    watch.observe(stage);
    window.addEventListener('resize', onResize);
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);
    canvas.addEventListener('pointerleave', onLeave);
    canvas.addEventListener('webglcontextlost', onGone);

    return { go: (n) => settle(clamp(n, 0, 2)), destroy };
}
