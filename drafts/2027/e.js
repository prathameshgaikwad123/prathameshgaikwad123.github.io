// a wall of two-sided coins. 2026 is one side, 2027 the other
import {T,kit} from './coin.js';
const WALL='#0a3b2e',BACK=0x0f6b50;
const K=await kit(k,false),r=K.r;r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap;
const s=new T.Scene(),cm=new T.PerspectiveCamera(22,16/9,1,100);const Z=4.5/Math.tan(11*Math.PI/180);cm.position.set(0,0,Z);
s.background=new T.Color(WALL);const w=new T.Mesh(new T.PlaneGeometry(24,14),new T.MeshLambertMaterial({color:WALL}));w.position.z=-.32;w.receiveShadow=true;s.add(w);
await document.fonts.load('700 100px GS');
const t=document.createElement('canvas');t.width=1600;t.height=900;const g=t.getContext('2d',{willReadFrequently:true});g.textAlign='center';g.textBaseline='alphabetic';
const read=(txt)=>{g.clearRect(0,0,1600,900);g.font='700 690px GS';g.save();g.translate(800,690);g.scale(.96,1);g.letterSpacing='-14px';g.fillText(txt,0,0);g.restore();return g.getImageData(0,0,1600,900).data};
const a=read('2026'),b=read('2027');
const avg=(d,x,y,q)=>{let n=0,c=0;for(let i=-q;i<=q;i+=4)for(let j=-q;j<=q;j+=4){const X=Math.round(x+i),Y=Math.round(y+j);if(X<0||Y<0||X>1599||Y>899||i*i+j*j>q*q)continue;n+=d[(Y*1600+X)*4+3]/255;c++}return c?n/c:0};
const P=.262,RAD=.125,sm=(a,b,v)=>{const k=Math.min(1,Math.max(0,(v-a)/(b-a)));return k*k*(3-2*k)};
const pro=K.coin(RAD,.034,{n:26,back:BACK});const ry=P*.866;let n=0;const all=[];
for(let j=-21;j<=21;j++)for(let i=-33;i<=33;i++){const x=(i+(j&1?.5:0))*P,y=j*ry;if(Math.abs(x)>8.3||Math.abs(y)>4.7)continue;
 const px=800+x*100,py=450-y*100;const m=new T.Object3D();m.position.set(x,y,0);
 const was=avg(a,px,py,11),is=avg(b,px,py,11);
 // the turn goes across from the left; it has reached the last figure
 const v=is,R0=Math.hypot(x-2.3,y+.4);
 const crest=Math.exp(-(((R0-2.5)/.42)**2))+.45*Math.exp(-(((R0-4.1)/.5)**2));
 let ang=Math.PI*(1-sm(.12,.88,v));ang+=crest*1.0*(v>.5?1:-1);
 m.rotation.set(0,0,0);m.quaternion.setFromAxisAngle(new T.Vector3(.33,-.94,0).normalize(),ang+.07*Math.sin(i*7.3+j*3.1));m.updateMatrix();all.push(m.matrix);n++}
pro.children.forEach(c=>{c.updateMatrix();const I=new T.InstancedMesh(c.geometry,c.material,all.length);all.forEach((q,i)=>I.setMatrixAt(i,new T.Matrix4().multiplyMatrices(q,c.matrix)));I.castShadow=I.receiveShadow=true;s.add(I)});
s.add(new T.AmbientLight(0xffffff,.55));const l=new T.DirectionalLight(0xfff0d8,1.5);l.position.set(-7,9,12);l.castShadow=true;l.shadow.mapSize.set(4096,4096);Object.assign(l.shadow.camera,{left:-10,right:10,top:7,bottom:-7,near:1,far:40});l.shadow.bias=-.0006;l.shadow.radius=3;s.add(l);
r.render(s,cm);document.title='done';
