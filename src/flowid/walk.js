/* The FLOWID banner at its real size, in a hall after hours. The lights come on,
   scrolling walks up to it, and the walk ends with the brochure in your hand.

   Everything is in metres. The banner stands at z = 0, two metres wide, and is
   the only thing in the room with a light in it: the floor, the pillars and the
   wall are worked out per pixel from there by one fragment shader.

   mountWalk(section, options) resolves to { go, destroy }, or to null where
   there is no WebGL2, and the page keeps its still picture. */

import { STAND, STOPS } from '../data/flowid.js';
import { clamp, mix, picture, program, smooth, texture } from './gl.js';
import { makeBrochure } from './leaf.js';

const TALL = 2.4;
const FOOT = 0.02;

/* The close-up is a second, sharper picture of this part of the banner. */
const DETAIL = [0.6, 0.65006];

const VERTEX = 'in vec2 a;void main(){gl_Position=vec4(a,0,1);}';

const FRAGMENT = `
uniform vec2 size, centre, from;
uniform vec3 eye;
uniform mat3 cam;
uniform float fov, near, wide, sharp, words, power, flood, piled;
uniform sampler2D art, detail, cover;
out vec4 ink;

const float TALL = ${TALL.toFixed(2)}, FOOT = ${FOOT.toFixed(2)};
const vec2 DETAIL = vec2(${DETAIL[0]}, ${DETAIL[1]});
const vec3 WARM = vec3(1., .62, .34);

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3. - 2. * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1)), f.x), f.y);
}

vec2 onArt(vec3 p) { return vec2(p.x * .5 + .5, 1. - (p.y - FOOT) / TALL); }

/* How far outside the banner a point of its plane is. */
float outside(vec2 p) {
    vec2 d = abs(p - vec2(0, FOOT + TALL * .5)) - vec2(1., TALL * .5);
    return length(max(d, 0.)) + min(max(d.x, d.y), 0.);
}

/* Light arriving at p, facing n, from the front of the banner. */
float glow(vec3 p, vec3 n) {
    vec3 l = vec3(clamp(p.x, -.8, .8), clamp(p.y, .4, 2.1), 0) - p;
    float d = dot(l, l);
    l /= sqrt(d);
    return max(dot(n, l), 0.) * max(-l.z, 0.) * 1.5 / (d + .5) * power;
}

/* A row of small lights in the ceiling, washing down whatever is under them. */
float wash(vec3 p, vec3 n, float z) {
    vec3 l = vec3((floor(p.x / 2.6) + .5) * 2.6, 3.75, z) - p;
    float d = dot(l, l);
    l /= sqrt(d);
    return max(dot(n, l), 0.) * pow(max(l.y, 0.), 14.) / (d * .35 + .25);
}


/* The stand beside it, with a pile of brochures on top. */
const vec3 STAND = vec3(${STAND.x.toFixed(3)}, ${STAND.y.toFixed(3)}, ${STAND.z.toFixed(3)});
const vec3 HALF = vec3(.21, .47, .24);

float box(vec3 o, vec3 d, vec3 c, vec3 h, out vec3 n) {
    vec3 m = 1. / d, k = m * (o - c), a = -k - abs(m) * h, b = -k + abs(m) * h;
    float t0 = max(max(a.x, a.y), a.z), t1 = min(min(b.x, b.y), b.z);
    if (t0 > t1 || t0 < 0.) return -1.;
    n = -sign(d) * step(a.yzx, a.xyz) * step(a.zxy, a.xyz);
    return t0;
}

float stand(vec3 o, vec3 d, out vec3 c) {
    vec3 n, m;
    d += vec3(lessThan(abs(d), vec3(1e-4))) * 2e-4;
    float t = box(o, d, STAND - vec3(0, HALF.y, 0), HALF, n);
    float u = box(o, d, STAND + vec3(0, .009, 0), vec3(.105, .009, .1485), m);
    if (u > 0. && (t < 0. || u < t)) {
        vec3 p = o + d * u;
        vec3 q = p - STAND;
        vec3 paper = vec3(.9);
        if (m.y > .5 && piled > .5) paper = pow(texture(cover, vec2(q.x / .21 + .5, q.z / .297 + .5)).rgb, vec3(2.2));
        else if (m.y < .5) paper *= .55 + .3 * step(.5, fract(q.y * 420.));
        c = paper * (glow(p, m) * .9 + .02 + max(m.y, 0.) * .3);
        return u;
    }
    if (t > 0.) {
        vec3 p = o + d * t, q = p - STAND;
        float g = glow(p, n);
        float lip = smoothstep(.0, .004, abs(q.y + .022));
        c = vec3(.82, .79, .75) * (g * .62 + WARM * (.02 + .02 * smoothstep(-.94, 0., q.y)) + WARM * wash(p, n, 2.6) * .5
            /* Its own small spot, from above and in front. */
            + vec3(1., .86, .70) * (max(n.y, 0.) * .34 + max(n.z, 0.) * .13 * smoothstep(-1., .05, q.y)));
        if (n.y > .5) {
            vec2 e = abs(q.xz) - vec2(.105, .1485);
            float near_ = length(max(e, 0.)) + min(max(e.x, e.y), 0.);
            c *= .45 + .55 * smoothstep(-.005, .05, near_);
        } else c *= (.5 + .5 * lip) * (.6 + .4 * smoothstep(-.94, -.3, q.y));
    }
    return t;
}

const vec3 STONE = vec3(.34, .30, .27);

/* The room without its floor, in linear light. */
vec3 room(vec3 o, vec3 d, float blur, float px) {
    vec3 c;
    float far;

    float wall = (-5. - o.z) / d.z, roof = (3.8 - o.y) / d.y;
    if (d.y > 0. && roof < wall) {
        vec3 p = o + d * roof;
        far = roof;
        c = vec3(.16, .14, .13) * (glow(p, vec3(0, -1, 0)) + .02);
        vec2 cell = vec2(mod(p.x, 2.6) - 1.3, mod(p.z + 4.2, 2.6) - 1.3);
        float lamp = smoothstep(.09 + px * far + blur * .1, .07 - blur * .05, length(cell));
        c += WARM * lamp * 1.1 + WARM * .018 / (dot(cell, cell) * 9. + .12);
        c *= exp(-far * .09);
    } else {
        vec3 p = o + d * wall;
        far = wall;
        c = STONE * WARM * (wash(p, vec3(0, 0, 1), -4.55) * .55 + .012);
        c *= .86 + .14 * noise(p.xy * vec2(3., 1.));
        c *= smoothstep(-.02, .5, p.y) * .4 + .6;
    }

    /* Pillars, both sides. */
    for (int i = 0; i < 8; i++) {
        vec2 at = vec2(i < 4 ? -3.5 : 3.5, float(i % 4) * 4.3 - 2.3) - o.xz;
        vec2 r = d.xz / length(d.xz);
        float along = dot(at, r), off = at.x * r.y - at.y * r.x;
        if (along < 0.) continue;
        float t = (along - sqrt(max(.16 - off * off, 0.))) / length(d.xz);
        if (t > far + .5) continue;
        float cover = smoothstep(.4 + px * t + blur * .05, .4 - px * t - blur * .05, abs(off));
        vec3 p = o + d * t;
        vec3 n = normalize(vec3((p.xz - at - o.xz), 0).xzy);
        vec3 lit = STONE * (glow(p, n) * 1.5 + WARM * (wash(p, n, floor(p.z / 2.6) * 2.6 + 1.) * .4 + .008));
        c = mix(c, lit, cover);
    }
    return c;
}

vec3 banner(vec3 p, float blur) {
    vec2 uv = onArt(p);
    vec3 c = blur > 0. ? textureLod(art, uv, blur).rgb : texture(art, uv).rgb;
    return c;
}

void main() {
    vec2 at = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y) / size;
    vec2 s = vec2(at.x - centre.x, centre.y - at.y) * vec2(size.x / size.y, 1) * fov;
    /* FLOWID's orange, spreading from behind the brochure. */
    vec2 fromIt = (at - from) * vec2(size.x / size.y, 1);
    float ring = length(fromIt);
    vec3 orange = mix(mix(vec3(1., .525, .27), vec3(.985, .42, .12), smoothstep(0., .5, at.y + at.x * .2)), vec3(.925, .355, .055), smoothstep(.5, 1.2, at.y + at.x * .2));
    float in_ = smoothstep(1.5 / size.y, -1.5 / size.y, ring - flood);
    if (in_ > .999) { ink = vec4(orange + (hash(gl_FragCoord.xy * .37) - .5) / 160., 1); return; }

    vec3 d = cam * normalize(vec3(s, -1));
    float px = fov / size.y;

    vec3 c;
    float t = -eye.z / d.z;
    vec3 p = eye + d * t;
    float out_ = d.z < 0. ? outside(p.xy) : 9.;
    float edge = px * t * .75;

    vec3 hall = vec3(0);
    if (out_ > -edge) {
        float down = d.y < 0. ? -eye.y / d.y : 1e5;
        if (down < (-5. - eye.z) / min(d.z, -1e-4)) {
            vec3 q = eye + d * down;
            float grain = noise(q.xz * 1.7) * .6 + noise(q.xz * 7.) * .3 + noise(q.xz * 31.) * .1;
            vec2 slab = abs(fract(q.xz / vec2(1.2, 1.2)) - .5) * 1.2;
            float seam = smoothstep(.006 + px * down, .0, .6 - max(slab.x, slab.y)) / (1. + down * .25);

            hall = vec3(.30, .26, .23) * (.55 + grain * .7) * glow(q, vec3(0, 1, 0)) * .8;
            hall += vec3(.2, .16, .13) * WARM * wash(q, vec3(0, 1, 0), floor(q.z / 2.6) * 2.6 + 1.) * .5;

            vec2 by = abs(q.xz - STAND.xz) - HALF.xz;
            hall *= .35 + .65 * smoothstep(-.02, .28, length(max(by, 0.)) + min(max(by.x, by.y), 0.));

            /* Polished, not a mirror: what it shows softens with height. */
            vec3 m = vec3(d.x, -d.y, d.z);
            float shine = .05 + .62 * pow(1. - abs(d.y), 4.);
            float up = -q.z / m.z;
            vec3 h = q + m * up;
            float soft = clamp(h.y, 0., 4.) * .09;
            vec3 back = room(q, m, soft + .1, px);
            if (q.z > 0.) {
                float seen_ = smoothstep(soft + .02, -soft - .02, outside(h.xy));
                vec3 seen = vec3(0);
                for (int i = -2; i <= 2; i++) {
                    vec3 k = h + vec3(0, float(i) * soft * .8 + (grain - .5) * .03, 0);
                    k.y = clamp(k.y, FOOT, FOOT + TALL);
                    seen += pow(banner(k, 1.5 + log2(1. + soft * 180.)), vec3(2.2)) * power;
                }
                back = mix(back, seen * .2, seen_);
            }
            vec3 sc;
            if (stand(q, m, sc) > 0.) back = sc;
            hall += back * shine * (1. - seam * .5) * (.86 + grain * .28);
            hall *= 1. - seam * .3;
            hall *= smoothstep(-.35, .12, q.z + (abs(q.x) > 1. ? .3 : 0.)) * .5 + .5;
        } else {
            hall = room(eye, d, 0., px);
        }
        /* The bloom round a bright thing in a dark room. */
        float o = max(out_, 0.);
        hall += power * vec3(1., .95, .9) * (.05 * exp(-o * 5.) + .012 * exp(-o * 1.3));
        hall = pow(hall * 1.35, vec3(1. / 2.2));
    }

    vec3 lit = vec3(0);
    if (out_ < edge) {
        lit = banner(p, 0.);
        vec2 uv = (onArt(p) - DETAIL) / (1. - DETAIL);
        if (sharp > 0. && uv.x > 0. && uv.y > 0.) {
            float here = smoothstep(0., .03, min(uv.x, uv.y));
            lit = mix(lit, texture(detail, uv).rgb, here * sharp);
        }
        /* A thin aluminium edge holds the cloth. */
        lit = pow(pow(lit, vec3(2.2)) * mix(.012, 1., power), vec3(1. / 2.2));
        lit = mix(lit, vec3(.62) * mix(.35, 1., power), smoothstep(-.012 - edge, -.012 + edge, out_) * .75);
    }
    c = mix(lit, hall, smoothstep(-edge, edge, out_));

    /* Four looks per pixel at the stand, whose edges have nothing to soften them. */
    vec3 blocks = vec3(0);
    float hits = 0.;
    for (int i = 0; i < 4; i++) {
        vec2 j = (vec2(i & 1, i >> 1) - .5) * .5 * px + vec2(.1, -.05) * px * float(i - 1);
        vec3 block;
        float front = stand(eye, cam * vec3(s + j, -1), block);
        if (front > 0.) { blocks += pow(block * 1.35, vec3(1. / 2.2)); hits += 1.; }
    }
    if (hits > 0.) c = mix(c, blocks / hits, hits * .25);

    /* Up close the banner runs under the words, so it dims there. */
    float under = wide > .5 ? smoothstep(.34, .52, at.x) : smoothstep(words + .01, words - .11, at.y);
    c *= mix(1., mix(.05, 1., under), max(near, wide > .5 ? 0. : .55));

    c = mix(c, orange, in_);
    c += (hash(gl_FragCoord.xy * .37) - .5) / 160.;
    ink = vec4(c, 1);
}`;

/* Where along the walk a fraction of the scroll is: it lingers at each stop. */
const LAST = STOPS.length - 1;
const walked = (p) => {
    const x = clamp(p) * LAST;
    const i = Math.min(Math.floor(x), LAST - 1);
    return i + smooth(clamp((x - i - 0.2) / 0.62));
};

/* A tube catching: one false start, then up to full. */
const catching = (t) => {
    if (t < 0.35) return 0;
    if (t < 0.42) return 0.5;
    if (t < 0.62) return 0.04;
    return smooth(clamp((t - 0.62) / 0.9));
};

/* ---- three numbers at a time ---- */
const mixed = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
const minus = (a, b) => a.map((v, i) => v - b[i]);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };

const PAGE = 0.21;
const PAGE_TALL = 0.297;
const ANGLE = 0.14;
/* How the brochure lies on its pile: a little askew, top away from you. */
const LYING = {
    X: [Math.cos(ANGLE), 0, Math.sin(ANGLE)],
    Y: [Math.sin(ANGLE), 0, -Math.cos(ANGLE)],
    at: [STAND.x, STAND.y + 0.0195, STAND.z],
};

export async function mountWalk(section, { onAt, onFar, onTurn, onOrange, onLost }) {
    const canvas = section.querySelector('canvas');
    const stage = canvas.parentNode;
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'high-performance' });
    if (!gl || gl.isContextLost()) return null;

    const image = await picture('banner-2133.webp');
    const prog = program(gl, VERTEX, FRAGMENT);
    if (!prog) return null;
    const { p, uniform: u } = prog;

    gl.useProgram(p);
    const screen = gl.createVertexArray();
    gl.bindVertexArray(screen);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    texture(gl, 0, image);
    gl.uniform1i(u('art'), 0);
    gl.uniform1i(u('detail'), 1);
    gl.uniform1i(u('cover'), 2);

    const side = stage.querySelector('.flow-walk__side');
    const wideQuery = window.matchMedia('(min-width: 48rem)');
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    let at = 0;
    let goal = 0;
    let stride = 0;
    let stop = -1;
    const look = { x: 0, y: 0, tx: 0, ty: 0 };
    let on = 0;
    let sharp = 0;
    let closeUp = null;
    let paper = null;
    let asked = false;
    let orange = false;
    let quality = 1;
    let words = 0.66;
    let showing = 1;
    let hand = { x: 0.5, wide: 1 };
    let slow = 0;
    let frame = 0;
    let last = 0;
    let seen = false;
    let gone = false;

    const measure = () => {
        const w = stage.clientWidth;
        const h = stage.clientHeight;
        words = side.offsetTop / h;
        const dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(3.6e6 / (w * h))) * (orange && at > LAST - 0.02 ? 1 : quality);
        const W = Math.max(1, Math.round(w * dpr));
        const H = Math.max(1, Math.round(h * dpr));
        if (canvas.width !== W || canvas.height !== H) {
            canvas.width = W;
            canvas.height = H;
            gl.viewport(0, 0, W, H);
        }
    };

    const read = () => {
        const box = section.getBoundingClientRect();
        goal = walked(-box.top / Math.max(1, box.height - stage.clientHeight));
        /* How much of the stage has come up over the foot of the screen. */
        showing = clamp((window.innerHeight - box.top) / stage.clientHeight, 0.3, 1);
    };

    const fetchCloseUp = () => {
        if (closeUp) return;
        closeUp = picture('banner-close.webp').then((im) => {
            if (gone) return;
            texture(gl, 1, im);
            sharp = 0.001;
            wake();
        }).catch(() => {});
    };

    const fetchPaper = () => {
        if (asked) return;
        asked = true;
        const width = stage.clientHeight * Math.min(2, window.devicePixelRatio || 1) > 1700 ? 1810 : 1280;
        makeBrochure(gl, { unit: 2, width, onAt: onTurn }).then((made) => {
            if (gone) return;
            paper = made;
            wake();
        }).catch(() => {});
    };

    const inHand = () => paper && at > LAST - 0.12;

    const draw = () => {
        const i = Math.min(Math.floor(at), LAST - 1);
        const f = at - i;
        const wide = wideQuery.matches;
        const a = STOPS[i];
        const b = STOPS[i + 1];
        const aspect = canvas.width / canvas.height;
        const fov = wide ? 0.8 * Math.max(1, 1.35 / aspect) : Math.max(1, 0.5 / aspect);
        /* On a phone the scene keeps to the room above the words. Until the stage
           fills the screen it is centred in the part that shows, so the banner is
           whole on the first screen and settles as the page moves. */
        const rest = wide ? 0.5 : words * 0.61;
        const centre = [wide ? 0.66 : 0.5, Math.min(rest, showing * 0.5)];
        side.style.setProperty('--rise', wide ? `${((centre[1] - rest) * stage.clientHeight).toFixed(1)}px` : '0px');

        /* Even steps in how large the banner looks, not in metres. */
        const picking = i === LAST - 1;
        const k = picking ? smooth(clamp(f / 0.66)) : f;
        const eye = mixed(a.eye, b.eye, k);
        if (!picking) eye[2] = a.eye[2] * (b.eye[2] / a.eye[2]) ** f;
        else eye[2] += Math.sin(Math.PI * k) * 0.35;
        const aim = mixed((!wide && a.aimNarrow) || a.aim, (!wide && b.aimNarrow) || b.aim, k);
        const far = Math.hypot(...minus(eye, aim));

        eye[1] += Math.sin(eye[2] * 4.4) * 0.012 * clamp(stride * 6);
        const sway = Math.min(far, 6) * (picking ? 1 - k * 0.6 : 1);
        eye[0] += look.x * sway * 0.09;
        eye[1] -= look.y * sway * 0.03;

        const back = unit(minus(eye, aim));
        const right = unit(cross([0, 1, 0], back));
        const up = cross(back, right);
        const cam = new Float32Array([...right, ...up, ...back]);

        /* The last leg: it leaves the pile, turns to face you, and the hall
           goes orange behind it. */
        const lift = picking ? smooth(clamp((f - 0.56) / 0.44)) : 0;
        const tallest = Math.hypot(Math.max(centre[0], 1 - centre[0]) * aspect, Math.max(centre[1], 1 - centre[1]));
        const flood = picking ? smooth(clamp((f - 0.64) / 0.36)) * (tallest + 0.12) : 0;

        const { open } = paper ? paper.spread() : { open: 0 };
        const roomWide = (wide ? (aspect < 1 ? 0.46 : 0.53) : 0.92) * aspect * fov;
        const roomTall = (wide ? 0.68 : words * 0.68) * fov;
        const away = Math.max(PAGE_TALL / roomTall, (mix(1.1, 2.12, open) * PAGE) / roomWide);
        const spot = mixed(LYING.at, eye.map((v, n) => v - back[n] * away), lift);
        spot[1] += Math.sin(Math.PI * lift) * 0.05;

        /* Where that is on the screen, for the orange to start behind it. */
        const seenAt = minus(spot, eye);
        const deep = -dot(seenAt, back) * fov;
        const from = [centre[0] + dot(seenAt, right) / deep / aspect, centre[1] - dot(seenAt, up) / deep];

        gl.useProgram(p);
        gl.bindVertexArray(screen);
        gl.uniform2f(u('size'), canvas.width, canvas.height);
        gl.uniform2f(u('centre'), centre[0], centre[1]);
        gl.uniform2f(u('from'), from[0], from[1]);
        gl.uniform3fv(u('eye'), eye);
        gl.uniformMatrix3fv(u('cam'), false, cam);
        gl.uniform1f(u('fov'), fov);
        gl.uniform1f(u('near'), smooth(clamp((at - 0.9) / 0.8)));
        gl.uniform1f(u('wide'), wide ? 1 : 0);
        gl.uniform1f(u('words'), words);
        gl.uniform1f(u('sharp'), sharp);
        gl.uniform1f(u('power'), at > 0.3 ? 1 : catching(on));
        gl.uniform1f(u('flood'), flood > 0 ? flood : -1);
        gl.uniform1f(u('piled'), paper ? 1 : 0);
        gl.drawArrays(gl.TRIANGLES, 0, 3);

        if (paper && at > LAST - 1) {
            const lean = 0.3;
            const heldX = unit(mixed(right, back, look.x * -0.05));
            const heldY = unit(mixed(up, back, -(lean + look.y * 0.05)));
            const X = unit(mixed(LYING.X, heldX, lift));
            const Z = unit(cross(X, mixed(LYING.Y, heldY, lift)));

            paper.draw({
                at: spot, X, Y: cross(Z, X), Z, eye, cam,
                size: PAGE,
                lens: [fov * aspect, fov, centre[0] * 2 - 1, 1 - centre[1] * 2],
                lit: lift,
                dark: Math.max(1 - lift * 6, smooth(clamp((lift - 0.8) / 0.2)), 0),
            });
            hand = { x: centre[0], wide: (PAGE / (away * fov)) * stage.clientHeight };
        }

        onFar(picking ? mix(a.far, b.far, k) : eye[2], at / LAST);
        const now = Math.round(at);
        if (now !== stop) {
            stop = now;
            onAt(now);
        }
        const flooded = flood > (wide ? centre[0] * aspect * 0.86 : (1 - centre[1]) * 0.8);
        if (flooded !== orange) {
            orange = flooded;
            onOrange(orange);
        }
        canvas.style.cursor = inHand() ? (paper.isHeld() ? 'grabbing' : 'grab') : '';
    };

    const tick = (time) => {
        frame = 0;
        if (gone || !seen) return;
        const dt = Math.min(0.05, last ? (time - last) / 1000 : 0.016);

        /* A machine that cannot keep up draws fewer pixels. */
        if (last && time - last > 30) slow += 1;
        else slow = Math.max(0, slow - 0.5);
        if (slow > 14 && quality > 0.45) {
            quality *= 0.75;
            slow = 0;
        }
        last = time;
        measure();

        const ease = 1 - Math.exp(-dt * 9);
        const before = at;
        at += (goal - at) * ease;
        stride = Math.abs(at - before) / dt;
        look.x += (look.tx - look.x) * ease * 0.5;
        look.y += (look.ty - look.y) * ease * 0.5;
        on += dt;
        if (sharp > 0 && sharp < 1) sharp = Math.min(1, sharp + dt * 3);
        if (at > 0.6) fetchCloseUp();
        if (at > 1.2) fetchPaper();
        /* Walk away from it and it closes. */
        if (paper && paper.at() > 0 && at < LAST - 0.3) paper.go(0);
        const turning = paper ? paper.step(dt) : false;
        draw();

        const still = !turning
            && Math.abs(goal - at) < 0.0004
            && Math.abs(look.tx - look.x) + Math.abs(look.ty - look.y) < 0.002
            && (sharp === 0 || sharp === 1)
            && (on > 1.7 || at > 0.3);
        if (still) last = 0;
        else frame = requestAnimationFrame(tick);
    };

    function wake() {
        if (!frame && seen && !gone) frame = requestAnimationFrame(tick);
    }

    const onScroll = () => { read(); wake(); };
    const onResize = () => { measure(); read(); wake(); };

    /* ---- by hand ---- */
    let finger = null;
    const isRight = (e) => {
        const box = stage.getBoundingClientRect();
        return (e.clientX - box.left) / box.width > hand.x;
    };
    const onMove = (e) => {
        if (finger !== null) {
            if (e.pointerId === finger) { paper.drag(e); wake(); }
            return;
        }
        if (!fine || e.pointerType !== 'mouse') return;
        const box = stage.getBoundingClientRect();
        look.tx = clamp((e.clientX - box.left) / box.width) * 2 - 1;
        look.ty = clamp((e.clientY - box.top) / box.height) * 2 - 1;
        if (paper) paper.hover(inHand() && e.target === canvas ? isRight(e) : null);
        wake();
    };
    const onLeave = () => {
        look.tx = 0;
        look.ty = 0;
        if (paper) paper.hover(null);
        wake();
    };
    const onDown = (e) => {
        if (e.button || finger !== null || !inHand()) return;
        const box = stage.getBoundingClientRect();
        finger = e.pointerId;
        /* A whole turn is a comfortable pull, whatever the screen. */
        paper.grab(e, isRight(e), Math.min(hand.wide * 1.7, box.width * 0.6), ((e.clientY - box.top) / box.height - 0.5) * -1.1);
        canvas.setPointerCapture(e.pointerId);
        wake();
    };
    const onUp = (e) => {
        if (e.pointerId !== finger) return;
        finger = null;
        paper.release(e);
        wake();
    };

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

    return { go: (n) => { if (paper) { paper.go(n); wake(); } }, destroy };
}
