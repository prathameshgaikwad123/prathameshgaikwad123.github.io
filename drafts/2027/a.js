import {T,kit} from './coin.js';
const r=new T.WebGLRenderer({canvas:c,preserveDrawingBuffer:true});r.setSize(2400,1350,false);r.outputColorSpace=T.LinearSRGBColorSpace;
const sc=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,0,1);
sc.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({fragmentShader:`
float box(vec2 p,vec2 b){vec2 q=abs(p)-b;return length(max(q,0.))+min(max(q.x,q.y),0.);}
float tri(vec2 p,vec2 a,vec2 b,vec2 c){vec2 e0=b-a,e1=c-b,e2=a-c,v0=p-a,v1=p-b,v2=p-c;vec2 q0=v0-e0*clamp(dot(v0,e0)/dot(e0,e0),0.,1.),q1=v1-e1*clamp(dot(v1,e1)/dot(e1,e1),0.,1.),q2=v2-e2*clamp(dot(v2,e2)/dot(e2,e2),0.,1.);float s=sign(e0.x*e2.y-e0.y*e2.x);vec2 d=min(min(vec2(dot(q0,q0),s*(v0.x*e0.y-v0.y*e0.x)),vec2(dot(q1,q1),s*(v1.x*e1.y-v1.y*e1.x))),vec2(dot(q2,q2),s*(v2.x*e2.y-v2.y*e2.x)));return -sqrt(d.x)*sign(d.y);}
const float R=.09;
// cell is -1..1
float two(vec2 p){ // a dome, and a wedge that leans under it
  float dome=max(length(p-vec2(0.,.06))-(1.-R),-(p.y-.06-R));
  float w=tri(p,vec2(1.-R,-.06-R),vec2(1.-R,-1.+R),vec2(-1.+R*2.2,-1.+R));
  return min(dome,w)-R;}
float seven(vec2 p){ // a bar, and a quarter turn hung from it
  float bar=box(p-vec2(0.,.72),vec2(1.-R,.28-R));
  float leg=tri(p,vec2(-.02,.31-R),vec2(1.-R*1.3,.31-R),vec2(-.42,-1.+R*1.6));
  return min(bar,leg)-R;}
float band(float x){x=fract(x);return smoothstep(.10,.40,x)*(1.-smoothstep(.62,.86,x));}
vec3 film(vec2 w,float d,float id){
  float in_=-d;                                        // depth inside
  float edge=exp(-in_/.055), soft=exp(-in_/.30);
  float x=w.y*.80-w.x*.24+.10*sin(w.x*1.5+id*1.9)+.07*sin(w.y*2.6-w.x*1.1+id)+id*.31;
  x+=soft*.20-edge*.95;
  float s=.075+.05*soft;
  vec3 c=vec3(band(x+s),band(x),band(x-s));
  c=mix(c,vec3(dot(c,vec3(.33))),.05);
  c+=vec3(.10,.055,.03)*(1.-c);
  float rim=smoothstep(.030,.012,in_)*smoothstep(-.004,.008,in_);
  c=mix(c,vec3(.80,.92,1.),rim*(.55+.45*sin(w.x*2.+w.y*3.+id*2.)));
  return c;}
void main(){vec2 p=(gl_FragCoord.xy-vec2(1200.,675.))/150.;  // 16 x 9
  vec3 col=vec3(.043,.043,.047)+.012*fract(sin(dot(gl_FragCoord.xy,vec2(12.9,78.2)))*43758.5);
  const float S=1.76;
  for(int i=0;i<4;i++){ if(i==1)continue; float X=(float(i)-1.5)*3.74;vec2 q=(p-vec2(X,0.))/S; if(abs(q.x)>1.3||abs(q.y)>1.3)continue;
    float d=i==3?seven(q):two(q); float a=1.-smoothstep(-.004,.006,d);
    col=mix(col,film(q+vec2(float(i)*.35,0.),d,i==3?5.75:float(i)*1.3+.4),a);
    col+=vec3(.10,.16,.30)*.35*exp(-max(d,0.)/.05)*(1.-a);
  }
  gl_FragColor=vec4(col,1.);}`})));r.render(sc,cam);
const K=await kit(k);const s2=new T.Scene(),cm=new T.PerspectiveCamera(20,16/9,.1,100);const Z=4.5/Math.tan(10*Math.PI/180);cm.position.z=Z;
const m=K.coin(1.66,.42);m.position.x=-1.87;m.rotation.set(-.10,.34,.1);s2.add(m);const l=new T.DirectionalLight(0xffffff,1.6);l.position.set(-4,6,8);s2.add(l,new T.AmbientLight(0xffffff,.8));
const b=new T.DirectionalLight(0x4aa0ff,2.2);b.position.set(8,-3,1);s2.add(b);
K.r.render(s2,cm);document.title='done';
