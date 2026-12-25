/* A jeweller's loupe over a desk. One picture, drawn twice by the graphics card:
   as it lies there, and larger and a little bent inside the glass. It goes where
   the hand is; left alone, it looks at one thing after another. */

const VERT = 'attribute vec2 p;varying vec2 u;void main(){u=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
const FRAG = `precision highp float;varying vec2 u;uniform sampler2D desk;uniform vec2 size,at;uniform float r,zoom;
void main(){
  vec2 q=u*size,d=q-at;float l=length(d),k=l/r;vec3 c=texture2D(desk,u).rgb*.97;
  float sh=length(d-vec2(r*.10,r*.17));c*=1.-.42*(1.-smoothstep(r*.72,r*1.32,sh));
  if(k<1.){
    float b=mix(1./zoom,1./zoom*1.30,k*k*k);vec2 f=d*b/size,o=at/size;float a=.018*k*k*k;
    vec3 g=vec3(texture2D(desk,o+f*(1.+a)).r,texture2D(desk,o+f).g,texture2D(desk,o+f*(1.-a)).b);
    g*=1.05-.34*smoothstep(.72,1.,k);
    g+=.16*smoothstep(.30,.0,length(d/r-vec2(-.40,-.52))*vec2(1.,1.).x)*smoothstep(1.,.8,k);
    g+=.20*smoothstep(.035,.0,abs(k-.90))*smoothstep(.2,1.,dot(normalize(d+.001),normalize(vec2(-.7,-.8))));
    c=mix(c,g,1.-smoothstep(1.-1.5/r,1.,k));
  }
  float w=.072,m=(k-1.)/w;
  if(m>-.1&&m<1.1){                                                    /* the rim: dark steel, with a line of gold inside */
    float s=dot(normalize(d+.001),normalize(vec2(-.62,-.78))),y=1.-abs(m*2.-1.);
    vec3 steel=vec3(.10,.095,.09)+vec3(.62,.60,.57)*pow(max(0.,s),5.)*y+vec3(.26,.24,.22)*pow(max(0.,-s),9.)*y;
    vec3 gold=vec3(.92,.70,.29)*(.55+.6*max(0.,s)+.25*max(0.,-s));
    vec3 e=mix(gold,steel,smoothstep(.17,.25,m));float aa=1.5/(r*w);
    c=mix(c,e,smoothstep(-aa,aa*.4,m)*(1.-smoothstep(1.-aa,1.,m)));
  }
  gl_FragColor=vec4(c,1.);
}`;

export async function mountLoupe(canvas, { src, hits, onMove }) {
    const pic = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
    const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false });
    if (!gl) return null;
    const p = gl.createProgram();
    for (const [type, code] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s); gl.attachShader(p, s); }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
    gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(p, 'p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    /* a card that cannot hold it whole gets it smaller */
    const max = gl.getParameter(gl.MAX_TEXTURE_SIZE); let from = pic;
    if (Math.max(pic.width, pic.height) > max) { const k = max / Math.max(pic.width, pic.height); from = document.createElement('canvas'); from.width = Math.floor(pic.width * k); from.height = Math.floor(pic.height * k); from.getContext('2d').drawImage(pic, 0, 0, from.width, from.height); }
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, from);
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const at = (n) => gl.getUniformLocation(p, n), uni = { size: at('size'), at: at('at'), r: at('r'), zoom: at('zoom') };

    let W = 1, H = 1, r = 100, x = 0, y = 0, tx = null, ty = null, raf = 0, last = 0, seen = false, dead = false, stop = 0, wait = 0, name = '';
    const paint = () => { gl.uniform2f(uni.size, W, H); gl.uniform2f(uni.at, x, y); gl.uniform1f(uni.r, r); gl.uniform1f(uni.zoom, W < 700 ? 2.2 : 2.6); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    /* what lies on top at the middle of the glass */
    const what = () => {
        for (let i = hits.length - 1; i >= 0; i--) {
            const [n, cx, cy, w, h, deg] = hits[i], t = (deg * Math.PI) / 180, dx = x - cx * W, dy = y - cy * H, ax = dx * Math.cos(t) - dy * Math.sin(t), ay = dx * Math.sin(t) + dy * Math.cos(t);
            if (Math.abs(ax) < (w * W) / 2 && Math.abs(ay) < (h * W) / 2) return n;
        }
        return '';
    };
    const tick = (now) => {
        raf = 0; if (dead || !seen) return;
        const dt = Math.min(0.05, Math.max(0, now - last) / 1000); last = now;
        let gx = tx, gy = ty, k = 12;
        if (tx === null) { wait -= dt; if (wait <= 0) { stop = (stop + 5) % hits.length; wait = 3.4; } gx = hits[stop][1] * W; gy = hits[stop][2] * H; k = 1.7; }
        x += (gx - x) * (1 - Math.exp(-dt * k)); y += (gy - y) * (1 - Math.exp(-dt * k));
        x = Math.max(r * 0.3, Math.min(W - r * 0.3, x)); y = Math.max(r * 0.3, Math.min(H - r * 0.3, y));
        paint(); const n = what(); onMove(x, y, r, n === name ? null : n); name = n;
        raf = requestAnimationFrame(tick);
    };
    const size = () => {
        const w = canvas.clientWidth, h = canvas.clientHeight; if (!w) return;
        const fx = W > 1 ? x / W : 0.52, fy = W > 1 ? y / H : 0.67; W = w; H = h; r = Math.max(70, Math.min(150, W * 0.125)); if (W < 700) r = W * 0.25;
        const q = Math.min(2, window.devicePixelRatio || 1, Math.sqrt(3.4e6 / (W * H))); canvas.width = Math.round(W * q); canvas.height = Math.round(H * q); gl.viewport(0, 0, canvas.width, canvas.height); x = fx * W; y = fy * H; paint();
    };
    stop = Math.max(0, hits.findIndex((h) => h[0] === 'Signet ring')); wait = 4.5;
    const watch = new ResizeObserver(size); watch.observe(canvas); size();
    const eye = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); } }); eye.observe(canvas);

    return {
        go(px, py) { tx = px; ty = py; },
        by(dx, dy) { tx = Math.max(0, Math.min(W, (tx === null ? x : tx) + dx)); ty = Math.max(0, Math.min(H, (ty === null ? y : ty) + dy)); },
        free() { tx = null; wait = 5; let best = 1e9; hits.forEach((h, i) => { const d = Math.hypot(h[1] * W - x, h[2] * H - y); if (d < best) { best = d; stop = i; } }); },
        destroy() { dead = true; cancelAnimationFrame(raf); watch.disconnect(); eye.disconnect(); const e = gl.getExtension('WEBGL_lose_context'); if (e) e.loseContext(); },
    };
}
