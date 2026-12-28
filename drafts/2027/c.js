import {T,kit} from './coin.js';
const Q=200,cv=document.createElement('canvas');cv.width=20*Q;cv.height=12*Q;const g=cv.getContext('2d');   // the floor, 20 x 12
const bg=g.createLinearGradient(0,0,20*Q*.7,12*Q);bg.addColorStop(0,'#3f78f5');bg.addColorStop(1,'#1f49cf');g.fillStyle=bg;g.fillRect(0,0,cv.width,cv.height);
g.translate(10*Q,6*Q);g.scale(Q,Q);const TILT=-.13;g.rotate(TILT);
const SW=1.05,w=3.0,h=5.2,gap=.42;
const two=(x)=>{const a=SW/2,l=x+a,r=x+w-a,t=-h/2+a,b=h/2-a;return[[l,t+1.05],[l,t],[r,t],[r,-.15],[l+.12,b],[r+a,b]]};
const zero=(x)=>{const a=SW/2,l=x+a,r=x+w-a,t=-h/2+a,b=h/2-a;return[[l,0],[l,t],[r,t],[r,b],[l,b],[l,0]]};
const sev=(x)=>{const a=SW/2,t=-h/2+a;return[[x,t],[x+w-a+.05,t],[x+.75,h/2]]};
const x0=-(4*w+3*gap)/2,D=[two(x0),zero(x0+w+gap),two(x0+2*(w+gap)),sev(x0+3*(w+gap))];
function rounded(p,rad){g.beginPath();g.moveTo(...p[0]);for(let i=1;i<p.length-1;i++)g.arcTo(...p[i],...p[i+1],rad);g.lineTo(...p[p.length-1])}
g.lineWidth=SW;g.strokeStyle='#fff8ee';g.lineJoin='round';
let base=[];
// paint: each coin leaves one stripe
let sd=11;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;const coins=[];const LANES=4,lw=SW/LANES;
const sample=(cp,R=.62)=>{const s=[];let last=cp[0];const push=(a,b)=>{const L=Math.hypot(b[0]-a[0],b[1]-a[1]),k=Math.max(2,Math.ceil(L/.03));for(let i=0;i<k;i++)s.push([a[0]+(b[0]-a[0])*i/k,a[1]+(b[1]-a[1])*i/k])};
  for(let i=1;i<cp.length-1;i++){const A=cp[i-1],B=cp[i],C=cp[i+1],la=Math.hypot(A[0]-B[0],A[1]-B[1]),lc=Math.hypot(C[0]-B[0],C[1]-B[1]);const ua=[(A[0]-B[0])/la,(A[1]-B[1])/la],uc=[(C[0]-B[0])/lc,(C[1]-B[1])/lc],cs=ua[0]*uc[0]+ua[1]*uc[1],th=Math.acos(cs);const k=Math.min(R/Math.tan(th/2),la*.5,lc*.5,cs>.3?.6:9);const a=[B[0]+ua[0]*k,B[1]+ua[1]*k],c=[B[0]+uc[0]*k,B[1]+uc[1]*k];push(last,a);for(let t=0;t<1;t+=.04)s.push([(1-t)**2*a[0]+2*t*(1-t)*B[0]+t*t*c[0],(1-t)**2*a[1]+2*t*(1-t)*B[1]+t*t*c[1]]);last=c}
  push(last,cp[cp.length-1]);; return s};
const COL=['#ffb400','#ffc21a','#ffa800','#ffbb0a'];
function run(p,upto){ // paint along the polyline, lanes staggered
 for(let n=0;n<LANES;n++){const off=(n-(LANES-1)/2)*lw;let left=upto+[-.15,.55,.1,-.45][n]*.8,pts=[],end=null;
  // resample a rounded line
  const s=sample(p);
  let dir=[1,0];for(let i=0;i<s.length-1&&left>0;i++){const dx=s[i+1][0]-s[i][0],dy=s[i+1][1]-s[i][1],q=Math.hypot(dx,dy);if(q<1e-6)continue;dir=[dx/q,dy/q];{const N=[s[i][0]-dir[1]*off,s[i][1]+dir[0]*off],Z=pts[pts.length-1];if(!Z||(N[0]-Z[0])*dir[0]+(N[1]-Z[1])*dir[1]>0)pts.push(N)}left-=q}
  g.strokeStyle=COL[n];g.lineWidth=lw*1.02;g.lineJoin='round';g.beginPath();pts.forEach((q,i)=>i?g.lineTo(...q):g.moveTo(...q));g.stroke();
  g.globalAlpha=.16;for(let k=0;k<4;k++){g.lineWidth=.014;g.strokeStyle=k%2?'#fff3b0':'#c76a00';const o=(rnd()-.5)*lw*.8;g.beginPath();pts.forEach((q,i)=>i?g.lineTo(q[0]+o*.6,q[1]+o*.6):g.moveTo(q[0]+o*.6,q[1]+o*.6));g.stroke()}g.globalAlpha=1;
  coins.push([pts[pts.length-1],dir])}}
g.lineWidth=SW;g.strokeStyle='#fff8ee';g.lineJoin='miter';g.miterLimit=3;for(const p of D){g.beginPath();sample(p).concat([p[p.length-1]]).forEach((q,i)=>i?g.lineTo(...q):g.moveTo(...q));g.stroke()}
run(D[0],4.0);run(D[1],10.9);run(D[2],2.2);run(D[3],5.2);
const K=await kit(k,false),r=K.r;r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap;
const s=new T.Scene(),cm=new T.PerspectiveCamera(24,16/9,1,100);cm.position.set(0,-7.2,19.6);cm.lookAt(0,-.05,0);
const tx=new T.CanvasTexture(cv);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=16;
const fl=new T.Mesh(new T.PlaneGeometry(20,12),new T.MeshLambertMaterial({map:tx}));fl.receiveShadow=true;s.add(fl);
s.background=new T.Color('#1f49cf');
const RAD=.46,cs=Math.cos(-TILT),sn=Math.sin(-TILT);
const world=([x,y])=>[x*cs+y*-0+ -(-y)*0+0,0];
const put=(x,y,dx,dy,tip=0)=>{const rot=(a,b)=>[a*Math.cos(TILT)-b*Math.sin(TILT),a*Math.sin(TILT)+b*Math.cos(TILT)];const[p,q]=rot(x,y),[e,f]=rot(dx,dy);
 const m=K.coin(RAD,lw*.86);const d=new T.Vector3(e,-f,0).normalize(),up=new T.Vector3(0,0,1),ax=new T.Vector3().crossVectors(d,up);
 m.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(d,up,ax));m.position.set(p,-q,RAD);s.add(m)};
for(const[[x,y],[dx,dy]]of coins)put(x,y,dx,dy);
s.add(new T.AmbientLight(0xffffff,1.75));const l=new T.DirectionalLight(0xfff4e0,2.1);l.position.set(-9,8,7.2);l.castShadow=true;l.shadow.mapSize.set(4096,4096);Object.assign(l.shadow.camera,{left:-11,right:11,top:9,bottom:-9,near:1,far:40});l.shadow.bias=-.0006;l.shadow.radius=3;s.add(l);
r.render(s,cm);document.title='done';
