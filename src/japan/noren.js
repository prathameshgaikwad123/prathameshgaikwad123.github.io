/* A noren: the split curtain a shop in Japan hangs over its door when it is open.

   The cloth is points joined by threads (Verlet), hung from a rod, in four strips
   that are one piece at the top. The wind moves it, and a hand pushes through it.
   `open` gathers it along the rod to outside the door, half to each side, and the
   cloth finds its own folds. Lengths are in parts of the cloth's width. The door may
   grow wider than the cloth once it is open: each half keeps to its own side of it
   (`place` says where the door is on the canvas, in CSS px). */

const STRIPS = 4, COLS = 7, ROWS = 17, TALL = 1.02, JOINED = 3;      /* rows from the rod that are not split */
const W = STRIPS * COLS, N = W * ROWS, DX = 1 / (STRIPS * (COLS - 1)), DY = TALL / (ROWS - 1), GAP = 0.004;
const STEP = 1 / 90;

const VERT = `attribute vec3 p;attribute vec3 n;attribute vec2 u;uniform vec4 fit;uniform vec2 off,view;varying vec3 vn;varying vec2 vu;
void main(){vn=n;vu=u;float x=u.x<.5?p.x*fit.z:fit.y-(1.-p.x)*fit.z;vec2 q=(vec2(fit.x+x,fit.w+p.y*fit.z)+off*fit.z)/view;gl_Position=vec4(q.x*2.-1.,1.-q.y*2.,-p.z*1.5,1.);}`;
const FRAG = `precision mediump float;varying vec3 vn;varying vec2 vu;uniform sampler2D mark;uniform vec3 dye;uniform float shade,night;
float hash(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
void main(){
  if(shade>0.){gl_FragColor=vec4(0.,0.,0.,shade);return;}
  vec3 n=normalize(vn);if(n.z<0.)n=-n;
  float d=max(0.,dot(n,normalize(vec3(-.42,-.5,.76)))),s=fract(vu.x*${STRIPS}.)*${STRIPS}.;
  vec2 w=vu*vec2(330.,340.);float weave=.965+.035*sin(w.x*6.283)*sin(w.y*6.283)+.03*(hash(floor(w))-.5);
  float hem=min(fract(vu.x*${STRIPS}.),1.-fract(vu.x*${STRIPS}.))*${(1 / STRIPS).toFixed(3)};
  float edge=smoothstep(.0,.007,hem)*.12+.88,foot=1.-.13*step(.965,vu.y)+.0*s;
  float m=texture2D(mark,vec2(vu.x,vu.y)).a;
  vec3 c=mix(dye,vec3(.97,.955,.93),m*.96);
  float light=mix(.44+.74*d,.30+.62*d,night);
  vec3 through=c*(.10+.22*night)*(1.-abs(n.x)*.6);                 /* the lit room behind it */
  gl_FragColor=vec4((c*light+through)*weave*edge*foot,1.);
}`;

const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

export async function mountNoren(canvas, { mark, dye, night, place }) {
    const pic = await load(mark);
    const gl = canvas.getContext('webgl', { alpha: true, antialias: true, depth: true, premultipliedAlpha: false });
    if (!gl) return null;
    const prog = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s); }
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
    gl.useProgram(prog);
    const at = (n) => gl.getUniformLocation(prog, n);
    const uni = { view: at('view'), fit: at('fit'), off: at('off'), dye: at('dye'), shade: at('shade'), night: at('night') };
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pic);
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.uniform3fv(uni.dye, [1, 3, 5].map((i) => parseInt(dye.slice(i, i + 2), 16) / 255)); gl.uniform1f(uni.night, night ? 1 : 0);

    /* where each point is, and was */
    const p = new Float32Array(N * 3), o = new Float32Array(N * 3), rest = new Float32Array(W), uv = new Float32Array(N * 2);
    const id = (c, r) => r * W + c;
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < W; c++) {
        const s = Math.floor(c / COLS), x = s / STRIPS + (c % COLS) * DX + ((c % COLS) / (COLS - 1) - 0.5) * -GAP, i = id(c, r) * 3;
        rest[c] = x; p[i] = o[i] = x; p[i + 1] = o[i + 1] = r * DY; p[i + 2] = o[i + 2] = Math.sin(c * 1.1) * 0.004;
        uv[id(c, r) * 2] = s / STRIPS + (c % COLS) * DX - (c < W / 2 ? 0.001 : 0);      /* under a half: the shader tells the halves apart by it */
        uv[id(c, r) * 2 + 1] = r / (ROWS - 1);
    }
    /* threads: along, down, across, and every second one so that it will not crease like paper */
    const ta = [], tb = [], tl = [], tk = [], seam = [];
    const tie = (a, b, l, k) => { ta.push(a); tb.push(b); tl.push(l); tk.push(k); };
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < W; c++) {
        const k = c % COLS;
        if (k < COLS - 1) tie(id(c, r), id(c + 1, r), DX - GAP / (COLS - 1), 1);
        else if (r < JOINED && c < W - 1) { if (c === W / 2 - 1) seam.push(ta.length); tie(id(c, r), id(c + 1, r), GAP, 1); }
        if (r < ROWS - 1) { tie(id(c, r), id(c, r + 1), DY, 1); if (k < COLS - 1) { const d = Math.hypot(DX, DY); tie(id(c, r), id(c + 1, r + 1), d, 0.35); tie(id(c + 1, r), id(c, r + 1), d, 0.35); } }
        if (k < COLS - 2) tie(id(c, r), id(c + 2, r), 2 * DX, 0.05);
        if (r < ROWS - 2) tie(id(c, r), id(c, r + 2), 2 * DY, 0.12);
    }
    const A = Uint16Array.from(ta), B = Uint16Array.from(tb), L = Float32Array.from(tl), K = Float32Array.from(tk);
    const faces = [], middle = [];
    for (let r = 0; r < ROWS - 1; r++) for (let c = 0; c < W - 1; c++) if (c % COLS < COLS - 1 || r < JOINED - 1) (c === W / 2 - 1 ? middle : faces).push(id(c, r), id(c + 1, r), id(c, r + 1), id(c + 1, r), id(c + 1, r + 1), id(c, r + 1));

    const whole = faces.push(...middle), parted = whole - middle.length;      /* what joins the halves comes last, to be left out */

    const mesh = new Float32Array(N * 6), buf = gl.createBuffer(), ub = gl.createBuffer(), ib = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(faces), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, ub); gl.bufferData(gl.ARRAY_BUFFER, uv, gl.STATIC_DRAW);
    const point = (name, n, stride, off) => { const a = gl.getAttribLocation(prog, name); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, n, gl.FLOAT, false, stride, off); };
    point('u', 2, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, mesh.byteLength, gl.DYNAMIC_DRAW); point('p', 3, 24, 0); point('n', 3, 24, 12);
    gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    let hand = null, wide = 0, to = 0, time = Math.random() * 20, gust = 0, raf = 0, last = 0, left = 0, seen = false, dead = false;

    /* where the rod holds column c when the curtain is drawn back this far */
    const hold = (c, k) => {
        const half = c < W / 2, u = half ? rest[c] : 1 - rest[c], x = u * (1 - k) + (u * 0.2 - 0.168) * k;
        return [half ? x : 1 - x, k * 0.036 * (c % 2 ? 1 : -1)];
    };
    const step = () => {
        time += STEP; gust *= 0.985; wide += (to - wide) * 0.03;
        for (const t of seam) K[t] = wide > 0.02 ? 0 : 1;                      /* drawn back, it parts in the middle */
        const breeze = (0.55 + 0.45 * Math.sin(time * 0.53)) * 0.5 + gust;
        for (let i = 0; i < N; i++) {
            const j = i * 3, r = Math.floor(i / W), c = i % W;
            if (r === 0) { const [x, z] = hold(c, wide); p[j] = o[j] = x; p[j + 1] = o[j + 1] = 0; p[j + 2] = o[j + 2] = z; continue; }
            const wz = breeze * (Math.sin(time * 1.9 + p[j] * 5 - r * 0.24) + 0.5 * Math.sin(time * 3.7 + p[j] * 11 + r * 0.4)) * 1.5, wx = breeze * Math.sin(time * 0.9 + r * 0.12) * 0.35;
            const force = [wx, 9.2, wz];
            for (let d = 0; d < 3; d++) { const v = (p[j + d] - o[j + d]) * 0.982; o[j + d] = p[j + d]; p[j + d] += v + force[d] * STEP * STEP; }
        }
        if (hand) {
            hand.x += hand.vx * STEP; hand.y += hand.vy * STEP;
            const R = 0.15;
            for (let i = W; i < N; i++) {                                      /* a hand goes in and to the side it is moving */
                const j = i * 3, dx = p[j] - hand.x, dy = p[j + 1] - hand.y, d = Math.hypot(dx, dy);
                if (d > R) continue;
                const k = (1 - d / R) ** 1.4;
                p[j] += (dx / (d || 0.01)) * k * 0.0105 + hand.vx * STEP * k * 0.5; p[j + 1] += hand.vy * STEP * k * 0.12; p[j + 2] -= k * 0.011;
            }
        }
        for (let n = 0; n < 9; n++) for (let t = 0; t < A.length; t++) {
            const a = A[t] * 3, b = B[t] * 3, dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], dz = p[b + 2] - p[a + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-5;
            const f = ((d - L[t]) / d) * K[t], pa = A[t] < W ? 0 : B[t] < W ? 1 : 0.5, pb = B[t] < W ? 0 : A[t] < W ? 1 : 0.5;
            p[a] += dx * f * pa; p[a + 1] += dy * f * pa; p[a + 2] += dz * f * pa; p[b] -= dx * f * pb; p[b + 1] -= dy * f * pb; p[b + 2] -= dz * f * pb;
        }
    };
    const paint = () => {
        for (let r = 0; r < ROWS; r++) for (let c = 0; c < W; c++) {
            const i = id(c, r), j = i * 3, k = c % COLS, l = (k > 0 ? i - 1 : i) * 3, q = (k < COLS - 1 ? i + 1 : i) * 3, u = (r > 0 ? i - W : i) * 3, w = (r < ROWS - 1 ? i + W : i) * 3;
            const ax = p[q] - p[l], ay = p[q + 1] - p[l + 1], az = p[q + 2] - p[l + 2], bx = p[w] - p[u], by = p[w + 1] - p[u + 1], bz = p[w + 2] - p[u + 2], m = i * 6, s = 1 + p[j + 2] * 0.55;
            mesh[m] = 0.5 + (p[j] - 0.5) * s; mesh[m + 1] = p[j + 1] * s; mesh[m + 2] = p[j + 2]; mesh[m + 3] = ay * bz - az * by; mesh[m + 4] = az * bx - ax * bz; mesh[m + 5] = ax * by - ay * bx;
        }
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, mesh);
        gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.disable(gl.DEPTH_TEST);
        const count = wide > 0.02 ? parted : whole, d = place(); gl.uniform4f(uni.fit, d.x, d.w, d.cloth, 4); gl.uniform2f(uni.view, canvas.clientWidth, canvas.clientHeight);
        for (const [x, y] of [[0.012, 0.02], [0.02, 0.032], [0.03, 0.046], [0.006, 0.05]]) { gl.uniform1f(uni.shade, 0.075); gl.uniform2f(uni.off, x, y); gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0); }
        gl.enable(gl.DEPTH_TEST); gl.uniform1f(uni.shade, 0); gl.uniform2f(uni.off, 0, 0); gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);
    };
    const tick = (now) => {
        raf = 0; if (dead || !seen) return;
        left += Math.min(0.05, Math.max(0, now - last) / 1000); last = now;
        let n = 0; while (left >= STEP && n < 5) { step(); left -= STEP; n++; } if (n === 5) left = 0;
        paint(); raf = requestAnimationFrame(tick);
    };
    const size = () => {
        const k = Math.min(2, window.devicePixelRatio || 1), w = Math.round(canvas.clientWidth * k), h = Math.round(canvas.clientHeight * k);
        if (!w || (w === canvas.width && h === canvas.height)) return;
        canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); paint();
    };
    for (let i = 0; i < 60; i++) step();
    const watch = new ResizeObserver(size); watch.observe(canvas); size();
    const eye = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); } }); eye.observe(canvas);

    return {
        /* a hand at x, y on the canvas, in CSS px, or none */
        touch(x, y, t) {
            const at_ = place(), q = { x: (x - at_.x) / at_.cloth, y: (y - 4) / at_.cloth }, d = hand ? Math.max(8, t - hand.t) / 1000 : 0;
            const lim = (v) => Math.max(-3.2, Math.min(3.2, v));
            hand = { ...q, vx: d ? lim((q.x - hand.x) / d) : 0, vy: d ? lim((q.y - hand.y) / d) : 0, t };
        },
        still() { if (hand) { hand.vx = 0; hand.vy = 0; } },
        away() { hand = null; },
        blow(k = 1) { gust = Math.max(gust, k); },
        open(k) { to = k ? 1 : 0; gust = Math.max(gust, 0.5); },
        night(k) { gl.uniform1f(uni.night, k ? 1 : 0); },
        destroy() { dead = true; cancelAnimationFrame(raf); watch.disconnect(); eye.disconnect(); const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); },
    };
}
