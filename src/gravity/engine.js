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
import frontUrl from '../preloader/assets/front.webp';
import faceUrl from '../preloader/assets/face.webp';
import tiltUrl from '../preloader/assets/tilt.webp';
import angleUrl from '../preloader/assets/angle.webp';

const { Engine, Bodies, Body, Composite, Events } = Matter;

/* ── the jar picture is 700×560 with the jar's middle at 350,345 ── */
const ART_W = 700, ART_H = 560, ART_X = 350, ART_Y = 345;
const HALF = 79;                     // inner half width
const MOUTH = -83, BASE = 83;        // rim and inner floor, jar frame
const HC = 34;                       // coin height, units: the preloader's own, so coin and jar keep its proportions
const KINDS = { face: [40, 34], tilt: [44, 21], angle: [44, 12] };
const STEP = 1 / 120;
const PULL = 0.0013;                 // gravity at full strength, units per ms²
const FASTEST = 17;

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
    let low = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 3;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* ── layers: jar (back glass) · coins · front glass · effects ── */
    host.innerHTML = '';
    const make = (tag, name) => { const el = document.createElement(tag); el.className = `grav__${name}`; host.appendChild(el); return el; };
    const back = make('div', 'jar'), cv = make('canvas', 'cv'), front = make('div', 'front'), cvx = make('canvas', 'cv');
    back.style.backgroundImage = `url(${jarUrl})`; front.style.backgroundImage = `url(${frontUrl})`;
    const c = cv.getContext('2d'), fx = cvx.getContext('2d');

    const toRoom = (x, y) => ({ x: jar.x + x * jar.c - y * jar.s, y: jar.y + x * jar.s + y * jar.c });
    const toJar = (x, y) => { const dx = x - jar.x, dy = y - jar.y; return { x: dx * jar.c + dy * jar.s, y: -dx * jar.s + dy * jar.c }; };

    /* ── sprites, resampled once to the size they are drawn at ── */
    const SRC = {}, SPR = {}, DIM = {};
    let sprAt = 0;
    function sprites() {
        const h = clamp(Math.round(HC * S * DPR * 1.25), 32, 300);
        if (!SRC.face || Math.abs(h - sprAt) < 6) return;
        sprAt = h;
        for (const k of Object.keys(KINDS)) {
            const im = SRC[k], w = Math.max(2, Math.round(im.naturalWidth * h / im.naturalHeight));
            let cur = im, cw = im.naturalWidth, ch = im.naturalHeight;
            while (ch / 2 > h) { const t = document.createElement('canvas'); cw = Math.round(cw / 2); ch = Math.round(ch / 2); t.width = cw; t.height = ch; const q = t.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(cur, 0, 0, cw, ch); cur = t; }
            const paint = (shade) => { const t = document.createElement('canvas'); t.width = w; t.height = h; const q = t.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(cur, 0, 0, w, h); if (shade) { q.globalCompositeOperation = 'source-atop'; q.fillStyle = `rgba(0,2,14,${shade})`; q.fillRect(0, 0, w, h); } return t; };
            SPR[k] = paint(0); DIM[k] = paint(0.2);
        }
    }
    const soft = (inner, outer) => { const k = document.createElement('canvas'); k.width = k.height = 64; const q = k.getContext('2d'), r = q.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, inner); r.addColorStop(1, outer); q.fillStyle = r; q.fillRect(0, 0, 64, 64); return k; };
    const shadow = soft('rgba(0,0,10,.75)', 'rgba(0,0,10,0)'), halo = soft('rgba(255,214,120,.34)', 'rgba(255,190,70,0)');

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
        for (const el of [back, front]) Object.assign(el.style, {
            width: `${ART_W * S}px`, height: `${ART_H * S}px`, transformOrigin: `${ART_X * S}px ${ART_Y * S}px`,
            transform: `translate(${W / 2 + (jar.x - ART_X) * S}px, ${H / 2 + (jar.y - ART_Y) * S}px) rotate(${jar.a}rad)`,
        });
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
        const r = Math.random(), kind = first || r < 0.55 ? 'face' : r < 0.85 ? 'tilt' : 'angle', [w, h] = KINDS[kind], k = HC / 44;
        const body = Bodies.rectangle(x, y, w * k, h * k, { chamfer: { radius: Math.min(h * k / 2.3, 15) }, restitution: 0.3, friction: 0.25, frictionStatic: 0.3, frictionAir: 0.014, density: 0.003, angle: rand(-3, 3) });
        const coin = { body, kind, kept: false, age: 0, flip: Math.random() < 0.5, rang: -1 };
        body.coin = coin; Body.setAngularVelocity(body, rand(-0.04, 0.04));
        Composite.add(engine.world, body); coins.push(coin); made++;
        glints.push({ x, y, t: 0, n: 0.5, r: 30 });
    }

    function keep(coin) {
        coin.kept = true; kept++; light = 1;
        const p = toRoom(0, MOUTH);
        rings.push({ x: p.x, y: p.y, t: 0 }); glints.push({ x: coin.body.position.x, y: coin.body.position.y, t: 0, n: 0.55, r: 34 });
        if (!calm) burst(p.x, p.y, 10, 170);
        SFX.rim(); SFX.glint();
        try { navigator.vibrate && navigator.vibrate(12); } catch (e) { /* no haptics */ }
        if (on.count) on.count(kept, room.coins);
        if (kept >= room.coins && mode === 'play') {
            mode = 'done'; SFX.complete();
            rings.push({ x: p.x, y: p.y, t: -0.12 }, { x: p.x, y: p.y, t: -0.24 });
            if (!calm) burst(p.x, p.y, 60, 420);
            if (on.filled) on.filled(clock);
        }
    }

    /* ── one fixed step ── */
    function step() {
        simT += STEP;
        if (mode === 'play' && made > 0) clock += STEP;
        const k = 1 - Math.exp(-STEP * 11);                                 // gravity leans over, it never snaps
        g.x = lerp(g.x, want.x, k); g.y = lerp(g.y, want.y, k);

        for (const b of bars) if (b.sway) {
            const p = toRoom(b.x + Math.sin(simT * 2 * Math.PI / b.every) * b.sway, MOUTH - b.y);
            Body.setVelocity(b.body, { x: (p.x - b.body.position.x) * 2, y: (p.y - b.body.position.y) * 2 }); Body.setPosition(b.body, p);
        }
        const inn = { x: -jar.s, y: jar.c };                                // the jar's own down, in the room
        for (const coin of coins) {
            const b = coin.body, q = toJar(b.position.x, b.position.y); coin.age += STEP;
            let ax, ay;
            if (coin.kept) { ax = inn.x * 0.9 + g.x * 0.3; ay = inn.y * 0.9 + g.y * 0.3; } else {
                ax = g.x; ay = g.y;
                /* a breath of help at the mouth: a coin that is nearly over it is drawn to the middle */
                if (q.y < MOUTH + 10 && q.y > MOUTH - 85 && Math.abs(q.x) < HALF + 14) { const pull = clamp(-q.x / 60, -1, 1) * 0.42; ax += pull * jar.c; ay += pull * jar.s; }
            }
            b.force.x += b.mass * PULL * brisk * ax; b.force.y += b.mass * PULL * brisk * ay;
        }
        Engine.update(engine, STEP * 1000);
        for (const coin of coins) {
            const b = coin.body, v = Math.hypot(b.velocity.x, b.velocity.y);
            const top = FASTEST * brisk;
            if (v > top) Body.setVelocity(b, { x: b.velocity.x * top / v, y: b.velocity.y * top / v });
            const q = toJar(b.position.x, b.position.y);
            if (!coin.kept && Math.abs(q.x) < HALF && q.y > MOUTH + 16 && q.y < BASE + 10) keep(coin);
            /* nothing may ever be lost: a coin squeezed out of the room comes back into it */
            if (b.position.x < edge.l - 30 || b.position.x > edge.r + 30 || b.position.y < edge.t - 30 || b.position.y > edge.b + 30) {
                const home = coin.kept ? toRoom(0, 0) : { x: clamp(b.position.x, edge.l + HC, edge.r - HC), y: clamp(b.position.y, edge.t + HC, edge.b - HC) };
                Body.setPosition(b, home); Body.setVelocity(b, { x: 0, y: 0 });
            }
        }
        if (mode === 'play') {
            const loose = made - kept, allow = Math.min(low ? 7 : 10, 1 + kept);       // one coin to learn on, then a handful, then a swarm
            wait -= STEP;
            if (made < room.coins && loose < allow && wait <= 0) { add(made === 0); wait = 0.28; }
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
    function drawCoin(coin, img, alpha = 1) {
        const p = coin.body.position, w = img.width / img.height * HC, pop = coin.age < 0.35 ? 1 - Math.pow(1 - coin.age / 0.35, 3) : 1;
        c.save(); c.globalAlpha = alpha * pop; c.translate(p.x, p.y); c.rotate(coin.body.angle + Math.PI / 2); c.scale((coin.flip ? -1 : 1) * (0.6 + 0.4 * pop), 0.6 + 0.4 * pop);
        c.drawImage(img, -w / 2, -HC / 2, w, HC); c.restore();
    }
    function draw(dt) {
        const set = (q) => { q.setTransform(DPR, 0, 0, DPR, 0, 0); q.clearRect(0, 0, W, H); q.setTransform(DPR * S, 0, 0, DPR * S, DPR * W / 2, DPR * H / 2); };
        set(c); set(fx);
        const hw = W / 2 / S, hh = H / 2 / S;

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
            const img = SPR[coin.kind], w = img.width / img.height * HC;
            c.save(); c.globalAlpha = 0.16 * Math.pow(1 - d / 120, 1.3); c.translate(jar.x, jar.y); c.rotate(jar.a); c.translate(q.x, 2 * (BASE + 8) - q.y); c.scale(1, -1); c.rotate(coin.body.angle - jar.a + Math.PI / 2); c.drawImage(img, -w / 2, -HC / 2, w, HC); c.restore();
        }
        c.globalCompositeOperation = 'source-over';

        for (const coin of coins) { const p = coin.body.position; if (coin.kept) c.drawImage(shadow, p.x - 20, p.y - 16, 40, 40); }
        for (const coin of coins) if (coin.kept) drawCoin(coin, toJar(coin.body.position.x, coin.body.position.y).y > 30 ? DIM[coin.kind] : SPR[coin.kind]);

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

        /* loose coins are drawn on the top canvas: only what is in the jar is behind its glass */
        for (const coin of coins) if (!coin.kept) {
            const p = coin.body.position, v = coin.body.velocity, sp = Math.hypot(v.x, v.y);
            c.globalCompositeOperation = 'lighter'; c.drawImage(halo, p.x - 30, p.y - 30, 60, 60);
            if (sp > 5 && !calm) {                                              // a short streak behind a fast coin
                const L = Math.min(90, sp * 7), ux = v.x / sp, uy = v.y / sp, lg = c.createLinearGradient(p.x, p.y, p.x - ux * L, p.y - uy * L);
                lg.addColorStop(0, `rgba(150,195,255,${clamp((sp - 5) / 18, 0, 0.42)})`); lg.addColorStop(1, 'rgba(80,150,255,0)');
                c.strokeStyle = lg; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - ux * L, p.y - uy * L); c.stroke();
            }
            c.globalCompositeOperation = 'source-over'; drawCoin(coin, SPR[coin.kind]);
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
        acc += dt; let n = 0; while (acc >= STEP && n++ < 8) { step(); acc -= STEP; } if (n >= 8) acc = 0;
        draw(dt);
        const s = Math.floor(clock * 10); if (s !== told) { told = s; if (on.time) on.time(clock); }
    }

    function clear() { if (engine) { Composite.clear(engine.world, false); Engine.clear(engine); Events.off(engine); } coins = []; sparks = []; rings = []; glints = []; made = 0; kept = 0; clock = 0; told = -1; wait = 0.5; acc = 0; light = 0; }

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
    return Promise.all([load(faceUrl), load(tiltUrl), load(angleUrl), load(jarUrl), load(frontUrl)]).then(([f, t, a]) => {
        if (dead) return null;
        SRC.face = f; SRC.tilt = t; SRC.angle = a; SFX.setCap(low ? 11 : 20);
        api.open(0, false); ro.observe(host); running = true; last = performance.now(); raf = requestAnimationFrame(tick);
        /* the play-through test (dev server only) looks at the room and steps it without drawing */
        if (import.meta.env.DEV) window.__gravity = { api, step, get s() { return { coins, bars, kept, made, clock, mode, edge, toJar, jar, room }; } };
        return api;
    });
}
