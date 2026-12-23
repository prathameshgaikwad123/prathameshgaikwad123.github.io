/* The arch of coins that opens Coin Jar (play/coin-jar.html).

   A loop of identical gold coins drifts along an arch, each floating and
   turning. Every coin hangs from its own place by its own elastic: pull one
   and it stretches, let go and it springs back, and no other coin moves.
   pourInto() sends them all into the jar (preloader/engine.js).

   Three.js draws them, and is loaded on demand from CoinJar.jsx, so no other
   page pays for it. The motion is worked out here rather than by a physics
   engine: a spring per coin is all it is, and it stays smooth at any frame
   rate. Units are CSS pixels, with the origin in the middle and y upwards. */

import * as T from 'three';
import { SFX } from '../preloader/sfx.js';

import faceUrl from './assets/coin-face.webp';
import edgeUrl from './assets/coin-edge.webp';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const rand = (a, b) => a + Math.random() * (b - a);

/* ---------- Feel: every number worth tuning is here ---------- */
const FEEL = {
  travel: 34,          // px per second along the arch
  spin: 0.85,          // radians per second, each coin's idle turn
  phase: Math.PI / 6,  // how far each coin's turn is ahead of its neighbour's
  hold: 9.5,           // strength of each coin's own elastic (rad/s): higher snaps back faster
  coinDamp: 0.4,       // lower bounces longer
  follow: 44,          // how closely a held coin tracks the hand
  letGo: 0.13,         // seconds for the elastic to take over after release, so it never jerks
  wind: 6.5,           // most extra spin a fast coin picks up (rad/s)
  slack: 240,          // px of stretch after which the elastic stops getting stronger
  gravity: 1900,
};

/* the site's own coin sounds; pan runs from -0.5 at the left edge to 0.5 at the right */
const at = (pan) => 350 + pan * 160;
const sound = {
  wake() { try { SFX.init(); SFX.resume(); } catch (e) { /* silent is fine */ } },
  tink(v, pan) { SFX.tink(v, at(pan)); },
  twang(v, pan) { SFX.twang(v, at(pan)); SFX.tink(v, at(pan)); },
};

/* Resolves to the arch, or to null if it was taken away while loading. Rejects when WebGL is not available. */
export async function mountArch(stage, { onPull = () => {}, signal } = {}) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const undo = [], gone = () => signal && signal.aborted;
  const on = (el, type, fn, opt) => { el.addEventListener(type, fn, opt); undo.push(() => el.removeEventListener(type, fn, opt)); };
  const canvas = document.createElement('canvas'); canvas.className = 'arch__coins'; canvas.setAttribute('aria-hidden', 'true');
  const clear = () => { undo.splice(0).reverse().forEach((f) => f()); canvas.remove(); };
  if (signal) signal.addEventListener('abort', clear, { once: true });
  if (gone()) return null;
  stage.appendChild(canvas);
  try { return await build(); } catch (e) { clear(); throw e; }

  async function build() {
    /* ---------- Renderer ---------- */
    const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
    undo.push(() => { renderer.dispose(); renderer.forceContextLoss(); });
    renderer.setClearColor(0, 0);
    const scene = new T.Scene(), CAM = 2600, camera = new T.PerspectiveCamera(30, 1, 100, 6000);

    /* ---------- One coin, radius 1, face towards +z ---------- */
    const HALF = 0.14, REED = 0.095;
    /* The surface is the Coin Jar artwork itself: the face un-tilted into a flat
       disc, the ridges taken from the side view. The side view was lit from above,
       so it is laid on by height, and the ridges keep that light as the coin turns. */
    function coinGeometry() {
      const F = .975;                                        // radius the face artwork covers
      const prof = [[0, .118], [.4, .118], [.735, .118], [.765, .112], [.8, .136], [.83, HALF], [F, HALF]];
      const seg = 128, pos = [], nor = [], uv = [], side = [], idx = [];
      const ring = (r, z, nr, nz, edge, across) => {
        for (let j = 0; j <= seg; j++) {
          const th = j / seg * TAU, c = Math.cos(th), s = Math.sin(th);
          pos.push(r * c, r * s, z); nor.push(nr * c, nr * s, nz); side.push(edge);
          if (edge) uv.push(across, .5 + s * .497); else uv.push(.5 + c * r / F * .492, .5 + s * r / F * .492);
        }
      };
      const strip = (from, rows, flip) => {
        for (let i = 0; i < rows - 1; i++) for (let j = 0; j < seg; j++) {
          const a = from + i * (seg + 1) + j, b = a + seg + 1;
          flip ? idx.push(a, a + 1, b, b, a + 1, b + 1) : idx.push(a, b, a + 1, b, b + 1, a + 1);
        }
      };
      let at = 0; const add = (rows, flip) => { strip(at, rows, flip); at += rows * (seg + 1); };
      for (const d of [1, -1]) { for (const [r, z] of prof) ring(r, z * d, 0, d, 0, 0); add(prof.length, d < 0); }
      for (const d of [1, -1]) { ring(F, HALF * d, .6, .8 * d, 1, .985); ring(1, REED * d, .95, .3 * d, 1, .81); add(2, d < 0); }
      ring(1, REED, 1, 0, 1, .79); ring(1, -REED, 1, 0, 1, .01); add(2, false);
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('side', new T.Float32BufferAttribute(side, 1)); g.setIndex(idx);
      return g;
    }
    const texture = async (src) => { const i = new Image(); i.src = src; await i.decode(); const t = new T.Texture(i); t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); t.needsUpdate = true; return t; };
    const [faceTex, edgeTex] = await Promise.all([texture(faceUrl), texture(edgeUrl)]);
    if (gone()) return null;
    const MAX = 40;
    const coins = new T.InstancedMesh(coinGeometry(), new T.ShaderMaterial({
      uniforms: { face: { value: faceTex }, edge: { value: edgeTex } },
      vertexShader: `attribute float front; attribute float side; varying vec2 u; varying vec3 n; varying vec3 w; varying float e;
        void main(){ u=uv; e=side; mat3 m=mat3(instanceMatrix); n=normalize(m*normal); vec4 q=instanceMatrix*vec4(position,1.); w=normalize(m*vec3(position.xy,0.)+vec3(0.,0.,1e-3))*length(position.xy);
          gl_Position=projectionMatrix*viewMatrix*q; gl_Position.z-=front*.01*gl_Position.w; }`,
      fragmentShader: `uniform sampler2D face,edge; varying vec2 u; varying vec3 n; varying vec3 w; varying float e;
        void main(){ vec3 N=normalize(n); vec3 c=e>.5?texture2D(edge,u).rgb:texture2D(face,u).rgb;
          // a soft light sweeps each face as it turns through the angle that catches it
          vec3 S=normalize(N+w*.16);
          float a=pow(max(dot(S,normalize(vec3(-.42,.3,1.))),0.),42.), b=pow(max(dot(S,normalize(vec3(.62,.12,1.))),0.),70.);
          float lit=(1.-e)*(a*.5+b*.4);
          c*=mix(mix(vec3(.96,.88,.78),vec3(1.02),smoothstep(0.,.7,N.z)),vec3(1.02),e);
          c=mix(c,vec3(1.,.945,.7),clamp(lit,0.,1.)*.62);
          gl_FragColor=vec4(min(c,1.),1.); }`,
    }), MAX);
    const front = new T.InstancedBufferAttribute(new Float32Array(MAX), 1); coins.geometry.setAttribute('front', front);
    coins.frustumCulled = false; scene.add(coins);

    /* ---------- Shadows. A tilted disc casts an ellipse, so each one is worked
       out exactly and softened with its distance from the wall. ---------- */
    const sA = new T.InstancedBufferAttribute(new Float32Array(MAX * 4), 4), sB = new T.InstancedBufferAttribute(new Float32Array(MAX * 3), 3);
    const shadowGeo = new T.InstancedBufferGeometry();
    shadowGeo.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    shadowGeo.setIndex([0, 1, 2, 0, 2, 3]); shadowGeo.setAttribute('a', sA); shadowGeo.setAttribute('b', sB);
    const shade = { value: 1 };                 // fades with the red: on the jar's black there is no wall to fall on
    const shadows = new T.Mesh(shadowGeo, new T.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { shade },
      vertexShader: `attribute vec4 a; attribute vec3 b; varying vec2 p; varying vec4 s;
        void main(){ vec2 e=a.zw+b.y; p=position.xy*e; s=vec4(a.zw,b.yz);
          float c=cos(b.x),n=sin(b.x); vec2 q=vec2(c*p.x-n*p.y,n*p.x+c*p.y)+a.xy;
          gl_Position=projectionMatrix*viewMatrix*vec4(q,0.,1.); }`,
      fragmentShader: `uniform float shade; varying vec2 p; varying vec4 s;
        void main(){ vec2 o=s.xy+s.z; float q=length(p/o), m=min(s.x,s.y); float v=1.-smoothstep(max(0.,(m-s.z)/(m+s.z)),1.,q);
          gl_FragColor=vec4(.24,0.,.045,v*s.w*shade); }`,
    }));
    shadows.frustumCulled = false; shadows.renderOrder = -1; scene.add(shadows);

    /* ---------- Glints ----------
       A small star where the light catches the bevel of the rim. It is not on a
       timer: it appears when a coin turns through the angle that reflects the light. */
    const gA = new T.InstancedBufferAttribute(new Float32Array(MAX * 4), 4), gB = new T.InstancedBufferAttribute(new Float32Array(MAX * 2), 2);
    const glintGeo = new T.InstancedBufferGeometry();
    glintGeo.setAttribute('position', shadowGeo.getAttribute('position')); glintGeo.setIndex(shadowGeo.getIndex());
    glintGeo.setAttribute('a', gA); glintGeo.setAttribute('b', gB);
    const glints = new T.Mesh(glintGeo, new T.ShaderMaterial({
      transparent: true, depthWrite: false, blending: T.CustomBlending,      // light is added to whatever is behind, page included
      blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor,
      vertexShader: `attribute vec4 a; attribute vec2 b; varying vec2 p; varying float g;
        void main(){ p=position.xy; g=b.x; gl_Position=projectionMatrix*viewMatrix*vec4(a.xy+p*a.w,a.z,1.); gl_Position.z-=(b.y*.01+.004)*gl_Position.w; }`,
      fragmentShader: `varying vec2 p; varying float g;
        void main(){ vec2 q=abs(p); vec2 f=pow(max(1.-q,0.),vec2(2.6));
          float ray=f.x*exp(-q.y*q.y*1500.)+f.y*exp(-q.x*q.x*1500.), d=dot(p,p);
          float core=exp(-d*190.), halo=exp(-d*16.)*max(0.,1.-d)*.2;
          gl_FragColor=vec4((vec3(1.,.97,.86)*(ray*.95+core)+vec3(1.,.74,.3)*halo)*g,0.); }`,
    }));
    glints.frustumCulled = false; glints.renderOrder = 1; scene.add(glints);
    const SUN = new T.Vector3(-.34, .5, 1).normalize();

    /* ---------- The arch ----------
       A fixed curve. Each coin hangs from its own place on it by its own elastic,
       and nothing joins one coin to another: pulling one cannot move the rest. */
    let W = 1, H = 1, D = 60, Z0 = 60, R = 1, TH = 1, TOP = 0, LEN = 1, N = 0, travel = 0, time = 0;
    const list = [];
    const archX = (s) => R * Math.sin((s * 2 - 1) * TH), archY = (s) => TOP - R * (1 - Math.cos((s * 2 - 1) * TH));
    function resize() {
      const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return;
      const ratio = Math.min(devicePixelRatio || 1, 2);
      if (pour || (w === W && h === H && ratio === renderer.getPixelRatio())) return;
      const was = list.map((k) => [k.x - archX(k.s), k.y - archY(k.s)]);
      if (held) drop();
      W = w; H = h;
      renderer.setPixelRatio(ratio); renderer.setSize(W, H, false);
      D = clamp(Math.min(W * .064, H * .125), 50, 116); Z0 = D * .95;
      camera.aspect = W / H; camera.fov = 2 * Math.atan(H / 2 / CAM) * 180 / Math.PI; camera.position.z = CAM + Z0; camera.updateProjectionMatrix();
      const c = W / 2 + D * 1.3, S = Math.min(c * (W < H ? .62 : .5), H * .4);
      R = (c * c + S * S) / (2 * S); TH = Math.asin(Math.min(1, c / R)); TOP = H * (W < H ? .16 : .19); LEN = R * 2 * TH;
      const n = clamp(Math.round(LEN / (D * 1.36)), 6, MAX);
      const fresh = n !== N;
      if (fresh) {
        N = n; list.length = 0;
        for (let i = 0; i < N; i++) list.push({ i, s: 0, x: 0, y: 0, z: Z0, vx: 0, vy: 0, vz: 0, turn: 0, w: 0, lx: 0, ly: 0, lvx: 0, lvy: 0, lift: 0, seed: Math.random() * TAU, late: false, glint: 0, layer: 0, grip: 1, size: 1, fall: null, q: new T.Quaternion() });
      }
      list.forEach((k, i) => { if (fresh) { k.s = (k.i / N + travel) % 1; seat(k); } else { k.x = archX(k.s) + was[i][0]; k.y = archY(k.s) + was[i][1]; } });
      coins.count = N; shadowGeo.instanceCount = glintGeo.instanceCount = N;
    }
    function seat(k) { k.late = false; k.grip = 1; k.layer = 0; k.x = archX(k.s); k.y = archY(k.s) + (calm.matches ? 0 : D * .075 * Math.sin(time * 1.25 - k.i * .85)); k.z = Z0; k.lift = 0; k.vx = k.vy = k.vz = 0; }

    /* ---------- Hand ---------- */
    let held = null, over = null, moved = 0, pid = null, mouse = null;
    const hand = { x: 0, y: 0, ox: 0, oy: 0, hx: 0, hy: 0 };
    const toWorld = (e) => { const r = stage.getBoundingClientRect(); return [e.clientX - r.left - W / 2, H / 2 - (e.clientY - r.top)]; };
    function coinAt(x, y, touch) {
      let best = null, bd = Math.max(D * .62, touch ? 38 : 30);
      for (const k of list) { const f = CAM / (CAM + Z0 - k.z), d = Math.hypot(k.x * f - x, k.y * f - y); if (d < bd) { bd = d; best = k; } }
      return best;
    }
    on(stage, 'pointerdown', (e) => {
      sound.wake();
      if (pour || held || e.button) return;
      const [x, y] = toWorld(e), k = coinAt(x, y, e.pointerType !== 'mouse'); if (!k) return;
      e.preventDefault(); stage.setPointerCapture(e.pointerId); pid = e.pointerId;
      k.layer = 0; k.layer = 1 + Math.max(...list.map((o) => o.layer)); if (k.layer > 60) k.layer = 60;
      held = k; moved = 0; hand.x = x; hand.y = y; hand.ox = k.x - x; hand.oy = k.y - y;
      hand.hx = archX(k.s); hand.hy = archY(k.s);
      stage.classList.add('is-held'); onPull();
    }, true);
    on(stage, 'pointermove', (e) => {
      const [x, y] = toWorld(e);
      if (held && e.pointerId === pid) { moved += Math.hypot(x - hand.x, y - hand.y); hand.x = x; hand.y = y; return; }
      if (e.pointerType === 'mouse') mouse = [x, y];
    });
    on(stage, 'pointerleave', () => { mouse = over = null; stage.classList.remove('is-over'); });
    on(stage, 'contextmenu', (e) => e.preventDefault());
    for (const t of ['pointerup', 'click', 'keydown']) on(window, t, () => sound.wake(), true);    // phones only allow sound from these
    let eatClick = false;
    function drop() {
      if (!held) return; const k = held; held = null; stage.classList.remove('is-held');
      const sp = Math.hypot(k.vx, k.vy); if (sp > 2600) { k.vx *= 2600 / sp; k.vy *= 2600 / sp; }
      const pull = Math.hypot(k.x - archX(k.s), k.y - archY(k.s));
      if (moved < 6) { k.grip = 1; k.vy -= 420; k.w += 4; sound.tink(.6, k.x / W); }
      else { sound.twang(clamp(pull / 260, .1, 1), k.x / W); }
      eatClick = true; setTimeout(() => { eatClick = false; }, 0);
    }
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) on(stage, t, (e) => { if (e.pointerId === pid) drop(); });

    /* ---------- One physics step ---------- */
    function step(dt) {
      time += dt;
      if (pour) stepPour(dt);
      if (!calm.matches) travel = (travel + dt * FEEL.travel / LEN) % 1;      // the loop never waits for the hand
      for (const k of list) {
        const s = (k.i / N + travel) % 1;
        if (s < k.s - .5 && !k.late) {
          // its place has gone round to the start; a coin still out on its elastic leaves by the near side first
          k.s = s; if (k === held || Math.hypot(k.x - archX(1), k.y - archY(1)) > D) k.late = true; else seat(k);
        }
        if (k.late) { k.s = 1.02; if (k !== held && k.x > W / 2 + D * .7) { k.s = s; seat(k); } } else k.s = s;
      }

      if (held) {
        const k = held, w = FEEL.follow, f = (CAM + Z0 - k.z) / CAM;
        const dx = (hand.x + hand.ox) * f - hand.hx, dy = (hand.y + hand.oy) * f - hand.hy;
        const d = Math.hypot(dx, dy) || 1, max = H * .95, g = max * (1 - Math.exp(-d / max)) / d;   // stiffer the further it goes
        k.grip = 0;
        k.vx += dt * (w * w * (hand.hx + dx * g - k.x) - 2 * w * k.vx); k.vy += dt * (w * w * (hand.hy + dy * g - k.y) - 2 * w * k.vy);
        k.x += dt * k.vx; k.y += dt * k.vy;
      }

      const hold = FEEL.hold ** 2, drag = 2 * FEEL.coinDamp * FEEL.hold * (calm.matches ? 2.5 : 1), live = calm.matches ? 0 : 1;
      for (const k of list) {
        if (k.fall && k.fall.t > 0) continue;
        // size of the swing, which fades evenly: distance alone drops to zero each time a coin passes its place
        const sp = Math.hypot(k.vx, k.vy), swing = Math.hypot(k.x - archX(k.s), k.y - archY(k.s), sp / FEEL.hold), away = clamp((swing / D - .25) / .9, 0, 1);
        if (k !== held && swing < D * .25) k.layer = 0;
        const lift = k === held ? D * .9 : Math.max(D * .9 * away * away * (3 - 2 * away), k === over && !held ? D * .28 : 0);
        k.lift += (lift - k.lift) * (1 - Math.exp(-dt * 9));
        if (k !== held) {
          k.grip = Math.min(1, k.grip + dt / FEEL.letGo); const grip = k.grip * k.grip * (3 - 2 * k.grip);
          const bob = live * D * .075, t = time * 1.25 - k.i * .85;
          const dx = archX(k.s) + bob * .35 * Math.cos(t * .8 + k.seed) - k.x, dy = archY(k.s) + bob * Math.sin(t) + FEEL.gravity / hold - k.y;
          const m = 1 / Math.sqrt(1 + (dx * dx + dy * dy) / (FEEL.slack * FEEL.slack));    // a hard pull flies back rather than snapping
          const c = drag * (.25 + .75 * m);
          const th = (k.s * 2 - 1) * TH, go = calm.matches || k.late ? 0 : FEEL.travel;       // drag is against its moving place, so it never trails behind
          k.vx += dt * grip * (hold * m * dx - c * (k.vx - go * Math.cos(th))); k.vy += dt * grip * (hold * m * dy - c * (k.vy + go * Math.sin(th)) - FEEL.gravity);
          k.x += dt * k.vx; k.y += dt * k.vy;
        }
        const zt = Z0 + k.lift + live * D * .06 * Math.sin(time * .9 + k.seed);
        k.vz += dt * (220 * (zt - k.z) - 28 * k.vz); k.z += dt * k.vz;

        // turning: moving fast winds a coin up; afterwards it eases back into step with the rest
        const push = Math.sign(k.w || k.vx || 1) * FEEL.wind * Math.tanh(Math.max(0, sp - 90) * .0011);
        if (Math.abs(push) > Math.abs(k.w)) k.w += (push - k.w) * (1 - Math.exp(-dt * 7));
        const slow = Math.exp(-Math.abs(k.w) / 2.2);
        k.w += dt * (-(1.5 + 3.2 * slow) * k.w + 3.5 * slow * -Math.sin(2 * k.turn)); k.turn += dt * k.w;

        // leaning into its own speed
        const kx = -.42 * Math.tanh(k.vy * .0009), ky = .42 * Math.tanh(k.vx * .0009);
        k.lvx += dt * (190 * (kx - k.lx) - 24 * k.lvx); k.lvy += dt * (190 * (ky - k.ly) - 24 * k.lvy); k.lx += dt * k.lvx; k.ly += dt * k.lvy;
      }

    }

    /* ---------- Into the jar ----------
       Every coin dips, leaps, gathers over the mouth of the jar and is handed to
       the jar's own physics at the height, speed and size it arrives with. */
    let pour = null;
    function pourInto(jar, { onCoin, onDone }) {
      if (pour) return; drop(); over = null; stage.classList.remove('is-over');
      const g = 2400, floor = H / 2 - jar.enter, order = list.filter((k) => Math.abs(k.x) < W / 2 + D * .5).sort((a, b) => Math.abs(a.x) - Math.abs(b.x));
      for (const k of list) if (!order.includes(k)) { k.size = 0; k.fall = { t: 1, done: true }; }
      order.forEach((k, i) => {
        k.layer = i + 1;
        k.fall = { t: -.05 - i * .055, dip: .2, i, x: 0, y: 0, z: 0, tx: jar.x - W / 2 + rand(-.26, .26) * jar.w, g, floor, size: jar.coin / D };
      });
      pour = { t: 0, left: order.length, onCoin, onDone };
    }
    function stepPour(dt) {
      pour.t += dt; shade.value = Math.max(0, 1 - pour.t / .45);
      for (const k of list) {
        const f = k.fall; if (f.done) continue;
        const was = f.t; f.t += dt; if (f.t <= 0) continue;
        if (was <= 0) {
          const y1 = k.y - D * .22, top = Math.max(y1 + D * .5, f.floor + D * 1.1);
          Object.assign(f, { x: k.x, y: k.y, z: k.z, v: Math.sqrt(2 * f.g * (top - y1)) }); f.air = f.v / f.g + Math.sqrt(2 * (top - f.floor) / f.g);
          sound.tink(.25, k.x / W);
        }
        const p = Math.min(1, f.t / f.dip), a = f.t - f.dip, e = clamp(a / f.air, 0, 1), s = e * e * (3 - 2 * e);
        k.y = a <= 0 ? f.y - D * .22 * p * p * (3 - 2 * p) : f.y - D * .22 + f.v * a - f.g * a * a / 2;
        k.x = f.x + (f.tx - f.x) * s; k.z = f.z + (Z0 - f.z) * s; k.size = 1 + (f.size - 1) * s;
        k.turn += dt * 5 * p; k.lx *= 1 - dt * 4; k.ly *= 1 - dt * 4;
        if (a >= f.air) {
          f.done = true; k.size = 0; pour.left--;
          pour.onCoin(k.x + W / 2, H / 2 - k.y, f.g * a - f.v, Math.acos(Math.min(1, Math.abs(ez.copy(Zv).applyQuaternion(k.q).z))));
        }
      }
      if (!pour.left && !pour.over) { pour.over = true; pour.onDone(); }
    }

    /* ---------- Draw ---------- */
    const X = new T.Vector3(1, 0, 0), Y = new T.Vector3(0, 1, 0), Zv = new T.Vector3(0, 0, 1), q1 = new T.Quaternion(), q2 = new T.Quaternion(), M = new T.Matrix4(), P = new T.Vector3(), SC = new T.Vector3(), ex = new T.Vector3(), ey = new T.Vector3(), ez = new T.Vector3();
    const LX = .03, LY = -.32;         // where the light throws a shadow, per px of height
    function draw(dt = 0) {
      for (const k of list) {
        const r = Math.max(.001, D / 2 * k.size);
        const roll = clamp((1 - k.s * 2) * TH, -1.1, 1.1) * .85;
        k.q.setFromAxisAngle(X, k.lx); k.q.multiply(q1.setFromAxisAngle(Y, k.ly)); k.q.multiply(q1.setFromAxisAngle(Zv, roll));
        k.q.multiply(q2.setFromAxisAngle(X, .2 + .07 * Math.sin(time * .7 + k.seed)));
        k.q.multiply(q2.setFromAxisAngle(Y, k.i * FEEL.phase + time * FEEL.spin * (calm.matches ? 0 : 1) + k.turn));
        front.array[k.i] = k.layer; P.set(k.x, k.y, k.z); SC.setScalar(r); M.compose(P, k.q, SC); coins.setMatrixAt(k.i, M);

        ex.copy(X).applyQuaternion(k.q); ey.copy(Y).applyQuaternion(k.q); ez.copy(Zv).applyQuaternion(k.q);
        // the point of the visible rim that faces the light most squarely, and how squarely
        const d = ez.z < 0 ? -1 : 1, hx = SUN.dot(ex), hy = SUN.dot(ey), hz = SUN.dot(ez) * d, hl = Math.hypot(hx, hy) || 1;
        const hit = clamp((.6 * hl + .8 * hz - .972) / .026, 0, 1), want = hit * hit * (3 - 2 * hit);
        k.glint += (want - k.glint) * (1 - Math.exp(-dt * 16));                // eased, so a fast spin shimmers rather than strobes
        P.copy(ex).multiplyScalar(hx / hl * .955).addScaledVector(ey, hy / hl * .955).addScaledVector(ez, d * HALF).multiplyScalar(r);
        gA.setXYZW(k.i, k.x + P.x, k.y + P.y, k.z + P.z, r * (.42 + .4 * k.glint)); gB.setXY(k.i, k.size ? k.glint : 0, k.layer);
        let a = 0, b = 0, c = 0;
        for (const [v, m] of [[ex, r], [ey, r], [ez, r * HALF]]) { const px = (v.x + v.z * LX) * m, py = (v.y + v.z * LY) * m; a += px * px; b += px * py; c += py * py; }
        const t = (a + c) / 2, g = Math.sqrt(Math.max(0, (a - c) * (a - c) / 4 + b * b)), e1 = Math.sqrt(t + g), e2 = Math.sqrt(Math.max(1, t - g));
        const soft = r * .1 + k.z * .25, o = k.i;
        sA.setXYZW(o, k.x + k.z * LX, k.y + k.z * LY, e1, e2);
        sB.setXYZ(o, .5 * Math.atan2(2 * b, a - c), soft, !k.size ? 0 : .34 * clamp(1.3 - k.z / D * .32, .4, 1) * clamp(.45 + e2 / soft * .55, 0, 1));
      }
      coins.instanceMatrix.needsUpdate = front.needsUpdate = gA.needsUpdate = gB.needsUpdate = sA.needsUpdate = sB.needsUpdate = true;
      renderer.render(scene, camera);
    }

    /* ---------- Run ---------- */
    let then = 0, raf = 0;
    function frame(now) {
      raf = requestAnimationFrame(frame);
      const dt = clamp((now - then) / 1000, 0, .05); then = now; if (!dt) return;
      if (mouse && !held) { over = coinAt(mouse[0], mouse[1]); stage.classList.toggle('is-over', !!over); }
      const n = Math.ceil(dt * 240); for (let i = 0; i < n; i++) step(dt / n);     // exactly the time that passed, on any refresh rate
      draw(dt);
    }
    const refit = () => { resize(); draw(); };      // redrawn at once: resizing a canvas blanks it
    refit(); on(window, 'resize', refit);
    const ro = new ResizeObserver(refit); ro.observe(stage); undo.push(() => ro.disconnect(), () => cancelAnimationFrame(raf));
    raf = requestAnimationFrame((t) => { then = t; raf = requestAnimationFrame(frame); });
    return {
      pourInto,
      destroy: clear,
      /* "Play" can sit under a coin: a pull that ends over it is not a press */
      get busy() { return !!(eatClick || held); },
    };
  }
}
