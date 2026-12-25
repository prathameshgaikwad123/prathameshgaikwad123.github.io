/* The cake on the Amanoya page. It bakes, takes sugar, gives when pulled and
   changes its mood.

   One picture is drawn from three layers (pale, baked, sugared) with a face on
   top, by a fragment shader that also bends the whole of it. A 2D canvas above
   holds the falling sugar and the steam. The layers are cut from the stickers by
   scripts/cake-layers.py. Everything here is in pixels of that picture, W x H.

   mountCake(stage, options) resolves to { play, destroy }, or to null where
   there is no WebGL, and the page keeps its still picture. */

import surface from './surface.json';

const BASE = '/assets/images/projects/amanoya-mascot/cake/';
const W = 566;
const H = 410;
const FOOT = 374;
const MIDDLE = 287;

/* In the order they sit in faces.webp and marks.webp. */
const FACES = ['delighted', 'shocked', 'cross', 'overjoyed', 'wink', 'asleep', 'tears', 'touched'];
const MOODS = ['overjoyed', 'cross', 'wink', 'tears', 'touched', 'shocked', 'asleep', 'delighted'];

const STRETCH = 88; // the furthest it can be pulled

const VERTEX = 'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;v.y=1.-v.y;gl_Position=vec4(a,0,1);}';

const FRAGMENT = `
precision highp float;
varying vec2 v;
uniform sampler2D full, baked, pale, faces;
uniform vec4 view;
uniform vec2 grab, pull, face;
uniform float sugar, bake, squash, lean, shut;

const vec2 SIZE = vec2(${W}., ${H}.);
const float FOOT = ${FOOT}.;

float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
}

float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3. - 2. * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}

void main() {
    vec2 p = v * view.xy - view.zw;

    /* Undo the hand, then the lean, then the squash, to find what is here. */
    vec2 d = p - (grab + pull);
    float reach = exp(-dot(d, d) / 13448.);
    p -= pull * reach * smoothstep(-4., 90., FOOT - p.y) * smoothstep(0., 70., FOOT - grab.y + 30.);

    float up = FOOT - p.y;
    float high = clamp(up / 340., 0., 1.2);
    p.x -= lean * high * high;
    if (up > 0.) {
        p.y = FOOT - up / (1. + squash);
        p.x = ${MIDDLE}. + (p.x - ${MIDDLE}.) / (1. - squash * .62 * (.35 + sin(min(high, 1.) * 3.14) * .9));
    }

    vec2 uv = p / SIZE;
    if (uv.x < 0. || uv.y < 0. || uv.x > 1. || uv.y > 1.) { gl_FragColor = vec4(0); return; }

    vec4 sugared = texture2D(full, uv), crust = texture2D(baked, uv), dough = texture2D(pale, uv);
    float n = noise(p * .055) * .55 + noise(p * .17) * .3 + noise(p * .6) * .15;
    float down = clamp((p.y - 14.) / 215., 0., 1.);

    /* Browns from the top, in patches, through gold. Only where there is crust. */
    float done = bake * 1.75 - down * .95 - n * .62;
    float bakes = smoothstep(.05, .2, length(crust.rgb - dough.rgb));
    vec4 gold = vec4(dough.rgb * vec3(1., .8, .5), dough.a);
    vec4 c = mix(dough, gold, smoothstep(-.22, .06, done) * bakes);
    c = mix(c, crust, smoothstep(0., .3, done));

    /* Sugar settles grain by grain, thickest at the peak. */
    float grain = hash(floor(p * 1.1));
    c = mix(c, sugared, smoothstep(0., .12, sugar * 1.55 - (grain * .5 + n * .45) - down * .38));

    vec2 f = (p - vec2(132, 196)) / vec2(256, 116);
    f.y = (f.y - .42) / max(1. - shut, .04) + .42;
    if (f.x > 0. && f.x < 1. && f.y > 0. && f.y < 1.) {
        vec4 look = texture2D(faces, (face + clamp(f, .004, .996)) / vec2(4, 2));
        c.rgb = mix(c.rgb, look.rgb * c.a, look.a);
    }
    gl_FragColor = c;
}`;

const picture = (name) => new Promise((resolve, reject) => {
    const im = new Image();
    im.onload = () => resolve(im);
    im.onerror = () => reject(new Error(name));
    im.src = `${BASE}${name}.webp`;
});

const topAt = (x) => {
    const i = Math.round(x / 4);
    return i >= 0 && i < surface.length ? surface[i] : -1;
};
const onCake = (x, y) => topAt(x) >= 0 && y > topAt(x) - 6 && y < FOOT + 4;

const smooth = (t) => t * t * (3 - 2 * t);
const inOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const out = (t) => 1 - (1 - t) ** 3;
const even = (t) => t;

function program(gl) {
    const p = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
        const s = gl.createShader(type);
        gl.shaderSource(s, source);
        gl.compileShader(s);
        gl.attachShader(p, s);
    }
    gl.bindAttribLocation(p, 0, 'a');
    gl.linkProgram(p);
    return gl.getProgramParameter(p, gl.LINK_STATUS) ? p : null;
}

export async function mountCake(stage, { onSay, onBusy, onLook, onLost }) {
    const cakeCanvas = stage.querySelector('[data-cake="cake"]');
    const airCanvas = stage.querySelector('[data-cake="air"]');
    const sieve = stage.querySelector('[data-cake="sieve"]');

    const gl = cakeCanvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
    const air = airCanvas.getContext('2d');
    if (!gl || !air || gl.isContextLost()) return null;

    const layers = await Promise.all(['full', 'baked', 'pale', 'faces'].map(picture));
    const prog = program(gl);
    if (!prog) return null;

    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.clearColor(0, 0, 0, 0);

    const U = {};
    for (const name of ['full', 'baked', 'pale', 'faces', 'view', 'grab', 'pull', 'face', 'sugar', 'bake', 'squash', 'lean', 'shut']) {
        U[name] = gl.getUniformLocation(prog, name);
    }
    layers.forEach((im, i) => {
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        /* The faces keep their colour past their edge, so they are not multiplied. */
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, i < 3);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.uniform1i(U[['full', 'baked', 'pale', 'faces'][i]], i);
    });

    const off = new AbortController();
    const { signal } = off;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

    /* ---- where the picture sits on the stage; .fuji-cake__still matches it ---- */

    let k = 1;
    let ox = 0;
    let oy = 0;
    let sw = 0;
    let sh = 0;
    let dpr = 1;

    const fit = () => {
        sw = stage.clientWidth;
        sh = stage.clientHeight;
        dpr = Math.min(2, window.devicePixelRatio || 1);
        for (const c of [cakeCanvas, airCanvas]) {
            c.width = Math.round(sw * dpr);
            c.height = Math.round(sh * dpr);
        }
        gl.viewport(0, 0, cakeCanvas.width, cakeCanvas.height);
        k = (sw * 0.83) / W;
        ox = (sw - W * k) / 2;
        oy = sh - H * k - sh * 0.045;
        draw();
    };

    /* ---- the state of the cake ---- */

    const now = { sugar: 1, bake: 1, rise: 0, heat: 0, shut: 0 };
    const spring = { squash: 0, vs: 0, lean: 0, vl: 0, x: 0, y: 0, vx: 0, vy: 0, gx: MIDDLE, gy: 200 };
    let face = 'delighted';
    let hand = null;
    let scene = 0;
    let mood = -1;
    let sponge = false;
    let sugar = [];
    let steam = [];
    let pouring = 0;
    let owed = 0;

    const kick = (squash, lean = 0) => {
        if (calm.matches) return;
        spring.vs += squash;
        spring.vl += lean;
    };

    const timers = new Set();
    const wait = (ms) => new Promise((resolve) => {
        const id = setTimeout(() => { timers.delete(id); resolve(); }, calm.matches ? Math.min(ms, 30) : ms);
        timers.add(id);
    });

    /* Values on their way somewhere, moved on by the frame loop, so all of it
       stops when the stage is off screen. */
    const moves = new Map();
    const to = (key, end, ms, ease = inOut) => new Promise((resolve) => {
        const before = moves.get(key);
        if (before) before.resolve();
        if (calm.matches) {
            moves.delete(key);
            now[key] = end;
            resolve();
            return;
        }
        moves.set(key, { from: now[key], end, ms, ease, t: 0, resolve });
    });

    let looking = 0;
    const look = async (next) => {
        if (face === next) return;
        const id = ++looking;
        await to('shut', 1, 80, even);
        if (id !== looking) return;
        face = next;
        onLook(face);
        await to('shut', 0, 150, out);
    };

    const slide = (on) => {
        const from = getComputedStyle(sieve).transform;
        const away = 'translate(-50%, -115%) rotate(-4deg)';
        const here = 'translate(-50%, 0) rotate(-2deg)';
        sieve.getAnimations().forEach((a) => a.cancel());
        sieve.animate([{ transform: from === 'none' ? away : from }, { transform: on ? here : away }], {
            duration: calm.matches ? 1 : on ? 620 : 480,
            easing: on ? 'cubic-bezier(.22,1.3,.36,1)' : 'cubic-bezier(.5,0,.8,.3)',
            fill: 'forwards',
        });
    };
    let sieveOut = false;
    const bring = (on) => {
        if (on === sieveOut) return;
        sieveOut = on;
        slide(on);
    };

    /* ---- the four scenes ---- */

    const whole = () => Promise.all([to('sugar', 1, 600), to('bake', 1, 400), to('rise', 0, 300)]);

    const scenes = [
        async (live) => {
            onSay('');
            to('bake', 1, 400);
            to('rise', 0, 300);
            look('delighted');
            await to('sugar', 0, 480, out);
            if (!live()) return;
            bring(true);
            await wait(520);
            if (!live()) return;
            look('overjoyed');
            pouring = calm.matches ? 0 : 11;
            await wait(260);
            if (!live()) return;
            await to('sugar', 1, 2700, even);
            if (!live()) return;
            pouring = 0;
            await wait(260);
            if (!live()) return;
            bring(false);
            look('delighted');
            kick(1.4);
            onSay('Snow on the summit.');
        },
        async (live) => {
            onSay('');
            look('asleep');
            to('sugar', 0, 420, out);
            to('rise', -0.13, 700);
            await to('bake', 0, 620);
            if (!live()) return;
            await wait(420);
            if (!live()) return;
            to('heat', 1, 900);
            onSay('In the oven…');
            to('rise', 0.035, 3100, smooth);
            await to('bake', 1, 3300, even);
            if (!live()) return;
            to('rise', 0, 500);
            to('heat', 0, 1100);
            look('touched');
            kick(2.2);
            if (!calm.matches) {
                for (let i = 0; i < 9; i++) {
                    steam.push({ x: 250 + Math.random() * 80, y: 40 + Math.random() * 26, age: -i * 0.16, size: 10 + Math.random() * 9, sway: Math.random() * 6 });
                }
            }
            onSay('Golden brown.');
        },
        async (live) => {
            whole();
            onSay('Go on, grab it.');
            look('cross');
            kick(-4.6);
            await wait(420);
            if (!live() || hand) return;
            look('overjoyed');
            await wait(900);
            if (live() && !hand) look('delighted');
        },
        async (live) => {
            whole();
            const turns = mood < 0 ? 4 : 1;
            for (let i = 0; i < turns; i++) {
                mood = (mood + 1) % MOODS.length;
                look(MOODS[mood]);
                onSay(MOODS[mood]);
                kick({ shocked: 3, tears: -1.6 }[MOODS[mood]] || 1.8, i % 2 ? 60 : -60);
                if (i < turns - 1) await wait(1050);
                if (!live()) return;
            }
        },
    ];

    const play = async (i) => {
        const id = ++scene;
        const live = () => id === scene && !signal.aborted;
        pouring = 0;
        sponge = i === 2;
        if (i !== 0) bring(false);
        if (i !== 1) to('heat', 0, 500);
        if (i !== 3) mood = -1;
        onBusy(true);
        await scenes[i](live);
        if (live() && !hand) onBusy(false);
    };

    /* ---- the hand ---- */

    const at = (e) => {
        const box = stage.getBoundingClientRect();
        return [(e.clientX - box.left - ox) / k, (e.clientY - box.top - oy) / k];
    };

    cakeCanvas.addEventListener('pointerdown', (e) => {
        const [x, y] = at(e);
        if (hand || e.button !== 0 || !onCake(x, y)) return;
        hand = { id: e.pointerId, x, y, dx: 0, dy: 0, far: 0, pulled: false };
        cakeCanvas.setPointerCapture(e.pointerId);
        cakeCanvas.style.cursor = 'grabbing';
        spring.gx = x;
        spring.gy = y;
        kick(-1.5);
        onBusy(true);
    }, { signal });

    /* On a touch screen the page scrolls over the cake as it does anywhere else,
       except while the sponge is the part chosen. */
    cakeCanvas.addEventListener('touchstart', (e) => {
        if (sponge && onCake(...at(e.touches[0]))) e.preventDefault();
    }, { passive: false, signal });

    cakeCanvas.addEventListener('pointermove', (e) => {
        const [x, y] = at(e);
        if (!hand) {
            cakeCanvas.style.cursor = onCake(x, y) ? 'grab' : '';
            return;
        }
        if (e.pointerId !== hand.id) return;
        hand.dx = x - hand.x;
        hand.dy = y - hand.y;
        hand.far = Math.max(hand.far, Math.hypot(hand.dx, hand.dy));
        if (hand.far > 14 && !hand.pulled) {
            hand.pulled = true;
            look('cross');
        }
    }, { signal });

    const drop = async (e) => {
        if (!hand || e.pointerId !== hand.id) return;
        const { pulled } = hand;
        hand = null;
        cakeCanvas.style.cursor = 'grab';
        const id = scene;
        const free = () => !hand && id === scene && !signal.aborted;
        if (pulled) {
            look('overjoyed');
            onSay('It bounces back.');
        } else if (e.type === 'pointerup') {
            look('shocked');
        }
        await wait(500);
        if (free()) onBusy(false);
        await wait(450);
        if (free() && face !== 'delighted' && mood < 0) look('delighted');
    };
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
        cakeCanvas.addEventListener(type, drop, { signal });
    }

    /* ---- every frame ---- */

    const settle = (dt) => {
        const s = spring;
        let tx = 0;
        let ty = 0;
        if (hand) {
            const l = Math.hypot(hand.dx, hand.dy);
            const m = l ? (STRETCH * (1 - Math.exp(-l / STRETCH))) / l : 0;
            tx = hand.dx * m;
            ty = hand.dy * m;
        }
        const stiff = hand ? 520 : 230;
        const damp = hand ? 34 : 7.5;
        s.vx += ((tx - s.x) * stiff - s.vx * damp) * dt;
        s.vy += ((ty - s.y) * stiff - s.vy * damp) * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vs += (((hand ? -0.03 - (ty / STRETCH) * 0.09 : 0) - s.squash) * 260 - s.vs * 8.5) * dt;
        s.squash = Math.max(-0.4, Math.min(0.3, s.squash + s.vs * dt));
        s.vl += (((hand ? tx * 0.28 : 0) - s.lean) * 190 - s.vl * 6.5) * dt;
        s.lean += s.vl * dt;
    };

    let clock = 0;

    function draw() {
        const breath = calm.matches ? 0 : Math.sin(clock * 1.1) * 0.006;
        const f = FACES.indexOf(face);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniform4f(U.view, sw / k, sh / k, ox / k, oy / k);
        gl.uniform2f(U.grab, spring.gx, spring.gy);
        gl.uniform2f(U.pull, spring.x, spring.y);
        gl.uniform2f(U.face, f % 4, Math.floor(f / 4));
        gl.uniform1f(U.sugar, now.sugar);
        gl.uniform1f(U.bake, now.bake);
        gl.uniform1f(U.squash, spring.squash + now.rise + breath);
        gl.uniform1f(U.lean, spring.lean);
        gl.uniform1f(U.shut, now.shut);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        stage.style.setProperty('--heat', (now.heat * (0.85 + 0.15 * Math.sin(clock * 6))).toFixed(3));
    }

    let clean = true;
    const drawAir = (dt) => {
        if (!pouring && !sugar.length && !steam.length) {
            if (!clean) {
                air.setTransform(1, 0, 0, 1, 0, 0);
                air.clearRect(0, 0, airCanvas.width, airCanvas.height);
                sieve.style.translate = '';
                clean = true;
            }
            return;
        }
        clean = false;
        air.setTransform(1, 0, 0, 1, 0, 0);
        air.clearRect(0, 0, airCanvas.width, airCanvas.height);
        air.setTransform(dpr * k, 0, 0, dpr * k, ox * dpr, oy * dpr);

        if (pouring) {
            sieve.style.translate = `${Math.sin(clock * 26) * 5}px ${Math.cos(clock * 18) * 2}px`;
            owed += pouring * dt * 60;
            for (; owed > 1; owed--) {
                const u = Math.random();
                sugar.push({
                    x: 150 + u * 262,
                    y: (sh * 0.145 - oy) / k - u * u * 22 + Math.random() * 6,
                    vx: (Math.random() - 0.5) * 16,
                    vy: 20 + Math.random() * 60,
                    r: 0.8 + Math.random() * 1.5,
                    into: Math.random() * Math.random() * 70,
                });
            }
        } else sieve.style.translate = '';

        air.fillStyle = '#fff';
        air.beginPath();
        sugar = sugar.filter((g) => {
            g.vy += 520 * dt;
            g.x += g.vx * dt;
            g.y += g.vy * dt;
            const top = topAt(g.x);
            if (g.y > (top >= 0 ? top + 4 + g.into : FOOT + 8)) return false;
            air.moveTo(g.x + g.r, g.y);
            air.arc(g.x, g.y, g.r, 0, 7);
            return true;
        });
        air.fill();

        steam = steam.filter((s) => {
            s.age += dt * 0.55;
            if (s.age < 0) return true;
            if (s.age > 1) return false;
            const x = s.x + Math.sin(s.age * 5 + s.sway) * 12;
            const y = s.y - s.age * 105;
            const r = s.size * (1 + s.age * 1.7);
            const puff = air.createRadialGradient(x, y, 0, x, y, r);
            puff.addColorStop(0, `rgba(255,255,255,${0.55 * Math.sin(s.age * Math.PI)})`);
            puff.addColorStop(1, 'rgba(255,255,255,0)');
            air.fillStyle = puff;
            air.fillRect(x - r, y - r, 2 * r, 2 * r);
            return true;
        });
    };

    let frame = 0;
    let last = 0;
    let seen = false;

    const tick = (t) => {
        frame = requestAnimationFrame(tick);
        const dt = Math.min(0.05, (t - last) / 1000);
        last = t;
        clock += dt;
        moves.forEach((m, key) => {
            m.t = Math.min(1, m.t + (dt * 1000) / m.ms);
            now[key] = m.from + (m.end - m.from) * m.ease(m.t);
            if (m.t === 1) {
                moves.delete(key);
                m.resolve();
            }
        });
        for (let left = dt; left > 0; left -= 0.008) settle(Math.min(0.008, left));
        draw();
        drawAir(dt);
    };

    const run = () => {
        const should = seen && !document.hidden;
        if (should && !frame) {
            last = performance.now();
            frame = requestAnimationFrame(tick);
        } else if (!should && frame) {
            cancelAnimationFrame(frame);
            frame = 0;
        }
    };

    const watch = new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; run(); });
    const size = new ResizeObserver(fit);
    document.addEventListener('visibilitychange', run, { signal });

    const destroy = () => {
        off.abort();
        cancelAnimationFrame(frame);
        frame = 0;
        watch.disconnect();
        size.disconnect();
        timers.forEach(clearTimeout);
        moves.forEach((m) => m.resolve());
        moves.clear();
    };

    cakeCanvas.addEventListener('webglcontextlost', () => { destroy(); onLost(); }, { signal });

    fit();
    size.observe(stage);
    watch.observe(stage);

    return { play, destroy };
}
