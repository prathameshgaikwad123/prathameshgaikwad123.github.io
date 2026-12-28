/* One throw. A coin's edge is made of ridges; roll it away, and each ridge leaves a line
   of light behind it. That ribbon is the picture in every card (play/coin-cards.html).

   There is one WebGL canvas for the page, never seen. Each card asks for its own view and
   is given a copy, so twelve cards cost one context.

   A path is a list of [x, y, far, turn]: a place on the card, 0 to 1 from the top left; how
   far away it is; and how much the ribbon is turned from facing us there. */

import * as T from 'three';
import faceUrl from '../arch/assets/coin-face.webp';          // the coin is the one in Coin Arch
import edgeUrl from '../arch/assets/coin-edge.webp';
import headsUrl from './coin-heads.webp';                    // the slopes of the PG face in red and green, and its depths in blue
import struckUrl from './coin-struck.webp';                  // how light falls on the PG coin, for when it is engraved

const STEPS = 360, ACROSS = 8, SOFT = 14;             // slices along the ribbon and across it, and how far each edge is evened out
const FOV = Math.tan(34 * Math.PI / 360), TAU = Math.PI * 2;
const RADIUS = 2.6, HALF = .14, REED = .095;

/* Two curves that are worked out and not drawn by hand, so that they are true on the card.
   part of a circle: middle and size as shares of the card's height, angles in turns from the right, anticlockwise */
const circle = (asp, x, y, size, from, to, near, far, turn, n = 28) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n, a = (from + (to - from) * u) * TAU; return [x + size * Math.cos(a) / asp, y - size * Math.sin(a), near * (far / near) ** u, turn]; });
/* a spiral that keeps its shape as it closes in */
const spiral = (asp, x, y, big, small, from, to, near, far, turn, n = 44) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n, a = (from + (to - from) * u) * TAU, size = big * (small / big) ** u; return [x + size * Math.cos(a) / asp, y - size * Math.sin(a), near * (far / near) ** u, turn]; });
export const PATHS = {
  /* read: -1 where it runs from left to right, so that words on it are the right way up */
  arch: { read: -1, flare: 3.2, soft: 6, path: circle(16 / 9, .50, 1.02, .74, .56, -.04, 6.4, 24, .1) },
  sweep: { flare: 3.2, path: [[1.4, 1.2, 3, 0], [.95, .86, 5, 0], [.55, .70, 8, .1], [.25, .46, 13, .2], [.20, .16, 19, .2], [.45, -.1, 27, 0], [.7, -.3, 34, 0]] },
  tall: { asp: 1000 / 1400, flare: 3.2, path: Array.from({ length: 25 }, (_, i) => { const u = i / 24; return [.46 + .20 * Math.sin(u * 5.2 - .5) * (1 - .25 * u), 1.55 - 1.72 * u ** .72, 2.8 * 11 ** u, .06]; }) },
  /* round once, and in */
  curl: { read: -1, asp: 1, flare: 3, soft: 6, path: spiral(1, .52, .46, 1.42, .12, .06, -1.42, 3.2, 34, .08, 52) },
  /* the arch of Coin Arch, with the coin going over it */
  over: { read: -1, flare: 4.4, soft: 6, coin: true, side: -1, path: circle(16 / 9, .5, .99, .66, .51, .035, 27, 27, .62, 36) },
  /* Small change: the coin is a dial, and this is what it turns. Wherever it is left, it is a true spiral: half a turn at 0, nearly two at 1 */
  change: { read: -1, asp: 1.14, flare: 3.4, soft: 6, path: ({ dial: k }) => spiral(1.14, .5, 1.52 - 1.0 * k, 1.3, 1.12 * (.10 / 1.12) ** k, .58, .58 - .60 - 1.36 * k, 5, 15 + 25 * k, .1, 60) },
  /* Your name: broad enough to read the ridges by */
  name: { read: -1, flare: 4.6, soft: 6, path: circle(16 / 9, .60, 1.42, 1.08, .53, .04, 5.6, 12, 0) },
  /* Medal: two lengths of it down to one coin. Side A: a ring of it, closed, for the grooves of a record. Slide: the way the coin is pulled along */
  medalL: { flare: 0, wide: 3.1, loose: [.5, .4, .2, 0], soft: 3, path: [[.56, -.25, 21, -.25], [.622, .05, 21, -.2], [.69, .36, 21, -.15], [.76, .68, 21, -.1]] },
  medalR: { flare: 0, wide: 3.1, loose: [.5, .4, .2, 0], soft: 3, path: [[.94, -.25, 20, .25], [.878, .05, 20, .2], [.81, .36, 20, .15], [.74, .68, 20, .1]] },
  disc: { asp: 1, flare: 0, wide: 3.75, closed: true, soft: 1, still: true, path: circle(1, .5, .5, .325, 0, 1, 20, 20, 0, 72) },
  slide: { read: -1, flare: 3.6, coin: true, side: -1, soft: 7, loose: [0, 0, .3, .5, .3, 0, 0], path: [[-.34, 1.04, 15, .75], [-.08, .93, 16.5, .85], [.15, .86, 18, .95], [.37, .86, 19.5, 1.0], [.57, .90, 20.5, 1.0], [.74, .90, 21, 1.05], [.87, .84, 21.5, 1.1]] },
  rollGold: { read: -1, flare: 2.2, coin: true, keep: 1, soft: 7, path: [[-.3, 1.25, 4.6, 0], [.03, .95, 7, 0], [.28, .84, 11, .1], [.47, .76, 15, .7], [.60, .60, 20, 1.9], [.70, .52, 25, 3.0], [.80, .53, 31, 4.1]] },
  tallGold: { asp: 1000 / 1400, flare: 3.2, soft: 8, path: Array.from({ length: 25 }, (_, i) => { const u = i / 24, t = Math.min(1, Math.max(0, (u - .52) / .3)); return [.46 + .20 * Math.sin(u * 5.2 - .5) * (1 - .25 * u), 1.55 - 1.72 * u ** .72, 2.8 * 11 ** u, .06 + Math.PI * t * t * (3 - 2 * t)]; }) },
  sweepGold: { flare: 3, soft: 8, path: [[1.4, 1.2, 3, 0], [.95, .86, 5, 0], [.55, .70, 8, .1], [.27, .48, 13, .2], [.20, .22, 18, 1.2], [.36, .04, 23, 2.7], [.62, .02, 28, 3.2], [.95, -.1, 34, 3.2]] },
  /* ?gold. These turn over once on the way, so that the gold on the back is seen. In front of the words up to 'split', as above */
  yearGold: { flare: 1.7, coin: true, keep: 1, soft: 7, split: .525, loose: [1, 1, .5, 0, 0, 0, .1, .2, .3], path: [[1.25, 1.45, 4, .1], [.92, 1.0, 6.5, .1], [.62, .86, 10, 0], [.455, .76, 14, -.2], [.394, .52, 18, .05], [.430, .24, 23, 1.0], [.545, .125, 28, 2.5], [.675, .128, 34, 3.5], [.775, .232, 41, 4.0]] },
  helloGold: { flare: 2.4, soft: 7, split: .43, path: [[1.36, 1.5, 3.6, 0], [1.16, 1.02, 6, .1], [.93, .85, 9.5, 0], [.765, .62, 13, .1], [.735, .34, 17, 1.2], [.84, .15, 21, 2.7], [1.00, .13, 25, 3.3], [1.25, .22, 30, 3.3]] },
  /* the one that runs down the page, behind the cards. mount.js says where; its places are shares of the window */
  page: { flare: 2.3, still: true, coin: true, side: -1, soft: 5, path: (s) => s.path },
  dial: { asp: 1, dial: true, path: [] },
  /* over one line of the words, and behind the others */
  weave: { flare: 2.5, split: .47, path: [[1.3, 1.5, 3.6, 0], [1.08, 1.0, 6, .1], [.80, .80, 10, 0], [.66, .52, 14, -.2], [.72, .24, 19, .2], [.92, .10, 25, .3], [1.25, .02, 32, .2]] },
  /* into the slot, which is the right-hand side of the view */
  slot: { read: -1, asp: 1.22, flare: 2.6, coin: true, side: -1, loose: [1, 1, .8, .3, 0, 0], path: [[-.35, 1.35, 4, 0], [.02, .98, 7, 0], [.38, .84, 12, .1], [.72, .64, 18, .3], [1.0, .62, 24, .95], [1.45, .60, 31, .95]] },
  /* these two end in the coin. side: which face of the ribbon it runs on, 1 for ours and -1 for the far one */
  roll: { read: -1, flare: 2.4, coin: true, side: -1, path: [[-.3, 1.25, 4.4, 0], [.05, .94, 7, 0], [.35, .82, 12, .1], [.60, .70, 18, .3], [.72, .54, 25, .8], [.80, .50, 31, 1.25]] },
  /* through the nought of 2027: in front of the figures up to 'split', behind them after it. Only its ends may stray */
  year: { flare: 1.7, coin: true, soft: 10, split: .597, side: -1, loose: [1, 1, .6, 0, 0, 0, .25, .5], path: [[1.25, 1.45, 4, .1], [.92, 1.0, 6.5, .1], [.62, .86, 10, 0], [.455, .76, 14, -.3], [.394, .52, 18, .1], [.425, .24, 23, .7], [.58, .155, 28, .8], [.76, .235, 36, .9]] },
};

/* 'across' is carried with the ribbon's width and divided by it again, or the rails turn saw-toothed where it narrows */
const INKS = { red: [.69, .063, .169], deep: [.36, .024, .082] };

const VERT = 'attribute vec2 k; attribute float wide; attribute float along; varying vec3 q; varying float run0; uniform vec2 part; void main(){ q=vec3(k.x*wide,wide,part.x+k.y*part.y); run0=along; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }';
/* The ribbon is a coin's edge, unrolled: a plain rim down each side, and even ridges
   between them. It is one metal, so its colour is the light on it: deep red in the shade,
   the house red, then blush where it shines. The rims come off the coin gold. */
const FRAG = `varying vec3 q; varying float run0; uniform float lux,face0,rows,glide,read; uniform sampler2D words; uniform float time,heat,seed,head,shake,pluck[26],coded,cut[27],ink,fine; uniform vec3 inked; uniform vec2 span;
  float h(float n){ return fract(sin(n*127.1+3.7)*43758.5453); }
  /* Lines of ink, as thick as the place is dark. x counts them; where they would come too close to print apart,
     every other one dies away and its neighbour takes up its ink */
  float lines(float x,float dark){
    float g=1./max(fwidth(x),1e-5), lev=max(0.,log2(fine/g)), lo=floor(lev), f=lev-lo, q=x/exp2(lo), odd=mod(floor(q),2.), t=clamp(dark*(1.-.2*min(1.,lev*.5)),.0,.84)*(odd>.5?1.-f:1.+f);
    float a=max(fwidth(x)/exp2(lo),1e-5); return clamp((.5*t-abs(fract(q)-.5))/a+.5,0.,1.)*smoothstep(0.,.06,t); }
  vec3 gilt(float i){ vec3 c=mix(vec3(.13,.045,.004),vec3(.50,.26,.04),smoothstep(0.,.30,i)); c=mix(c,vec3(.88,.58,.15),smoothstep(.24,.56,i)); c=mix(c,vec3(1.,.82,.42),smoothstep(.52,.86,i)); return mix(c,vec3(1.,.97,.84),smoothstep(.88,1.25,i)); }
  vec3 metal(float i){
    vec3 c=mix(vec3(.09,.002,.014),vec3(.44,.012,.055),smoothstep(0.,.28,i)); c=mix(c,vec3(.80,.045,.14),smoothstep(.22,.50,i));
    c=mix(c,vec3(1.,.19,.21),smoothstep(.48,.74,i)); c=mix(c,vec3(1.,.55,.47),smoothstep(.70,.95,i)); return mix(c,vec3(1.,.93,.88),smoothstep(.93,1.3,i)); }
  void main(){ vec2 u=vec2(q.x/q.y,q.z);
    if(u.y<span.x||u.y>span.y) discard;
    const float RIM=.055; float N=26., side=min(u.x,1.-u.x), across=(u.x-RIM)/(1.-2.*RIM);
    float x=across*N, w=fwidth(x), n=floor(x), p=fract(x);
    float broad=0.; if(coded>.5){ n=0.; for(int i=1;i<26;i++) n+=step(cut[i],across); float a=cut[int(n)], b=cut[int(n)+1]; p=clamp((across-a)/(b-a),0.,1.); w=w/N/(b-a); broad=(b-a)*N; }      // ridges of different widths: a name
    float hit=pluck[int(clamp(n,0.,25.))];
    p=clamp(p+hit*.30*sin(shake*(46.+n*3.))*sin(u.y*31.4),0.,1.);                 // a ridge that has been struck trembles like a string
    /* ?gold: red in front and gold behind, with words standing up from a plain band down the middle, as on the rim of some coins */
    if(lux>.5){
      bool gold=gl_FrontFacing==(face0>.5); const float R2=.05, BAND=.105; float m=abs(u.x-.5), fw=fwidth(u.x);
      float x2=(side-R2)/(.5-BAND-R2)*rows, w2=fwidth(x2), n2=floor(x2)+(u.x<.5?0.:20.), p2=fract(x2), wideOne=1.;
      float ac=clamp(u.x<.5?.5*(u.x-R2)/(.5-BAND-R2):.5+.5*(u.x-.5-BAND)/(.5-BAND-R2),0.,.9999), which=floor(ac*26.);
      if(coded>.5){ which=0.; for(int i=1;i<26;i++) which+=step(cut[i],ac); float a0=cut[int(which)], a1=cut[int(which)+1]; p2=clamp((ac-a0)/(a1-a0),0.,1.); wideOne=(a1-a0)*26.; w2=w2/rows/2./(a1-a0); n2=which; }
      float rung=(rows>12.&&m>BAND&&side>R2)?pluck[int(clamp(which,0.,25.))]:0.; p2=clamp(p2+rung*.30*sin(shake*(46.+which*3.))*sin(u.y*31.4),0.,1.);
      float bend2=.5+.5*sin(u.x*3.+u.y*9.4248-time*.22), fold2=.5+.5*sin(u.x*6.-u.y*18.85+time*.31+1.7), i2=.20+.40*bend2*bend2+.22*fold2*bend2;
      float go=fract(u.y*(1.+h(n2+2.)*.7)-time*.11*(.5+h(n2+9.)*.8)+h(n2+5.)), tail=smoothstep(.25,.86,go)*smoothstep(1.,.95,go)*step(.45,h(n2+13.));
      float v; vec3 c2;
      if(m<BAND){
        float dir=(gold?1.:-1.)*read; vec2 t=vec2(dir*(run0+glide)/(2.*BAND)/12.,.5-dir*(u.x-.5)/(2.*BAND)); vec2 gx=dFdx(t), gy=dFdy(t); vec2 e2=vec2(.0011,.013);
        #define HT(o) textureGrad(words,t+o,gx,gy).r
        float up=HT(vec2(0.)), sx=HT(vec2(-e2.x,0.))-HT(vec2(e2.x,0.)), sy=HT(vec2(0.,-e2.y))-HT(vec2(0.,e2.y));
        float slope=(sx*.6-sy*.8)*smoothstep(.06,.012,fw);
        v=i2*.80+.10*up+slope*.85+.06; v*=1.-.35*smoothstep(.75,1.,m/BAND);
      } else if(side>R2){
        float rd=sqrt(max(0.,1.-pow(p2*2.-1.,2.))), lamp2=smoothstep(.95,.1,abs(p2-.34)*2.2), far2=smoothstep(.12,.6,w2);
        if(coded>.5) i2=.14+.30*bend2+.55*smoothstep(.5,2.6,wideOne);
        v=(i2+tail*(coded>.5?.12:.42+.25*heat))*mix(.40+.52*rd+.36*lamp2,.92,far2)*mix(smoothstep(0.,max(w2*1.3,.10),min(p2,1.-p2)),.94,far2);
      } else v=.46+.42*sin(clamp(side/R2,0.,1.)*3.1416)+.22*bend2;
      float rimmed=smoothstep(R2+fw,R2-fw,side); c2=mix(gold?gilt(v*1.12):mix(metal(v),gilt(v+rung*.3),min(1.,rung*1.5)),gilt(v),rimmed);
      c2*=1.-.55*smoothstep(fw*1.8+.006,0.,abs(side-R2))*smoothstep(.05,.012,fw);
      c2+=vec3(1.,.55,.3)*.5*exp(-(head-u.y)*38.)*seed;
      c2+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)*.025;
      float f2=fw*1.3; gl_FragColor=vec4(c2,smoothstep(0.,f2,u.x)*smoothstep(0.,f2,1.-u.x)); return; }
    if(ink>.5){
      float b2=.5+.5*sin(u.x*3.2+u.y*11.5-1.1), rd=1.-sqrt(max(0.,1.-pow(p*1.75-.62,2.))), d=.10+.95*rd+.36*(1.-b2)-.12;
      if(coded>.5) d+=.30*(1.-smoothstep(.4,1.1,broad))-.12*smoothstep(1.4,3.,broad);
      d=mix(d,.42+.3*(1.-b2),smoothstep(.12,.45,w)); if(hit>.01) d+=hit*.5;
      float on=side<RIM?0.:lines(across*130.,clamp(d,.06,.84));
      on=max(on,lines(u.y*620.,max(0.,.36-b2)*2.6)*step(RIM,side));                       // crossed where it turns from the light
      on=max(on,(1.-smoothstep(.0,1.,min(p,1.-p)/max(w,1e-4)/1.1))*smoothstep(.2,.05,w)*step(RIM,side));
      float s2=fwidth(side); on=max(on,1.-smoothstep(.6,1.6,abs(side-RIM)/s2)); on=max(on,1.-smoothstep(1.2,2.4,side/s2)); if(side<RIM) on=max(on,lines(u.y*900.,.20));
      vec3 paper=vec3(.969,.929,.863); float fe=fwidth(u.x)*1.3; gl_FragColor=vec4(mix(paper,inked,on),smoothstep(0.,fe,u.x)*smoothstep(0.,fe,1.-u.x)); return; }
    // broad light lying over the whole bend, so neighbours are lit alike
    float bend=.5+.5*sin(u.x*3.4+u.y*9.-time*.22), fold=.5+.5*sin(u.x*7.5-u.y*15.+time*.31+1.7);
    float i=.17+.40*bend*bend+.24*fold*bend;
    // and one runner on some of the ridges, going away from us
    float run=fract(u.y*(1.+h(n+2.)*.7)-time*.11*(.5+h(n+9.)*.8)+h(n+5.)), comet=smoothstep(.25,.86,run)*smoothstep(1.,.95,run)*step(.45,h(n+13.));
    if(coded>.5) i=.10+.30*bend+.13*comet+.62*smoothstep(.5,2.6,broad); else i+=comet*(.42+.25*heat);            // in a name the broad ones shine and the thin ones do not, so it can be read
    // a ridge is round: bright on one shoulder, dark in the groove
    float round=sqrt(max(0.,1.-pow(p*2.-1.,2.))), lamp=smoothstep(.95,.1,abs(p-.34)*2.2), far=smoothstep(.12,.6,w);
    i*=mix(.40+.52*round+.36*lamp,.92,far); i*=mix(smoothstep(0.,max(w*1.3,.10),min(p,1.-p)),.94,far);
    vec3 c=metal(i); c=mix(c,mix(vec3(.45,.20,.02),vec3(1.,.86,.46),smoothstep(.1,.75,i+hit*.35)),min(1.,hit*1.5));      // and rings gold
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
function makeCoin(face, edge, struck, heads) {
  const F = .975, prof = [[0, .118], [.4, .118], [.735, .118], [.765, .112], [.8, .136], [.83, HALF], [F, HALF]];
  const seg = 128, pos = [], nor = [], uv = [], side = [], idx = [];
  const ring = (r, z, nr, nz, e, across) => { for (let j = 0; j <= seg; j++) { const a = j / seg * TAU, c = Math.cos(a), s = Math.sin(a); pos.push(r * c, r * s, z); nor.push(nr * c, nr * s, nz); side.push(e); if (e) uv.push(across, .5 + s * .497); else uv.push(.5 + c * r / F * .492, .5 + s * r / F * .492); } };
  let at = 0; const add = (rows, flip) => { for (let i = 0; i < rows - 1; i++) for (let j = 0; j < seg; j++) { const a = at + i * (seg + 1) + j, b = a + seg + 1; if (flip) idx.push(a, a + 1, b, b, a + 1, b + 1); else idx.push(a, b, a + 1, b, b + 1, a + 1); } at += rows * (seg + 1); };
  for (const d of [1, -1]) { for (const [r, z] of prof) ring(r, z * d, 0, d, 0, 0); add(prof.length, d < 0); }
  for (const d of [1, -1]) { ring(F, HALF * d, .6, .8 * d, 1, .985); ring(1, REED * d, .95, .3 * d, 1, .81); add(2, d < 0); }
  ring(1, REED, 1, 0, 1, .79); ring(1, -REED, 1, 0, 1, .01); add(2, false);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('side', new T.Float32BufferAttribute(side, 1)); g.setIndex(idx);
  return new T.Mesh(g, new T.ShaderMaterial({
    side: T.DoubleSide, uniforms: { face: { value: face }, edge: { value: edge }, struck: { value: struck }, heads: { value: heads }, lux: { value: 0 }, ink: { value: 0 }, fine: { value: 3 }, inked: { value: new T.Color() }, roll: { value: 0 } },
    vertexShader: `attribute float side; varying vec2 u; varying vec3 n; varying vec3 w; varying float e; varying float hand; varying float back; varying vec3 ax; varying vec3 ay; varying vec3 at;
      void main(){ mat3 m0=mat3(modelMatrix); ax=normalize(m0[0]); ay=normalize(m0[1]); at=(modelMatrix*vec4(position,1.)).xyz; u=uv; e=side; back=sign(position.z); hand=position.x; mat3 m=mat3(modelMatrix); n=normalize(m*normal); w=normalize(m*vec3(position.xy,0.)+vec3(0.,0.,1e-3))*length(position.xy); gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform sampler2D face,edge,struck,heads; uniform float roll,ink,fine,lux; varying vec3 ax; varying vec3 ay; varying vec3 at; uniform vec3 inked; varying vec2 u; varying vec3 n; varying vec3 w; varying float e; varying float hand; varying float back;
      float soft(vec3 d,vec3 c,vec2 s,float k){ vec3 r=normalize(cross(vec3(0.,1.,0.),c)), v=cross(c,r); float f=dot(d,c); vec2 q=abs(vec2(dot(d,r),dot(d,v))/max(f,.05))-s; return f<=0.?0.:(1.-smoothstep(-k,k,q.x))*(1.-smoothstep(-k,k,q.y)); }
      // a room of soft lamps, for the struck face to shine back
      float around(vec3 d){ return .13+.17*smoothstep(-.5,.9,d.y)+1.9*soft(d,normalize(vec3(-.62,.62,.62)),vec2(.42,.34),.22)+.95*soft(d,normalize(vec3(.95,.06,.42)),vec2(.16,.9),.14)+.6*soft(d,normalize(vec3(-.12,-.72,.55)),vec2(.95,.10),.12)+.55*soft(d,normalize(vec3(-.10,.22,1.)),vec2(.36,.30),.55); }
      vec3 gold(float i){ vec3 c=mix(vec3(.16,.055,.006),vec3(.56,.29,.05),smoothstep(0.,.26,i)); c=mix(c,vec3(.90,.61,.18),smoothstep(.18,.62,i)); c=mix(c,vec3(1.,.83,.42),smoothstep(.55,1.1,i)); return mix(c,vec3(1.,.97,.82),smoothstep(1.05,2.1,i)); }
      float cutIn(float x,float t){ return clamp((.5*t-abs(fract(x)-.5))*fine*1.15+.5,0.,1.); }
      void main(){ vec3 N=normalize(n); vec3 c;
        if(e>.5){ float a=asin(clamp((u.y-.5)/.497,-1.,1.)), by=roll*sign(hand); vec2 gx=dFdx(u), gy=dFdy(u); c=textureGrad(edge,vec2(u.x,.5+.497*sin(clamp(a+by,-1.5707,1.5707))),gx,gy).rgb; }
        else c=texture2D(face,u).rgb;
        if(lux>.5&&e<.5){
          vec3 g=texture2D(heads,vec2(.5+(u.x-.5)*back,u.y)).rgb; vec2 k=(g.rg-.5)*2.8, q=(u-.5)*2.; vec3 M=normalize(N+(-k.x*back+q.x*.15)*ax+(k.y+q.y*.15)*ay);
          c=gold(around(reflect(normalize(at),M))*clamp(g.b*2.,0.,1.35)*1.7);
        }
        if(ink>.5){
          float l=e>.5?smoothstep(.12,.85,dot(c,vec3(.4,.45,.15))):texture2D(struck,vec2(.5+(u.x-.5)*back,u.y)).r, d=clamp((1.-l)*1.15-.03,0.,.9); vec2 q=gl_FragCoord.xy/fine/1.15;
          float on=max(cutIn(q.x*.31+q.y*.95,d),cutIn(q.x*.9-q.y*.44,max(0.,d-.62)*1.5)); if(e<.5) on=max(on,smoothstep(.485,.492,length(u-.5)));
          gl_FragColor=vec4(mix(vec3(.969,.929,.863),inked,on),1.); return; }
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

/* lux, ink: whether the new metal, or the engraving, will be asked for; what they need is fetched only then */
export async function makeRibbon({ lux = false, ink = false } = {}) {
  const canvas = document.createElement('canvas');
  const r = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  const load = async (src) => { const i = new Image(); i.src = src; await i.decode(); const t = new T.Texture(i); t.anisotropy = 8; t.needsUpdate = true; return t; };
  const [face, edge, struck, heads] = await Promise.all([load(faceUrl), load(edgeUrl), ink ? load(struckUrl) : null, lux ? load(headsUrl) : null]);
  /* the words on the rim: how high they stand, softened so that their walls slope */
  if (lux) await document.fonts.load("600 90px 'Google Sans'").catch(() => {});
  const sign = document.createElement('canvas'), plate = lux ? document.createElement('canvas') : null; sign.width = sign.height = 2;
  const strike = (on, say) => {                                                 // said as many times as go into once round
    on.width = 2048; on.height = 170; const c = on.getContext('2d'); c.fillStyle = '#000'; c.fillRect(0, 0, 2048, 170); c.fillStyle = '#fff'; c.font = "600 122px 'Google Sans', sans-serif"; c.filter = 'blur(1.6px)';
    const w = c.measureText(say).width + 150, n = Math.max(1, Math.round(2048 / w)), by = 2048 / n / w; for (let i = 0; i < n; i++) { c.save(); c.translate(i * 2048 / n, 122); c.scale(by, 1); c.fillText(say, 40, 0); c.restore(); c.beginPath(); c.arc((i + 1) * 2048 / n - 48 * by, 84, 13, 0, 7); c.fill(); }
  }; if (lux) strike(sign, 'Made to be played with');
  const words = new T.CanvasTexture(sign); words.wrapS = T.RepeatWrapping; words.anisotropy = 8; words.colorSpace = T.NoColorSpace;
  let named = null; const say = (name) => { if (!lux) return; strike(plate, name); if (named) named.dispose(); named = new T.CanvasTexture(plate); named.wrapS = T.RepeatWrapping; named.anisotropy = 8; named.colorSpace = T.NoColorSpace; };
  r.setPixelRatio(1); r.setClearColor(0, 0); r.setScissorTest(true);

  const scene = new T.Scene(), cam = new T.PerspectiveCamera(34, 1, .1, 200);
  const pos = new Float32Array((STEPS + 1) * 6), src = new Float32Array(pos.length), ix = [], C = ACROSS + 1, all = (STEPS + 1) * C, mesh = new Float32Array(all * 3), k = new Float32Array(all * 2);
  for (let i = 0; i <= STEPS; i++) for (let j = 0; j < C; j++) { const n = i * C + j; k[n * 2] = j / ACROSS; k[n * 2 + 1] = i / STEPS; if (i < STEPS && j < ACROSS) ix.push(n, n + 1, n + C, n + 1, n + C + 1, n + C); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(mesh, 3)); g.setAttribute('k', new T.BufferAttribute(k, 2)); g.setAttribute('wide', new T.BufferAttribute(new Float32Array(all), 1)); g.setAttribute('along', new T.BufferAttribute(new Float32Array(all), 1)); g.setIndex(ix);
  const mat = new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, transparent: true, side: T.DoubleSide, uniforms: { time: { value: 0 }, heat: { value: 0 }, seed: { value: 0 }, part: { value: new T.Vector2(0, 1) }, coded: { value: 0 }, cut: { value: new Float32Array(27) }, lux: { value: 0 }, face0: { value: 0 }, rows: { value: 9 }, read: { value: 1 }, glide: { value: 0 }, words: { value: words }, ink: { value: 0 }, fine: { value: 3 }, inked: { value: new T.Color() }, shake: { value: 0 }, pluck: { value: new Float32Array(26) }, head: { value: 1 }, span: { value: new T.Vector2(0, 1) } } });
  const band = new T.Mesh(g, mat); band.frustumCulled = false; scene.add(band);
  const coin = makeCoin(face, edge, struck, heads), star = makeStar(); coin.scale.setScalar(RADIUS); star.renderOrder = 2; scene.add(coin, star);

  const V = () => new T.Vector3(), P = V(), D = V(), X = V(), U = V(), O = V(), basis = new T.Matrix4(), turn = new T.Quaternion(), N = V(), Y = new T.Vector3(0, 1, 0), Z = new T.Vector3(0, 0, 1), tip = new T.Vector3(1, 0, 0);
  const curves = new Map();

  /* the ribbon as it lies at one moment. s: { time, head, px, py } */
  function lay(o, asp, s) {
    const path = typeof o.path === 'function' ? o.path(s) : o.path, L = path.length - 1;
    let c = curves.get(o); if (!c || c.points.length !== path.length) { c = new T.CatmullRomCurve3(path.map(V), false, 'centripetal'); curves.set(o, c); }
    path.forEach(([x, y, d], i) => {
      const u = i / L, free = o.still ? 0 : o.loose ? o.loose[i] : Math.sin(Math.PI * u), t = s.time * .55 + u * 6;
      const X0 = x + free * (.010 * Math.sin(t) + .045 * s.px), Y0 = y + free * (.012 * Math.cos(t * .83) + .045 * s.py);
      c.points[i].set((X0 * 2 - 1) * FOV * asp * d, (1 - Y0 * 2) * FOV * d, -d);
    });
    for (let i = 0; i <= STEPS; i++) {
      const u = i / STEPS, q = Math.min(L - 1e-4, u * L), a = Math.floor(q), f = q - a, e = f * f * (3 - 2 * f);
      c.getPoint(u, P); c.getTangent(u, D); X.crossVectors(P, D).normalize().applyAxisAngle(D, path[a][3] * (1 - e) + path[a + 1][3] * e);
      const w = .5 * (o.wide || 1) * (1 + o.flare * Math.pow(Math.min(1, Math.max(0, s.head - (s.from || 0) - u * (s.long || 1))), 1.6));                // it opens out as it is left behind
      const n = i * 6; pos[n] = P.x - X.x * w; pos[n + 1] = P.y - X.y * w; pos[n + 2] = P.z - X.z * w; pos[n + 3] = P.x + X.x * w; pos[n + 4] = P.y + X.y * w; pos[n + 5] = P.z + X.z * w;
    }
    /* even out each edge, or the inside of a bend folds over itself */
    const m = o.soft || SOFT;
    for (let pass = 0; pass < 3; pass++) { src.set(pos); for (let a = 0; a < 6; a++) {
      const y0 = src[a], y1 = src[STEPS * 6 + a], at = (i) => (i < 0 ? 2 * y0 - src[-i * 6 + a] : i > STEPS ? 2 * y1 - src[(2 * STEPS - i) * 6 + a] : src[i * 6 + a]);
      let sum = 0; for (let i = -m; i <= m; i++) sum += at(i);
      for (let i = 0; i <= STEPS; i++) { pos[i * 6 + a] = sum / (2 * m + 1); sum += at(i + m + 1) - at(i - m); }
    } }
    const wide = g.attributes.wide, along = g.attributes.along; let gone = 0;          // along: how many of its own widths it has run, so that words on it keep their shape
    for (let i = 0; i <= STEPS; i++) {
      if (i) { const n = i * 6, d = Math.hypot((pos[n] + pos[n + 3] - pos[n - 6] - pos[n - 3]) / 2, (pos[n + 1] + pos[n + 4] - pos[n - 5] - pos[n - 2]) / 2, (pos[n + 2] + pos[n + 5] - pos[n - 4] - pos[n - 1]) / 2); gone += d / Math.max(.05, Math.hypot(pos[n + 3] - pos[n], pos[n + 4] - pos[n + 1], pos[n + 5] - pos[n + 2])); }
      const n = i * 6, x = pos[n], y = pos[n + 1], z = pos[n + 2], dx = pos[n + 3] - x, dy = pos[n + 4] - y, dz = pos[n + 5] - z, w = Math.hypot(dx, dy, dz);
      for (let j = 0; j < C; j++) { const at = i * C + j, f = j / ACROSS; mesh[at * 3] = x + dx * f; mesh[at * 3 + 1] = y + dy * f; mesh[at * 3 + 2] = z + dz * f; wide.array[at] = w; along.array[at] = gone; }
      if (i === STEPS && o.closed) { const k0 = Math.round(gone / 2.52) * 2.52 / gone; for (let at = 0; at < all; at++) along.array[at] *= k0; }          // words on a ring meet themselves
    }
    g.attributes.position.needsUpdate = wide.needsUpdate = along.needsUpdate = true;
  }
  const middle = (i, to) => { const n = i * 6; return to.set(pos[n] + pos[n + 3], pos[n + 1] + pos[n + 4], pos[n + 2] + pos[n + 5]).multiplyScalar(.5); };
  function shine(s) {
    /* the star: on the part of the rim that is towards the sun, as it rocks into it */
    N.set(0, 0, 1).applyQuaternion(coin.quaternion); const face = N.z < 0 ? -1 : 1; N.multiplyScalar(face);
    O.copy(SUN).addScaledVector(N, -SUN.dot(N)).normalize(); const want = s.glint;
    star.position.copy(coin.position).addScaledVector(O, RADIUS * .96).addScaledVector(N, RADIUS * HALF); star.scale.setScalar(RADIUS * (.62 + .5 * want)); star.material.uniforms.g.value = want;
  }
  function stand(o, s) {                          // the coin, on the end of it
    const q = Math.min(STEPS, Math.max(4, (s.head - (s.from || 0)) / (s.long || 1) * STEPS)), i = Math.min(STEPS - 1, Math.floor(q)), f = q - i;
    middle(i, P).lerp(middle(i + 1, O), f); middle(i - 3, D).sub(P).negate().normalize();
    const n = i * 6; X.set(pos[n + 3] - pos[n], pos[n + 4] - pos[n + 1], pos[n + 5] - pos[n + 2]); X.addScaledVector(D, -X.dot(D)).normalize();
    U.crossVectors(X, D); if (o.keep ? o.keep < 0 : U.dot(P) * (o.side || 1) > 0) { U.negate(); X.negate(); }        // where the ribbon turns over, the coin has to stay on the side it is on
    /* standing, it never quite stops: it rocks a little, and that is what lets the light cross it */
    coin.quaternion.setFromRotationMatrix(basis.makeBasis(D, U, X)).multiply(turn.setFromAxisAngle(tip, s.rock)).multiply(turn.setFromAxisAngle(Y, s.rock * 1.6));
    coin.position.copy(P).addScaledVector(U, RADIUS); coin.material.uniforms.roll.value = s.roll % (TAU / 90);
    shine(s);
  }

  function look(asp, w, h, zoom, x, y) { const fw = Math.max(w, h * asp) * zoom, fh = fw / asp; cam.aspect = asp; cam.setViewOffset(fw, fh, (fw - w) * x, (fh - h) * y, w, h); cam.updateProjectionMatrix(); }

  /* which ridge is under a place on the card, or -1. at: across and down, 0 to 1 */
  function ridge(name, s, { zoom = 1, x = .5, y = .5, lux: metal2 }, w, h, atX, atY) {
    const o = PATHS[name], asp = o.asp || 16 / 9; lay(o, asp, s); look(asp, w, h, zoom, x, y); cam.updateMatrixWorld();
    const X0 = atX * w, Y0 = atY * h; let best = -1, near = 9;
    for (let i = 0; i <= STEPS; i++) {
      const n = i * 6; P.set(pos[n], pos[n + 1], pos[n + 2]).project(cam); O.set(pos[n + 3], pos[n + 4], pos[n + 5]).project(cam);
      const ax = (P.x + 1) / 2 * w, ay = (1 - P.y) / 2 * h, bx = (O.x + 1) / 2 * w, by = (1 - O.y) / 2 * h, dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy) || 1;
      const f = ((X0 - ax) * dx + (Y0 - ay) * dy) / (l * l), off = Math.abs((X0 - ax) * dy - (Y0 - ay) * dx) / l;
      if (f > .055 && f < .945 && off < near) { near = off; best = !metal2 ? Math.floor((f - .055) / .89 * 26) : Math.abs(f - .5) < .105 ? -1 : Math.min(25, Math.floor(f < .5 ? (f - .05) / .345 * 13 : 13 + (f - .605) / .345 * 13)); }
    }
    return best;
  }

  /* draw one view, w by h, into a 2D canvas the same size.
     zoom, x, y: the view is cropped as background-size and background-position would crop it.
     part: 'front' or 'back' of a path with a split */
  function draw(ctx, name, s, { zoom = 1, x = .5, y = .5, part, ink, lux } = {}) {
    const o = PATHS[name], w = ctx.canvas.width, h = ctx.canvas.height, asp = name === 'page' ? w / h : o.asp || 16 / 9;
    if (!w || !h) return;
    if (canvas.width < w || canvas.height < h) r.setSize(Math.max(canvas.width, w), Math.max(canvas.height, h), false);
    band.visible = !o.dial;
    if (o.dial) { coin.position.set(0, 0, -10); coin.quaternion.setFromAxisAngle(tip, (s.flat ? 0 : -.20) + s.py * .1).multiply(turn.setFromAxisAngle(Y, (s.flat ? 0 : .34) + s.px * .2 + s.rock)).multiply(turn.setFromAxisAngle(Z, s.spin || 0)); coin.material.uniforms.roll.value = 0; shine(s); }
    else if (part !== 'front') { lay(o, asp, s); if (o.coin) stand(o, s); }
    look(asp, w, h, zoom, x, y);
    mat.uniforms.time.value = s.time; mat.uniforms.heat.value = s.heat; mat.uniforms.seed.value = o.coin ? 1 : 0; mat.uniforms.head.value = s.head; mat.uniforms.shake.value = s.shake || 0;
    mat.uniforms.part.value.set(s.from || 0, s.long || 1); mat.uniforms.coded.value = s.code ? 1 : 0; if (s.code) mat.uniforms.cut.value.set(s.code);
    for (let i = 0; i < 26; i++) mat.uniforms.pluck.value[i] = s.pluck ? s.pluck[i] : 0;
    mat.uniforms.span.value.set(part === 'back' ? o.split : 0, part === 'front' ? Math.min(o.split + .004, s.head) : s.head);
    coin.visible = Boolean(o.coin || o.dial) && (!part || (s.head < o.split) === (part === 'front'));
    star.visible = coin.visible && !ink;
    for (const m of [mat, coin.material]) { m.uniforms.ink.value = ink ? 1 : 0; m.uniforms.lux.value = lux ? 1 : 0;
    mat.uniforms.rows.value = s.code || s.pluck ? 13 : 9; mat.uniforms.glide.value = s.glide || 0; mat.uniforms.read.value = o.read || 1; if (o.closed) { mat.uniforms.part.value.set(0, 2 / 3); mat.uniforms.heat.value = -1.68; }          // a ring: its light comes round to where it began
    mat.uniforms.words.value = s.code && named ? named : words;
    m.uniforms.fine.value = Math.max(3, w * .0021); if (ink) m.uniforms.inked.value.setRGB(...INKS[ink]); }
    r.setViewport(0, 0, w, h); r.setScissor(0, 0, w, h); r.clear(); r.render(scene, cam);
    ctx.clearRect(0, 0, w, h); ctx.drawImage(canvas, 0, canvas.height - h, w, h, 0, 0, w, h);
  }
  return { draw, ridge, say, turned: (view) => (PATHS[`${view}Gold`] ? `${view}Gold` : view), far: (px, h) => h / (2 * FOV * px), destroy() { r.dispose(); r.forceContextLoss(); } };
}
