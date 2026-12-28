/* The scratch card under the coin of 2027 (hand.js, "scratch"). On top is a sheet of red
   foil with the old year printed on it. Where it has been rubbed away the new year shows,
   in metal that has not set yet. One rectangle the size of the card, drawn before the coin.

   What has been rubbed is an ordinary canvas, painted a stroke at a time and handed to
   the shader; year-numbers.webp says how far every place is from the edge of a number. */

import * as T from 'three';
import numbersUrl from './assets/year-numbers.webp';

const RW = 640, RH = 360;

const PAINT = `
  uniform sampler2D numbers, rubbed; uniform float time, bare; uniform vec2 slot, hand; varying vec2 v;
  float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
  float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y); }
  float cloud(vec2 p){ return noise(p)*.6+noise(p*2.1+7.)*.28+noise(p*4.3+3.)*.12; }
  // how far gone the foil is at p: more than a half, and it is off
  float gone(vec2 p){
    vec2 q=vec2(p.x*1.7778,p.y); float r=texture2D(rubbed,p).r*1.12+(noise(q*70.)-.5)*.30+(noise(q*190.)-.5)*.16;
    if(bare<.0001) return r;
    float far=length(q-vec2(slot.x*1.7778,slot.y))/1.9; return r+smoothstep(-.05,.10,bare*1.25-far+(cloud(q*6.)-.5)*.30)*1.2;
  }
  // the colours the metal goes through, over and over: night, red, gold, white heat, and a cold edge
  vec3 metal(float x){
    x=fract(x); vec3 c=vec3(.03,.008,.012);
    c=mix(c,vec3(.62,.02,.07),smoothstep(.04,.20,x)); c=mix(c,vec3(1.,.42,.05),smoothstep(.17,.32,x)); c=mix(c,vec3(1.,.80,.34),smoothstep(.29,.42,x));
    c=mix(c,vec3(1.,.985,.93),smoothstep(.40,.52,x)); c=mix(c,vec3(.98,.62,.50),smoothstep(.62,.74,x)); c=mix(c,vec3(.55,.03,.16),smoothstep(.72,.86,x)); return mix(c,vec3(.03,.008,.012),smoothstep(.85,1.,x));
  }
  void main(){
    vec2 q=vec2(v.x*1.7778,v.y); vec2 n=texture2D(numbers,v).rg; float aa=.012;
    // the foil: the card's red, faintly brushed, with the old year in white
    float lit=length((v-vec2(.5,.76))/vec2(.85,.95)); vec3 red=mix(vec3(.831,.094,.196),vec3(.796,.075,.184),smoothstep(0.,.48,lit)); red=mix(red,vec3(.627,.047,.153),smoothstep(.48,1.,lit));
    vec3 foil=mix(red,vec3(.975,.968,.955),smoothstep(.5-aa,.5+aa,n.r)); foil*=1.+(noise(vec2(q.x*5.,q.y*340.))-.5)*.05;
    // under it: the new year
    float s=(n.g-.5)*2.; float e=.0045;
    vec2 g=vec2(texture2D(numbers,v+vec2(e,0.)).g-texture2D(numbers,v-vec2(e,0.)).g,texture2D(numbers,v+vec2(0.,e*1.7778)).g-texture2D(numbers,v-vec2(0.,e*1.7778)).g)*(.06/(e*1.7778));
    float edge=1.-smoothstep(0.,.52,s), bulge=edge*edge; vec2 flow=q*1.15+vec2(time*.05,-time*.035);
    float x=dot(q,vec2(.42,1.05))*1.75+cloud(flow)*1.9+noise(flow*2.3+9.)*.35+dot(g,vec2(.55,.8))*bulge*.80+dot(v-.5,hand)*.9+time*.035;
    vec3 hot=metal(x); hot+=vec3(1.,.93,.80)*pow(edge,7.)*max(0.,dot(g,vec2(-.5,.8)))*1.3;
    vec3 night=vec3(.035,.012,.018)+vec3(.50,.05,.05)*exp(-max(0.,-s)*5.5)*.42;                        // it glows on what is round it
    vec3 under=mix(night,hot,smoothstep(-.02,.05,s));
    float a=gone(v), off=smoothstep(.47,.53,a), over=1.-smoothstep(.40,.62,gone(v+vec2(-.0035,.0075)));
    under*=1.-.62*over;                                                                                    // the foil stands a little above it
    foil=mix(foil,vec3(1.,.90,.86),smoothstep(.36,.50,a)*.75);                                             // and is pale where it is torn
    gl_FragColor=vec4(mix(foil,under,off),1.);
  }`;

export async function makeFoil(renderer, scene) {
  const img = new Image(); img.src = numbersUrl; await img.decode();
  const numbers = new T.Texture(img); numbers.anisotropy = 4; numbers.needsUpdate = true;
  const pad = document.createElement('canvas'); pad.width = RW; pad.height = RH; const g = pad.getContext('2d', { willReadFrequently: true });
  g.fillStyle = '#000'; g.fillRect(0, 0, RW, RH); g.lineCap = 'round';
  const rubbed = new T.CanvasTexture(pad); rubbed.generateMipmaps = false; rubbed.minFilter = T.LinearFilter;
  const sheet = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
    depthTest: false, depthWrite: false,
    uniforms: { numbers: { value: numbers }, rubbed: { value: rubbed }, time: { value: 0 }, bare: { value: 0 }, slot: { value: new T.Vector2(.5, .5) }, hand: { value: new T.Vector2() } },
    vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,1.,1.); }', fragmentShader: PAINT,
  }));
  sheet.frustumCulled = false; sheet.renderOrder = -10; scene.add(sheet);
  let hairs = [];
  return {
    uniforms: sheet.material.uniforms,
    /* a stroke from one place to another, in shares of the card from its top left; wide in shares of its width.
       It is many fine ones side by side, so its sides are ragged and it misses a little. */
    rub(ax, ay, bx, by, wide) {
      const dx = (bx - ax) * RW, dy = (by - ay) * RH, l = Math.hypot(dx, dy); if (l < .5) return;
      const nx = -dy / l, ny = dx / l, r = wide * RW / 2;
      if (!hairs.length) hairs = Array.from({ length: 22 }, (_, i) => [(i / 21 * 2 - 1) * (.86 + Math.random() * .2), 2 + Math.random() * 5, .5 + Math.random() * .55]);
      /* the middle comes away whole */
      g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = r * 1.25; g.beginPath(); g.moveTo(ax * RW, ay * RH); g.lineTo(bx * RW, by * RH); g.stroke();
      for (const [at, w, a] of hairs) { const o = at * r; g.strokeStyle = `rgba(255,255,255,${a * (1 - .45 * at * at)})`; g.lineWidth = w; g.beginPath(); g.moveTo(ax * RW + nx * o, ay * RH + ny * o); g.lineTo(bx * RW + nx * o, by * RH + ny * o); g.stroke(); }
      rubbed.needsUpdate = true;
    },
    /* a new sheet */
    renew() { g.fillStyle = '#000'; g.fillRect(0, 0, RW, RH); hairs = []; rubbed.needsUpdate = true; },
    /* how much of the band the number is in has been rubbed, 0 to 1 */
    done() { const d = g.getImageData(0, RH * .22, RW, RH * .56).data; let n = 0, all = 0; for (let i = 0; i < d.length; i += 4 * 37) { all++; if (d[i] > 110) n++; } return n / all; },
  };
}
