import {T,kit} from './coin.js';
const G=c.getContext('2d');let g;const W=400;            // the line is as wide as the coin
const V=(x,y)=>new T.Vector3(x,y,0);
function path(list){const cp=new T.CurvePath();for(const s of list)cp.add(s.length==2?new T.LineCurve3(...s):new T.CubicBezierCurve3(...s));return cp}
const two=path([[V(330,560),V(330,40),V(1130,20),V(1130,500)],[V(1130,500),V(1130,900),V(330,900),V(300,1200)],[V(300,1200),V(300,1460)]]);
const sev=path([[V(1180,250),V(2010,250)],[V(2010,250),V(2210,250),V(2210,360),V(2120,520)],[V(2120,520),V(1810,1080)]]);
const mix=(stops,t)=>{let i=0;while(i<stops.length-2&&t>stops[i+1][0])i++;const[a,A]=stops[i],[b,B]=stops[i+1];let k=Math.min(1,Math.max(0,(t-a)/(b-a)));k=k*k*(3-2*k);return A.map((v,n)=>v+(B[n]-v)*k)};
const css=(q)=>`rgb(${q.map(Math.round)})`;
function ribbon(p,L,Rr,n=900){ // L, Rr: colours down each side
 const o=[];for(let i=0;i<=n;i++){const t=i/n,P=p.getPointAt(t),d=p.getTangentAt(t);o.push([P.x,P.y,-d.y,d.x,t])}
 for(let i=0;i<n;i++){const[a,b,nx,ny,t]=o[i],[x,y,mx,my]=o[i+1],h=W/2;const gr=g.createLinearGradient(a-nx*h,b-ny*h,a+nx*h,b+ny*h);
  const A=mix(L,t),B=mix(Rr,t);for(let s=0;s<=4;s++){const k=s/4;gr.addColorStop(k,css(A.map((v,m)=>v+(B[m]-v)*k*k*(3-2*k))))}
  g.fillStyle=gr;g.beginPath();const e=1.2,dx=(x-a),dy=(y-b),q=Math.hypot(dx,dy)||1,ux=dx/q*e,uy=dy/q*e;
  g.moveTo(a-nx*h,b-ny*h);g.lineTo(a+nx*h,b+ny*h);g.lineTo(x+mx*h+ux,y+my*h+uy);g.lineTo(x-mx*h+ux,y-my*h+uy);g.fill()}}
const mag=[238,18,190],red=[250,28,60],org=[255,112,10],yel=[255,190,20],vio=[110,30,230],blu=[14,62,255],sky=[20,140,255],pur=[190,20,235],grn=[0,150,110];

const layer=()=>{const k=document.createElement('canvas');k.width=2400;k.height=1350;return k};
let sd=7;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
function printed(draw){ // colour softened inside its own shape, then grain
 const A=layer();g=A.getContext('2d');draw();const B=layer(),h=B.getContext('2d',{willReadFrequently:true});h.drawImage(A,0,0);h.filter='blur(34px)';h.drawImage(A,0,0);h.filter='none';h.globalCompositeOperation='destination-in';h.drawImage(A,0,0);
 const I=h.getImageData(0,0,2400,1350),d=I.data,src=new Uint8ClampedArray(d);
 for(let y=0;y<1350;y++)for(let x=0;x<2400;x++){const i=(y*2400+x)*4;if(d[i+3]<250)continue;const X=Math.min(2399,Math.max(0,x+Math.round((rnd()+rnd()-1)*50))),Y=Math.min(1349,Math.max(0,y+Math.round((rnd()+rnd()-1)*50)));let j=(Y*2400+X)*4;if(src[j+3]<250)j=i;const n=(rnd()-.5)*26;for(let m=0;m<3;m++)d[i+m]=src[j+m]+n}
 h.putImageData(I,0,0);return B}
const S7=printed(()=>ribbon(sev,[[0,org],[.28,red],[.46,mag],[.68,vio],[1,blu]],[[0,yel],[.26,org],[.42,red],[.6,pur],[.74,vio],[1,sky]]));
const bar=path([[V(100,1200),V(1190,1200)]]);
const S2=printed(()=>{g.fillStyle=css([236,24,140]);g.fillRect(300,1000,890,400);ribbon(two,[[0,pur],[.22,mag],[.40,red],[.58,mag],[.70,pur],[.80,grn],[.9,vio],[1,pur]],[[0,mag],[.22,red],[.42,org],[.62,red],[.74,mag],[.84,vio],[1,mag]]);
 const q=g.createLinearGradient(330,0,1190,0);q.addColorStop(0,'rgba(200,20,190,0)');q.addColorStop(.22,'rgba(240,24,130,.95)');q.addColorStop(.5,css(red));q.addColorStop(.78,css(org));q.addColorStop(1,css(yel));g.fillStyle=q;g.fillRect(300,1000,890,400)});
// the 2 lies over the 7, and shades it a little
const sh=layer(),x=sh.getContext('2d');x.drawImage(S7,0,0);x.globalCompositeOperation='source-atop';x.shadowColor='rgba(70,0,50,.55)';x.shadowBlur=70;x.shadowOffsetX=16;x.drawImage(S2,0,0);
G.drawImage(sh,0,0);G.drawImage(S2,0,0);
const K=await kit(k);const s=new T.Scene(),cm=new T.OrthographicCamera(0,2400,0,-1350,-1000,1000);cm.position.z=500;
const E=sev.getPointAt(1),m=K.coin(W/2+4,54);m.position.set(E.x,-E.y,0);m.rotation.set(-.10,.16,.5);s.add(m);
const l=new T.DirectionalLight(0xffffff,1.0);l.position.set(-4,6,8);s.add(l,new T.AmbientLight(0xffffff,.7));K.r.render(s,cm);
k.style.filter='drop-shadow(26px 34px 30px rgba(20,0,60,.42))';document.title='done';
