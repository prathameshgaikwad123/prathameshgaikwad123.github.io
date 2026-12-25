/* The outdoor unit of an air conditioner, modelled in code: a cabinet 8 wide,
   5.6 tall and 3 deep, in units of 10 cm, standing on y = 0 with its fan facing
   +z. The fan is on the left and the machinery on the right.

   buildUnit(T) gives the whole of it and its parts by name. Each part is a
   group that can be moved without the others. */

import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const W = 8;
const H = 5.6;
const D = 3;
const SPLIT = 1.75;
const FAN = { x: -1.12, y: 2.86, r: 2.28 };

export function buildUnit(T) {
    const mats = {};
    const parts = {};
    const unit = new T.Group();

    const mat = (part, options) => {
        const m = new T.MeshStandardMaterial(options);
        (mats[part] ||= []).push(m);
        return m;
    };
    const group = (name) => {
        const g = new T.Group();
        g.name = name;
        parts[name] = g;
        unit.add(g);
        return g;
    };
    const add = (g, geometry, material, x = 0, y = 0, z = 0) => {
        const m = new T.Mesh(geometry, material);
        m.position.set(x, y, z);
        m.castShadow = true;
        m.receiveShadow = true;
        g.add(m);
        return m;
    };
    const box = (w, h, d, r = 0.03) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1));
    const v = (...p) => new T.Vector3(...p);
    const at = (geometry, x, y, z, rx = 0, ry = 0, rz = 0) => {
        geometry.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz)));
        return geometry.translate(x, y, z);
    };
    const merge = (list) => mergeGeometries(list.map((g) => (g.index ? g.toNonIndexed() : g)).map((g) => {
        Object.keys(g.attributes).forEach((k) => { if (k !== 'position' && k !== 'normal' && k !== 'uv') g.deleteAttribute(k); });
        return g;
    }));

    /* A pipe through points, with real bends at the corners. */
    const pipe = (points, r, bend = 0.28) => {
        const path = new T.CurvePath();
        let from = points[0];
        for (let i = 1; i < points.length - 1; i += 1) {
            const p = points[i];
            const a = p.clone().add(from.clone().sub(p).setLength(Math.min(bend, p.distanceTo(from) / 2.05)));
            const b = p.clone().add(points[i + 1].clone().sub(p).setLength(Math.min(bend, p.distanceTo(points[i + 1]) / 2.05)));
            path.add(new T.LineCurve3(from, a));
            path.add(new T.QuadraticBezierCurve3(a, p, b));
            from = b;
        }
        path.add(new T.LineCurve3(from, points[points.length - 1]));
        return new T.TubeGeometry(path, points.length * 14, r, 14, false);
    };

    /* ---- sheet metal: base, back, divider, right side ---- */
    {
        const g = group('sheet');
        const steel = mat('sheet', { color: '#BEC6CC', metalness: 0.92, roughness: 0.36, side: T.DoubleSide });
        const dark = mat('sheet', { color: '#343A40', metalness: 0.4, roughness: 0.6 });
        add(g, box(W - 0.1, 0.16, D - 0.1), steel, 0, 0.16, 0);
        [-2.7, 2.7].forEach((x) => add(g, box(0.62, 0.14, D + 0.75, 0.05), steel, x, 0.02, 0));
        add(g, box(0.07, H - 0.5, D - 0.7), steel, SPLIT, H / 2 - 0.02, -0.05);

        /* The right side, with its louvres pressed in. */
        const side = new T.Shape();
        side.moveTo(-D / 2 + 0.08, 0); side.lineTo(D / 2 - 0.1, 0); side.lineTo(D / 2 - 0.1, H - 0.4); side.lineTo(-D / 2 + 0.08, H - 0.4);
        for (let i = 0; i < 7; i += 1) {
            const hole = new T.Path();
            const y = 2.6 + i * 0.32;
            hole.moveTo(-0.85, y); hole.lineTo(0.85, y); hole.lineTo(0.85, y + 0.13); hole.lineTo(-0.85, y + 0.13);
            side.holes.push(hole);
        }
        const panel = new T.ExtrudeGeometry(side, { depth: 0.06, bevelEnabled: false });
        panel.rotateY(Math.PI / 2);
        add(g, panel, steel, W / 2 - 0.12, 0.22, 0);
        const fins = [];
        for (let i = 0; i < 7; i += 1) fins.push(at(box(0.05, 0.22, 1.74, 0.02), W / 2 - 0.02, 2.92 + i * 0.32, 0, 0, 0, -0.62));
        add(g, merge(fins), steel);

        /* The guard at the back that keeps hands off the coil. */
        const bars = [];
        for (let i = 0; i <= 11; i += 1) bars.push(new T.CylinderGeometry(0.022, 0.022, H - 0.6, 6).translate(-W / 2 + 0.2 + i * 0.5, H / 2, -D / 2 - 0.02));
        for (let i = 0; i <= 5; i += 1) bars.push(at(new T.CylinderGeometry(0.022, 0.022, 5.6, 6), -1.05, 0.5 + i * 0.92, -D / 2 - 0.04, 0, 0, Math.PI / 2));
        add(g, merge(bars), dark);
    }

    /* ---- the cover: front, left side and lid, powder coated ---- */
    const wipe = { value: 1 };
    {
        const g = group('coat');
        const lid = group('lid');
        const paint = mat('coat', { color: '#F1EEE6', metalness: 0.02, roughness: 0.62, side: T.DoubleSide });
        /* From bare steel to paint, by height, so the coat can be seen going on. */
        paint.onBeforeCompile = (s) => {
            s.uniforms.wipe = wipe;
            s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vUp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvUp = position.y + position.x * .12;');
            s.fragmentShader = s.fragmentShader
                .replace('#include <common>', '#include <common>\nvarying float vUp;\nuniform float wipe;')
                .replace('#include <color_fragment>', '#include <color_fragment>\nfloat bare = smoothstep(-.12, .12, vUp - mix(-1.4, 7.4, wipe));\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(.50, .55, .60), bare);')
                .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .33, bare);')
                .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, .92, bare);');
        };

        const front = new T.Shape();
        const l = -W / 2; const r = W / 2; const c = 0.16;
        front.moveTo(l + c, 0.12); front.lineTo(r - c, 0.12); front.quadraticCurveTo(r, 0.12, r, 0.12 + c); front.lineTo(r, H - c); front.quadraticCurveTo(r, H, r - c, H);
        front.lineTo(l + c, H); front.quadraticCurveTo(l, H, l, H - c); front.lineTo(l, 0.12 + c); front.quadraticCurveTo(l, 0.12, l + c, 0.12);
        const hole = new T.Path();
        hole.absarc(FAN.x, FAN.y, FAN.r + 0.1, 0, Math.PI * 2, true);
        front.holes.push(hole);
        add(g, new T.ExtrudeGeometry(front, { depth: 0.07, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2, curveSegments: 72 }), paint, 0, 0, D / 2 - 0.05);
        add(g, new T.TorusGeometry(FAN.r + 0.12, 0.09, 12, 96), paint, FAN.x, FAN.y, D / 2 + 0.06);
        add(g, box(0.07, H - 0.2, D - 0.1), paint, l + 0.06, H / 2 + 0.05, 0);
        /* The service panel, and the grip in it. */
        add(g, box(1.72, 3.1, 0.06, 0.03), paint, 2.88, 2.06, D / 2 + 0.07);
        add(g, box(0.9, 0.16, 0.09, 0.05), mat('coat', { color: '#B9B5AB', metalness: 0, roughness: 0.7 }), 2.88, 3.2, D / 2 + 0.08);

        add(lid, box(W + 0.12, 0.13, D + 0.16, 0.05), paint, 0, H + 0.03, 0.02);
        add(lid, box(W - 0.9, 0.05, D - 0.7, 0.02), paint, 0, H + 0.1, 0.02);

        /* The guard over the fan, part of the cover. */
        const wire = mat('coat', { color: '#2B3136', metalness: 0.35, roughness: 0.5 });
        const rings = [];
        for (let i = 1; i <= 15; i += 1) {
            const rr = 0.42 + (i / 15) * (FAN.r - 0.42);
            rings.push(new T.TorusGeometry(rr, 0.021, 6, 84).translate(FAN.x, FAN.y, D / 2 + 0.1 + 0.12 * (1 - (rr / FAN.r) ** 2)));
        }
        for (let i = 0; i < 8; i += 1) {
            const a = (i / 8) * Math.PI * 2 + 0.2;
            rings.push(at(new T.CylinderGeometry(0.03, 0.03, FAN.r - 0.3, 6).translate(0, 0.3 + (FAN.r - 0.3) / 2, 0), FAN.x, FAN.y, D / 2 + 0.12, 0, 0, a));
        }
        rings.push(at(new T.CylinderGeometry(0.42, 0.42, 0.06, 36), FAN.x, FAN.y, D / 2 + 0.22, Math.PI / 2));
        add(g, merge(rings), wire);
    }

    /* ---- the fan ---- */
    const blades = new T.Group();
    {
        const g = group('fan');
        const plastic = mat('fan', { color: '#5D6A74', metalness: 0, roughness: 0.42, side: T.DoubleSide });
        blades.position.set(FAN.x, FAN.y, 0.62);
        g.add(blades);
        add(blades, at(new T.CylinderGeometry(0.5, 0.56, 0.62, 48), 0, 0, 0, Math.PI / 2), plastic);
        add(blades, at(new T.SphereGeometry(0.5, 40, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.34, 1), 0, 0, 0.31, Math.PI / 2), plastic);
        /* One swept, twisted blade, three times. */
        const R = 22; const A = 22;
        for (let k = 0; k < 3; k += 1) {
            const pos = []; const index = [];
            for (const face of [1, -1]) {
                const base = pos.length / 3;
                for (let i = 0; i <= R; i += 1) {
                    const u = i / R;
                    const rad = 0.46 + u * (FAN.r - 0.6);
                    const span = 1.02 + 0.44 * Math.sin(u * Math.PI * 0.75);
                    const sweep = 0.5 * u * u;
                    for (let j = 0; j <= A; j += 1) {
                        const w = j / A;
                        const edge = Math.sin(Math.PI * Math.min(1, Math.max(0, w)));
                        const round = 1 - 0.10 * (2 * w - 1) ** 6 * u;
                        const a = (k / 3) * Math.PI * 2 + sweep + (w - 0.5) * span * (1 - 0.16 * u * u);
                        const z = (w - 0.5) * (0.78 - 0.34 * u) + 0.10 * edge + face * (0.012 + 0.028 * edge * (1 - u * 0.5));
                        pos.push(Math.cos(a) * rad * round, Math.sin(a) * rad * round, z);
                    }
                }
                for (let i = 0; i < R; i += 1) for (let j = 0; j < A; j += 1) {
                    const q = base + i * (A + 1) + j;
                    if (face > 0) index.push(q, q + A + 1, q + 1, q + 1, q + A + 1, q + A + 2);
                    else index.push(q, q + 1, q + A + 1, q + 1, q + A + 2, q + A + 1);
                }
            }
            const geo = new T.BufferGeometry();
            geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
            geo.setIndex(index);
            geo.computeVertexNormals();
            add(blades, geo, plastic);
        }

        const m = group('motor');
        const grey = mat('motor', { color: '#8E979E', metalness: 0.75, roughness: 0.42 });
        add(m, at(new T.CylinderGeometry(0.55, 0.55, 0.7, 40), FAN.x, FAN.y, -0.15, Math.PI / 2), grey);
        add(m, at(new T.CylinderGeometry(0.09, 0.09, 0.8, 16), FAN.x, FAN.y, 0.3, Math.PI / 2), grey);
        [-0.42, 0.42].forEach((x) => add(m, box(0.16, H - 0.7, 0.12), grey, FAN.x + x, H / 2, -0.42));
    }

    /* ---- the coil: fins, and copper turning at their ends ---- */
    {
        const g = group('coil');
        const fin = mat('coil', { color: '#C9D3DA', metalness: 0.88, roughness: 0.34, side: T.DoubleSide });
        const copper = mat('coil', { color: '#C8703F', metalness: 1, roughness: 0.26 });
        const height = H - 0.75; const y = height / 2 + 0.34;
        const n = 150;
        const long = new T.InstancedMesh(new T.BoxGeometry(0.014, height, 0.44), fin, n);
        const short = new T.InstancedMesh(new T.BoxGeometry(0.44, height, 0.014), fin, 58);
        const m4 = new T.Matrix4();
        for (let i = 0; i < n; i += 1) long.setMatrixAt(i, m4.makeTranslation(-3.42 + (i / (n - 1)) * 6.5, y, -1.14));
        for (let i = 0; i < 58; i += 1) short.setMatrixAt(i, m4.makeTranslation(-3.66, y, -0.9 + (i / 57) * 2.05));
        [long, short].forEach((x) => { x.castShadow = true; x.receiveShadow = true; g.add(x); });

        const bends = [];
        const rows = 13;
        for (let i = 0; i < rows; i += 1) {
            const yy = 0.62 + i * (height - 0.5) / (rows - 1);
            [-1.02, -1.26].forEach((z) => {
                bends.push(at(new T.CylinderGeometry(0.062, 0.062, 6.62, 10), -0.16, yy, z, 0, 0, Math.PI / 2));
            });
            bends.push(at(new T.TorusGeometry(0.12, 0.062, 10, 18, Math.PI), 3.15, yy, -1.14, 0, 0, -Math.PI / 2).rotateY(0));
        }
        for (let i = 0; i < rows - 1; i += 2) {
            const yy = 0.62 + (i + 0.5) * (height - 0.5) / (rows - 1);
            bends.push(at(new T.TorusGeometry((height - 0.5) / (rows - 1) / 2, 0.062, 10, 18, Math.PI), 3.16, yy, -1.02, 0, 0, -Math.PI / 2));
            bends.push(at(new T.TorusGeometry((height - 0.5) / (rows - 1) / 2, 0.062, 10, 18, Math.PI), -3.66, yy, 1.16, 0, -Math.PI / 2, -Math.PI / 2));
        }
        add(g, merge(bends), copper);
    }

    /* ---- the compressor ---- */
    {
        const g = group('compressor');
        const black = mat('compressor', { color: '#24282C', metalness: 0.5, roughness: 0.38 });
        const profile = [[0, 0], [0.62, 0], [0.7, 0.08], [0.72, 0.3], [0.72, 1.85], [0.66, 2.08], [0.46, 2.26], [0.2, 2.34], [0, 2.35]].map(([x, yy]) => new T.Vector2(x, yy));
        add(g, new T.LatheGeometry(profile, 56), black, 2.86, 0.52, -0.1);
        add(g, new T.TorusGeometry(0.725, 0.028, 8, 64).rotateX(Math.PI / 2), black, 2.86, 2.2, -0.1);
        add(g, box(1.7, 0.09, 1.5, 0.04), mat('compressor', { color: '#AAB2B8', metalness: 0.8, roughness: 0.4 }), 2.86, 0.42, -0.1);
        add(g, new T.CylinderGeometry(0.27, 0.27, 1.25, 28), black, 3.62, 1.35, 0.5);
        [[2.4, 0.4], [3.35, 0.4], [2.86, -0.72]].forEach(([x, z]) => add(g, new T.CylinderGeometry(0.1, 0.13, 0.22, 16), black, x, 0.32, z));
    }

    /* ---- copper tubing ---- */
    {
        const g = group('pipes');
        const copper = mat('pipes', { color: '#D07A46', metalness: 1, roughness: 0.2 });
        const brass = mat('pipes', { color: '#D9B25A', metalness: 1, roughness: 0.28 });
        const lines = [
            pipe([v(2.86, 2.75, -0.1), v(2.86, 3.5, -0.1), v(2.32, 3.5, -0.1), v(2.32, 1.5, -0.1), v(2.32, 1.5, -0.75), v(2.32, 3.9, -0.75), v(3.05, 3.9, -0.98)], 0.085),
            pipe([v(3.62, 1.95, 0.5), v(3.62, 2.9, 0.5), v(3.3, 2.9, 0.5), v(3.3, 0.95, 0.72), v(3.62, 0.95, 0.95), v(3.62, 1.35, 1.0), v(3.95, 1.35, 1.0)], 0.1),
            pipe([v(3.1, 0.75, -1.02), v(3.62, 0.75, -1.02), v(3.62, 0.75, -0.55), v(3.62, 2.35, -0.55), v(3.62, 2.35, 0.05), v(3.62, 2.0, 0.05), v(3.95, 2.0, 0.6)], 0.065, 0.2),
            pipe([v(2.5, 2.62, 0.2), v(2.5, 3.1, 0.2), v(2.5, 3.1, 0.62), v(3.12, 3.1, 0.62), v(3.12, 2.2, 0.62)], 0.05, 0.18),
        ];
        lines.forEach((x) => add(g, x, copper));
        /* A capillary, coiled. */
        const turns = [];
        for (let i = 0; i <= 130; i += 1) { const a = (i / 130) * Math.PI * 2 * 5; turns.push(v(2.3 + Math.cos(a) * 0.23, 3.95 + i * 0.0038, 0.3 + Math.sin(a) * 0.23)); }
        add(g, new T.TubeGeometry(new T.CatmullRomCurve3(turns), 260, 0.026, 8), copper);
        /* The two service valves outside. */
        [[1.35, 1.0, 0.16], [2.0, 0.6, 0.12]].forEach(([yy, z, r]) => {
            add(g, at(new T.CylinderGeometry(r, r, 0.5, 6), 4.12, yy, z, 0, 0, Math.PI / 2), brass);
            add(g, at(new T.CylinderGeometry(r * 1.3, r * 1.3, 0.2, 6), 4.3, yy, z, 0, 0, Math.PI / 2), brass);
            add(g, new T.CylinderGeometry(r * 0.7, r * 0.7, 0.36, 12), brass, 4.1, yy + 0.18, z);
        });
    }

    /* ---- the control board ---- */
    {
        const g = group('board');
        const Y = 4.86;
        const green = mat('board', { color: '#0E6B4A', metalness: 0.1, roughness: 0.45 });
        const chip = mat('board', { color: '#15181B', metalness: 0.2, roughness: 0.42 });
        const tin = mat('board', { color: '#C8D0D6', metalness: 0.95, roughness: 0.3 });
        const gold = mat('board', { color: '#D8AE4C', metalness: 1, roughness: 0.3 });
        const white = mat('board', { color: '#F3F1EA', metalness: 0, roughness: 0.55 });
        const blue = mat('board', { color: '#2C6FC2', metalness: 0.1, roughness: 0.4 });
        const X = 2.86;
        add(g, box(2.02, 0.06, 2.3, 0.02), green, X, Y, 0);
        const put = (w, h, d, x, z, m, r) => add(g, box(w, h, d, r ?? 0.015), m, X + x, Y + 0.03 + h / 2, z);
        put(0.46, 0.07, 0.46, -0.1, 0.12, chip); put(0.26, 0.06, 0.4, 0.48, 0.5, chip); put(0.3, 0.06, 0.2, -0.62, 0.55, chip); put(0.62, 0.16, 0.3, 0.45, -0.18, chip);
        /* The heat sink. */
        const sink = [];
        for (let i = 0; i < 10; i += 1) sink.push(new T.BoxGeometry(0.035, 0.46, 0.66).translate(X - 0.78 + i * 0.085, Y + 0.28, -0.72));
        sink.push(new T.BoxGeometry(0.84, 0.07, 0.68).translate(X - 0.4, Y + 0.07, -0.72));
        add(g, merge(sink), tin);
        [[0.3, -0.78, 0.17, 0.5], [0.68, -0.78, 0.17, 0.5], [0.78, 0.12, 0.1, 0.28], [0.78, 0.36, 0.1, 0.28]].forEach(([x, z, r, h]) => {
            add(g, new T.CylinderGeometry(r, r, h, 28), chip, X + x, Y + 0.03 + h / 2, z);
            add(g, new T.CylinderGeometry(r * 0.88, r * 0.88, 0.012, 28), tin, X + x, Y + 0.036 + h, z);
        });
        put(0.36, 0.3, 0.26, -0.72, -0.12, blue, 0.03); put(0.24, 0.24, 0.24, -0.7, 0.2, blue, 0.03);
        for (let i = 0; i < 5; i += 1) put(0.26, 0.2, 0.17, -0.78 + i * 0.36, 1.0, white, 0.02);
        const bits = []; const pads = [];
        for (let i = 0; i < 46; i += 1) {
            const x = Math.sin(i * 12.9898) * 43758.5453; const z = Math.sin(i * 78.233) * 12543.123;
            const px = ((x - Math.floor(x)) - 0.5) * 1.8; const pz = ((z - Math.floor(z)) - 0.35) * 1.3;
            (i % 3 ? bits : pads).push(new T.BoxGeometry(0.07, 0.035, 0.04).translate(X + px, Y + 0.05, pz));
        }
        for (let i = 0; i < 9; i += 1) [-1, 1].forEach((s) => pads.push(new T.BoxGeometry(0.02, 0.015, 0.07).translate(X - 0.28 + i * 0.045, Y + 0.04, 0.12 + s * 0.26)));
        add(g, merge(bits), tin); add(g, merge(pads), gold);
    }

    /* ---- the harness ---- */
    {
        const g = group('wires');
        const colours = ['#D8352A', '#2D6FD0', '#E9B829', '#F2F2F0', '#2A2D30', '#2E9A58'];
        const ends = [];
        colours.forEach((c, i) => {
            const m = mat('wires', { color: c, metalness: 0, roughness: 0.46 });
            const o = (i - 2.5) * 0.085;
            const from = v(2.1 + i * 0.29, 5.0, 1.06);
            const to = i < 3 ? v(2.72 + i * 0.14, 2.86, 0.0) : v(1.95 + (i - 3) * 0.05, 3.1 + (i - 3) * 0.14, -0.2);
            const path = new T.CatmullRomCurve3([from, v(from.x, 4.86, 1.3), v(2.75 + o * 0.6, 4.3 + o * 0.3, 1.2), v(2.74 + o, 3.75, 1.02 + (i % 2) * 0.08), v(2.72 + o, 3.3, 0.72 + (i % 3) * 0.05), to], false, 'catmullrom', 0.4);
            add(g, new T.TubeGeometry(path, 90, 0.04, 9), m);
            ends.push(box(0.2, 0.16, 0.14, 0.02).translate(from.x, from.y + 0.02, from.z + 0.02));
            ends.push(at(new T.CylinderGeometry(0.055, 0.055, 0.16, 8), to.x, to.y, to.z, 0.5));
        });
        add(g, merge(ends), mat('wires', { color: '#EDEBE4', metalness: 0, roughness: 0.55 }));
        const tie = mat('wires', { color: '#1D2023', metalness: 0, roughness: 0.6 });
        add(g, new T.TorusGeometry(0.27, 0.028, 8, 28).rotateX(Math.PI / 2 - 0.25).scale(1, 1, 0.62), tie, 2.74, 3.86, 1.08);
        add(g, new T.TorusGeometry(0.27, 0.028, 8, 28).rotateX(Math.PI / 2 - 0.6).scale(1, 1, 0.62), tie, 2.72, 3.42, 0.86);
    }

    return { unit, parts, mats, blades, wipe, size: { W, H, D } };
}
