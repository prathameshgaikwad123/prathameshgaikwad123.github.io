/* One throw. A coin's edge is made of ridges; roll it away, and each ridge leaves a line
   of light behind it. That ribbon is the picture in every card (play/coin-cards.html).

   There is one WebGL canvas for the page, never seen. Each card asks for its own view and
   is given a copy, so twelve cards cost one context.

   A path is a list of [x, y, far, turn]: a place on the card, 0 to 1 from the top left; how
   far away it is; and how much the ribbon is turned from facing us there. */

import * as T from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import faceUrl from './coin-face.webp';

const STEPS = 360, ACROSS = 8, SOFT = 14;             // slices along the ribbon and across it, and how far each edge is evened out
const FOV = Math.tan(34 * Math.PI / 360), TAU = Math.PI * 2;
const RADIUS = 2.5, THICK = .96;

export const PATHS = {
  fan: { flare: 4.6, path: [[.30, 1.75, 2.4, 0], [.38, 1.05, 4, 0], [.52, .62, 8, .05], [.60, .30, 15, .1], [.58, .05, 26, .1], [.54, -.12, 40, 0]] },
  arch: { flare: 3.2, path: [[-.25, 1.5, 3.6, 0], [.02, .82, 5.5, .1], [.30, .34, 9, .2], [.62, .18, 14, .25], [.88, .34, 19, .2], [.98, .72, 25, .2], [.99, 1.2, 32, 0]] },
  sweep: { flare: 3.2, path: [[1.4, 1.2, 3, 0], [.95, .86, 5, 0], [.55, .70, 8, .1], [.25, .46, 13, .2], [.20, .16, 19, .2], [.45, -.1, 27, 0], [.7, -.3, 34, 0]] },
  tall: { asp: 1000 / 1400, flare: 3.4, path: [[.2, 1.5, 2.6, 0], [.42, 1.02, 4, 0], [.66, .66, 8, .1], [.55, .36, 14, .2], [.30, .14, 21, .15], [.34, -.15, 30, 0]] },
  /* these two end in the coin. side: which face of the ribbon it runs on, 1 for ours and -1 for the far one */
  roll: { flare: 2.4, coin: true, path: [[-.3, 1.25, 4.4, 0], [.05, .94, 7, 0], [.35, .82, 12, .1], [.60, .70, 18, .3], [.72, .50, 25, .8], [.79, .42, 31, 1.0]] },
  /* through the nought of 2027: in front of the figures up to 'split', behind them after it. Only its ends may stray */
  year: { flare: 1.7, coin: true, soft: 10, split: .597, side: -1, loose: [1, 1, .6, 0, 0, 0, .25, .5], path: [[1.25, 1.45, 4, .1], [.92, 1.0, 6.5, .1], [.62, .86, 10, 0], [.455, .76, 14, -.3], [.394, .52, 18, .1], [.425, .24, 23, .7], [.58, .155, 28, .8], [.76, .235, 36, .9]] },
};

/* 'across' is carried with the ribbon's width and divided by it again, or the rails turn saw-toothed where it narrows */
const VERT = 'attribute vec2 k; attribute float wide; varying vec3 q; void main(){ q=vec3(k.x*wide,wide,k.y); gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }';
const FRAG = `varying vec3 q; uniform float time,heat,seed,head; uniform vec2 span;
  float h(float n){ return fract(sin(n*127.1+3.7)*43758.5453); }
  // how much there is of each red: mostly the house red, a few hot, very few pale
  vec3 ink(float n){ float r=h(n);
    return r<.26?vec3(.30,.012,.045):r<.55?vec3(.80,.045,.13):r<.75?vec3(1.,.13,.17):r<.88?vec3(1.,.42,.36):vec3(1.,.84,.80); }
  void main(){ vec2 u=vec2(q.x/q.y,q.z);
    if(u.y<span.x||u.y>span.y) discard;
    float x=(u.x+.011*sin(u.x*31.+1.)+.007*sin(u.x*57.))*20., w=fwidth(x), n=floor(x), p=fract(x);
    vec3 c=ink(n);
    // light running along the rail, away from us
    float run=fract(u.y*(.9+h(n+2.)*.8)-time*.10*(.45+h(n+9.)*.9)+h(n+5.)), comet=smoothstep(0.,.75,run)*smoothstep(1.,.93,run);
    // each rail is a ridge: lit on one shoulder, dark on the other
    float ridge=mix(1.,.72+.42*smoothstep(1.,.05,p),smoothstep(.55,.12,w));
    float level=(.60+(.62+.25*heat)*comet)*ridge;
    vec3 lit=c*level*mix(vec3(1.,.42,.42),vec3(1.),smoothstep(.35,1.1,level))+vec3(1.,.55,.45)*pow(comet,5.)*(.36+.3*heat)*ridge;
    lit+=vec3(1.,.75,.68)*exp(-pow((p-.16)/.07,2.))*.42*comet*smoothstep(.3,.08,w);
    float e=max(w,.02)*1.2, gap=smoothstep(0.,e,p-.03)*smoothstep(0.,e,.97-p);
    lit=mix(vec3(.07,.004,.014),lit,mix(gap,.86,smoothstep(.25,.8,w)));
    lit+=vec3(1.,.5,.4)*.8*exp(-(head-u.y)*34.)*seed;                 // hottest just behind whatever is drawing it
    lit+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)*.04;
    float f=fwidth(u.x)*1.3; gl_FragColor=vec4(lit,smoothstep(0.,f,u.x)*smoothstep(0.,f,1.-u.x));
  }`;

/* the coin, its axle along z */
function makeCoin(face, env) {
  const coin = new T.Group(), h = THICK / 2, b = .03 * RADIUS, N = 90, seg = N * 8, pos = [], col = [], idx = [];
  const gold = (o) => new T.MeshStandardMaterial({ metalness: .35, roughness: .32, envMap: env, envMapIntensity: .55, ...o });
  for (const s of [1, -1]) { const m = new T.Mesh(new T.CircleGeometry(RADIUS - b, 128), gold({ map: face })); m.position.z = h * s; if (s < 0) m.rotation.y = Math.PI; coin.add(m); }
  const rows = [[RADIUS - b, h], [RADIUS, h - b], [RADIUS, h - b - .001], [RADIUS, -h + b + .001], [RADIUS, -h + b], [RADIUS - b, -h]];
  rows.forEach(([q, z], i) => { for (let j = 0; j <= seg; j++) {
    const a = j / seg * TAU, cut = i === 2 || i === 3 ? (.5 + .5 * Math.cos(a * N)) ** 2 : 0, r = q * (1 - .02 * cut), c = 1 - .62 * cut;
    pos.push(r * Math.cos(a), r * Math.sin(a), z); col.push(c, c * .94, c * .8);
  } });
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, c = a + seg + 1; idx.push(a, c, a + 1, c, c + 1, a + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  coin.add(new T.Mesh(g, gold({ color: 0xf2b83a, vertexColors: true, side: T.DoubleSide, metalness: .55 })));
  return coin;
}

export async function makeRibbon() {
  const canvas = document.createElement('canvas');
  const r = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  const face = await new T.TextureLoader().loadAsync(faceUrl);
  face.colorSpace = T.SRGBColorSpace; face.anisotropy = 8; face.repeat.set(.984, .984); face.offset.set(.008, .008);
  r.setPixelRatio(1); r.setClearColor(0, 0); r.setScissorTest(true);
  const pm = new T.PMREMGenerator(r), env = pm.fromScene(new RoomEnvironment(), .03).texture; pm.dispose();

  const scene = new T.Scene(), cam = new T.PerspectiveCamera(34, 1, .1, 200);
  const pos = new Float32Array((STEPS + 1) * 6), src = new Float32Array(pos.length), ix = [], C = ACROSS + 1, all = (STEPS + 1) * C, mesh = new Float32Array(all * 3), k = new Float32Array(all * 2);
  for (let i = 0; i <= STEPS; i++) for (let j = 0; j < C; j++) { const n = i * C + j; k[n * 2] = j / ACROSS; k[n * 2 + 1] = i / STEPS; if (i < STEPS && j < ACROSS) ix.push(n, n + 1, n + C, n + 1, n + C + 1, n + C); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(mesh, 3)); g.setAttribute('k', new T.BufferAttribute(k, 2)); g.setAttribute('wide', new T.BufferAttribute(new Float32Array(all), 1)); g.setIndex(ix);
  const mat = new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, transparent: true, side: T.DoubleSide, uniforms: { time: { value: 0 }, heat: { value: 0 }, seed: { value: 0 }, head: { value: 1 }, span: { value: new T.Vector2(0, 1) } } });
  const band = new T.Mesh(g, mat); band.frustumCulled = false; scene.add(band);
  const coin = makeCoin(face, env); scene.add(coin);
  scene.add(new T.AmbientLight(0xffffff, .55));
  const key = new T.DirectionalLight(0xfff0dc, 1.5); key.position.set(-6, 9, 12); const warm = new T.DirectionalLight(0xff2030, 1.6); warm.position.set(3, -4, 6); scene.add(key, warm);

  const V = () => new T.Vector3(), P = V(), D = V(), X = V(), U = V(), O = V(), basis = new T.Matrix4(), turn = new T.Quaternion(), Z = new T.Vector3(0, 0, 1);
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
    coin.quaternion.setFromRotationMatrix(basis.makeBasis(D, U, X)).multiply(turn.setFromAxisAngle(Z, -s.roll)); coin.position.copy(P).addScaledVector(U, RADIUS);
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
    r.setViewport(0, 0, w, h); r.setScissor(0, 0, w, h); r.clear(); r.render(scene, cam);
    ctx.clearRect(0, 0, w, h); ctx.drawImage(canvas, 0, canvas.height - h, w, h, 0, 0, w, h);
  }
  return { draw, destroy() { r.dispose(); r.forceContextLoss(); } };
}
