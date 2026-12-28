import * as T from 'three';
import {RoomEnvironment} from '../../node_modules/three/examples/jsm/environments/RoomEnvironment.js';
export {T};
export async function kit(canvas,alpha=true){
 const r=new T.WebGLRenderer({canvas,alpha,antialias:true,preserveDrawingBuffer:true});r.setSize(2400,1350,false);r.toneMapping=T.NoToneMapping;
 const env=new T.PMREMGenerator(r).fromScene(new RoomEnvironment(),.03).texture;
 const L=(u)=>new T.TextureLoader().loadAsync(u);const [face,rid]=await Promise.all([L('coin-face-large.webp'),L('coin-ridges.webp')]);
 for(const t of[face,rid]){t.colorSpace=T.SRGBColorSpace;t.anisotropy=8}
 rid.wrapS=rid.wrapT=T.RepeatWrapping;
 const mat=(o)=>new T.MeshStandardMaterial({metalness:.35,roughness:.32,envMap:env,envMapIntensity:.55,...o});
 function coin(rad,thick,o={}){ // axis = z
  const g=new T.Group(),h=thick/2,b=.03*rad;
  const f=face.clone();f.repeat.set(.984,.984);f.offset.set(.008,.008);f.needsUpdate=true;
  for(const s of[1,-1]){const m=new T.Mesh(new T.CircleGeometry(rad-b,o.n?64:160),(s<0&&o.back?mat({color:o.back,metalness:.1,roughness:.62,envMapIntensity:.4}):mat({map:f})));m.position.z=h*s;if(s<0)m.rotation.y=Math.PI;g.add(m)}
  const N=o.n||90,pts=[],pos=[],idx=[],col=[];const seg=N*(o.n?4:8);
  const rows=[[rad-b,h],[rad,h-b],[rad,h-b-.001],[rad,-h+b+.001],[rad,-h+b],[rad-b,-h]];
  rows.forEach(([q,z],i)=>{for(let j=0;j<=seg;j++){const a=j/seg*Math.PI*2,rr=(i==2||i==3)?q*(1-.02*(.5+.5*Math.cos(a*N))**2):q;pos.push(rr*Math.cos(a),rr*Math.sin(a),z);const c=(i==2||i==3)?1-.62*(.5+.5*Math.cos(a*N))**2:1;col.push(c,c*.94,c*.8)}});
  for(let i=0;i<rows.length-1;i++)for(let j=0;j<seg;j++){const a=i*(seg+1)+j,b2=a+seg+1;idx.push(a,b2,a+1,b2,b2+1,a+1)}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(col,3));geo.setIndex(idx);geo.computeVertexNormals();
  g.add(new T.Mesh(geo,mat({color:0xf2b83a,vertexColors:true,side:T.DoubleSide,metalness:.55})));
  g.traverse(m=>{m.castShadow=true});return g}
 return{r,coin,env}}
