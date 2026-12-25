/* The VOEPL page's opening: an outdoor unit that scrolling takes apart, one
   kind of work at a time, until each part lies on the page that explains it.

   Three.js draws it and is loaded with this file, on this page only. The parts
   are in parts.js; this decides where they are and what is looked at.

   mountUnit(section, options) resolves to { destroy }, or to null where there
   is no WebGL2, and the page keeps its still picture. */

import * as T from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { LAST, LEGS, WORK } from '../data/voepl.js';
import { buildUnit } from './parts.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);
const rise = (t, a, b) => smooth(clamp((t - a) / (b - a)));

const TOTAL = LEGS.reduce((a, b) => a + b, 0);

const walked = (p) => {
    let left = clamp(p) * TOTAL;
    for (let i = 0; i < LEGS.length; i += 1) {
        if (left <= LEGS[i]) return i + smooth(clamp((left / LEGS[i] - 0.16) / 0.68));
        left -= LEGS[i];
    }
    return LAST;
};

/* Taken apart: how far each part goes, and which way you stand to look at it. */
const APART = {
    coat: { away: [0.2, 0, 4.6], az: 0.42, el: 0.12, off: [2.45, [-1, 15, 1]] },
    lid: { away: [0, 3.0, 0], off: [2.35, [0, 15, 0]] },
    sheet: { away: [0, -1.5, -0.4], az: 0.98, el: 0.2 },
    fan: { away: [-0.6, 0.2, 2.4], az: 0.5, el: 0.1, off: [3.45, [-1, 15, 2]] },
    motor: { away: [-0.5, 0.1, 0.9], off: [3.4, [0, 15, 0]] },
    coil: { away: [-3.2, 0.3, -3.0], az: 0.86, el: 0.16 },
    compressor: { away: [1.3, -0.3, 0.6] },
    pipes: { away: [3.5, 0.6, 0.4], az: 0.5, el: 0.12 },
    board: { away: [1.6, 3.2, 1.0], az: 0.42, el: 0.62 },
    wires: { away: [3.2, 1.7, 2.6], az: 0.3, el: 0.08 },
};
/* How far the part being looked at steps out in front of the rest. */
const FORWARD = 5.5;
const BLUE = '#2272B2';
const TAN = Math.tan((14 * Math.PI) / 180) * 2;

export async function mountUnit(section, { onAt, onPick, onLost }) {
    const canvas = section.querySelector('canvas');
    const stage = canvas.parentNode;
    const side = stage.querySelector('.volt__side');

    let renderer;
    try {
        renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
    } catch {
        return null;
    }
    renderer.toneMapping = T.NeutralToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFShadowMap;

    const scene = new T.Scene();
    const pmrem = new T.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    scene.environment = pmrem.fromScene(room, 0.03).texture;
    scene.environmentIntensity = 0.62;
    room.dispose();

    const key = new T.DirectionalLight('#FFF6EA', 2.5);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 50 });
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.03;
    key.shadow.radius = 5;
    scene.add(key, key.target);
    const rim = new T.DirectionalLight('#8CC4FF', 1.5);
    rim.position.set(9, 6, -10);
    scene.add(rim);

    const camera = new T.PerspectiveCamera(28, 1, 1, 200);

    const { unit, parts, mats, blades, wipe } = buildUnit(T);
    scene.add(unit);

    /* Each part turns and shrinks about its own middle. */
    const pivots = {};
    const box = new T.Box3();
    Object.entries(parts).forEach(([name, g]) => {
        box.setFromObject(g);
        const home = box.getCenter(new T.Vector3());
        const size = box.getSize(new T.Vector3());
        const pivot = new T.Group();
        pivot.position.copy(home);
        g.position.sub(home);
        pivot.add(g);
        unit.add(pivot);
        pivots[name] = { pivot, home, size: Math.max(size.x, size.y, size.z * 0.8), dim: 0 };
        g.traverse((m) => { m.userData.part = name === 'lid' ? 'coat' : name === 'motor' ? 'fan' : name; });
    });
    const bases = Object.fromEntries(Object.entries(mats).map(([k, list]) => [k, list.map((m) => ({ m, colour: m.color.clone(), metal: m.metalness, rough: m.roughness }))]));
    const haze = new T.Color(BLUE);

    const floor = new T.Mesh(new T.PlaneGeometry(80, 80), new T.ShadowMaterial({ color: '#04203C', opacity: 0.4 }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.06;
    floor.receiveShadow = true;
    scene.add(floor);

    /* ---- the pages, each in a plain browser window ---- */
    const sheetOf = (image) => {
        const c = document.createElement('canvas');
        c.width = 720;
        c.height = 576;
        const x = c.getContext('2d');
        x.beginPath();
        x.roundRect(0, 0, 720, 576, 14);
        x.clip();
        x.fillStyle = '#E9EDF1';
        x.fillRect(0, 0, 720, 36);
        x.fillStyle = '#B4BEC8';
        [20, 38, 56].forEach((a) => { x.beginPath(); x.arc(a, 18, 5, 0, 7); x.fill(); });
        x.drawImage(image, 0, 36, 720, 540);
        const t = new T.CanvasTexture(c);
        t.colorSpace = T.SRGBColorSpace;
        t.anisotropy = 8;
        return t;
    };
    const cards = WORK.map(() => {
        const m = new T.Mesh(new T.PlaneGeometry(3.6, 2.88), new T.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0, toneMapped: false }));
        m.visible = false;
        scene.add(m);
        return m;
    });
    let asked = false;
    const fetchPages = () => {
        if (asked) return;
        asked = true;
        WORK.forEach((w, i) => {
            const im = new Image();
            im.onload = () => {
                if (gone) return;
                cards[i].material.map = sheetOf(im);
                cards[i].material.needsUpdate = true;
                cards[i].userData.ready = true;
                wake();
            };
            im.src = `/assets/images/projects/voepl-website/pages/${w.file}-720.webp`;
        });
    };

    const wideQuery = window.matchMedia('(min-width: 48rem)');
    let at = 0;
    let goal = 0;
    let stop = -1;
    let words = 0.6;
    let showing = 1;
    let turn = 0;
    let turnGoal = 0;
    let spin = 0;
    let quality = 1;
    let slow = 0;
    let crisp = false;
    let frame = 0;
    let last = 0;
    let seen = false;
    let gone = false;
    const look = { x: 0, y: 0, tx: 0, ty: 0 };

    const measure = () => {
        const w = stage.clientWidth;
        const h = stage.clientHeight;
        words = side.offsetTop / h;
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(3.8e6 / (w * h))) * quality);
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
    };
    const read = () => {
        const b = section.getBoundingClientRect();
        goal = walked(-b.top / Math.max(1, b.height - stage.clientHeight));
        showing = clamp((window.innerHeight - b.top) / stage.clientHeight, 0.3, 1);
    };

    const target = new T.Vector3();
    const place = new T.Vector3();
    const towards = new T.Vector3();
    const q = new T.Quaternion();
    const e = new T.Euler();

    /* The spots the pages take, facing the camera at the end. */
    const slot = (i) => {
        const rows = [2, 3, 2];
        let r = 0;
        let k = i;
        while (k >= rows[r]) { k -= rows[r]; r += 1; }
        return [(k - (rows[r] - 1) / 2) * 3.95, 2.8 - (r - (rows.length - 1) / 2) * 3.3, 0];
    };

    const draw = () => {
        const w = stage.clientWidth;
        const h = stage.clientHeight;
        const wide = wideQuery.matches;
        const aspect = w / h;
        const open = rise(at, 0, 0.94);
        const end = clamp(at - (LAST - 1));
        const lay = rise(end, 0.05, 0.92);

        const part = clamp(at, 1, LAST - 1);
        const i = Math.min(Math.floor(part), LAST - 2) - 1;
        const f = part - 1 - i;
        const A = WORK[i].key;
        const B = WORK[Math.min(i + 1, WORK.length - 1)].key;
        const chosen = rise(at, 0.62, 1) * (1 - lay);

        /* ---- the camera ---- */
        const roomW = wide ? 0.62 : 0.94;
        const roomH = wide ? 0.84 : Math.max(0.3, words - 0.09);
        const fit = (x, y) => Math.max(x / (TAN * aspect * roomW), y / (TAN * roomH));
        const near = (k) => { const s = pivots[k].size; return fit(s * 1.55 + 2.6, s * 1.25 + 2.2); };
        let dist = mix(fit(10.4, 7.6), fit(18, 13), Math.sin(Math.PI * clamp(open)) ** 1 * (at < 1 ? 1 : 0));
        dist = at < 1 ? mix(dist, near(A), rise(at, 0.5, 1)) : mix(near(A), near(B), f) + Math.sin(Math.PI * f) * fit(3.4, 2.4);
        dist = mix(dist, fit(12.2, 10.2), lay);
        const az = mix(mix(0.62, mix(APART[A].az, APART[B].az, f), open), 0, lay) + turn * (1 - lay) + look.x * 0.09;
        const el = mix(mix(0.2, mix(APART[A].el, APART[B].el, f), open), 0, lay) + look.y * 0.04;
        towards.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));

        /* ---- the parts ---- */
        const inA = 1 - f;
        const focus = (k) => ((k === A ? inA : 0) + (k === B && B !== A ? f : 0)) * chosen;
        const lead = (k) => (k === 'lid' ? 'coat' : k === 'motor' ? 'fan' : k);
        Object.entries(pivots).forEach(([k, p]) => {
            const own = APART[k];
            const n = WORK.findIndex((x) => x.key === k);
            const on = focus(lead(k));
            /* They leave one after another: the cover first, the coil last. */
            const go = rise(at, { coat: 0, lid: 0.04, fan: 0.12, motor: 0.18, board: 0.2, wires: 0.22, pipes: 0.24, compressor: 0.28, coil: 0.3, sheet: 0.3 }[k], { coat: 0.6, lid: 0.64, fan: 0.74 }[k] || 0.92);
            place.set(...own.away).multiplyScalar(go).add(p.home).addScaledVector(towards, on * FORWARD);
            /* Seen, so it leaves the room to the others. */
            if (own.off) place.addScaledVector(target.set(...own.off[1]), rise(at, own.off[0] - 0.4, own.off[0] + 0.45));
            let s = 1;
            q.identity();
            if (lay > 0) {
                if (n >= 0) {
                    const t = rise(end, 0.04 + n * 0.035, 0.62 + n * 0.045);
                    const to = slot(n);
                    place.lerp(target.set(to[0], to[1] + 0.12, 1.1), t);
                    s = mix(1, 2.05 / p.size, t);
                    q.setFromEuler(e.set(mix(0, k === 'board' ? 0.95 : 0.16, t), mix(0, k === 'sheet' || k === 'coil' ? -0.62 : -0.42, t), 0));
                } else s = 1 - rise(end, 0, 0.4);
            }
            p.pivot.position.copy(place);
            p.pivot.quaternion.copy(q);
            p.pivot.scale.setScalar(Math.max(s, 1e-4));
            p.pivot.visible = s > 0.01;

            /* The rest fall back into the blue. */
            p.dim = chosen * (1 - on) * 0.94;
            (bases[k] || []).forEach(({ m, colour, metal, rough }) => {
                m.color.lerpColors(colour, haze, p.dim);
                m.metalness = mix(metal, 0, p.dim);
                m.envMapIntensity = 1 - p.dim * 0.9;
                m.roughness = mix(rough, 1, p.dim);
            });
        });
        /* Bare when it comes off, painted while you look at it. */
        const coatAt = WORK.findIndex((x) => x.key === 'coat') + 1;
        wipe.value = at < coatAt - 0.8 ? 1 - rise(at, 0.3, 0.8) : rise(at, coatAt - 0.42, coatAt + 0.12);
        blades.rotation.z = spin;

        /* ---- what is looked at ---- */
        const spot = (k, out) => out.set(...APART[k].away).multiplyScalar(open).add(pivots[k].home);
        const a3 = spot(A, new T.Vector3());
        const b3 = spot(B, new T.Vector3());
        a3.lerp(b3, f);
        target.set(-0.1, 2.75, 0)
            .lerp(a3.addScaledVector(towards, FORWARD * chosen), rise(at, 0.45, 1)).lerp(place.set(0, 2.8, 0), lay);

        const rest = wide ? 0.5 : (words + 0.07) / 2;
        const cy = Math.min(rest, showing * 0.5);
        const cx = wide ? 0.665 : 0.5;
        side.style.setProperty('--rise', wide ? `${((cy - rest) * h).toFixed(1)}px` : '0px');
        camera.position.copy(target).addScaledVector(towards, dist);
        camera.lookAt(target);
        camera.setViewOffset(w, h, -(cx - 0.5) * w, (0.5 - cy) * h, w, h);
        camera.updateProjectionMatrix();

        key.position.copy(target).add(place.set(-7, 13, 12));
        key.target.position.copy(target);
        floor.material.opacity = 0.42 * (1 - rise(at, 0.1, 0.7));
        floor.visible = floor.material.opacity > 0.01;

        cards.forEach((c, n) => {
            const t = rise(end, 0.12 + n * 0.04, 0.6 + n * 0.045);
            c.visible = t > 0.01;
            if (!c.visible) return;
            const [x, y] = slot(n);
            c.position.set(x, y - (1 - t) * 1.4, -(1 - t) * 3);
            c.material.opacity = t;
        });

        renderer.render(scene, camera);

        const now = Math.round(at);
        if (now !== stop) {
            stop = now;
            onAt(now);
        }
    };

    const tick = (time) => {
        frame = 0;
        if (gone || !seen) return;
        const dt = Math.min(0.05, last ? (time - last) / 1000 : 0.016);
        if (last && time - last > 32) slow += 1;
        else slow = Math.max(0, slow - 0.5);
        if (slow > 14 && quality > 0.45) {
            quality *= 0.78;
            slow = 0;
            measure();
        }
        last = time;

        if (crisp) {
            crisp = false;
            measure();
        }

        const k = 1 - Math.exp(-dt * 8);
        at += (goal - at) * k;
        turn += (turnGoal - turn) * k;
        look.x += (look.tx - look.x) * k * 0.5;
        look.y += (look.ty - look.y) * k * 0.5;
        /* It is running until it is opened. */
        const speed = 5.2 * (1 - rise(at, 0, 0.35));
        spin -= speed * dt;
        if (at > 1.5) fetchPages();
        draw();

        const still = Math.abs(goal - at) < 0.0005 && Math.abs(turnGoal - turn) < 0.0008
            && Math.abs(look.tx - look.x) + Math.abs(look.ty - look.y) < 0.002 && speed < 0.01;
        if (still) {
            last = 0;
            /* At rest there is time for one frame at full sharpness. */
            if (quality < 1) {
                const was = quality;
                quality = 1;
                measure();
                draw();
                quality = was;
                crisp = true;
            }
        }
        else frame = requestAnimationFrame(tick);
    };
    function wake() { if (!frame && seen && !gone) frame = requestAnimationFrame(tick); }

    /* ---- by hand: pull to turn it, press a part to go to it ---- */
    let held = null;
    const ray = new T.Raycaster();
    const point = new T.Vector2();
    const under = (ev) => {
        const b = canvas.getBoundingClientRect();
        point.set(((ev.clientX - b.left) / b.width) * 2 - 1, 1 - ((ev.clientY - b.top) / b.height) * 2);
        ray.setFromCamera(point, camera);
        if (at > LAST - 0.4) {
            const n = cards.findIndex((c) => c.visible && ray.intersectObject(c, false).length);
            if (n >= 0) return n;
        }
        const hit = ray.intersectObject(unit, true).find((x) => x.object.userData.part);
        return hit ? WORK.findIndex((x) => x.key === hit.object.userData.part) : -1;
    };
    const onDown = (ev) => {
        if (ev.button) return;
        held = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, from: turnGoal, far: 0 };
        canvas.setPointerCapture(ev.pointerId);
    };
    const onMove = (ev) => {
        if (held && ev.pointerId === held.id) {
            const dx = ev.clientX - held.x;
            held.far = Math.max(held.far, Math.hypot(dx, ev.clientY - held.y));
            if (held.far > 6) turnGoal = held.from - (dx / stage.clientWidth) * 3.6;
            canvas.style.cursor = 'grabbing';
            wake();
            return;
        }
        if (ev.pointerType !== 'mouse') return;
        const b = stage.getBoundingClientRect();
        look.tx = clamp((ev.clientX - b.left) / b.width) * 2 - 1;
        look.ty = clamp((ev.clientY - b.top) / b.height) * 2 - 1;
        canvas.style.cursor = ev.target === canvas && !frame ? (under(ev) >= 0 ? 'pointer' : 'grab') : 'grab';
        wake();
    };
    const onUp = (ev) => {
        if (!held || ev.pointerId !== held.id) return;
        const { far } = held;
        held = null;
        canvas.style.cursor = 'grab';
        if (ev.type === 'pointerup' && far < 6) {
            const n = under(ev);
            if (n >= 0) onPick(n);
        }
    };
    const onLeave = () => { look.tx = 0; look.ty = 0; wake(); };
    const onScroll = () => {
        const was = Math.round(goal);
        read();
        /* Moving on puts it back square. */
        if (Math.round(goal) !== was && !held) turnGoal = 0;
        wake();
    };
    const onResize = () => { measure(); read(); wake(); };

    const watch = new IntersectionObserver(([entry]) => {
        seen = entry.isIntersecting;
        if (seen) { read(); wake(); } else last = 0;
    }, { rootMargin: '10% 0px' });

    const destroy = () => {
        gone = true;
        cancelAnimationFrame(frame);
        watch.disconnect();
        window.removeEventListener('scroll', onScroll);
        window.removeEventListener('resize', onResize);
        stage.removeEventListener('pointermove', onMove);
        stage.removeEventListener('pointerleave', onLeave);
        canvas.removeEventListener('pointerdown', onDown);
        canvas.removeEventListener('pointerup', onUp);
        canvas.removeEventListener('pointercancel', onUp);
        canvas.removeEventListener('webglcontextlost', onGone);
        scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
        pmrem.dispose();
        renderer.dispose();
    };
    function onGone() { destroy(); onLost(); }

    measure();
    read();
    at = goal;
    draw();
    watch.observe(section);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    stage.addEventListener('pointermove', onMove);
    stage.addEventListener('pointerleave', onLeave);
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);
    canvas.addEventListener('webglcontextlost', onGone);

    return { destroy };
}
