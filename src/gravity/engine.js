/* Gravity Jar.

   The player never touches a coin. They choose which way is down, and every
   loose coin in the room obeys. Coins that reach the jar are kept: from then
   on they feel mostly the jar's own gravity, so they still shift and settle
   with the room but never pour back out.

   Coordinates: the room is centred on 0,0 in "units" (S CSS pixels each), y
   down. The jar has a frame of its own, with 0,0 at its middle and -y out of
   its mouth, so one set of walls and one set of rules serve all four
   orientations; toRoom and toJar go between the two.

   Physics runs at a fixed 120 steps a second whatever the screen does. */

import Matter from 'matter-js';
import { SFX } from '../preloader/sfx.js';
import { ROOMS } from './rooms.js';

import jarUrl from '../preloader/assets/jar.webp';
import glassUrl from '../preloader/assets/glass.webp';
import faceUrl from '../preloader/assets/face.webp';
import tiltUrl from '../preloader/assets/tilt.webp';
import angleUrl from '../preloader/assets/angle.webp';
import edgeUrl from '../preloader/assets/edge.webp';

const { Engine, Bodies, Body, Composite, Events } = Matter;

/* ── the jar picture is 700×560 with the jar's middle at 350,345 ── */
const ART_W = 700, ART_H = 560, ART_X = 350, ART_Y = 345;
const HALF = 79;                     // inner half width
const MOUTH = -83, BASE = 83;        // rim and inner floor, jar frame
const HC = 34;                       // coin height, units: the preloader's own, so coin and jar keep its proportions
const WIDE = { face: 0.817, tilt: 0.553, angle: 0.243, edge: 0.233 };         // each view's width over its height
const KINDS = { face: [40, 34], tilt: [44, 21], angle: [44, 12] };
const STEP = 1 / 120;
const PULL = 0.0013;                 // gravity at full strength, units per ms²
const FASTEST = 17;
const BRIM = 64;                      // coins that fill the jar to its rim

const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;

export function createGame(host, on = {}) {
    let W = 0, H = 0, S = 1, DPR = 1, brisk = 1;
    let dead = false, running = false, raf = 0, last = 0, acc = 0;
    let room = ROOMS[0], roomNo = 0;
    let edge = { l: 0, r: 0, t: 0, b: 0 };         // the room's walls
    let jar = { x: 0, y: 0, a: 0, c: 1, s: 0 };    // middle, angle, cos, sin
    let mode = 'idle';                             // idle · play · done
    let engine, coins = [], bars = [], made = 0, kept = 0, clock = 0, told = -1, wait = 0, simT = 0;
    const want = { x: 0, y: 1 }, g = { x: 0, y: 1 };
    const cue = { a: 0, x: 0, y: 1 };              // the arrow that shows a change of direction, and fades
    let sparks = [], rings = [], glints = [], dust = [];
    let light = 0, frame = 16;
    let fin = -1, rain = 0, swept = 0;             // the finish: seconds since the last coin landed, coins poured, coins lit
    let low = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 3;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* ── layers: the jar's picture · the finish's light · coins, with the near side of the glass painted over them · effects ── */
    host.innerHTML = '';
    const make = (tag, name) => { const el = document.createElement(tag); el.className = `grav__${name}`; host.appendChild(el); return el; };
    const back = make('div', 'jar'), bloom = make('div', 'bloom'), cv = make('canvas', 'cv'), cvx = make('canvas', 'cv');
    back.style.backgroundImage = `url(${jarUrl})`;
    const c = cv.getContext('2d'), fx = cvx.getContext('2d');

    const toRoom = (x, y) => ({ x: jar.x + x * jar.c - y * jar.s, y: jar.y + x * jar.s + y * jar.c });
    const toJar = (x, y) => { const dx = x - jar.x, dy = y - jar.y; return { x: dx * jar.c + dy * jar.s, y: -dx * jar.s + dy * jar.c }; };

    /* ── sprites, resampled once to the size they are drawn at ── */
    const SRC = {}, SPR = {}, DIM = {}, FAR = {};
    let sprAt = 0;
    function sprites() {
        const h = clamp(Math.round(HC * S * DPR * 1.25), 32, 300);
        if (!SRC.face || Math.abs(h - sprAt) < 6) return;
        sprAt = h;
        for (const k of Object.keys(WIDE)) {
            const im = SRC[k], w = Math.max(2, Math.round(im.naturalWidth * h / im.naturalHeight));
            let cur = im, cw = im.naturalWidth, ch = im.naturalHeight;
            while (ch / 2 > h) { const t = document.createElement('canvas'); cw = Math.round(cw / 2); ch = Math.round(ch / 2); t.width = cw; t.height = ch; const q = t.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(cur, 0, 0, cw, ch); cur = t; }
            const paint = (shade) => { const t = document.createElement('canvas'); t.width = w; t.height = h; const q = t.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(cur, 0, 0, w, h); if (shade) { q.globalCompositeOperation = 'source-atop'; q.fillStyle = `rgba(0,2,14,${shade})`; q.fillRect(0, 0, w, h); } return t; };
            SPR[k] = paint(0); DIM[k] = paint(0.2);
            const f = document.createElement('canvas'); f.width = w; f.height = h; const q = f.getContext('2d'); q.drawImage(SPR[k], 0, 0); q.globalCompositeOperation = 'multiply'; q.fillStyle = 'rgb(133,112,92)'; q.fillRect(0, 0, w, h); q.globalCompositeOperation = 'destination-in'; q.drawImage(SPR[k], 0, 0); FAR[k] = f;       // the row at the back of the jar
        }
    }
    const soft = (inner, outer) => { const k = document.createElement('canvas'); k.width = k.height = 64; const q = k.getContext('2d'), r = q.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, inner); r.addColorStop(1, outer); q.fillStyle = r; q.fillRect(0, 0, 64, 64); return k; };
    const shadow = soft('rgba(0,0,10,.75)', 'rgba(0,0,10,0)'), halo = soft('rgba(255,214,120,.34)', 'rgba(255,190,70,0)'), cold = soft('rgba(90,160,255,.30)', 'rgba(90,160,255,0)');
    /* the preloader's blue light trail: a soft glow with a bright core, painted once and stretched */
    const trail = (() => {
        const k = document.createElement('canvas'); k.width = 12; k.height = 128; const q = k.getContext('2d');
        const grad = (a) => { const l = q.createLinearGradient(0, 0, 0, 128); l.addColorStop(0, 'rgba(70,140,255,0)'); l.addColorStop(0.7, `rgba(110,170,255,${0.55 * a})`); l.addColorStop(1, `rgba(200,225,255,${0.95 * a})`); return l; };
        q.fillStyle = grad(0.35); q.fillRect(2, 0, 8, 128); q.fillStyle = grad(1); q.fillRect(5, 0, 2, 128); return k;
    })();

    /* ── the room ── */
    function layout() {
        W = host.clientWidth; H = host.clientHeight;
        S = clamp(0.3 + Math.sqrt(W * H) / 1900, 0.58, 1.4);              // a small jar in a big black room, as in the preloader
        if (W < 768 && H > W) S = clamp(W / 800, 0.42, 0.8);                // further back still on a phone held upright
        brisk = clamp(0.6 / S, 1, 1.35);                                    // and the longer way to fall is made up in speed
        DPR = Math.max(1, Math.min(devicePixelRatio || 1, 2, Math.sqrt((low ? 1.8e6 : 4.2e6) / (W * H))));
        for (const k of [cv, cvx]) { k.width = Math.round(W * DPR); k.height = Math.round(H * DPR); }
        const hw = W / 2 / S, hh = H / 2 / S;
        /* the surface the jar stands on is brought in from the edge of the screen, so there is room for its reflection */
        const inV = clamp(hh * 0.3, 74, 150), inH = clamp(hw * 0.2, 34, 150);
        edge = { l: -hw + 4, r: hw - 4, t: -hh + 4, b: hh - 4 };
        /* on a narrow screen the room's name sits under the table instead of beside it */
        if (room.turn === 0) edge.b = hh - (W < 768 ? Math.max(inV, 182 / S) : inV); if (room.turn === 2) edge.t = -hh + (W < 768 ? Math.max(inV, 112 / S) : inV);
        if (room.turn === 1) edge.l = -hw + inH; if (room.turn === 3) edge.r = hw - inH;
        jar.a = room.turn * Math.PI / 2; jar.c = Math.round(Math.cos(jar.a)); jar.s = Math.round(Math.sin(jar.a));
        const d = BASE;
        jar.x = room.turn === 1 ? edge.l + d : room.turn === 3 ? edge.r - d : 0;
        jar.y = room.turn === 0 ? edge.b - d : room.turn === 2 ? edge.t + d : 0;
        Object.assign(back.style, {
            width: `${ART_W * S}px`, height: `${ART_H * S}px`, transformOrigin: `${ART_X * S}px ${ART_Y * S}px`,
            transform: `translate(${W / 2 + (jar.x - ART_X) * S}px, ${H / 2 + (jar.y - ART_Y) * S}px) rotate(${jar.a}rad)`,
        });
        Object.assign(bloom.style, { width: `${760 * S}px`, height: `${620 * S}px`, left: `${W / 2 + (jar.x - 380) * S}px`, top: `${H / 2 + (jar.y - 310) * S}px` });
        host.style.transformOrigin = `${W / 2 + jar.x * S}px ${H / 2 + jar.y * S}px`;
        dust = Array.from({ length: low ? 26 : 70 }, () => ({ x: rand(-hw, hw), y: rand(-hh, hh), z: rand(0.35, 1), p: rand(0, 6.28) }));
        sprites();
    }

    function world() {
        engine = Engine.create({ enableSleeping: false });
        engine.gravity.scale = 0;                                           // gravity is applied coin by coin, below
        engine.positionIterations = 10; engine.velocityIterations = 8;
        const solid = { isStatic: true, friction: 0.35, restitution: 0.25 }, T = 200;
        const w = edge.r - edge.l, h = edge.b - edge.t, mx = (edge.l + edge.r) / 2, my = (edge.t + edge.b) / 2;
        const glass = (x, y, bw, bh, a = 0) => { const p = toRoom(x, y); return Bodies.rectangle(p.x, p.y, bw, bh, { ...solid, friction: 0.5, restitution: 0.18, angle: jar.a + a, label: 'glass' }); };
        const long = BASE - MOUTH;
        Composite.add(engine.world, [
            Bodies.rectangle(mx, edge.b + T / 2, w + 2 * T, T, solid), Bodies.rectangle(mx, edge.t - T / 2, w + 2 * T, T, solid),
            Bodies.rectangle(edge.l - T / 2, my, T, h + 2 * T, solid), Bodies.rectangle(edge.r + T / 2, my, T, h + 2 * T, solid),
            glass(-HALF - 6, 0, 12, long), glass(HALF + 6, 0, 12, long),
            /* the jar's neck and shoulders */
            glass(-66, MOUTH + 10, 10, 18), glass(66, MOUTH + 10, 10, 18), glass(-75, MOUTH + 31, 9, 34, 0.58), glass(75, MOUTH + 31, 9, 34, -0.58),
            glass(-HALF + 9, BASE - 5, 30, 12, -0.6), glass(HALF - 9, BASE - 5, 30, 12, 0.6),
        ]);
        const across = room.turn % 2 ? h : w;
        bars = room.bars.map((b) => {
            const p = toRoom(b.x, MOUTH - b.y), long2 = Math.min(b.w, across * 0.5), sway = Math.min(b.sway || 0, across / 2 - long2 / 2 - HC * 1.6);
            const body = Bodies.rectangle(p.x, p.y, long2, 11, { ...solid, chamfer: { radius: 5 }, angle: jar.a + b.a, label: 'glass' });
            Composite.add(engine.world, body);
            return { ...b, w: long2, sway: Math.max(0, sway), body, hit: 0 };
        });
        Events.on(engine, 'collisionStart', (ev) => {
            for (const p of ev.pairs) {
                const a = p.bodyA, b = p.bodyB, coin = a.coin || b.coin; if (!coin) continue;
                for (const k of [a.coin, b.coin]) if (k) { if (simT - k.touch > 0.1) k.since = simT; k.touch = simT; }
                const v = Math.hypot(a.velocity.x - b.velocity.x, a.velocity.y - b.velocity.y);
                if (v < 1.2 || simT - coin.rang < 0.08) continue;
                coin.rang = simT;
                const e = clamp(v / 14, 0.1, 1), wall = a.isStatic ? a : b.isStatic ? b : null;
                SFX.tink(e * (coin.kept ? 0.6 : 1), 350 + coin.body.position.x * 0.22);
                if (wall && wall.label === 'glass') { const s = (p.collision.supports && p.collision.supports[0]) || coin.body.position; glints.push({ x: s.x, y: s.y, t: 0, n: 0.4, r: 14 + 22 * e, blue: true }); const bar = bars.find((q) => q.body === wall); if (bar) bar.hit = 1; }
                if (e > 0.45 && !calm) burst(coin.body.position.x, coin.body.position.y, 4, 90);
            }
        });
    }

    /* A coin has two bodies. In the air it is round, so it tumbles freely; once it has touched something for a
       moment it is the thin disc it really is, and gravity tips it over until it lies flat. */
    const THIN = [44, 15];
    function swap(coin, flat, size) {
        const o = coin.body, k = HC / 44;
        const n = flat
            ? Bodies.rectangle(o.position.x, o.position.y, size[0] * k, size[1] * k, { chamfer: { radius: Math.min(size[1] * k / 2.4, 5) }, restitution: 0.16, friction: 0.14, frictionStatic: 0.18, frictionAir: 0.014, density: 0.003, angle: o.angle - (coin.flat ? 0 : Math.PI / 2) })
            : Bodies.circle(o.position.x, o.position.y, HC * 0.43, { restitution: 0.32, friction: 0.2, frictionStatic: 0.2, frictionAir: 0.018, density: 0.003, angle: o.angle + (coin.flat ? Math.PI / 2 : 0) });
        n.coin = coin; Body.setVelocity(n, o.velocity); Body.setAngularVelocity(n, clamp(o.angularVelocity, -0.16, 0.16));
        Composite.remove(engine.world, o); Composite.add(engine.world, n); coin.body = n; coin.flat = flat;
    }
    /* how wide a coin looks at this point of its turn, over its height */
    const turnWidth = (ph) => lerp(0.225, 0.83, Math.pow(Math.abs(Math.cos(ph)), 0.9));

    function burst(x, y, n, v) {
        for (let i = 0; i < (low ? n / 2 : n); i++) { const a = rand(0, 6.28), k = rand(0.3, 1) * v; sparks.push({ x, y, vx: Math.cos(a) * k, vy: Math.sin(a) * k, t: 0, n: rand(0.3, 0.7), r: rand(0.7, 1.9), blue: Math.random() < 0.3 }); }
    }

    /* a coin appears away from the jar's mouth, so getting it in is always the player's doing */
    function add(first) {
        const hw = (edge.r - edge.l) / 2, hh = (edge.b - edge.t) / 2, mx = (edge.l + edge.r) / 2, my = (edge.t + edge.b) / 2;
        let x = 0, y = 0;
        for (let i = 0; i < 30; i++) {
            x = mx + rand(-1, 1) * (hw - HC); y = my + rand(-1, 0.2) * (hh - HC);
            const q = toJar(x, y);
            if (Math.abs(q.x) > HALF + 45 && !bars.some((b) => Math.hypot(b.body.position.x - x, b.body.position.y - y) < b.w * 0.7) && !coins.some((k) => Math.hypot(k.body.position.x - x, k.body.position.y - y) < HC * 1.3)) break;
        }
        /* it starts in the air */
        const body = Bodies.circle(x, y, HC * 0.43, { restitution: 0.32, friction: 0.2, frictionStatic: 0.2, frictionAir: 0.018, density: 0.003, angle: rand(-3, 3) });
        const coin = { body, kind: 'face', kept: false, flat: false, touch: -9, since: -9, w: 0.8, laid: -9, age: 0, flip: Math.random() < 0.5, rang: -1, ph: first ? 0 : rand(0, 6.28), way: Math.random() < 0.5 ? 1 : -1 };
        body.coin = coin; Body.setAngularVelocity(body, rand(-0.04, 0.04));
        Composite.add(engine.world, body); coins.push(coin); made++;
        glints.push({ x, y, t: 0, n: 0.5, r: 30 });
    }

    /* inside the jar: flat for good, so the pile stacks like coins do */
    function flatten(coin) {
        const r = Math.random(); coin.kind = r < 0.5 ? 'angle' : r < 0.9 ? 'tilt' : 'face';       // real coins mostly lie down; a few lean up and show their face
        swap(coin, true, coin.kind === 'angle' ? THIN : KINDS[coin.kind]); coin.rests = WIDE[coin.kind] * (coin.kind === 'angle' ? 1.35 : 1); coin.laid = simT;
        coin.far = Math.random() < 0.46; coin.body.collisionFilter = { group: 0, category: coin.far ? 4 : 2, mask: coin.far ? 9 : 11 };      // two rows deep: they pass each other, so the jar has an inside
        coin.body.friction = 0.12; coin.body.frictionStatic = 0.16;      // polished gold slides over itself until it finds a flat place
    }

    function keep(coin) {
        coin.kept = true; kept++; light = 1; flatten(coin);
        const p = toRoom(0, MOUTH);
        rings.push({ x: p.x, y: p.y, t: 0 }); glints.push({ x: coin.body.position.x, y: coin.body.position.y, t: 0, n: 0.55, r: 34 });
        if (!calm) burst(p.x, p.y, 10, 170);
        SFX.rim(); SFX.glint();
        try { navigator.vibrate && navigator.vibrate(12); } catch (e) { /* no haptics */ }
        if (on.count) on.count(kept, room.coins);
        if (kept >= room.coins && mode === 'play') {
            mode = 'done'; fin = 0; rain = 0; swept = 0;
            for (const b of bars) Composite.remove(engine.world, b.body);
            if (on.won) on.won(clock);
        }
    }

    /* ── the finish, in real seconds from the last coin ──
       0–.8     time slows almost to a stop, the light comes up and the view leans in
       .8–2.4   the rest of the gold pours in and fills the jar to its rim
       2.5–3.3  a line of light runs through the coins
       3.4      the page takes over */
    const RAIN = 0.8, SWEEP = 2.5, OVER = 3.4;
    const ease = (t) => { const k = clamp(t, 0, 1); return k * k * (3 - 2 * k); };
    function finish(dt) {
        const was = fin; fin += dt;
        const at = (t) => was < t && fin >= t, m = toRoom(0, MOUTH);
        if (at(RAIN)) { SFX.whoosh(); rings.push({ x: m.x, y: m.y, t: 0 }, { x: m.x, y: m.y, t: -0.12 }, { x: m.x, y: m.y, t: -0.24 }); if (!calm) burst(m.x, m.y, 40, 320); }
        const far = Math.min(520, (room.turn % 2 ? W : H) / S * 0.75);
        const due = Math.min(BRIM - room.coins, Math.floor((fin - RAIN) * 40));
        while (fin > RAIN && rain < due) {
            const p = toRoom(rand(-26, 26), MOUTH - far), inn = { x: -jar.s, y: jar.c };
            const body = Bodies.circle(p.x, p.y, HC * 0.3, { frictionAir: 0.01, density: 0.003, angle: rand(-3, 3) });
            const coin = { body, kind: 'face', kept: true, raining: true, flat: false, touch: -9, since: -9, w: 0.8, laid: -9, age: 0.2, flip: false, rang: -1, ph: rand(0, 6.28), way: Math.random() < 0.5 ? 1 : -1 };
            body.collisionFilter = { group: -7, category: 2, mask: 0 };       // falls clear of everything until it is through the mouth
            body.coin = coin; Body.setVelocity(body, { x: inn.x * 9, y: inn.y * 9 }); Composite.add(engine.world, body); coins.push(coin); rain++;
        }
        if (at(SWEEP - 0.25)) { SFX.complete(); light = 1; rings.push({ x: m.x, y: m.y, t: 0 }); }
        if (fin > SWEEP) {
            const row = coins.filter((k) => k.kept).map((k) => ({ p: k.body.position, x: toJar(k.body.position.x, k.body.position.y).x })).sort((a, b) => a.x - b.x);
            const upto = Math.floor(ease((fin - SWEEP) / 0.75) * row.length);
            for (; swept < upto; swept++) if (swept % 2 === 0) { glints.push({ x: row[swept].p.x + rand(-5, 5), y: row[swept].p.y + rand(-5, 5), t: 0, n: 0.5, r: rand(14, 26) }); if (swept % 6 === 0) SFX.glint(); }
        }
        const up = ease(fin / 0.9);
        bloom.style.opacity = (0.95 * up * (fin > SWEEP ? 1 - 0.35 * ease((fin - SWEEP) / 0.9) : 1)).toFixed(3);
        if (!calm) host.style.transform = `scale(${(1 + 0.16 * ease(fin / 1.3) - 0.16 * ease((fin - 2.7) / 0.8)).toFixed(4)})`;
        if (at(OVER) && on.filled) on.filled(clock);
    }
    /* how fast time runs: nearly still when the last coin lands, then back */
    const pace = () => (fin < 0 || calm ? 1 : fin < 0.75 ? lerp(0.12, 0.2, fin / 0.75) : lerp(0.2, 1, ease((fin - 0.75) / 0.35)));

    /* ── one fixed step ── */
    function step() {
        simT += STEP;
        if (mode === 'play' && made > 0) clock += STEP;
        const k = 1 - Math.exp(-STEP * 14);                                 // gravity leans over, it never snaps
        g.x = lerp(g.x, want.x, k); g.y = lerp(g.y, want.y, k);

        for (const b of bars) if (b.sway) {
            const p = toRoom(b.x + Math.sin(simT * 2 * Math.PI / b.every) * b.sway, MOUTH - b.y);
            Body.setVelocity(b.body, { x: (p.x - b.body.position.x) * 2, y: (p.y - b.body.position.y) * 2 }); Body.setPosition(b.body, p);
        }
        const inn = { x: -jar.s, y: jar.c };                                // the jar's own down, in the room
        for (const coin of coins) {
            const b = coin.body, q = toJar(b.position.x, b.position.y); coin.age += STEP;
            let ax, ay;
            if (coin.kept) { const sway = mode === 'done' ? 0 : 0.3; ax = inn.x * 0.9 + g.x * sway; ay = inn.y * 0.9 + g.y * sway; } else {
                ax = g.x; ay = g.y;
                /* a breath of help at the mouth: a coin that is nearly over it is drawn to the middle */
                if (q.y < MOUTH + 10 && q.y > MOUTH - 85 && Math.abs(q.x) < HALF + 14) { const pull = clamp(-q.x / 45, -1, 1) * 0.5; ax += pull * jar.c; ay += pull * jar.s; }
            }
            b.force.x += b.mass * PULL * brisk * ax; b.force.y += b.mass * PULL * brisk * ay;
        }
        Engine.update(engine, STEP * 1000);
        for (const p of engine.pairs.list) if (p.isActive) { if (p.bodyA.coin) p.bodyA.coin.touch = simT; if (p.bodyB.coin) p.bodyB.coin.touch = simT; }
        for (const coin of coins) if (coin.flat) {                          // tipping over: the face closes, with the quick rattle of a coin coming to rest
            const t = simT - coin.laid; coin.w += (coin.rests - coin.w) * (1 - Math.exp(-STEP * 11));
            coin.wob = t < 0.8 ? 0.07 * Math.exp(-t * 5) * Math.sin(t * (30 + 40 * t)) : 0;
        }
        for (const coin of coins) {
            let b = coin.body; const v = Math.hypot(b.velocity.x, b.velocity.y);
            const top = FASTEST * brisk;
            if (v > top) Body.setVelocity(b, { x: b.velocity.x * top / v, y: b.velocity.y * top / v });
            const q = toJar(b.position.x, b.position.y);
            if (!coin.kept || coin.raining) {
                /* in the air it turns, faster the faster it goes */
                const was = Math.abs(Math.cos(coin.ph)), sp = Math.min(v, FASTEST);
                if (!coin.flat) { coin.ph += coin.way * (2.5 + sp * 0.85) * STEP; coin.w = turnWidth(coin.ph); coin.flip = Math.cos(coin.ph) < 0; }
                if (!coin.raining) {
                    const on = simT - coin.touch < 0.09;
                    if (!coin.flat && on && simT - coin.since > 0.07) { swap(coin, true, THIN); coin.rests = 0.33; coin.laid = simT; SFX.rattle(clamp(sp / 9, 0.15, 0.7), 350 + b.position.x * 0.22); }
                    else if (coin.flat && !on && simT - coin.touch > 0.16 && sp > 3) { coin.ph = Math.acos(clamp(Math.pow((clamp(coin.w, 0.23, 0.82) - 0.225) / 0.605, 1.11), 0, 1)) + (coin.flip ? Math.PI : 0); swap(coin, false); }
                }
                if (!coin.flat && was < 0.72 && Math.abs(Math.cos(coin.ph)) >= 0.72 && sp > 4 && Math.random() < 0.4) { glints.push({ x: b.position.x + rand(-7, 7), y: b.position.y + rand(-7, 7), t: 0, n: rand(0.26, 0.4), r: rand(12, 20) }); if (Math.random() < 0.25) SFX.glint(); }
            }
            b = coin.body;
            if (coin.raining) { if (q.y > MOUTH + 14) { coin.raining = false; flatten(coin); light = Math.max(light, 0.8); if (rain % 3 === 0) rings.push({ x: toRoom(0, MOUTH).x, y: toRoom(0, MOUTH).y, t: 0 }); SFX.tink(0.5, 350 + q.x); } continue; }
            if (!coin.kept && Math.abs(q.x) < (q.y > MOUTH + 48 ? HALF : 60) && q.y > MOUTH + 16 && q.y < BASE + 10) keep(coin);
            /* nothing may ever be lost: a coin squeezed out of the room comes back into it */
            if (b.position.x < edge.l - 30 || b.position.x > edge.r + 30 || b.position.y < edge.t - 30 || b.position.y > edge.b + 30) {
                const home = coin.kept ? toRoom(0, 0) : { x: clamp(b.position.x, edge.l + HC, edge.r - HC), y: clamp(b.position.y, edge.t + HC, edge.b - HC) };
                Body.setPosition(b, home); Body.setVelocity(b, { x: 0, y: 0 });
            }
        }
        if (mode === 'play') {
            const loose = made - kept, allow = kept < 3 ? 1 : kept < 7 ? 2 : 3;       // few enough to steer on purpose
            wait -= STEP;
            if (made < room.coins && loose < allow && wait <= 0) { add(made === 0); wait = 0.4; }
        }
    }

    /* ── drawing ── */
    function star(x, y, r, a, blue) {
        const rg = fx.createRadialGradient(x, y, 0, x, y, r * 0.6);
        rg.addColorStop(0, blue ? `rgba(200,225,255,${0.8 * a})` : `rgba(255,250,225,${0.85 * a})`); rg.addColorStop(1, blue ? 'rgba(80,150,255,0)' : 'rgba(255,205,110,0)');
        fx.fillStyle = rg; fx.beginPath(); fx.arc(x, y, r * 0.6, 0, 6.283); fx.fill();
        if (blue) return;
        fx.strokeStyle = `rgba(255,250,228,${a * 0.8})`; fx.lineWidth = 0.9;
        fx.beginPath(); fx.moveTo(x - r, y); fx.lineTo(x + r, y); fx.moveTo(x, y - r); fx.lineTo(x, y + r); fx.stroke();
    }
    /* a coin in the air: the nearest of the four views, stretched to the exact width of this point of the turn */
    function drawTurning(coin, dim) {
        const p = coin.body.position, v = coin.w + (coin.wob || 0), set = coin.far && coin.kept && !coin.raining ? FAR : dim ? DIM : SPR, img = set[v > 0.69 ? 'face' : v > 0.4 ? 'tilt' : v > 0.245 ? 'angle' : 'edge'], w = HC * v;
        const pop = coin.age < 0.35 ? 1 - Math.pow(1 - coin.age / 0.35, 3) : 1, k = 0.6 + 0.4 * pop;
        c.save(); c.globalAlpha = pop; c.translate(p.x, p.y); c.rotate(coin.body.angle + (coin.flat ? Math.PI / 2 + (coin.wob || 0) : 0)); c.scale((coin.flip ? -1 : 1) * k, k); c.drawImage(img, -w / 2, -HC / 2, w, HC); c.restore();
    }
    function draw(dt) {
        const set = (q) => { q.setTransform(DPR, 0, 0, DPR, 0, 0); q.clearRect(0, 0, W, H); q.setTransform(DPR * S, 0, 0, DPR * S, DPR * W / 2, DPR * H / 2); };
        set(c); set(fx);
        const hw = W / 2 / S, hh = H / 2 / S;

        /* first what is in the jar, back row then front, and the near side of the glass over it: the jar's own
           picture, painted only where there are coins */
        const within = (coin) => { const q = toJar(coin.body.position.x, coin.body.position.y); return coin.kept && !coin.raining ? true : Math.abs(q.x) < 60 && q.y > MOUTH - 26 && q.y < BASE; };
        for (const row of [true, false]) for (const coin of coins) if (within(coin) && Boolean(coin.far) === row) {
            const p = coin.body.position; if (coin.kept) c.drawImage(shadow, p.x - 20, p.y - 16, 40, 40);
            drawTurning(coin, fin < 0.4 && toJar(p.x, p.y).y > 30);
        }
        c.globalCompositeOperation = 'source-atop'; c.save(); c.translate(jar.x, jar.y); c.rotate(jar.a); c.drawImage(SRC.glass, 265 - ART_X, 250 - ART_Y, 170, 190); c.restore();

        /* dust falls the way gravity points, so the room itself shows which way is down */
        c.globalCompositeOperation = 'lighter';
        for (const d of dust) {
            if (!calm) { d.x += g.x * 62 * d.z * dt; d.y += g.y * 62 * d.z * dt; } d.p += dt * 1.4;
            if (d.x > hw) d.x -= 2 * hw; if (d.x < -hw) d.x += 2 * hw; if (d.y > hh) d.y -= 2 * hh; if (d.y < -hh) d.y += 2 * hh;
            c.fillStyle = `rgba(150,195,255,${(0.16 + 0.12 * Math.sin(d.p)) * d.z})`; c.beginPath(); c.arc(d.x, d.y, 1.3 * d.z, 0, 6.283); c.fill();
        }
        /* coins mirrored in the surface the jar stands on */
        if (!low) for (const coin of coins) {
            const q = toJar(coin.body.position.x, coin.body.position.y), d = BASE + 8 - q.y; if (d < 0 || d > 120) continue;
            const img = SPR[coin.w > 0.69 ? 'face' : coin.w > 0.4 ? 'tilt' : 'angle'], w = coin.w * HC;
            c.save(); c.globalAlpha = 0.16 * Math.pow(1 - d / 120, 1.3); c.translate(jar.x, jar.y); c.rotate(jar.a); c.translate(q.x, 2 * (BASE + 8) - q.y); c.scale(1, -1); c.rotate(coin.body.angle - jar.a + (coin.flat ? Math.PI / 2 : 0)); c.drawImage(img, -w / 2, -HC / 2, w, HC); c.restore();
        }
        c.globalCompositeOperation = 'source-over';

        /* glass in the way */
        if (mode !== 'done') for (const b of bars) {
            const p = b.body.position, w = b.w; b.hit *= Math.exp(-dt * 4);
            c.save(); c.translate(p.x, p.y); c.rotate(b.body.angle);
            const lg = c.createLinearGradient(-w / 2, 0, w / 2, 0); const m = 0.5 + 0.4 * b.hit;
            lg.addColorStop(0, `rgba(120,180,255,${m})`); lg.addColorStop(0.5, `rgba(190,220,255,${m * 0.5})`); lg.addColorStop(1, `rgba(120,180,255,${m})`);
            c.shadowColor = 'rgba(60,130,255,.9)'; c.shadowBlur = low ? 0 : (12 + 16 * b.hit) * S * DPR; c.fillStyle = lg; c.beginPath(); c.roundRect(-w / 2, -5.5, w, 11, 5.5); c.fill(); c.shadowBlur = 0;
            c.strokeStyle = `rgba(225,240,255,${0.55 + 0.4 * b.hit})`; c.lineWidth = 1; c.stroke();
            c.strokeStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.moveTo(-w / 2 + 10, -2.6); c.lineTo(w / 2 - 26, -2.6); c.stroke(); c.restore();
        }

        for (const coin of coins) if (!within(coin)) {
            const p = coin.body.position, v = coin.body.velocity, sp = Math.hypot(v.x, v.y);
            c.globalCompositeOperation = 'lighter'; if (sp <= 3.5) c.drawImage(halo, p.x - 30, p.y - 30, 60, 60);
            if (sp > 3.5 && !calm) {
                const L = Math.min(170, sp * 9);
                c.drawImage(cold, p.x - 32, p.y - 32, 64, 64);
                c.save(); c.translate(p.x, p.y); c.rotate(Math.atan2(v.y, v.x) - Math.PI / 2); c.globalAlpha = clamp((sp - 3.5) / 4, 0, 1);
                for (let i = low ? 1 : 0; i < (low ? 2 : 3); i++) { const l = L * (i === 1 ? 1 : 0.55 + 0.12 * i); c.drawImage(trail, (i - 1) * 7 - (i === 1 ? 6 : 5), -8 - i * 3 - l, i === 1 ? 12 : 10, l); }
                c.restore();
            }
            c.globalCompositeOperation = 'source-over'; drawTurning(coin);
        }

        fx.globalCompositeOperation = 'lighter';
        light *= Math.exp(-dt * 3.4);
        const m = toRoom(0, MOUTH);
        fx.save(); fx.translate(m.x, m.y); fx.rotate(jar.a);
        if (light > 0.02) { fx.scale(1, 0.24); const rg = fx.createRadialGradient(0, 0, 0, 0, 0, 105); rg.addColorStop(0, `rgba(190,225,255,${0.75 * light})`); rg.addColorStop(1, 'rgba(60,130,255,0)'); fx.fillStyle = rg; fx.beginPath(); fx.arc(0, 0, 105, 0, 6.283); fx.fill(); }
        fx.restore();
        for (let i = rings.length - 1; i >= 0; i--) {
            const r = rings[i]; r.t += dt; if (r.t > 0.6) { rings.splice(i, 1); continue; } if (r.t < 0) continue;
            const k = r.t / 0.6, rx = lerp(30, 104, 1 - Math.pow(1 - k, 2));
            fx.save(); fx.translate(r.x, r.y); fx.rotate(jar.a); fx.strokeStyle = `rgba(130,185,255,${0.6 * (1 - k)})`; fx.lineWidth = 1.5; fx.beginPath(); fx.ellipse(0, 0, rx, rx * 0.13, 0, 0, 6.283); fx.stroke(); fx.restore();
        }
        for (let i = glints.length - 1; i >= 0; i--) { const q = glints[i]; q.t += dt; if (q.t > q.n) { glints.splice(i, 1); continue; } const k = q.t / q.n, a = k < 0.3 ? k / 0.3 : 1 - (k - 0.3) / 0.7; star(q.x, q.y, Math.max(0.5, q.r * a), a, q.blue); }
        for (let i = sparks.length - 1; i >= 0; i--) {
            const p = sparks[i]; p.t += dt; if (p.t > p.n) { sparks.splice(i, 1); continue; }
            p.vx += g.x * 520 * dt; p.vy += g.y * 520 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
            const a = 1 - p.t / p.n; fx.fillStyle = p.blue ? `rgba(130,185,255,${a})` : `rgba(255,214,120,${a})`; fx.beginPath(); fx.arc(p.x, p.y, p.r, 0, 6.283); fx.fill();
        }
        /* the arrow: thin, shown when down moves to somewhere new, gone again within the second */
        const len = Math.hypot(g.x, g.y);
        if (len > 0.3) { const ux = g.x / len, uy = g.y / len; if (ux * cue.x + uy * cue.y < 0.8) { cue.x = ux; cue.y = uy; cue.a = 1; } else if (cue.a > 0.6) { cue.x = ux; cue.y = uy; } }
        cue.a *= Math.exp(-dt * 1.7);
        if (cue.a > 0.03 && mode !== 'done') {
            const cx = (edge.l + edge.r) / 2, cy = (edge.t + edge.b) / 2 - (room.turn === 0 ? 60 : room.turn === 2 ? -60 : 0);
            fx.save(); fx.translate(cx, cy); fx.rotate(Math.atan2(cue.y, cue.x)); fx.strokeStyle = `rgba(205,226,255,${0.75 * cue.a})`; fx.lineWidth = 1.4; fx.lineCap = 'round';
            fx.beginPath(); fx.moveTo(-24, 0); fx.lineTo(24, 0); fx.moveTo(15, -8); fx.lineTo(24, 0); fx.lineTo(15, 8); fx.stroke(); fx.restore();
        }
        fx.globalCompositeOperation = 'source-over';
    }

    function tick(now) {
        if (dead) return;
        raf = requestAnimationFrame(tick);
        const raw = (now - last) / 1000; last = now; if (!running) return;
        const dt = Math.min(0.05, Math.max(0, raw));
        frame = lerp(frame, raw * 1000, 0.05);
        if (!low && simT > 3 && frame > 27) { low = true; layout(); }        // a device that cannot keep up gets a lighter picture, never slower physics
        if (fin >= 0 && fin < OVER + 0.6) finish(dt);
        acc += dt * pace(); let n = 0; while (acc >= STEP && n++ < 8) { step(); acc -= STEP; } if (n >= 8) acc = 0;
        draw(dt * pace());
        const s = Math.floor(clock * 10); if (s !== told) { told = s; if (on.time) on.time(clock); }
    }

    function clear() { if (engine) { Composite.clear(engine.world, false); Engine.clear(engine); Events.off(engine); } coins = []; sparks = []; rings = []; glints = []; made = 0; kept = 0; clock = 0; told = -1; wait = 0.5; acc = 0; light = 0; fin = -1; host.style.transform = ''; bloom.style.opacity = 0; }

    /* ── what the page can do ── */
    const api = {
        /* room n, either to play or as the quiet scene behind the title */
        open(n, play) {
            roomNo = clamp(n, 0, ROOMS.length - 1); room = ROOMS[roomNo]; mode = play ? 'play' : 'idle';
            clear(); layout(); world();
            if (!play) for (let i = 0; i < 5; i++) add(i === 0);
            if (on.count) on.count(0, room.coins);
        },
        /* which way is down: a vector no longer than 1; 0,0 is weightless */
        pull(x, y) { const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } want.x = x; want.y = y; },
        pause(p) { running = !p; last = performance.now(); acc = 0; },
        sound(o) { SFX.setMuted(!o); if (o) SFX.resume(); },
        wake() { try { SFX.init(); SFX.resume(); } catch (e) { /* no audio */ } },
        destroy() { dead = true; cancelAnimationFrame(raf); ro.disconnect(); clear(); SFX.dispose(); host.innerHTML = ''; },
    };

    /* a new size keeps the game: coins hold their place in proportion, kept ones stay in the jar */
    let was = '', timer = 0;
    const ro = new ResizeObserver(() => { clearTimeout(timer); timer = setTimeout(() => {
        const w = host.clientWidth, h = host.clientHeight; if (dead || !engine || (Math.abs(w - W) < 2 && Math.abs(h - H) < 90) || !w) return;
        const hold = coins.map((k) => ({ k, q: k.kept ? toJar(k.body.position.x, k.body.position.y) : { x: (k.body.position.x - edge.l) / (edge.r - edge.l), y: (k.body.position.y - edge.t) / (edge.b - edge.t) } }));
        Composite.clear(engine.world, false); Engine.clear(engine); Events.off(engine); layout(); world();
        for (const { k, q } of hold) { const p = k.kept ? toRoom(q.x, q.y) : { x: clamp(lerp(edge.l, edge.r, q.x), edge.l + HC, edge.r - HC), y: clamp(lerp(edge.t, edge.b, q.y), edge.t + HC, edge.b - HC) }; Body.setPosition(k.body, p); Body.setVelocity(k.body, { x: 0, y: 0 }); Composite.add(engine.world, k.body); }
    }, 140); });

    const load = (src) => new Promise((yes, no) => { const i = new Image(); i.onload = () => yes(i); i.onerror = no; i.src = src; });
    return Promise.all([load(faceUrl), load(tiltUrl), load(angleUrl), load(edgeUrl), load(glassUrl), load(jarUrl)]).then(([f, t, a, e, n]) => {
        if (dead) return null;
        SRC.face = f; SRC.tilt = t; SRC.angle = a; SRC.edge = e; SRC.glass = n; SFX.setCap(low ? 11 : 20);
        api.open(0, false); ro.observe(host); running = true; last = performance.now(); raf = requestAnimationFrame(tick);
        /* the play-through test (dev server only) looks at the room and steps it without drawing */
        if (import.meta.env.DEV) window.__gravity = { api, step, get s() { return { coins, bars, kept, made, clock, mode, edge, toJar, jar, room }; } };
        return api;
    });
}
