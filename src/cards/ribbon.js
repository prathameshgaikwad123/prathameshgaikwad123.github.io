/* One throw. A coin's edge is made of ridges; roll it away, and each ridge leaves a line
   of light behind it. That ribbon is the picture in every card (play/coin-cards.html).

   There is one WebGL canvas for the page, never seen. Each card asks for its own view and
   is given a copy, so twelve cards cost one context.

   A path is a list of [x, y, far, turn]: a place on the card, 0 to 1 from the top left; how
   far away it is; and how much the ribbon is turned from facing us there. */

import * as T from 'three';
import faceUrl from '../arch/assets/coin-face.webp';          // the coin is the one in Coin Arch
import edgeUrl from '../arch/assets/coin-edge.webp';

const STEPS = 360, ACROSS = 8, SOFT = 14;             // slices along the ribbon and across it, and how far each edge is evened out
const FOV = Math.tan(34 * Math.PI / 360), TAU = Math.PI * 2;
const RADIUS = 2.6, HALF = .14, REED = .095;

export const PATHS = {
  arch: { flare: 3.2, path: [[-.25, 1.5, 3.6, 0], [.02, .82, 5.5, .1], [.30, .34, 9, .2], [.62, .18, 14, .25], [.88, .34, 19, .2], [.98, .72, 25, .2], [.99, 1.2, 32, 0]] },
  sweep: { flare: 3.2, path: [[1.4, 1.2, 3, 0], [.95, .86, 5, 0], [.55, .70, 8, .1], [.25, .46, 13, .2], [.20, .16, 19, .2], [.45, -.1, 27, 0], [.7, -.3, 34, 0]] },
  tall: { asp: 1000 / 1400, flare: 3.4, path: [[.2, 1.5, 2.6, 0], [.42, 1.02, 4, 0], [.66, .66, 8, .1], [.55, .36, 14, .2], [.30, .14, 21, .15], [.34, -.15, 30, 0]] },
  /* round once, and off */
  curl: { asp: 1, flare: 3, path: [[1.3, 1.3, 3.4, 0], [.70, .92, 5.5, 0], [.24, .62, 9, .2], [.42, .22, 14, .3], [.76, .34, 19, .2], [.62, .62, 24, .1], [.2, .3, 32, .1], [-.2, .1, 40, 0]] },
  /* over one line of the words, and behind the others */
  weave: { flare: 2.5, split: .47, path: [[1.3, 1.5, 3.6, 0], [1.08, 1.0, 6, .1], [.80, .80, 10, 0], [.66, .52, 14, -.2], [.72, .24, 19, .2], [.92, .10, 25, .3], [1.25, .02, 32, .2]] },
  /* into the slot, which is the right-hand side of the view */
  slot: { asp: 1.22, flare: 2.6, coin: true, side: -1, loose: [1, 1, .8, .3, 0, 0], path: [[-.35, 1.35, 4, 0], [.02, .98, 7, 0], [.38, .84, 12, .1], [.72, .64, 18, .3], [1.0, .62, 24, .95], [1.45, .60, 31, .95]] },
  /* these two end in the coin. side: which face of the ribbon it runs on, 1 for ours and -1 for the far one */
  roll: { flare: 2.4, coin: true, side: -1, path: [[-.3, 1.25, 4.4, 0], [.05, .94, 7, 0], [.35, .82, 12, .1], [.60, .70, 18, .3], [.72, .54, 25, .8], [.80, .50, 31, 1.25]] },
  /* through the nought of 2027: in front of the figures up to 'split', behind them after it. Only its ends may stray */
  year: { flare: 1.7, coin: true, soft: 10, split: .597, side: -1, loose: [1, 1, .6, 0, 0, 0, .25, .5], path: [[1.25, 1.45, 4, .1], [.92, 1.0, 6.5, .1], [.62, .86, 10, 0], [.455, .76, 14, -.3], [.394, .52, 18, .1], [.425, .24, 23, .7], [.58, .155, 28, .8], [.76, .235, 36, .9]] },
};

/* 'across' is carried with the ribbon's width and divided by it again, or the rails turn saw-toothed where it narrows */
const VERT = 'attribute vec2 k; attribute float wide; varying vec3 q; void main(){ q=vec3(k.x*wide,wide,k.y); gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }';
/* The ribbon is a coin's edge, unrolled: a plain rim down each side, and even ridges
   between them. It is one metal, so its colour is the light on it: deep red in the shade,
   the house red, then blush where it shines. The rims come off the coin gold. */
const FRAG = `varying vec3 q; uniform float time,heat,seed,head; uniform vec2 span;
  float h(float n){ return fract(sin(n*127.1+3.7)*43758.5453); }
  vec3 metal(float i){
    vec3 c=mix(vec3(.09,.002,.014),vec3(.44,.012,.055),smoothstep(0.,.28,i)); c=mix(c,vec3(.80,.045,.14),smoothstep(.22,.50,i));
    c=mix(c,vec3(1.,.19,.21),smoothstep(.48,.74,i)); c=mix(c,vec3(1.,.55,.47),smoothstep(.70,.95,i)); return mix(c,vec3(1.,.93,.88),smoothstep(.93,1.3,i)); }
  void main(){ vec2 u=vec2(q.x/q.y,q.z);
    if(u.y<span.x||u.y>span.y) discard;
    const float RIM=.055; float N=26., side=min(u.x,1.-u.x), across=(u.x-RIM)/(1.-2.*RIM);
    float x=across*N, w=fwidth(x), n=floor(x), p=fract(x);
    // broad light lying over the whole bend, so neighbours are lit alike
    float bend=.5+.5*sin(u.x*3.4+u.y*9.-time*.22), fold=.5+.5*sin(u.x*7.5-u.y*15.+time*.31+1.7);
    float i=.17+.40*bend*bend+.24*fold*bend;
    // and one runner on some of the ridges, going away from us
    float run=fract(u.y*(1.+h(n+2.)*.7)-time*.11*(.5+h(n+9.)*.8)+h(n+5.)), comet=smoothstep(.25,.86,run)*smoothstep(1.,.95,run)*step(.45,h(n+13.));
    i+=comet*(.42+.25*heat);
    // a ridge is round: bright on one shoulder, dark in the groove
    float round=sqrt(max(0.,1.-pow(p*2.-1.,2.))), lamp=smoothstep(.95,.1,abs(p-.34)*2.2), far=smoothstep(.12,.6,w);
    i*=mix(.40+.52*round+.36*lamp,.92,far); i*=mix(smoothstep(0.,max(w*1.3,.10),min(p,1.-p)),.94,far);
    vec3 c=metal(i);
    float rw=fwidth(side); if(side<RIM+rw){
      float t=side/RIM, r=.42+.40*sin(clamp(t,0.,1.)*3.1416)+.25*bend, gilt=exp(-(head-u.y)*2.6)*seed;
      vec3 rim=mix(metal(r*.95),mix(vec3(.42,.17,.02),vec3(1.,.80,.36),smoothstep(.3,1.,r)),gilt);
      c=mix(rim,c,smoothstep(RIM-rw,RIM+rw,side)); c*=mix(1.,.35,smoothstep(rw*1.6+.008,0.,abs(side-RIM))*smoothstep(.05,.012,rw)); }
    c+=vec3(1.,.5,.3)*.55*exp(-(head-u.y)*38.)*seed;                 // hottest just behind the coin
    c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)*.03;
    float f=fwidth(u.x)*1.3; gl_FragColor=vec4(c,smoothstep(0.,f,u.x)*smoothstep(0.,f,1.-u.x));
  }`;

/* ---------- The coin ----------
   Coin Arch's: the same artwork, the same shape, the same light that sweeps the face as it
   turns, and the same star where the rim catches the sun. Its axle is along z. Here it also
   rolls, and the light on its ridges must keep still while they go by, so it is the ridges
   that are moved, a ridge at a time, and not the coin. */
function makeCoin(face, edge) {
  const F = .975, prof = [[0, .118], [.4, .118], [.735, .118], [.765, .112], [.8, .136], [.83, HALF], [F, HALF]];
  const seg = 128, pos = [], nor = [], uv = [], side = [], idx = [];
  const ring = (r, z, nr, nz, e, across) => { for (let j = 0; j <= seg; j++) { const a = j / seg * TAU, c = Math.cos(a), s = Math.sin(a); pos.push(r * c, r * s, z); nor.push(nr * c, nr * s, nz); side.push(e); if (e) uv.push(across, .5 + s * .497); else uv.push(.5 + c * r / F * .492, .5 + s * r / F * .492); } };
  let at = 0; const add = (rows, flip) => { for (let i = 0; i < rows - 1; i++) for (let j = 0; j < seg; j++) { const a = at + i * (seg + 1) + j, b = a + seg + 1; if (flip) idx.push(a, a + 1, b, b, a + 1, b + 1); else idx.push(a, b, a + 1, b, b + 1, a + 1); } at += rows * (seg + 1); };
  for (const d of [1, -1]) { for (const [r, z] of prof) ring(r, z * d, 0, d, 0, 0); add(prof.length, d < 0); }
  for (const d of [1, -1]) { ring(F, HALF * d, .6, .8 * d, 1, .985); ring(1, REED * d, .95, .3 * d, 1, .81); add(2, d < 0); }
  ring(1, REED, 1, 0, 1, .79); ring(1, -REED, 1, 0, 1, .01); add(2, false);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('side', new T.Float32BufferAttribute(side, 1)); g.setIndex(idx);
  return new T.Mesh(g, new T.ShaderMaterial({
    side: T.DoubleSide, uniforms: { face: { value: face }, edge: { value: edge }, roll: { value: 0 } },
    vertexShader: `attribute float side; varying vec2 u; varying vec3 n; varying vec3 w; varying float e; varying float hand;
      void main(){ u=uv; e=side; hand=position.x; mat3 m=mat3(modelMatrix); n=normalize(m*normal); w=normalize(m*vec3(position.xy,0.)+vec3(0.,0.,1e-3))*length(position.xy); gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform sampler2D face,edge; uniform float roll; varying vec2 u; varying vec3 n; varying vec3 w; varying float e; varying float hand;
      void main(){ vec3 N=normalize(n); vec3 c;
        if(e>.5){ float a=asin(clamp((u.y-.5)/.497,-1.,1.)), by=roll*sign(hand); vec2 gx=dFdx(u), gy=dFdy(u); c=textureGrad(edge,vec2(u.x,.5+.497*sin(clamp(a+by,-1.5707,1.5707))),gx,gy).rgb; }
        else c=texture2D(face,u).rgb;
        vec3 S=normalize(N+w*.16);
        float a=pow(max(dot(S,normalize(vec3(-.42,.3,1.))),0.),42.), b=pow(max(dot(S,normalize(vec3(.62,.12,1.))),0.),70.), lit=(1.-e)*(a*.5+b*.4);
        c*=mix(mix(vec3(.96,.88,.78),vec3(1.02),smoothstep(0.,.7,N.z)),vec3(1.02),e);
        c=mix(c,vec3(1.,.945,.7),clamp(lit,0.,1.)*.62);
        gl_FragColor=vec4(min(c,1.),1.); }`,
  }));
}
const SUN = new T.Vector3(-.34, .5, 1).normalize();
const makeStar = () => new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
  transparent: true, depthTest: false, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: { g: { value: 0 } },
  vertexShader: 'varying vec2 p; void main(){ p=position.xy; gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }',
  fragmentShader: `varying vec2 p; uniform float g;
    void main(){ vec2 q=abs(p); vec2 f=pow(max(1.-q,0.),vec2(2.6)); float ray=f.x*exp(-q.y*q.y*1500.)+f.y*exp(-q.x*q.x*1500.), d=dot(p,p), core=exp(-d*190.), halo=exp(-d*16.)*max(0.,1.-d)*.2;
      vec3 c=min((vec3(1.,.97,.86)*(ray*.95+core)+vec3(1.,.74,.3)*halo)*g,1.); gl_FragColor=vec4(c,max(c.r,max(c.g,c.b))); }`,
}));

export async function makeRibbon() {
  const canvas = document.createElement('canvas');
  const r = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  const load = async (src) => { const i = new Image(); i.src = src; await i.decode(); const t = new T.Texture(i); t.anisotropy = 8; t.needsUpdate = true; return t; };
  const [face, edge] = await Promise.all([load(faceUrl), load(edgeUrl)]);
  r.setPixelRatio(1); r.setClearColor(0, 0); r.setScissorTest(true);

  const scene = new T.Scene(), cam = new T.PerspectiveCamera(34, 1, .1, 200);
  const pos = new Float32Array((STEPS + 1) * 6), src = new Float32Array(pos.length), ix = [], C = ACROSS + 1, all = (STEPS + 1) * C, mesh = new Float32Array(all * 3), k = new Float32Array(all * 2);
  for (let i = 0; i <= STEPS; i++) for (let j = 0; j < C; j++) { const n = i * C + j; k[n * 2] = j / ACROSS; k[n * 2 + 1] = i / STEPS; if (i < STEPS && j < ACROSS) ix.push(n, n + 1, n + C, n + 1, n + C + 1, n + C); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(mesh, 3)); g.setAttribute('k', new T.BufferAttribute(k, 2)); g.setAttribute('wide', new T.BufferAttribute(new Float32Array(all), 1)); g.setIndex(ix);
  const mat = new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, transparent: true, side: T.DoubleSide, uniforms: { time: { value: 0 }, heat: { value: 0 }, seed: { value: 0 }, head: { value: 1 }, span: { value: new T.Vector2(0, 1) } } });
  const band = new T.Mesh(g, mat); band.frustumCulled = false; scene.add(band);
  const coin = makeCoin(face, edge), star = makeStar(); coin.scale.setScalar(RADIUS); star.renderOrder = 2; scene.add(coin, star);

  const V = () => new T.Vector3(), P = V(), D = V(), X = V(), U = V(), O = V(), basis = new T.Matrix4(), turn = new T.Quaternion(), N = V(), Y = new T.Vector3(0, 1, 0), tip = new T.Vector3(1, 0, 0);
  const curves = new Map();

  /* the ribbon as it lies at one moment. s: { time, head, px, py } */
  function lay(o, asp, s) {
    const L = o.path.length - 1;
    let c = curves.get(o); if (!c) { c = new T.CatmullRomCurve3(o.path.map(V), false, 'centripetal'); curves.set(o, c); }
    o.path.forEach(([x, y, d], i) => {
      const free = o.loose ? o.loose[i] : Math.sin(Math.PI * i / L), t = s.time * .55 + i * 1.7;
      const X0 = x + free * (.010 * Math.sin(t) + .045 * s.px), Y0 = y + free * (.012 * Math.cos(t * .83) + .045 * s.py);
      c.points[i].set((X0 * 2 - 1) * FOV * asp * d, (1 - Y0 * 2) * FOV * d, -d);
    });
    for (let i = 0; i <= STEPS; i++) {
      const u = i / STEPS, q = Math.min(L - 1e-4, u * L), a = Math.floor(q), f = q - a, e = f * f * (3 - 2 * f);
      c.getPoint(u, P); c.getTangent(u, D); X.crossVectors(P, D).normalize().applyAxisAngle(D, o.path[a][3] * (1 - e) + o.path[a + 1][3] * e);
      const w = .5 * (1 + o.flare * Math.pow(Math.max(0, s.head - u), 1.6));                // it opens out as it is left behind
      const n = i * 6; pos[n] = P.x - X.x * w; pos[n + 1] = P.y - X.y * w; pos[n + 2] = P.z - X.z * w; pos[n + 3] = P.x + X.x * w; pos[n + 4] = P.y + X.y * w; pos[n + 5] = P.z + X.z * w;
    }
    /* even out each edge, or the inside of a bend folds over itself */
    const m = o.soft || SOFT;
    for (let pass = 0; pass < 3; pass++) { src.set(pos); for (let a = 0; a < 6; a++) {
      const y0 = src[a], y1 = src[STEPS * 6 + a], at = (i) => (i < 0 ? 2 * y0 - src[-i * 6 + a] : i > STEPS ? 2 * y1 - src[(2 * STEPS - i) * 6 + a] : src[i * 6 + a]);
      let sum = 0; for (let i = -m; i <= m; i++) sum += at(i);
      for (let i = 0; i <= STEPS; i++) { pos[i * 6 + a] = sum / (2 * m + 1); sum += at(i + m + 1) - at(i - m); }
    } }
    const wide = g.attributes.wide;
    for (let i = 0; i <= STEPS; i++) {
      const n = i * 6, x = pos[n], y = pos[n + 1], z = pos[n + 2], dx = pos[n + 3] - x, dy = pos[n + 4] - y, dz = pos[n + 5] - z, w = Math.hypot(dx, dy, dz);
      for (let j = 0; j < C; j++) { const at = i * C + j, f = j / ACROSS; mesh[at * 3] = x + dx * f; mesh[at * 3 + 1] = y + dy * f; mesh[at * 3 + 2] = z + dz * f; wide.array[at] = w; }
    }
    g.attributes.position.needsUpdate = wide.needsUpdate = true;
  }
  const middle = (i, to) => { const n = i * 6; return to.set(pos[n] + pos[n + 3], pos[n + 1] + pos[n + 4], pos[n + 2] + pos[n + 5]).multiplyScalar(.5); };
  function stand(o, s) {                          // the coin, on the end of it
    const q = Math.min(STEPS, Math.max(4, s.head * STEPS)), i = Math.min(STEPS - 1, Math.floor(q)), f = q - i;
    middle(i, P).lerp(middle(i + 1, O), f); middle(i - 3, D).sub(P).negate().normalize();
    const n = i * 6; X.set(pos[n + 3] - pos[n], pos[n + 4] - pos[n + 1], pos[n + 5] - pos[n + 2]); X.addScaledVector(D, -X.dot(D)).normalize();
    U.crossVectors(X, D); if (U.dot(P) * (o.side || 1) > 0) { U.negate(); X.negate(); }
    /* standing, it never quite stops: it rocks a little, and that is what lets the light cross it */
    coin.quaternion.setFromRotationMatrix(basis.makeBasis(D, U, X)).multiply(turn.setFromAxisAngle(tip, s.rock)).multiply(turn.setFromAxisAngle(Y, s.rock * 1.6));
    coin.position.copy(P).addScaledVector(U, RADIUS); coin.material.uniforms.roll.value = s.roll % (TAU / 90);
    /* the star: on the part of the rim that is towards the sun, as it rocks into it */
    N.set(0, 0, 1).applyQuaternion(coin.quaternion); const face = N.z < 0 ? -1 : 1; N.multiplyScalar(face);
    O.copy(SUN).addScaledVector(N, -SUN.dot(N)).normalize(); const want = s.glint;
    star.position.copy(coin.position).addScaledVector(O, RADIUS * .96).addScaledVector(N, RADIUS * HALF); star.scale.setScalar(RADIUS * (.62 + .5 * want)); star.material.uniforms.g.value = want;
  }

  /* draw one view, w by h, into a 2D canvas the same size.
     zoom, x, y: the view is cropped as background-size and background-position would crop it.
     part: 'front' or 'back' of a path with a split */
  function draw(ctx, name, s, { zoom = 1, x = .5, y = .5, part } = {}) {
    const o = PATHS[name], w = ctx.canvas.width, h = ctx.canvas.height, asp = o.asp || 16 / 9;
    if (!w || !h) return;
    if (canvas.width < w || canvas.height < h) r.setSize(Math.max(canvas.width, w), Math.max(canvas.height, h), false);
    if (part !== 'front') { lay(o, asp, s); if (o.coin) stand(o, s); }
    const fw = Math.max(w, h * asp) * zoom, fh = fw / asp;
    cam.aspect = asp; cam.setViewOffset(fw, fh, (fw - w) * x, (fh - h) * y, w, h); cam.updateProjectionMatrix();
    mat.uniforms.time.value = s.time; mat.uniforms.heat.value = s.heat; mat.uniforms.seed.value = o.coin ? 1 : 0; mat.uniforms.head.value = s.head;
    mat.uniforms.span.value.set(part === 'back' ? o.split : 0, part === 'front' ? Math.min(o.split + .004, s.head) : s.head);
    coin.visible = Boolean(o.coin) && (!part || (s.head < o.split) === (part === 'front'));
    star.visible = coin.visible;
    r.setViewport(0, 0, w, h); r.setScissor(0, 0, w, h); r.clear(); r.render(scene, cam);
    ctx.clearRect(0, 0, w, h); ctx.drawImage(canvas, 0, canvas.height - h, w, h, 0, 0, w, h);
  }
  return { draw, destroy() { r.dispose(); r.forceContextLoss(); } };
}
