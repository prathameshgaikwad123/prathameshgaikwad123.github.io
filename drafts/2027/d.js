// the coins hang anywhere in the air; only their shadow says anything
import {T,kit} from './coin.js';
let sd=5;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
const K=await kit(k,false),r=K.r;r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap;
const s=new T.Scene();const cm=new T.PerspectiveCamera(35,16/9,1,200);cm.position.set(0,-15,14.5);cm.lookAt(0,1.1,1.2);
const G=document.createElement('canvas');G.width=64;G.height=1024;const g=G.getContext('2d');const q=g.createLinearGradient(0,0,0,1024);q.addColorStop(0,'#ff8f6b');q.addColorStop(.45,'#ffb38a');q.addColorStop(1,'#ffd9b0');g.fillStyle=q;g.fillRect(0,0,64,1024);const tx=new T.CanvasTexture(G);tx.colorSpace=T.SRGBColorSpace;
const fl=new T.Mesh(new T.PlaneGeometry(90,50),new T.MeshBasicMaterial({map:tx}));fl.position.y=8;s.add(fl);s.background=new T.Color('#ff8f6b');
const sh=new T.Mesh(new T.PlaneGeometry(90,50),new T.ShadowMaterial({color:0x4a0f3c,opacity:.86}));sh.position.set(0,8,.004);sh.receiveShadow=true;s.add(sh);
// 2027 as a line of dots on the floor
const C=new T.CurvePath();const w=2.8,h=4.7,gap=1.15,x0=-(4*w+3*gap)/2+.75,y0=-3.9;
const L=(a,b)=>new T.LineCurve3(new T.Vector3(...a,0),new T.Vector3(...b,0)),A=(x,y,rx,ry,a,b)=>{const p=[];for(let i=0;i<=40;i++){const t=a+(b-a)*i/40;p.push(new T.Vector3(x+rx*Math.cos(t),y+ry*Math.sin(t),0))}return new T.CatmullRomCurve3(p)};
const path=(...c)=>{const p=new T.CurvePath();c.forEach(e=>p.add(e));return p},R=w/2;
const two=(x)=>path(A(x+R,y0+h-R,R,R,Math.PI*.95,-.55),L([x+R+R*Math.cos(-.55),y0+h-R+R*Math.sin(-.55)],[x,y0]),L([x,y0],[x+w,y0]));
const D=[two(x0),path(A(x0+w+gap+R,y0+h/2,R,h/2,0,Math.PI*2)),two(x0+2*(w+gap)),path(L([x0+3*(w+gap),y0+h],[x0+3*(w+gap)+w,y0+h]),L([x0+3*(w+gap)+w,y0+h],[x0+3*(w+gap)+w*.32,y0]))];
const sun=new T.Vector3(-.46,.72,.96).normalize();   // to the sun: behind, up on the left
const pro=K.coin(1,.2,{n:80});pro.traverse(m=>{if(m.material)m.material.roughness=.6});let count=0;
for(const p of D){const len=p.getLength(),n=Math.round(len/.22);for(let i=0;i<=n;i++){const f=p.getPointAt(Math.min(1,i/n));const m=pro.clone(),rad=.40+rnd()*.06;m.scale.setScalar(rad);
 const z=2.8+rnd()*3.3;m.position.set(f.x+sun.x/sun.z*z,f.y+sun.y/sun.z*z,z);
 // tipped any way that still gives nearly the same shadow
 m.rotation.set((rnd()-.5)*.95,(rnd()-.5)*.95,rnd()*6);s.add(m);count++}}
console.log('coins',count);
s.add(new T.AmbientLight(0xffd8c0,.35));const l=new T.DirectionalLight(0xffd9a0,1.0);l.position.copy(sun).multiplyScalar(40);l.castShadow=true;l.shadow.mapSize.set(8192,8192);Object.assign(l.shadow.camera,{left:-13,right:13,top:13,bottom:-13,near:1,far:80});l.shadow.bias=-.0005;l.shadow.radius=2;s.add(l,l.target);
const f=new T.DirectionalLight(0xff9a70,.8);f.position.set(0,-10,8);s.add(f);
r.render(s,cm);document.title='done';
