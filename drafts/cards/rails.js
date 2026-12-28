// One throw: a coin rolled away, and the light its ridges leave behind it.
import {T,kit} from './coin.js';
const V=(...a)=>new T.Vector3(...a);
const vs=`attribute vec2 k; varying vec2 u; varying vec3 at; varying vec3 no; void main(){u=k; at=position; no=normal; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`;
const fs=`varying vec2 u; varying vec3 at; varying vec3 no; uniform float time,paper; uniform vec2 span; uniform vec3 ground;
float h(float n){return fract(sin(n*127.1+3.7)*43758.5453);}
vec3 ink(float n){ // the weight of each red: mostly the house red, a few hot, very few pale
  float r=h(n); vec3 deep=vec3(.30,.012,.045),red=vec3(.80,.045,.13),hot=vec3(1.,.13,.17),cor=vec3(1.,.42,.36),pal=vec3(1.,.84,.80);
  return r<.26?deep:r<.55?red:r<.75?hot:r<.88?cor:pal;}
void main(){
  const float N=20.; if(u.y<span.x||u.y>span.y) discard; float x=(u.x+.011*sin(u.x*31.+1.)+.007*sin(u.x*57.))*N,w=fwidth(x),n=floor(x),p=fract(x);
  float id=n; float s=.35+h(n+9.)*.9;
  vec3 c=ink(id);
  // light running along the rail, away from the hand
  float run=fract(u.y*(.9+h(n+2.)*.8)-time*.10*s+h(n+5.)); float comet=smoothstep(.0,.75,run)*smoothstep(1.,.93,run);
  float body=.62+.6*comet;
  // each rail is a ridge: lit on one shoulder, dark on the other
  float ridge=mix(1.,.72+.42*smoothstep(1.,.05,p),smoothstep(.55,.12,w));
  vec3 lit=c*body*ridge+vec3(1.,.55,.45)*pow(comet,5.)*.34*ridge;
  lit+=vec3(1.,.75,.68)*exp(-pow((p-.16)/.07,2.))*.42*comet*smoothstep(.3,.08,w);
  float gap=smoothstep(0.,max(w,.02)*1.2,p-.03)*smoothstep(0.,max(w,.02)*1.2,.97-p); gap=mix(gap,.86,smoothstep(.25,.8,w));
  vec3 bed=mix(vec3(.07,.004,.014),vec3(.42,.01,.05),paper);
  lit=mix(bed,lit,gap);
  float g=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5; lit+=g*.045;
  float edge=smoothstep(0.,fwidth(u.x)*1.3,u.x)*smoothstep(0.,fwidth(u.x)*1.3,1.-u.x);
  gl_FragColor=vec4(lit,edge);}`;
export async function makeRails(canvas){
 const K=await kit(canvas,true),r=K.r;r.outputColorSpace=T.SRGBColorSpace;
 const S=900,g=new T.BufferGeometry(),pos=new Float32Array((S+1)*6),k=new Float32Array((S+1)*4),ix=[];
 for(let i=0;i<=S;i++){k.set([0,i/S,1,i/S],i*4);if(i<S)ix.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2)}
 g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(new Float32Array(pos.length),3));g.setAttribute('k',new T.BufferAttribute(k,2));g.setIndex(ix);
 const m=new T.ShaderMaterial({vertexShader:vs,fragmentShader:fs,transparent:true,side:T.DoubleSide,uniforms:{time:{value:0},span:{value:new T.Vector2(0,1)},paper:{value:0},ground:{value:V()}}});
 const band=new T.Mesh(g,m);band.frustumCulled=false;const s=new T.Scene();s.add(band);
 const TH=1,RAD=2.5,coin=K.coin(RAD,TH*.96,{n:64});s.add(coin);
 s.add(new T.AmbientLight(0xffffff,.55));const key=new T.DirectionalLight(0xfff0dc,1.5);key.position.set(-6,9,12);s.add(key);const red=new T.DirectionalLight(0xff2030,1.6);red.position.set(3,-4,6);s.add(red);
 const cam=new T.PerspectiveCamera(34,16/9,.1,400);
 return{r,draw(o,w,h,time){
  const fov=o.fov||34,hh=Math.tan(fov*Math.PI/360),asp=o.asp||w/h;
  const c=new T.CatmullRomCurve3(o.path.map(([x,y,d])=>V((x*2-1)*hh*asp*d,(1-y*2)*hh*d,-d)),false,'centripetal');const L=o.path.length-1;
  const bankAt=(u)=>{const q=Math.min(L-1e-4,u*L),i=Math.floor(q),f=q-i,e=f*f*(3-2*f);return(o.path[i][3]||0)*(1-e)+(o.path[i+1][3]||0)*e};
  const P=V(),D=V(),U=V(),X=V();let rollLen=c.getLength();
  for(let i=0;i<=S;i++){const u=i/S;c.getPoint(u,P);c.getTangent(u,D);X.crossVectors(D,P).normalize().negate();const b=bankAt(u);X.applyAxisAngle(D,b);
   const wd=TH*.5*(o.wide||1)*(1+(o.flare??2.4)*Math.pow(1-u,1.6));pos.set([P.x-X.x*wd,P.y-X.y*wd,P.z-X.z*wd,P.x+X.x*wd,P.y+X.y*wd,P.z+X.z*wd],i*6)}
  // round off the inside of a bend, where the edge would fold over itself
  for(let pass=0;pass<3;pass++){const q=o.soft??34,src=pos.slice();for(let e=0;e<2;e++)for(let a=0;a<3;a++){const at=(i)=>src[Math.min(S,Math.max(0,i))*6+e*3+a];let sum=0;
    const y0=at(0),y1=at(S),get=(i)=>i<0?2*y0-at(-i):i>S?2*y1-at(2*S-i):at(i);for(let i=-q;i<=q;i++)sum+=get(i);for(let i=0;i<=S;i++){pos[i*6+e*3+a]=sum/(2*q+1);sum+=get(i+q+1)-get(i-q)}}}
  g.attributes.position.needsUpdate=true;
  const up=U.crossVectors(X,D).normalize();const ax=X.clone();
  coin.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(D,up,ax)).multiply(new T.Quaternion().setFromAxisAngle(V(0,0,1),-time*1.6));const z=(o.wide||1);coin.scale.setScalar(z);if(up.y<0)up.negate();coin.position.copy(P).addScaledVector(up,RAD*z);coin.visible=(o.span?o.span[1]:1)>=1&&!o.nocoin;m.uniforms.span.value.set(...(o.span||[0,1]));
  m.uniforms.time.value=time;m.uniforms.paper.value=o.paper||0;
  r.setSize(w,h,false);cam.aspect=asp;cam.fov=fov;cam.position.set(0,0,0);cam.lookAt(0,0,-1);cam.updateProjectionMatrix();
  r.setClearColor(0,0);r.render(s,cam);}}}
