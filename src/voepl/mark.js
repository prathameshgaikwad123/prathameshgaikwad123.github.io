/* The feed, standing in space as the VOEPL mark, and its flight into the window.

   Every post is one card, drawn in a single call. A card has two places: one in
   the V, one in the grid of the page. The page says how far along it is; the
   rest is worked out on the graphics card. One unit is one CSS pixel, and the
   plane z = 0 is the page, so a card that has landed lies exactly on its tile. */

const COLS = 16;
const ROWS = 8;
const EYE = 1500;

const VERT = `#version 300 es
precision highp float;
layout(location=0) in vec2 corner;
layout(location=1) in vec4 mark;   /* place in the V, and which ribbon */
layout(location=2) in vec2 grid;   /* place on the page */
layout(location=3) in vec4 rnd;
layout(location=4) in float index;
uniform vec2 room, middle, markCard, gridCard, sway, pointer;
uniform float size, go, come, time, near;
out vec2 at, uv;
out vec3 tone;
out float tint, light, face;

mat3 ry(float a){float c=cos(a),s=sin(a);return mat3(c,0.,-s,0.,1.,0.,s,0.,c);}
mat3 rx(float a){float c=cos(a),s=sin(a);return mat3(1.,0.,0.,0.,c,s,0.,-s,c);}
mat3 rz(float a){float c=cos(a),s=sin(a);return mat3(c,s,0.,-s,c,0.,0.,0.,1.);}
float ease(float x){x=clamp(x,0.,1.);return x*x*x*(x*(x*6.-15.)+10.);}

void main(){
  at = corner * vec2(1., 1.25);
  uv = (vec2(mod(index, ${COLS}.), floor(index / ${COLS}.)) + corner * vec2(1., -1.) + .5) / vec2(${COLS}., ${ROWS}.);

  /* In the V: two ribbons folded away from the diamond. */
  float side = mark.w;
  mat3 turn = rx(sway.y) * ry(sway.x);
  vec3 p = mark.xyz * size;
  p.z += sin(time * .7 + rnd.x * 6.283) * .022 * size;
  mat3 lay = turn * ry(-side * .38);
  vec3 v = turn * p;
  v.xy += middle;

  /* The post under the pointer steps forward and shows its own colours. */
  float close = near * exp(-dot(v.xy - pointer, v.xy - pointer) / (2. * 95. * 95.));
  v += turn[2] * close * 130.;
  /* And a slow light crosses the mark on its own. */
  float band = exp(-pow((mark.x + mark.y * .5 + 1.6 - mod(time * .42, 4.6)) * 3.4, 2.));

  /* Arriving. */
  float c = ease(come * 1.7 - rnd.y * .7);
  vec3 far = vec3((rnd.xy - .5) * room * 2.6, mix(-1500., 700., rnd.z));
  v = mix(far, v, c);
  float spin = (1. - c) * 3.4;

  /* Leaving, by way of the air in front of the page. */
  float g = ease(go * 1.55 - rnd.x * .55);
  vec3 land = vec3(grid, 0.);
  vec3 air = vec3(v.xy * 1.5 + (rnd.zw - .5) * room * .8, mix(260., 820., rnd.y));
  vec3 pos = mix(mix(v, air, g), mix(air, land, g), g);
  spin += sin(g * 3.14159) * 2.6;

  mat3 tumble = ry(spin * (rnd.z - .5) * 2.) * rx(spin * (rnd.w - .5) * 2.) * rz(spin * (rnd.x - .5) * .7);
  mat3 flat3 = mat3(1.);
  mat3 rest = mat3(mix(lay[0], flat3[0], g), mix(lay[1], flat3[1], g), mix(lay[2], flat3[2], g));
  mat3 r = tumble * rest;
  vec2 card = mix(markCard * size, gridCard, g);
  pos += r * vec3(corner * card, 0.);

  vec3 n = normalize(r[2]);
  face = n.z;
  light = mix(1., .74 + .3 * clamp(dot(n, normalize(vec3(-.35, .5, .8))), 0., 1.), 1. - g);
  light += band * .16 * (1. - g);
  tint = .93 * (1. - ease(g * 2.2)) * c * (1. - clamp(max(close * 1.5, band * .8), 0., 1.));

  /* The mark's own blues. */
  float down = clamp((.75 - mark.y) / 1.1, 0., 1.);
  tone = side == 0. ? vec3(.165, .243, .404) : mix(vec3(.176, .353, .58), vec3(.118, .565, .8), down);

  float d = ${EYE}. - pos.z;
  gl_Position = vec4(pos.xy * ${EYE}. / (room * .5), (6050. * d - 600000.) / 5950., d);
}`;

const FRAG = `#version 300 es
precision mediump float;
in vec2 at, uv;
in vec3 tone;
in float tint, light, face;
uniform sampler2D sheet;
uniform float corners;
out vec4 colour;
void main(){
  /* The corners round off in the air and square up on the page. */
  vec2 q = abs(at) - vec2(.5, .625) + corners;
  float edge = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - corners;
  float soft = max(fwidth(edge), .0001);
  float a = corners > .001 ? 1. - smoothstep(-soft, soft * .5, edge) : 1.;
  if (a < .02) discard;
  vec3 post = texture(sheet, uv).rgb;
  float l = dot(post, vec3(.3, .59, .11));
  vec3 c = mix(post, tone * (.42 + .72 * l), tint);
  if (!gl_FrontFacing) c = vec3(.157, .239, .396);
  colour = vec4(c * light * a, a);
}`;

/* Cards laid in rows inside the outline of the mark, in units of half its
   width, until there are exactly enough of them. */
function layMark(n) {
    const edge = (y) => 1 - (0.745 - y) * 0.671;            /* outer edge, right */
    const inner = (y) => {
        const straight = (y - 0.271) * 0.671;
        if (y < 0.271) return 0;
        return Math.max(straight, y > 0.56 ? 0.2 + ((y - 0.56) / 0.185) ** 2 * 0.28 : 0);
    };
    const lay = (w, tall) => {
        const h = w * 1.25 * tall;
        const rows = Math.max(1, Math.round(1.49 / h));
        const step = 1.49 / rows;
        const out = [];
        for (let r = 0; r < rows; r += 1) {
            const y = 0.745 - (r + 0.5) * step;
            const [a, b] = [inner(y), edge(y)];
            if (a === 0) {
                const k = Math.max(1, Math.round((2 * b) / w));
                for (let i = 0; i < k; i += 1) {
                    const x = ((i + 0.5) / k - 0.5) * 2 * b;
                    /* The diamond, or the ribbon beside it. */
                    const diamond = Math.abs(x) < (0.271 - y) * 0.671 && Math.abs(x) < b;
                    out.push([x, y, diamond ? 0 : Math.sign(x)]);
                }
            } else {
                const k = Math.max(1, Math.round((b - a) / w));
                for (let i = 0; i < k; i += 1) {
                    const x = a + ((i + 0.5) / k) * (b - a);
                    out.push([x, y, 1], [-x, y, -1]);
                }
            }
        }
        return { out, step };
    };
    /* A little more or less air between the rows finds a fit for almost any
       number; failing that, the last cards are left off the foot. */
    let best = null;
    for (let k = 0; k < 40; k += 1) {
        const tall = 1 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.008;
        for (let w = 0.05; w < 0.3; w += 0.0002) {
            const made = lay(w, tall);
            if (made.out.length === n) return { ...made, wide: w };
            if (made.out.length > n && (!best || made.out.length < best.out.length)) best = { ...made, wide: w };
        }
    }
    best.out.length = n;
    return best;
}

const picture = (src) => new Promise((ok, no) => {
    const img = new Image();
    img.onload = () => (img.decode ? img.decode().then(() => ok(img), () => ok(img)) : ok(img));
    img.onerror = no;
    img.src = src;
});

export async function mountMark(canvas, { count, sheet, onLost }) {
    const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
    if (!gl) return null;
    const img = await picture(sheet(Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), window.innerWidth < 768 ? 2560 : 4096)));

    const program = gl.createProgram();
    [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]].forEach(([type, text]) => {
        const s = gl.createShader(type);
        gl.shaderSource(s, text);
        gl.compileShader(s);
        gl.attachShader(program, s);
    });
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { onLost(); return null; }
    gl.useProgram(program);
    const u = (name) => gl.getUniformLocation(program, name);
    const U = Object.fromEntries(['room', 'middle', 'markCard', 'gridCard', 'sway', 'pointer', 'size', 'go', 'come', 'time', 'near', 'corners'].map((k) => [k, u(k)]));

    const attribute = (at, data, n, each) => {
        const b = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, b);
        gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
        gl.enableVertexAttribArray(at);
        gl.vertexAttribPointer(at, n, gl.FLOAT, false, 0, 0);
        if (each) gl.vertexAttribDivisor(at, 1);
        return b;
    };

    /* The same scatter on every visit. */
    let seed = 7;
    const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const { out, step, wide } = layMark(count);
    const places = new Float32Array(count * 4);
    const rnd = new Float32Array(count * 4).map(rand);
    /* Newest first from the top of the mark, but shuffled a little along it. */
    out.map((p) => [p, -p[1] + rand() * 0.5]).sort((a, b) => a[1] - b[1]).forEach(([[x, y, side]], i) => {
        /* The ribbons lean back from the fold, the diamond stands in front. */
        places.set([x, y, side ? -(Math.abs(x) - 0.2) * 0.4 : 0.05, side], i * 4);
    });
    attribute(0, new Float32Array([-0.5, -0.5, 0.5, -0.5, -0.5, 0.5, 0.5, 0.5]), 2);
    attribute(1, places, 4, true);
    const gridAt = attribute(2, new Float32Array(count * 2), 2, true);
    attribute(3, rnd, 4, true);
    attribute(4, new Float32Array(count).map((_, i) => i), 1, true);

    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
    if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const fit = Math.min(wide, step * 0.8) * 0.94;
    gl.uniform2f(U.markCard, fit, fit * 1.25);

    const lost = (e) => { e.preventDefault(); onLost(); };
    canvas.addEventListener('webglcontextlost', lost);
    let w = 1;
    let h = 1;

    return {
        /* `tiles` are the middles of the page's own tiles, from the middle of the stage. */
        place(width, height, tiles, card) {
            w = width;
            h = height;
            const ratio = Math.min(window.devicePixelRatio || 1, 2);
            canvas.width = Math.round(w * ratio);
            canvas.height = Math.round(h * ratio);
            gl.viewport(0, 0, canvas.width, canvas.height);
            gl.uniform2f(U.room, w, h);
            gl.uniform2f(U.gridCard, card[0], card[1]);
            gl.bindBuffer(gl.ARRAY_BUFFER, gridAt);
            gl.bufferSubData(gl.ARRAY_BUFFER, 0, tiles);
        },
        draw(s) {
            gl.uniform2f(U.middle, s.x, s.y);
            gl.uniform2f(U.sway, s.sway[0], s.sway[1]);
            gl.uniform2f(U.pointer, s.pointer[0], s.pointer[1]);
            gl.uniform1f(U.near, s.near);
            gl.uniform1f(U.size, s.size);
            gl.uniform1f(U.go, s.go);
            gl.uniform1f(U.come, s.come);
            gl.uniform1f(U.time, s.time);
            gl.uniform1f(U.corners, 0.07 * (1 - Math.max(0, (s.go - 0.6) / 0.4)));
            gl.clearColor(0, 0, 0, 0);
            gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
            gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
        },
        destroy() {
            canvas.removeEventListener('webglcontextlost', lost);
            const end = gl.getExtension('WEBGL_lose_context');
            if (end) end.loseContext();
        },
    };
}
