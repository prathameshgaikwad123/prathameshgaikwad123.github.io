/* The gold coin: its shape, its gold, the shadow it throws and the glint on its
   rim. Everything on the site that shows the 3D coin draws it from here.
   Where the coins are, and how they move, is arch.js. */

import * as T from 'three';

import faceUrl from './assets/coin-face.webp';
import edgeUrl from './assets/coin-edge.webp';
import largeUrl from './assets/coin-face-large.webp';
import ridgesUrl from './assets/coin-ridges.webp';
import struckUrl from './assets/coin-struck.webp';
import headsUrl from './assets/coin-heads.webp';
import tailsUrl from './assets/coin-tails.webp';
import raysUrl from './assets/coin-rays.webp';
import oldUrl from './assets/coin-26.webp';
import newUrl from './assets/coin-27.webp';

/* the two sides of the struck coin */
const SIDES = { play: [headsUrl, tailsUrl], rays: [raysUrl, raysUrl], years: [oldUrl, newUrl] };

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* the most coins one scene can hold */
export const MAX = 40;

/* ---------- One coin, radius 1, face towards +z ---------- */
const HALF = 0.14, REED = 0.095;
/* The surface is the Coin Jar artwork itself: the face un-tilted into a flat
   disc, the ridges taken from the side view. The side view was lit from above,
   so it is laid on by height, and the ridges keep that light as the coin turns. */
function coinGeometry(fine, medal) {
  const F = .975;                                        // radius the face artwork covers
  const prof = medal ? [[0, HALF], [.5, HALF], [F, HALF]] : fine ? [[0, .118], [.4, .118], [.765, .118], [.79, .112], [.825, .136], [.85, HALF], [F, HALF]]
    : [[0, .118], [.4, .118], [.735, .118], [.765, .112], [.8, .136], [.83, HALF], [F, HALF]];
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

/* ---------- The coin seen close to ----------
   coin-edge.webp is soft once a coin is wider than a hand, and its ridges bunch
   up at the top and bottom of the picture. Close to, the rim is made instead of
   the twenty sharp ridges from the middle of that picture, repeated all the way
   round. Which of them is shown depends on how high it is, so the light keeps
   still while the ridges travel under it. */
const RIDGES = `
  uniform sampler2D ridges; varying vec3 o; varying vec2 up; varying float ro;
  const float STEP=6.2831853/90.;
  float tile(float a){ float x=asin(clamp(cos(a)*up.x+sin(a)*up.y,-1.,1.))/STEP+10.; return 19.-abs(mod(x,38.)-19.); }
  // ridge number j, at p of the way across it
  vec3 ridge(float x,float j,float p,vec2 gx,vec2 gy){
    float mid=(j+.5)*STEP-ro; if(cos(mid)*up.y<sin(mid)*up.x) p=1.-p;
    float t=tile(mid), i=floor(t); p=clamp(p,.015,.985);
    return mix(textureGrad(ridges,vec2(x,(i+p)/20.),gx,gy).rgb,textureGrad(ridges,vec2(x,(i+1.+p)/20.),gx,gy).rgb,smoothstep(.36,.64,t-i));
  }
  vec3 rim(vec2 u){
    float a=atan(o.y,o.x), cell=(a+ro)/STEP, p=fract(cell), j=floor(cell);
    float r2=dot(o.xy,o.xy)*STEP*20.;
    vec2 gx=vec2(dFdx(u.x),(o.x*dFdx(o.y)-o.y*dFdx(o.x))/r2), gy=vec2(dFdy(u.x),(o.x*dFdy(o.y)-o.y*dFdy(o.x))/r2);
    if(u.x>.8) return mix(textureGrad(ridges,vec2(u.x,tile(a)/20.),gx,gy).rgb,vec3(.95,.77,.36),.5);      // the plain bevel beside them
    vec3 c=ridge(u.x,j,p,gx,gy);
    float side=p<.5?-1.:1., near=min(p,1.-p)/max(20.*length(vec2(gx.y,gy.y)),1e-5);       // px to the next ridge: the joint is shared
    return near<1.?mix(c,ridge(u.x,j+side,p<.5?1.:0.,gx,gy),.5-.5*near):c;
  }`;

/* Letters struck into the face: the slope of their walls in red and green, their
   depth in blue. The walls turn the light, so they flash as the coin moves. */
const STRUCK = `
  uniform sampler2D relief; varying vec3 tx; varying vec3 ty;
  vec3 strike(vec3 c,inout vec3 N){
    float s=o.z<0.?-1.:1.; vec3 h=texture2D(relief,.5+.5*vec2(o.x*s,o.y)/.575).rgb; vec2 g=(h.rg-.5)*2.;
    vec3 L=normalize(vec3(-.5,.72,.55)), M=normalize(N+1.25*(g.x*s*tx-g.y*ty));
    float d=dot(M,L)-dot(N,L); N=normalize(mix(N,M,.55));
    c*=mix(vec3(1.),vec3(.76,.60,.28),h.b);
    c=mix(c,vec3(.36,.17,.02),clamp(-d*1.05,0.,.85));        // walls in shade go to deep gold, not to black
    return c*(1.+max(d,0.)*.55)+vec3(1.,.86,.5)*max(d,0.)*.22;
  }`;

/* ---------- The struck coin ----------
   The other coins are photographs of gold with their light in them. This one is a
   shape: rays, beads, words round the edge, and a different side to turn over to. Its
   light is worked out as it moves, from a room of soft lamps the colour of the card it
   is on, or from a single lamp held over it. coin-heads.webp and coin-tails.webp hold
   its slopes in red and green, and how deep each place lies in blue. */
const MEDAL = `
  uniform sampler2D heads,tails; uniform vec3 room; uniform float studio; uniform vec4 lamp; uniform float reach;
  varying vec2 u; varying float e; varying vec3 n; varying vec3 o; varying vec3 at; varying vec3 tx; varying vec3 ty; varying vec3 tz; varying float ro;
  const float STEP=6.2831853/90.;
  float soft(vec3 d,vec3 c,vec2 s,float k){ vec3 r=normalize(cross(vec3(0.,1.,0.),c)), v=cross(c,r); float f=dot(d,c); vec2 q=abs(vec2(dot(d,r),dot(d,v))/max(f,.05))-s;
    return f<=0.?0.:(1.-smoothstep(-k,k,q.x))*(1.-smoothstep(-k,k,q.y)); }
  float around(vec3 d){
    float c=.10+.16*smoothstep(-.5,.9,d.y);
    c+=1.9*soft(d,normalize(vec3(-.62,.62,.62)),vec2(.42,.34),.22);        // the big lamp, up on the left
    c+=.95*soft(d,normalize(vec3(.95,.06,.42)),vec2(.16,.9),.14);         // a tall one on the right
    c+=.6*soft(d,normalize(vec3(-.12,-.72,.55)),vec2(.95,.10),.12);         // a strip below
    c+=.50*soft(d,normalize(vec3(-.10,.22,1.)),vec2(.30,.24),.55);
    return c;
  }
  // how bright it is decides which gold it is: brown in the shade, then deep, then pale, then nearly white
  vec3 gold(float i){
    vec3 c=mix(vec3(.055,.018,.002),vec3(.50,.25,.035),smoothstep(0.,.26,i));
    c=mix(c,vec3(.90,.60,.16),smoothstep(.18,.62,i)); c=mix(c,vec3(1.,.83,.42),smoothstep(.55,1.1,i)); return mix(c,vec3(1.,.97,.82),smoothstep(1.05,2.1,i));
  }
  void main(){
    vec3 N=normalize(n), V=normalize(cameraPosition-at); float deep=1., grain=0.;
    if(e<.5){
      float s=o.z<0.?-1.:1.; vec2 q=vec2(.5+(u.x-.5)*s,u.y); vec3 h=s>0.?texture2D(heads,q).rgb:texture2D(tails,q).rgb;
      vec2 g=(h.rg-.5)*2.8; deep=clamp(h.b*2.,0.,1.35);
      vec2 dome=o.xy*.15;                                                     // a coin is never quite flat
      N=normalize(N+(-g.x*s+dome.x)*tx+(g.y+dome.y)*ty);
    } else if(u.x<.8){
      float a=atan(o.y,o.x), c=(a+ro)/STEP, p=fract(c), w=max(fwidth(o.x)+fwidth(o.y),1e-4)/STEP, k=1.-smoothstep(.25,.7,w);
      float lean=(p<.36?mix(-1.,1.,smoothstep(.06,.30,p)):(p-.68)*.9)*k, m=(floor(c)+.5)*STEP-ro+lean*.75;
      N=normalize(cos(m)*tx+sin(m)*ty); deep=mix(1.,mix(.45,1.,smoothstep(0.,.12,abs(p-.38))),k);
    }
    float i=0.; vec3 R=reflect(-V,N);
    if(studio>0.) i+=around(R)*deep*studio;
    if(lamp.w>0.){
      vec3 L=lamp.xyz-at; float far=length(L); L/=far; vec3 H=normalize(L+V); float nh=max(dot(N,H),0.), nl=max(dot(N,L),0.);
      float fall=1./(1.+pow(far/reach,4.)), a1=.028, a2=.22, d1=nh*nh*(a1-1.)+1., d2=nh*nh*(a2-1.)+1.;
      i+=lamp.w*fall*nl*(.045*a1/(d1*d1)*3.2+.36*a2/(d2*d2)+.10)*deep;
    }
    vec3 c=studio>0.?gold(i):gold(i)*smoothstep(0.,.10,i);
    c+=room*.20*(1.-smoothstep(.1,.6,i))*(.4+.6*smoothstep(.2,-.8,R.y));         // the card gives its colour to the shaded side
    gl_FragColor=vec4(min(c,1.),1.);
  }`;

/* Puts the coins into a scene. Resolves to null if it was taken away while the artwork loaded.
   fine: drawn to be seen close to. struck: PG on both faces, for a fine coin.
   medal: the struck coin instead, { room: the colour round it, studio, lamp, sides: see SIDES }.
   most: how many coins there may be.
   light: the way across the screen a fine rim's light runs. shade: whether there is a wall for shadows.
   panel: whether a flat panel stands among the coins, to pass before and behind (setPanel) */
export async function makeCoins(renderer, scene, gone = () => false, { fine = false, struck = false, light = [0, 1], shade = true, panel = false, medal = null, most = MAX } = {}) {
  const texture = async (src) => { const i = new Image(); i.src = src; await i.decode(); const t = new T.Texture(i); t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); t.needsUpdate = true; return t; };
  const [faceTex, edgeTex, struckTex] = await Promise.all([texture(medal ? SIDES[medal.sides || 'play'][0] : fine ? largeUrl : faceUrl), texture(medal ? SIDES[medal.sides || 'play'][1] : fine ? ridgesUrl : edgeUrl), struck && texture(struckUrl)]);
  if (gone()) return null;
  const coins = new T.InstancedMesh(coinGeometry(fine, medal), medal ? new T.ShaderMaterial({
    uniforms: { heads: { value: faceTex }, tails: { value: edgeTex }, room: { value: new T.Color().setRGB(...medal.room, T.LinearSRGBColorSpace) }, studio: { value: medal.studio ?? 1 }, lamp: { value: new T.Vector4(0, 0, 0, medal.lamp || 0) }, reach: { value: 1 } },
    vertexShader: `attribute float front; attribute float side; attribute float roll; varying vec2 u; varying float e; varying vec3 n; varying vec3 o; varying vec3 at; varying vec3 tx; varying vec3 ty; varying vec3 tz; varying float ro;
      void main(){ u=uv; e=side; o=position; ro=roll; mat3 m=mat3(instanceMatrix); n=normalize(m*normal); tx=normalize(m[0]); ty=normalize(m[1]); tz=normalize(m[2]); vec4 q=instanceMatrix*vec4(position,1.); at=q.xyz; gl_Position=projectionMatrix*viewMatrix*q; }`,
    fragmentShader: MEDAL,
  }) : new T.ShaderMaterial({
    defines: { ...(fine && { FINE: 1 }), ...(struck && { STRUCK: 1 }) },
    uniforms: fine ? { face: { value: faceTex }, ridges: { value: edgeTex }, relief: { value: struckTex || null }, axis: { value: new T.Vector2(...light) } } : { face: { value: faceTex }, edge: { value: edgeTex } },
    vertexShader: `attribute float front; attribute float side; varying vec2 u; varying vec3 n; varying vec3 w; varying float e;
      #ifdef FINE
      attribute float roll; uniform vec2 axis; varying vec3 o; varying vec2 up; varying float ro; varying vec3 tx; varying vec3 ty;
      #endif
      void main(){ u=uv; e=side; mat3 m=mat3(instanceMatrix); n=normalize(m*normal); vec4 q=instanceMatrix*vec4(position,1.); w=normalize(m*vec3(position.xy,0.)+vec3(0.,0.,1e-3))*length(position.xy);
        gl_Position=projectionMatrix*viewMatrix*q; gl_Position.z-=front*.01*gl_Position.w;
        #ifdef FINE
        o=position; ro=roll; tx=normalize(m[0]); ty=normalize(m[1]); up=vec2(dot(tx.xy,axis),dot(ty.xy,axis));
        #endif
      }`,
    fragmentShader: `uniform sampler2D face,edge; varying vec2 u; varying vec3 n; varying vec3 w; varying float e;
      #ifdef FINE
      ${RIDGES}
      #endif
      #ifdef STRUCK
      ${STRUCK}
      #endif
      void main(){ vec3 N=normalize(n);
        #ifdef FINE
        vec3 c=e>.5?rim(u):texture2D(face,u).rgb;
        #else
        vec3 c=e>.5?texture2D(edge,u).rgb:texture2D(face,u).rgb;
        #endif
        #ifdef STRUCK
        if(e<.5) c=strike(c,N);
        #endif
        // a soft light sweeps each face as it turns through the angle that catches it
        vec3 S=normalize(N+w*.16);
        float a=pow(max(dot(S,normalize(vec3(-.42,.3,1.))),0.),42.), b=pow(max(dot(S,normalize(vec3(.62,.12,1.))),0.),70.);
        float lit=(1.-e)*(a*.5+b*.4);
        c*=mix(mix(vec3(.96,.88,.78),vec3(1.02),smoothstep(0.,.7,N.z)),vec3(1.02),e);
        c=mix(c,vec3(1.,.945,.7),clamp(lit,0.,1.)*.62);
        gl_FragColor=vec4(min(c,1.),1.); }`,
  }), most);
  const front = new T.InstancedBufferAttribute(new Float32Array(most), 1); coins.geometry.setAttribute('front', front);
  const roll = new T.InstancedBufferAttribute(new Float32Array(most), 1); if (fine || medal) coins.geometry.setAttribute('roll', roll);
  coins.frustumCulled = false; scene.add(coins);

  /* ---------- Shadows. A tilted disc casts an ellipse, so each one is worked
     out exactly and softened with its distance from the wall. ---------- */
  const sA = new T.InstancedBufferAttribute(new Float32Array(most * 4), 4), sB = new T.InstancedBufferAttribute(new Float32Array(most * 3), 3);
  const shadowGeo = new T.InstancedBufferGeometry();
  shadowGeo.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  shadowGeo.setIndex([0, 1, 2, 0, 2, 3]); shadowGeo.setAttribute('a', sA); shadowGeo.setAttribute('b', sB);
  const shadowStuff = (onPanel) => new T.ShaderMaterial({
    transparent: true, depthWrite: false, defines: onPanel ? { PANEL: 1 } : {}, uniforms: onPanel ? { box: { value: box }, at: { value: 0 } } : {},
    vertexShader: `attribute vec4 a; attribute vec3 b; varying vec2 p; varying vec4 s;
      #ifdef PANEL
      uniform float at; varying vec2 on;
      #endif
      void main(){ vec2 e=a.zw+b.y; p=position.xy*e; s=vec4(a.zw,b.yz);
        float c=cos(b.x),n=sin(b.x); vec2 q=vec2(c*p.x-n*p.y,n*p.x+c*p.y)+a.xy;
        #ifdef PANEL
        on=q; gl_Position=projectionMatrix*viewMatrix*vec4(q,at,1.);
        #else
        gl_Position=projectionMatrix*viewMatrix*vec4(q,0.,1.);
        #endif
      }`,
    fragmentShader: `varying vec2 p; varying vec4 s;
      #ifdef PANEL
      uniform vec4 box; varying vec2 on;
      #endif
      void main(){
        #ifdef PANEL
        if(abs(on.x-box.x)>box.z||abs(on.y-box.y)>box.w) discard;
        #endif
        vec2 o=s.xy+s.z; float q=length(p/o), m=min(s.x,s.y); float v=1.-smoothstep(max(0.,(m-s.z)/(m+s.z)),1.,q);
        gl_FragColor=vec4(.24,0.,.045,v*s.w); }`,
  });
  const box = new T.Vector4(), shadows = new T.Mesh(shadowGeo, shadowStuff(false)); shadows.visible = shade;
  shadows.frustumCulled = false; shadows.renderOrder = -1; scene.add(shadows);

  /* ---------- Glints ----------
     A small star where the light catches the bevel of the rim. It is not on a
     timer: it appears when a coin turns through the angle that reflects the light. */
  const gA = new T.InstancedBufferAttribute(new Float32Array(most * 4), 4), gB = new T.InstancedBufferAttribute(new Float32Array(most * 2), 2);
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

  /* ---------- The panel ----------
     The page draws it, words and all, under the coins. Here it is only its place in
     depth: nothing is painted, but a coin behind it is hidden, a coin in front throws
     a shadow on it, and one on its way through is cut exactly where it goes in. */
  let screen = null, onPanel = null, pA, pB;
  if (panel) {
    screen = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ colorWrite: false })); screen.renderOrder = -2; scene.add(screen);
    pA = new T.InstancedBufferAttribute(new Float32Array(most * 4), 4); pB = new T.InstancedBufferAttribute(new Float32Array(most * 3), 3);
    const geo = new T.InstancedBufferGeometry(); geo.setAttribute('position', shadowGeo.getAttribute('position')); geo.setIndex(shadowGeo.getIndex()); geo.setAttribute('a', pA); geo.setAttribute('b', pB);
    onPanel = new T.Mesh(geo, shadowStuff(true)); onPanel.frustumCulled = false; onPanel.renderOrder = -1; scene.add(onPanel);
  }

  /* ---------- One coin put in its place ---------- */
  const X = new T.Vector3(1, 0, 0), Y = new T.Vector3(0, 1, 0), Zv = new T.Vector3(0, 0, 1), M = new T.Matrix4(), P = new T.Vector3(), SC = new T.Vector3(), ex = new T.Vector3(), ey = new T.Vector3(), ez = new T.Vector3();
  const LX = .03, LY = -.32;         // where the light throws a shadow, per px of height
  return {
    set count(n) { coins.count = shadowGeo.instanceCount = glintGeo.instanceCount = n; if (panel) onPanel.geometry.instanceCount = n; },
    /* the struck coin's own light: { lamp, reach } */
    get light() { return coins.material.uniforms; },
    /* its middle, its size, and how far it stands from the wall */
    setPanel(x, y, w, h, z) { screen.position.set(x, y, z); screen.scale.set(w, h, 1); box.set(x, y, w / 2, h / 2); onPanel.material.uniforms.at.value = z + .5; },
    /* k: { i, x, y, z, q, layer, glint, roll, grow, dull }, D: its diameter, dt: seconds since the last frame,
       B: the size of coin its glint is made for, so a huge coin has a small star */
    place(k, D, dt, B = D) {
      const r = D / 2 * k.grow;
      front.array[k.i] = k.layer; roll.array[k.i] = k.roll; P.set(k.x, k.y, k.z); SC.setScalar(r); M.compose(P, k.q, SC); coins.setMatrixAt(k.i, M);

      ex.copy(X).applyQuaternion(k.q); ey.copy(Y).applyQuaternion(k.q); ez.copy(Zv).applyQuaternion(k.q);
      // the point of the visible rim that faces the light most squarely, and how squarely
      const d = ez.z < 0 ? -1 : 1, hx = SUN.dot(ex), hy = SUN.dot(ey), hz = SUN.dot(ez) * d, hl = Math.hypot(hx, hy) || 1;
      const hit = clamp((.6 * hl + .8 * hz - .972) / .026, 0, 1), want = hit * hit * (3 - 2 * hit);
      k.glint += (want - k.glint) * (1 - Math.exp(-dt * 16));                // eased, so a fast spin shimmers rather than strobes
      P.copy(ex).multiplyScalar(hx / hl * .955).addScaledVector(ey, hy / hl * .955).addScaledVector(ez, d * HALF).multiplyScalar(r);
      gA.setXYZW(k.i, k.x + P.x, k.y + P.y, k.z + P.z, Math.min(r, B * .73) * (.42 + .4 * k.glint)); gB.setXY(k.i, k.dull ? 0 : k.glint, k.layer);
      let a = 0, b = 0, c = 0;
      for (const [v, m] of [[ex, r], [ey, r], [ez, r * HALF]]) { const px = (v.x + v.z * LX) * m, py = (v.y + v.z * LY) * m; a += px * px; b += px * py; c += py * py; }
      const t = (a + c) / 2, g = Math.sqrt(Math.max(0, (a - c) * (a - c) / 4 + b * b)), e1 = Math.sqrt(t + g), e2 = Math.sqrt(Math.max(1, t - g));
      const cast = (A, B, high, much) => {       // on whatever is that far behind it
        const soft = r * .1 + high * .25, o = k.i;
        A.setXYZW(o, k.x + high * LX, k.y + high * LY, e1, e2);
        B.setXYZ(o, .5 * Math.atan2(2 * b, a - c), soft, .34 * clamp(1.3 - high / D * .32, .4, 1) * clamp(.45 + e2 / soft * .55, 0, 1) * much);
      };
      cast(sA, sB, k.z, k.grow);
      if (panel) { const high = k.z - screen.position.z; cast(pA, pB, Math.max(0, high), clamp((high / r - .15) / .7, 0, 1)); }
    },
    /* once every coin is placed */
    placed() { coins.instanceMatrix.needsUpdate = front.needsUpdate = roll.needsUpdate = gA.needsUpdate = gB.needsUpdate = sA.needsUpdate = sB.needsUpdate = true; if (panel) pA.needsUpdate = pB.needsUpdate = true; },
  };
}
