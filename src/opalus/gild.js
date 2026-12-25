/* Gilding. The whole card is under gold leaf; it is brushed, the loose leaf comes
   away in flakes, and gold stays where the mark was laid. That is how it is done
   by hand, and the Gem Opalus symbol is cut from a sheet of leaf.

   Two pictures: the leaf, whose own light and dark serve as its relief, and the
   mark (red: sharp, green: softened, for the ridge that shows through the leaf).
   What has been brushed is kept in a small texture; the flakes are worked out by
   the graphics card from the moment each came off. */

const PLANE = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';

const NOISE = `float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return noise(p)*.55+noise(p*2.1+7.)*.28+noise(p*4.3+3.)*.17;}`;

const GOLD = `vec3 gold(vec3 leaf,vec3 n,vec3 l,vec3 key){
  vec3 h=normalize(l+vec3(0.,0.,1.)),k=normalize(key+vec3(0.,0.,1.));
  float d=max(0.,dot(n,l)),e=max(0.,dot(n,key)),s=pow(max(0.,dot(n,h)),46.),t=pow(max(0.,dot(n,k)),22.);
  float sky=smoothstep(-.35,.45,-n.y+n.x*.3);
  vec3 c=pow(leaf,vec3(1.25,1.35,1.5))*mix(vec3(.74,.60,.42),vec3(1.12,1.06,.94),sky)*(.40+.52*e+.42*d);
  return min(c,vec3(1.,.90,.62))+vec3(1.,.90,.66)*(s*.50+t*.16)+leaf*.06;
}`;

/* the ragged edge of the leaf and its creases do not change: they are worked out once, into a picture */
const RAGGED = `precision highp float;uniform vec2 scale;${NOISE}
void main(){vec2 q=gl_FragCoord.xy*scale;gl_FragColor=vec4(fbm(q*.045),.5+fbm(q*.011+3.)-fbm(q*.011+vec2(3.5,3.)),.5+fbm(q*.011+9.)-fbm(q*.011+vec2(9.,9.5)),1.);}`;

const CARD = `precision highp float;
uniform sampler2D leaf,mark,worn,torn;uniform vec2 size,light;uniform vec3 place;uniform float ratio,power;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
${GOLD}
vec2 sheet(vec2 q){float k=max(size.x/2048.,size.y/1362.)*1.02;return (q-size*.5)/(k*vec2(2048.,1362.))+.5;}
float lum(vec2 u){return dot(texture2D(leaf,u).rgb,vec3(.35,.5,.15));}
float loose(vec2 q){float w=texture2D(worn,vec2(q.x,size.y-q.y)/size).r;return 1.-smoothstep(.47,.5,w+(texture2D(torn,q/size).r-.5)*.62);}
void main(){
  vec2 q=vec2(gl_FragCoord.x/ratio,size.y-gl_FragCoord.y/ratio),u=sheet(q),e=vec2(1.6/2048.,1.6/1362.);
  float a=lum(u-vec2(e.x,0.)),b=lum(u+vec2(e.x,0.)),c=lum(u-vec2(0.,e.y)),d=lum(u+vec2(0.,e.y));
  vec2 m=(q-place.xy)/place.z+.5;bool on=m.x>0.&&m.x<1.&&m.y>0.&&m.y<1.;
  vec2 mk=on?texture2D(mark,m).rg:vec2(0.);float o=.0035;
  vec2 ridge=on?vec2(texture2D(mark,m-vec2(o,0.)).g-texture2D(mark,m+vec2(o,0.)).g,texture2D(mark,m-vec2(0.,o)).g-texture2D(mark,m+vec2(0.,o)).g):vec2(0.);
  float w=loose(q),stay=mk.r;
  vec2 crease=texture2D(torn,q/size).gb-.5;
  vec2 lip=vec2(loose(q+vec2(2.5,0.))-loose(q-vec2(2.5,0.)),loose(q+vec2(0.,2.5))-loose(q-vec2(0.,2.5)));
  vec3 n=normalize(vec3(vec2(a-b,c-d)*1.9+(crease*.62+lip*.5)*w+ridge*mix(.35,.8,w),1.));
  vec3 l=normalize(vec3((light-q)/size.y,.34)),key=normalize(vec3(-.5,-.62,.72));
  float fall=power/(1.+3.2*dot(light-q,light-q)/(size.y*size.y));
  vec3 g=gold(texture2D(leaf,u).rgb,n,mix(vec3(0.,0.,1.),l,.85),key)*(.80+.42*fall);
  float grain=hash(floor(q*1.5));
  vec3 card=vec3(.985,.978,.962)*(.93+.075*fall+.012*grain);
  vec2 away=normalize(q-light+.01)*5.+vec2(2.,4.);
  card*=1.-.34*loose(q-away)*(1.-w);
  float ms=on?texture2D(mark,m-(normalize(q-light+.01)*1.6+vec2(.6,1.2))/place.z).r:0.;card*=1.-.30*ms*(1.-stay);
  float cover=max(w,stay);gl_FragColor=vec4(mix(card,g,cover),1.);
}`;

const STAMP = `attribute vec2 p;uniform vec4 at;varying vec2 v;void main(){v=p;gl_Position=vec4(at.xy+p*at.zw,0.,1.);}`;
const WEAR = `precision mediump float;varying vec2 v;uniform float hard;void main(){float d=length(v);gl_FragColor=vec4(vec3(smoothstep(1.,.35,d)*hard),1.);}`;

/* o: where it came off, and when; s: the picture there; k: its speed; r: its size, its turning, a number of its own */
const FLAKE = `attribute vec2 c;attribute vec3 o;attribute vec2 k;attribute vec4 r;uniform vec2 size;uniform float now;varying vec2 v,s;varying vec3 n;varying float a,id;
void main(){
  float t=now-o.z;v=c;id=r.w;s=o.xy;a=step(0.,t)*(1.-smoothstep(1.9,2.7,t));
  vec2 q=o.xy+k*(1.-exp(-2.6*t))/2.6+vec2(sin(t*(2.2+r.w*2.)+r.w*20.)*26.*min(1.,t*1.6),150.*t*t/(1.+.42*t));
  float x=r.y*t+r.w*6.,y=r.z*t+r.w*9.,z=r.w*6.+t*(r.w-.5)*3.;
  vec3 e=vec3(c*r.x,0.);e.xy=mat2(cos(z),sin(z),-sin(z),cos(z))*e.xy;
  float cx=cos(x),sx=sin(x),cy=cos(y),sy=sin(y);
  e=vec3(e.x,cx*e.y,sx*e.y);e=vec3(cy*e.x+sy*e.z,e.y,-sy*e.x+cy*e.z);n=vec3(sy*cx,-sx,cy*cx);
  q+=e.xy*(1.+e.z*.004)*(1.+.25*r.w*t);gl_Position=vec4(q.x/size.x*2.-1.,1.-q.y/size.y*2.,0.,1.);
}`;
const FOIL = `precision highp float;varying vec2 v,s;varying vec3 n;varying float a,id;uniform sampler2D leaf;uniform vec2 size,light;
${NOISE}${GOLD}
void main(){
  float edge=length(v)+(noise(v*2.6+id*40.)-.5)*.9;if(edge>.78||a<.01)discard;
  vec2 u=fract(s/vec2(1400.,930.)+v*.03);vec3 t=texture2D(leaf,u).rgb,m=normalize(n*sign(n.z+.0001)+vec3((noise(v*3.+id*9.)-.5)*.5,(noise(v*3.+id*5.)-.5)*.5,0.));
  vec3 c=gold(t,m,normalize(vec3((light-s)/size.y,.5)),normalize(vec3(-.5,-.62,.72)));
  gl_FragColor=vec4(c*1.08,a);
}`;

const FLAKES = 420, ON = 10;       /* numbers for each corner of a flake */
const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

export async function mountGild(canvas, { leaf, mark, onDone, onStart }) {
    const pics = await Promise.all([load(leaf), load(mark)]);
    const gl = canvas.getContext('webgl', { alpha: false, antialias: true, depth: false });
    if (!gl) return null;
    const program = (v, f) => {
        const p = gl.createProgram();
        for (const [type, src] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); }
        gl.linkProgram(p);
        if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || gl.getShaderInfoLog(gl.getAttachedShaders(p)[1]) || 'link');
        const at = {};
        for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const { name } = gl.getActiveUniform(p, i); at[name] = gl.getUniformLocation(p, name); }
        return { p, at, a: (n) => gl.getAttribLocation(p, n) };
    };
    const ragged = program(PLANE, RAGGED), card = program(PLANE, CARD), wear = program(STAMP, WEAR), foil = program(FLAKE, FOIL);
    const texture = (n, pic, wrap) => {
        const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, t);
        if (pic) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, pic);
        for (const [k, v] of [[gl.TEXTURE_WRAP_S, wrap || gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, wrap || gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
        return t;
    };
    texture(0, pics[0]); texture(1, pics[1]);
    const worn = texture(2, null), torn = texture(3, null), frame = gl.createFramebuffer();
    /* the mark again, small, so that the processor knows where gold stays */
    const small = document.createElement('canvas'); small.width = small.height = 96; const sc = small.getContext('2d', { willReadFrequently: true }); sc.drawImage(pics[1], 0, 0, 96, 96);
    const ink = sc.getImageData(0, 0, 96, 96).data;

    const plane = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, plane); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const flakes = new Float32Array(FLAKES * 6 * (ON + 1)).fill(-1e4), fb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, fb); gl.bufferData(gl.ARRAY_BUFFER, flakes, gl.DYNAMIC_DRAW);
    const quad = (prog) => { gl.bindBuffer(gl.ARRAY_BUFFER, plane); const a = prog.a('p'); for (let i = 0; i < 6; i++) gl.disableVertexAttribArray(i); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0); };

    let W = 1, H = 1, ratio = 1, place = [0, 0, 1], now = 0, last = 0, raf = 0, seen = false, dead = false, next = 0, fresh = 0;
    let light = { x: 0, y: 0, tx: null, ty: null }, power = 1, hand = null, done = false, tail = null, hello = null, laying = 0, begun = false;
    let fine = 2, slow = 0;             /* fewer points before fewer frames */
    let cols = 1, rows = 1, cell = 1, gone = new Uint8Array(1), free = 1, cleared = 0;
    const queue = [];

    const inMark = (x, y) => { const u = (x - place[0]) / place[2] + 0.5, v = (y - place[1]) / place[2] + 0.5; return u > 0 && u < 1 && v > 0 && v < 1 && ink[(Math.floor(v * 96) * 96 + Math.floor(u * 96)) * 4] > 110; };
    const shed = (x, y, vx, vy, size) => {
        const i = next; next = (next + 1) % FLAKES; const R = Math.random, id = R(), base = i * 6 * (ON + 1);
        const data = [x, y, now, vx * 0.35 + (R() - 0.5) * 130, vy * 0.35 - 40 - R() * 130, size * (0.45 + R() * 0.7), (R() - 0.5) * 13, (R() - 0.5) * 13, id];
        [[-1, -1], [1, -1], [-1, 1], [1, -1], [1, 1], [-1, 1]].forEach(([cx, cy], n) => flakes.set([cx, cy, ...data], base + n * (ON + 1)));
        gl.bindBuffer(gl.ARRAY_BUFFER, fb); gl.bufferSubData(gl.ARRAY_BUFFER, base * 4, flakes.subarray(base, base + 6 * (ON + 1)));
        fresh = now;
    };
    /* one touch of the brush; the leaf over each square comes off once */
    const stamp = (x, y, r, vx = 0, vy = 0, hard = 0.55) => {
        queue.push([x, y, r, hard]);
        for (let j = Math.max(0, Math.floor((y - r) / cell)); j <= Math.min(rows - 1, Math.floor((y + r) / cell)); j++) for (let i = Math.max(0, Math.floor((x - r) / cell)); i <= Math.min(cols - 1, Math.floor((x + r) / cell)); i++) {
            const cx = (i + 0.5) * cell, cy = (j + 0.5) * cell, k = j * cols + i;
            if (gone[k] || Math.hypot(cx - x, cy - y) > r * 0.8) continue;
            gone[k] = 1; if (inMark(cx, cy)) continue;
            cleared++; if (Math.random() < 0.7) shed(cx + (Math.random() - 0.5) * cell * 1.6, cy + (Math.random() - 0.5) * cell * 1.6, vx, vy, cell * (Math.random() < 0.12 ? 1.25 : 0.6));
        }
        if (!done && !tail && cleared / free > 0.56) tail = { x, y, r: 0 };
    };
    const stroke = (a, b, r, dt) => {
        const d = Math.hypot(b.x - a.x, b.y - a.y), n = Math.min(24, Math.ceil(d / (r * 0.35))), vx = Math.max(-900, Math.min(900, (b.x - a.x) / dt)), vy = Math.max(-900, Math.min(900, (b.y - a.y) / dt));
        for (let i = 1; i <= n; i++) stamp(a.x + ((b.x - a.x) * i) / n, a.y + ((b.y - a.y) * i) / n, r * (0.85 + Math.random() * 0.3), vx, vy);
    };
    const brush = () => Math.max(34, Math.min(74, Math.min(W, H) * 0.095));

    const wearDown = () => {
        if (!queue.length && !laying) return;
        gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.viewport(0, 0, cols * 8, rows * 8); gl.enable(gl.BLEND); gl.useProgram(wear.p); quad(wear);
        if (laying) { gl.blendFunc(gl.ZERO, gl.SRC_COLOR); gl.uniform4f(wear.at.at, 0, 0, 9, 9); gl.uniform1f(wear.at.hard, 0.9); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
        gl.blendFunc(gl.ONE, gl.ONE);
        for (const [x, y, r, hard] of queue) { gl.uniform4f(wear.at.at, (x / W) * 2 - 1, 1 - (y / H) * 2, (r / W) * 2, (r / H) * 2); gl.uniform1f(wear.at.hard, hard); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
        queue.length = 0; gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    };
    const paint = () => {
        wearDown();
        gl.viewport(0, 0, canvas.width, canvas.height); gl.disable(gl.BLEND); gl.useProgram(card.p); quad(card);
        const c = card.at; gl.uniform1i(c.leaf, 0); gl.uniform1i(c.mark, 1); gl.uniform1i(c.worn, 2); gl.uniform1i(c.torn, 3); gl.uniform2f(c.size, W, H); gl.uniform2f(c.light, light.x, light.y); gl.uniform3f(c.place, ...place); gl.uniform1f(c.ratio, ratio); gl.uniform1f(c.power, power);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        if (now - fresh > 2.8) return;
        gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(foil.p); gl.bindBuffer(gl.ARRAY_BUFFER, fb);
        let off = 0; for (let i = 0; i < 6; i++) gl.disableVertexAttribArray(i);
        for (const [n, k] of [['c', 2], ['o', 3], ['k', 2], ['r', 4]]) { const a = foil.a(n); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, k, gl.FLOAT, false, (ON + 1) * 4, off * 4); off += k; }
        const f = foil.at; gl.uniform2f(f.size, W, H); gl.uniform1f(f.now, now); gl.uniform1i(f.leaf, 0); gl.uniform2f(f.light, light.x, light.y); gl.drawArrays(gl.TRIANGLES, 0, FLAKES * 6);
    };
    const tick = (t) => {
        raf = 0; if (dead || !seen) return;
        const gap = t - last, dt = Math.min(0.05, Math.max(0.001, gap / 1000)); last = t; now += dt;
        if (fine > 1 && gap < 200) { slow = Math.max(0, slow + (gap > 21 ? 1 : -1)); if (slow > 24) { slow = 0; fine = Math.max(1, Math.min(fine, window.devicePixelRatio || 1) * 0.75); ratio = Math.min(ratio, fine); canvas.width = Math.round(W * ratio); canvas.height = Math.round(H * ratio); } }
        if (hello) {                                                       /* the first two strokes are made for them, to show what may be done */
            hello.t += dt / 1.5; const k = Math.min(1, hello.t), r = brush(), e = k * k * (3 - 2 * k), s = Math.min(W * 0.36, r * 5.5);
            const q = { x: W / 2 - s + 2 * s * e, y: place[1] - place[2] * 0.08 + Math.sin(e * 6.28) * r * 0.9 };
            if (k > 0.02) { stroke(hello.at || q, q, r * 0.85, dt); hello.at = q; light.tx = q.x; light.ty = q.y; } if (k === 1) hello = null;
        }
        if (tail) {                                                        /* enough: the rest lets go by itself, outwards from the hand */
            const r0 = tail.r; tail.r += dt * Math.max(W, H) * 0.95;
            for (let i = 0; i < cols * rows; i++) { if (gone[i]) continue; const x = ((i % cols) + 0.5) * cell, y = (Math.floor(i / cols) + 0.5) * cell, d = Math.hypot(x - tail.x, y - tail.y); if (d < tail.r) stamp(x, y, cell * 1.5, ((x - tail.x) / (d || 1)) * 240, -60, 0.9); }
            queue.push([tail.x, tail.y, Math.max(1, r0), 0.35]);
            if (tail.r > Math.hypot(W, H)) { tail = null; done = true; if (onDone) onDone(true); }
        }
        if (laying) { laying = Math.max(0, laying - dt); if (!laying) { gone.fill(0); cleared = 0; done = false; } }
        const drift = light.tx === null; const lx = drift ? W * (0.5 + 0.34 * Math.sin(now * 0.45)) : light.tx, ly = drift ? H * (0.4 + 0.2 * Math.cos(now * 0.62)) : light.ty, k = 1 - Math.exp(-dt * (drift ? 1.6 : 9));
        light.x += (lx - light.x) * k; light.y += (ly - light.y) * k;
        paint(); raf = requestAnimationFrame(tick);
    };
    const size = () => {
        const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || (w === W && h === H)) return;
        W = w; H = h; ratio = Math.min(fine, window.devicePixelRatio || 1, Math.sqrt(2.6e6 / (W * H))); canvas.width = Math.round(W * ratio); canvas.height = Math.round(H * ratio);
        const s = Math.min(H * 0.8, W * 0.86); place = [W / 2, H * 0.5, s]; cell = Math.max(13, Math.sqrt((W * H) / 2600)); cols = Math.ceil(W / cell); rows = Math.ceil(H / cell);
        const tw = Math.ceil(W / 1.5), th = Math.ceil(H / 1.5);
        gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, torn); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, tw, th, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, torn, 0); gl.viewport(0, 0, tw, th); gl.disable(gl.BLEND); gl.useProgram(ragged.p); quad(ragged); gl.uniform2f(ragged.at.scale, W / tw, H / th); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        const was = done; gone = new Uint8Array(cols * rows); free = 0; cleared = 0; for (let i = 0; i < cols * rows; i++) if (!inMark(((i % cols) + 0.5) * cell, (Math.floor(i / cols) + 0.5) * cell)) free++;
        gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, worn); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, cols * 8, rows * 8, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, worn, 0); gl.clearColor(was ? 1 : 0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        if (was) gone.fill(1); tail = null; light.x = W * 0.3; light.y = H * 0.25; paint();
    };
    const watch = new ResizeObserver(size); watch.observe(canvas); size();
    const eye = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); } if (e.intersectionRatio > 0.55 && !begun) { begun = true; hello = { t: -0.5, at: null }; } }, { threshold: [0, 0.6] }); eye.observe(canvas);

    return {
        /* the hand at x, y in CSS px; `on` if it brushes and does not only light */
        move(x, y, on, t) {
            light.tx = x; light.ty = y; if (hello) hello = null; begun = true;
            if (on && !done && !laying) { if (hand && t - hand.t < 120) stroke(hand, { x, y }, brush(), Math.max(8, t - hand.t) / 1000); else stamp(x, y, brush()); if (onStart) onStart(); }
            hand = on ? { x, y, t } : null;
        },
        tap(x, y) { if (!done && !laying) { for (let i = 0; i < 5; i++) stamp(x + (Math.random() - 0.5) * brush(), y + (Math.random() - 0.5) * brush(), brush() * 1.25, (Math.random() - 0.5) * 300, -120, 0.6); if (onStart) onStart(); } },
        away() { hand = null; light.tx = null; },
        clear() { if (!done && !tail) tail = { x: W / 2, y: H / 2, r: 0 }; },
        lay() { if (!done || laying) return; laying = 0.9; if (onDone) onDone(false); },
        destroy() { dead = true; cancelAnimationFrame(raf); watch.disconnect(); eye.disconnect(); const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); },
    };
}
