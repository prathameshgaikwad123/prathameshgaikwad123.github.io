/* The crystal on a Dino's head breaks, and another grows.

   Every Dino is one drawing, so a single mask (head-mask.webp) takes the crystal
   off any of them. For the length of a break this canvas stands in for the two
   pictures of the stage, drawn to the same place: the crack runs out from the
   finger, the pieces fly, the next pair comes down over the bald ones, and their
   crystals are put together piece by piece. Then the pictures are changed under
   it and it is gone.

   The graphics card does all of it. The pictures are handed over while nothing
   is happening (`warm`), so a tap has only to say where the pieces are, and where
   each is at any moment is worked out by the card from the time alone. */

import { head, stage } from '../data/dino.js';

const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const rand = (a, b) => a + Math.random() * (b - a);
const smooth = (k) => k * k * (3 - 2 * k);

/* seconds: the crack; the next two coming down; their crystals growing; the light across them */
const CRACK = 0.17, WASH = [0.34, 1.12], GROW = [0.66, 1.5], END = 1.95;
const SEAT = [0.53, 0.5];            /* what a crystal grows from, in parts of the picture's side */

const SIDE = 'uniform vec2 stage;uniform vec4 box;uniform vec2 cut;float side(vec2 q){return cut.x+cut.y-2.*cut.y*q.y/stage.y-q.x;}';

const PLANE = `#version 300 es
in vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`;

/* the stage: grounds, bald Dinos, the cut, and the line the next two come down along */
const GROUND = `#version 300 es
precision highp float;${SIDE}
uniform sampler2D oldL,oldR,newL,newR,mask;uniform vec3 g0,g1,g2,g3;uniform float wash,dip,ratio;uniform vec2 shake;out vec4 o;
vec3 dino(sampler2D s,vec3 g,vec2 q,float squash){
  float foot=box.y+box.z*.93;q.y=foot+(q.y-foot)/squash;
  vec2 u=(q-box.xy)/box.z,e=min(u,1.-u);float in_=clamp(min(e.x/.03,(1.-u.y)/.03),0.,1.)*step(0.,u.y);
  vec3 c=texture(s,u).rgb;
  return mix(g,c,in_*(1.-texture(mask,u).a));
}
void main(){
  vec2 q=vec2(gl_FragCoord.x,stage.y*ratio-gl_FragCoord.y)/ratio-shake;
  float s=side(q),l=cut.y*.9,y=wash*(stage.y+2.*cut.y)-cut.y+l-2.*l*q.x/stage.x-q.y;
  bool left=s>0.,fresh=wash>0.&&y>0.;vec3 c;
  if(fresh)c=left?dino(newL,g2,q,1.):dino(newR,g3,q,1.);else c=left?dino(oldL,g0,q,dip):dino(oldR,g1,q,dip);
  float line=max(1.-smoothstep(1.,2.,abs(s)*.995),(wash>0.&&wash<1.)?1.-smoothstep(1.,2.,abs(y)):0.);
  o=vec4(mix(c,vec3(1.),line),1.);
}`;

/* the pieces */
const VERT = `#version 300 es
precision highp float;precision highp int;
in vec2 rest,mid;in vec3 bary,vel,axis;in vec4 how;      /* how: turning speed, when it starts, a speck of dust (its life), how far from the finger */
uniform vec2 stage,shake,seat;uniform vec4 box;uniform float t,grow;uniform int mode;
out vec2 u;out vec3 b;out float lit,gone,far;
vec3 turn(vec3 v,vec3 a,float r){float c=cos(r),s=sin(r);return v*c+cross(a,v)*s+a*dot(a,v)*(1.-c);}
void main(){
  u=how.z>0.?mid:rest;b=bary;far=how.w;lit=0.;gone=0.;vec2 q=rest;
  if(mode==1){
    float r=how.x*t;vec3 k=turn(vec3(rest-mid,0.),axis,r),n=turn(vec3(0.,0.,1.),axis,r);
    if(how.z>0.){k*=max(0.,1.-.6*t/how.z);gone=step(how.z,t);}
    vec3 w=vec3(mid,0.)+vel*t+vec3(0.,1.35*t*t,0.)+k;
    q=mid+(w.xy-mid)*1.;q+=k.xy*w.z*.8;q+=(w.xy-vec2(.5,.4))*w.z*.12;
    lit=pow(max(0.,dot(n,normalize(vec3(-.45,-.5,.74)))),14.)*smoothstep(0.,.12,t);
  }else if(mode==2){
    float k=clamp((grow-how.y)/.34,0.,1.),m=k-1.,e=1.+2.2*m*m*m+1.2*m*m;gone=step(k,0.);
    vec3 v=turn(vec3((rest-mid)*1.012,0.),vec3(0.,0.,1.),(1.-k)*.5*sign(mid.x-seat.x));
    q=seat+(mid-seat)*(mix(.55,1.,vel.x)+mix(.45,0.,vel.x)*e)+v.xy*max(.01,e);lit=.75*(1.-k);
  }
  vec2 c=(box.xy+q*box.z+shake)/stage*2.-1.;gl_Position=vec4(c.x,-c.y,0.,1.);
}`;
const FRAG = `#version 300 es
precision highp float;precision highp int;${SIDE}
uniform sampler2D left_,right_;uniform int mode;uniform float web,sweep;in vec2 u;in vec3 b;in float lit,gone,far;out vec4 o;
void main(){
  if(gone>.5)discard;
  bool l=side(box.xy+u*box.z)>0.;vec4 c=texture(right_,u);if(l)c=texture(left_,u);
  vec3 w=fwidth(b),e=smoothstep(w*.4,w*1.9,b);float edge=1.-min(min(e.x,e.y),e.z),white=lit*.9;
  if(mode==0)white=edge*step(far,web);                                    /* cracked as far as this */
  if(mode==1)white=max(white,edge*.8*step(.001,b.x+b.y+b.z-.5));           /* a fresh edge is bright */
  if(mode==3){float x=u.x+u.y*.35-sweep;white=.85*smoothstep(-.16,-.02,x)*(1.-smoothstep(-.02,.06,x));}
  o=vec4(mix(c.rgb,vec3(c.a),clamp(white,0.,1.)),c.a);
}`;
const FLASH = `#version 300 es
precision highp float;uniform vec2 at;uniform float r,k,ratio,tall;out vec4 o;
void main(){vec2 q=vec2(gl_FragCoord.x,tall*ratio-gl_FragCoord.y)/ratio;float a=max(0.,1.-distance(q,at)/r)*k;o=vec4(a);}`;

const STRIDE = 17;

/* triangles between rays and rings about a point */
function pieces(cx, cy, rays, rings, tell) {
    const turn = rand(0, TAU), pts = [], out = [];
    for (let r = 0; r <= rings.length; r++) {
        pts.push([]);
        for (let i = 0; i < rays; i++) {
            const a = turn + ((i + (r ? rand(-0.32, 0.32) : 0) + (r % 2) * 0.5) / rays) * TAU, d = r ? rings[r - 1] * rand(0.84, 1.16) : 0;
            pts[r].push([cx + Math.cos(a) * d, cy + Math.sin(a) * d]);
        }
    }
    const add = (...tri) => {
        const m = [0, 1].map((k) => (tri[0][k] + tri[1][k] + tri[2][k]) / 3);
        if (m[0] < 0.04 || m[0] > 0.92 || m[1] < -0.06 || m[1] > 0.62) return;
        const { vel, axis, how } = tell(m);
        tri.forEach((p, i) => out.push(...p, ...m, i === 0 ? 1 : 0, i === 1 ? 1 : 0, i === 2 ? 1 : 0, ...vel, ...axis, ...how));
    };
    for (let r = 0; r < rings.length; r++) for (let i = 0; i < rays; i++) {
        const j = (i + 1) % rays;
        if (!r) add(pts[0][0], pts[1][i], pts[1][j]); else { add(pts[r][i], pts[r][j], pts[r + 1][i]); add(pts[r][j], pts[r + 1][j], pts[r + 1][i]); }
    }
    return out;
}
const axis = () => { const a = rand(0, TAU), z = rand(-0.5, 0.5), s = Math.sqrt(1 - z * z); return [Math.cos(a) * s, Math.sin(a) * s, z]; };

export function mountCrack(canvas) {
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: true, depth: false, powerPreference: 'high-performance' });
    if (!gl) return null;

    const program = (v, f) => {
        const p = gl.createProgram();
        for (const [type, src] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); }
        gl.linkProgram(p);
        if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'link');
        const at = {};
        for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const { name } = gl.getActiveUniform(p, i); at[name] = gl.getUniformLocation(p, name); }
        return { p, at };
    };
    const ground = program(PLANE, GROUND), shard = program(VERT, FRAG), flash = program(PLANE, FLASH);

    const plane = gl.createVertexArray(); gl.bindVertexArray(plane);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    for (const { p } of [ground, flash]) { const a = gl.getAttribLocation(p, 'p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0); }
    const mesh = () => {
        const vao = gl.createVertexArray(), buf = gl.createBuffer(); let count = 0;
        gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        let off = 0;
        for (const [name, n] of [['rest', 2], ['mid', 2], ['bary', 3], ['vel', 3], ['axis', 3], ['how', 4]]) { const a = gl.getAttribLocation(shard.p, name); if (a >= 0) { gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, n, gl.FLOAT, false, STRIDE * 4, off * 4); } off += n; }
        return { fill(list) { count = list.length / STRIDE; gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(list), gl.DYNAMIC_DRAW); }, draw() { gl.bindVertexArray(vao); gl.drawArrays(gl.TRIANGLES, 0, count); } };
    };
    const flying = mesh(), building = mesh(), whole = mesh();
    whole.fill([[0, 0], [1, 0], [0, 1], [0, 1], [1, 0], [1, 1]].flatMap((p) => [...p, 0.5, 0.5, 1, 1, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0]));

    /* pictures, handed over once each and let go when no Dino on or near the stage needs them */
    const kept = new Map();
    let dead = false, raf = 0, most = 2;
    const give = (src, clear) => {
        if (kept.has(src)) return kept.get(src);
        const job = fetch(src).then((r) => { if (!r.ok) throw new Error(src); return r.blob(); })
            .then((b) => createImageBitmap(b, { premultiplyAlpha: clear ? 'premultiply' : 'none', colorSpaceConversion: 'none' }))
            .then((pic) => {
                if (dead) return null;
                const tex = gl.createTexture();
                gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, tex);
                gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pic); gl.generateMipmap(gl.TEXTURE_2D); if (pic.close) pic.close();
                for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
                return tex;
            });
        job.catch(() => kept.delete(src));
        kept.set(src, job);
        return job;
    };
    const warm = async (dinos) => {
        const need = [head('mask'), ...dinos.flatMap((d) => [stage(d.n), head(d.n)])];
        for (const [src, job] of kept) if (!need.includes(src)) { kept.delete(src); job.then((x) => x && gl.deleteTexture(x), () => {}); }
        await Promise.all(need.map((src) => give(src, src.includes('crystal') || src.includes('mask'))));
        gl.useProgram(ground.p);
    };

    const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

    async function crack({ from, to, box, cut, lean, hit }) {
        const dinos = [...from, ...to];
        await Promise.all([head('mask'), ...dinos.flatMap((d) => [stage(d.n), head(d.n)])].map((src) => give(src, !src.includes('stage/') || src.includes('crystal'))));
        const full = await Promise.all(dinos.map((d) => kept.get(stage(d.n)))), tops = await Promise.all(dinos.map((d) => kept.get(head(d.n)))), mask = await kept.get(head('mask'));
        if (dead) return () => {};
        const W = canvas.clientWidth, H = canvas.clientHeight, ratio = Math.min(most, window.devicePixelRatio || 1, Math.sqrt(3.4e6 / (W * H)));
        const w = Math.round(W * ratio), h = Math.round(H * ratio);
        if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
        gl.viewport(0, 0, w, h);

        /* the finger decides where it breaks, as long as it is on the crystal */
        let hx = clamp((hit.x - box.x) / box.size, 0.3, 0.72), hy = clamp((hit.y - box.y) / box.size, 0.12, 0.4);
        if (!hit.x || hit.y - box.y > 0.58 * box.size) { hx = 0.52; hy = 0.27; }
        const fly = pieces(hx, hy, 11, [0.055, 0.12, 0.2, 0.31, 0.6], (m) => {
            const dx = m[0] - hx, dy = m[1] - hy, d = Math.hypot(dx, dy) || 0.01, v = rand(0.75, 1.35) * (1 - Math.min(0.5, d));
            return { vel: [(dx / d) * v + rand(-0.12, 0.12), (dy / d) * v * 0.8 - rand(0.35, 0.8), rand(0, 0.9)], axis: axis(), how: [rand(4, 12) * (Math.random() < 0.5 ? -1 : 1), 0, 0, d] };
        });
        for (let i = 0; i < 70; i++) {
            const m = [clamp(hx + rand(-0.2, 0.2), 0.3, 0.75), hy + rand(-0.1, 0.16)], a = rand(0, TAU), r = rand(0.003, 0.009), vel = [rand(-0.7, 0.7), rand(-1.1, 0.15), rand(0, 0.5)], ax = axis(), life = rand(0.5, 1.15), s = rand(-9, 9);
            [0, 2.4, 3.9].forEach((k) => fly.push(m[0] + Math.cos(a + k) * r, m[1] + Math.sin(a + k) * r, ...m, 0.3, 0.3, 0.3, ...vel, ...ax, s, 0, life, 9));
        }
        flying.fill(fly);
        const reach = 0.52;
        building.fill(pieces(SEAT[0], SEAT[1], 14, [0.1, 0.19, 0.29, 0.42, 0.8], (m) => ({ vel: [m[1] > 0.4 && Math.abs(m[0] - SEAT[0]) > 0.14 ? 1 : 0, 0, 0] /* what shows beside the face comes up where it is */, axis: [0, 0, 1], how: [0, Math.min(0.66, 0.58 * (Math.hypot(m[0] - SEAT[0], m[1] - SEAT[1]) / reach) + rand(0, 0.08)), 0, 0] })));

        const broke = cut();                                                           /* a piece keeps the side it broke from */
        const bind = (n, tex) => { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, tex); };

        const frame = (t) => {
            const since = t - CRACK, wash = smooth(clamp((t - WASH[0]) / (WASH[1] - WASH[0]))), grow = (t - GROW[0]) / (GROW[1] - GROW[0]);
            const k = t < CRACK ? (t / CRACK) * 3 : 0, shake = [rand(-k, k), rand(-k, k)], place = (cut() / 100) * W;
            gl.disable(gl.BLEND); gl.useProgram(ground.p); gl.bindVertexArray(plane);
            full.forEach((x, i) => bind(i, x)); bind(4, mask);
            const g = ground.at; ['oldL', 'oldR', 'newL', 'newR', 'mask'].forEach((n, i) => gl.uniform1i(g[n], i)); dinos.forEach((d, i) => gl.uniform3fv(g[`g${i}`], rgb(d.ground)));
            gl.uniform2f(g.stage, W, H); gl.uniform4f(g.box, box.x, box.y, box.size, 0); gl.uniform2f(g.cut, place, lean); gl.uniform1f(g.wash, wash); gl.uniform1f(g.ratio, ratio); gl.uniform2fv(g.shake, shake);
            gl.uniform1f(g.dip, since > 0 ? 1 - 0.055 * Math.exp(-since * 7) * Math.cos(since * 21) : 1);
            gl.drawArrays(gl.TRIANGLES, 0, 3);

            gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
            const s = shard.at; gl.useProgram(shard.p); tops.forEach((x, i) => bind(i, x));
            gl.uniform2f(s.stage, W, H); gl.uniform4f(s.box, box.x, box.y, box.size, 0); gl.uniform2fv(s.shake, shake); gl.uniform2fv(s.seat, SEAT); gl.uniform1f(s.grow, grow); gl.uniform1f(s.t, Math.max(0, since)); gl.uniform1f(s.web, (t / CRACK) * 0.75); gl.uniform1f(s.sweep, -0.05 + 1.35 * ((t - GROW[1]) / (END - GROW[1])));
            const put = (what, mode, set, at) => { gl.uniform1i(s.mode, mode); gl.uniform1i(s.left_, set); gl.uniform1i(s.right_, set + 1); gl.uniform2f(s.cut, at, lean); what.draw(); };
            if (grow >= 1) put(whole, 3, 2, place); else if (grow > 0) put(building, 2, 2, place);
            if (since < 0) put(flying, 0, 0, (broke / 100) * W); else if (since < 1.7) put(flying, 1, 0, (broke / 100) * W);
            if (since >= 0 && since < 0.12) {
                const q = since / 0.12, f = flash.at; gl.useProgram(flash.p); gl.bindVertexArray(plane);
                gl.uniform2f(f.at, box.x + hx * box.size, box.y + hy * box.size); gl.uniform1f(f.r, box.size * (0.1 + 0.5 * q)); gl.uniform1f(f.k, 0.75 * (1 - q)); gl.uniform1f(f.ratio, ratio); gl.uniform1f(f.tall, H); gl.drawArrays(gl.TRIANGLES, 0, 3);
            }
        };
        return new Promise((done) => {
            let t = 0, last = 0, n = 0;
            const began = performance.now();
            const tick = (now) => {
                if (dead) return;
                n++;
                t += last ? Math.min(0.05, Math.max(0, now - last) / 1000) : 0; last = now;
                frame(Math.min(t, END));
                if (t < END) raf = requestAnimationFrame(tick); else {
                    if ((performance.now() - began) / n > 24) most = Math.max(1, most * 0.7);      /* this card is slow: the next break is drawn with fewer points */
                    done();
                }
            };
            frame(0); raf = requestAnimationFrame(tick);
        });
    }

    return {
        warm,
        crack,
        destroy() { dead = true; cancelAnimationFrame(raf); const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); },
    };
}
