/* The FLOWID banner at its real size, in a hall after hours. Scrolling walks
   up to it.

   Everything is in metres. The banner stands at z = 0, two metres wide, and is
   the only thing in the room with a light in it: the floor, the pillars and the
   wall are worked out per pixel from there by one fragment shader.

   mountWalk(section, options) resolves to { goTo, destroy }, or to null where
   there is no WebGL2, and the page keeps its still picture. */

import { STOPS } from '../data/flowid.js';
import { clamp, mix, picture, program, smooth, texture } from './gl.js';

const EYE = 1.5;
const TALL = 2.4;
const FOOT = 0.02;

/* The close-up is a second, sharper picture of this part of the banner. */
const DETAIL = [0.6, 0.65006];

const VERTEX = 'in vec2 a;void main(){gl_Position=vec4(a,0,1);}';

const FRAGMENT = `
uniform vec2 size, centre, turn;
uniform vec3 eye;
uniform float fov, near, wide, sharp, words;
uniform sampler2D art, detail;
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
    return max(dot(n, l), 0.) * max(-l.z, 0.) * 1.5 / (d + .5);
}

/* A row of small lights in the ceiling, washing down whatever is under them. */
float wash(vec3 p, vec3 n, float z) {
    vec3 l = vec3((floor(p.x / 2.6) + .5) * 2.6, 3.75, z) - p;
    float d = dot(l, l);
    l /= sqrt(d);
    return max(dot(n, l), 0.) * pow(max(l.y, 0.), 14.) / (d * .35 + .25);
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
    for (int i = 0; i < 6; i++) {
        vec2 at = vec2(i < 3 ? -3.5 : 3.5, float(i % 3) * 4.3 - 2.3) - o.xz;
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
    vec3 d = normalize(vec3(s, -1));
    d.yz = mat2(cos(turn.y), -sin(turn.y), sin(turn.y), cos(turn.y)) * d.yz;
    d.xz = mat2(cos(turn.x), sin(turn.x), -sin(turn.x), cos(turn.x)) * d.xz;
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

            /* Polished, not a mirror: what it shows softens with height. */
            vec3 m = vec3(d.x, -d.y, d.z);
            float shine = .05 + .62 * pow(1. - abs(d.y), 4.);
            float up = -q.z / m.z;
            vec3 h = q + m * up;
            float soft = clamp(h.y, 0., 4.) * .09;
            vec3 back = room(q, m, soft + .1, px);
            if (q.z > 0.) {
                float in_ = smoothstep(soft + .02, -soft - .02, outside(h.xy));
                vec3 seen = vec3(0);
                for (int i = -2; i <= 2; i++) {
                    vec3 k = h + vec3(0, float(i) * soft * .8 + (grain - .5) * .03, 0);
                    k.y = clamp(k.y, FOOT, FOOT + TALL);
                    seen += pow(banner(k, 1.5 + log2(1. + soft * 180.)), vec3(2.2));
                }
                back = mix(back, seen * .2, in_);
            }
            hall += back * shine * (1. - seam * .5) * (.86 + grain * .28);
            hall *= 1. - seam * .3;
            hall *= smoothstep(-.35, .12, q.z + (abs(q.x) > 1. ? .3 : 0.)) * .5 + .5;
        } else {
            hall = room(eye, d, 0., px);
        }
        /* The bloom round a bright thing in a dark room. */
        float o = max(out_, 0.);
        hall += vec3(1., .95, .9) * (.05 * exp(-o * 5.) + .012 * exp(-o * 1.3));
        hall = pow(hall * 1.35, vec3(1. / 2.2));
    }

    vec3 lit = vec3(0);
    if (out_ < edge) {
        lit = banner(p, 0.);
        vec2 uv = (onArt(p) - DETAIL) / (1. - DETAIL);
        if (sharp > 0. && uv.x > 0. && uv.y > 0.) {
            float in_ = smoothstep(0., .03, min(uv.x, uv.y));
            lit = mix(lit, texture(detail, uv).rgb, in_ * sharp);
        }
        /* A thin aluminium edge holds the cloth. */
        lit = mix(lit, vec3(.62), smoothstep(-.012 - edge, -.012 + edge, out_) * .75);
    }
    c = mix(lit, hall, smoothstep(-edge, edge, out_));

    /* Up close the banner runs under the words, so it dims there. */
    float under = wide > .5 ? smoothstep(.34, .52, at.x) : smoothstep(words + .01, words - .11, at.y);
    c *= mix(1., mix(.05, 1., under), max(near, wide > .5 ? 0. : .55));

    c += (hash(gl_FragCoord.xy * .37) - .5) / 160.;
    ink = vec4(c, 1);
}`;

/* Where along the walk a fraction of the scroll is: it lingers at each stop. */
const walked = (p) => {
    const x = clamp(p) * (STOPS.length - 1);
    const i = Math.min(Math.floor(x), STOPS.length - 2);
    return i + smooth(clamp((x - i - 0.2) / 0.6));
};

export async function mountWalk(section, { onAt, onFar, onLost }) {
    const canvas = section.querySelector('canvas');
    const stage = canvas.parentNode;
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
    if (!gl || gl.isContextLost()) return null;

    const image = await picture('banner-2133.webp');
    const prog = program(gl, VERTEX, FRAGMENT);
    if (!prog) return null;
    const { p, uniform: u } = prog;

    gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    texture(gl, 0, image);
    gl.uniform1i(u('art'), 0);
    gl.uniform1i(u('detail'), 1);

    const side = stage.querySelector('.flow-walk__side');
    const wideQuery = window.matchMedia('(min-width: 48rem)');
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    let at = 0;
    let goal = 0;
    let stride = 0;
    let stop = -1;
    const look = { x: 0, y: 0, tx: 0, ty: 0 };
    let sharp = 0;
    let closeUp = null;
    let quality = 1;
    let words = 0.66;
    let slow = 0;
    let frame = 0;
    let last = 0;
    let seen = false;
    let gone = false;

    const measure = () => {
        const w = stage.clientWidth;
        const h = stage.clientHeight;
        words = side.offsetTop / h;
        const dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(3.6e6 / (w * h))) * quality;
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

    const draw = () => {
        const i = Math.min(Math.floor(at), STOPS.length - 2);
        const f = at - i;
        const wide = wideQuery.matches;
        const a = STOPS[i];
        const b = STOPS[i + 1];
        const aspect = canvas.width / canvas.height;

        const far = a.far * (b.far / a.far) ** f;
        const [ax, ay] = wide ? a.look : a.lookNarrow || a.look;
        const [bx, by] = wide ? b.look : b.lookNarrow || b.look;
        const x = (mix(ax, bx, f) - 0.5) * 2;
        const y = FOOT + (1 - mix(ay, by, f)) * TALL;

        const down = clamp(at / 2);
        const camY = mix(EYE, y, down * 0.92) + Math.sin(far * 4.4) * 0.012 * clamp(stride * 6);
        const camX = x + look.x * far * 0.09;

        gl.uniform2f(u('size'), canvas.width, canvas.height);
        gl.uniform2f(u('centre'), wide ? 0.66 : 0.5, wide ? 0.5 : words * 0.61);
        gl.uniform1f(u('words'), words);
        gl.uniform3f(u('eye'), camX, camY - look.y * far * 0.03, far);
        gl.uniform2f(u('turn'), -Math.atan2(look.x * far * 0.09, far), Math.atan2((camY - y) * down, far));
        gl.uniform1f(u('fov'), wide ? 0.8 * Math.max(1, 1.35 / aspect) : Math.max(1, 0.5 / aspect));
        gl.uniform1f(u('near'), smooth(clamp((at - 0.9) / 0.8)));
        gl.uniform1f(u('wide'), wide ? 1 : 0);
        gl.uniform1f(u('sharp'), sharp);
        gl.drawArrays(gl.TRIANGLES, 0, 3);

        onFar(far, at / (STOPS.length - 1));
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

        /* A machine that cannot keep up draws fewer pixels. */
        if (last && time - last > 30) slow += 1;
        else slow = Math.max(0, slow - 0.5);
        if (slow > 14 && quality > 0.45) {
            quality *= 0.75;
            slow = 0;
            measure();
        }
        last = time;

        const ease = 1 - Math.exp(-dt * 9);
        const before = at;
        at += (goal - at) * ease;
        stride = Math.abs(at - before) / dt;
        look.x += (look.tx - look.x) * ease * 0.5;
        look.y += (look.ty - look.y) * ease * 0.5;
        if (sharp > 0 && sharp < 1) sharp = Math.min(1, sharp + dt * 3);
        if (at > 0.8) fetchCloseUp();
        draw();

        const still = Math.abs(goal - at) < 0.0004
            && Math.abs(look.tx - look.x) + Math.abs(look.ty - look.y) < 0.002
            && (sharp === 0 || sharp === 1);
        if (still) last = 0;
        else frame = requestAnimationFrame(tick);
    };

    function wake() {
        if (!frame && seen && !gone) frame = requestAnimationFrame(tick);
    }

    const onScroll = () => { read(); wake(); };
    const onResize = () => { measure(); read(); wake(); };
    const onMove = (e) => {
        const box = stage.getBoundingClientRect();
        look.tx = clamp((e.clientX - box.left) / box.width) * 2 - 1;
        look.ty = clamp((e.clientY - box.top) / box.height) * 2 - 1;
        wake();
    };
    const onLeave = () => { look.tx = 0; look.ty = 0; wake(); };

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
    canvas.addEventListener('webglcontextlost', onGone);
    if (fine) {
        stage.addEventListener('pointermove', onMove);
        stage.addEventListener('pointerleave', onLeave);
    }

    return { destroy };
}
