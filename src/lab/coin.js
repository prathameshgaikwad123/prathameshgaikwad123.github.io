/* The coin, by looking at it: for each point of the picture a ray meets a short
   cylinder of gold, and what it sees is a studio with two soft lamps and the
   colour of the world the coin is in. While it spins, the samples that smooth its
   edge are also spread over the time the shutter is open, so it blurs as it should. */

const VERT = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
const FRAG = `precision highp float;
uniform vec2 at;uniform float r,spin,tilt,roll,blur,high,alpha;uniform vec3 floor_;uniform vec2 lamp;uniform sampler2D relief;
const float T=.1;const float TAU=6.2831853;
vec3 room(vec3 d){
  float up=d.y*.5+.5;
  vec3 c=mix(floor_*.6,vec3(1.02,.97,.88),smoothstep(.10,.62,up));
  c+=2.3*smoothstep(.80,.93,dot(d,normalize(vec3(lamp.x-.35,lamp.y+.45,.85))));
  c+=1.3*smoothstep(.90,.965,dot(d,normalize(vec3(.85,.35,.45))));
  c+=1.1*smoothstep(.86,.97,dot(d,normalize(vec3(-.9,-.1,.35))));
  c*=1.-.45*smoothstep(.93,.99,dot(d,normalize(vec3(.42,-.18,.88))));
  return c;
}
vec4 coin(vec2 q,float s){
  float cs=cos(s),sn=sin(s),ct=cos(tilt),st=sin(tilt),cr=cos(roll),sr=sin(roll);
  mat3 Y=mat3(cs,0.,-sn,0.,1.,0.,sn,0.,cs),X=mat3(1.,0.,0.,0.,ct,st,0.,-st,ct),Z=mat3(cr,sr,0.,-sr,cr,0.,0.,0.,1.);
  mat3 M=X*Z*Y;
  vec3 o=vec3(q,4.)*M,d=vec3(0.,0.,-1.)*M;
  float dz=abs(d.z)<1e-4?1e-4:d.z,za=(-T-o.z)/dz,zb=(T-o.z)/dz,z0=min(za,zb),z1=max(za,zb);
  float A=dot(d.xy,d.xy),B=dot(o.xy,d.xy),C=dot(o.xy,o.xy)-1.,c0=-1e4,c1=1e4;
  if(A>1e-6){float D=B*B-A*C;if(D<0.)return vec4(0.);D=sqrt(D);c0=(-B-D)/A;c1=(-B+D)/A;}else if(C>0.)return vec4(0.);
  float t=max(z0,c0);if(t>min(z1,c1))return vec4(0.);
  vec3 p=o+d*t,n;float shade=1.;
  if(z0>c0){
    float side=-sign(d.z),l=length(p.xy);vec2 uv=vec2(p.x*side,p.y)*.5+.5;const float e=1./420.;
    float h=texture2D(relief,uv).r;
    vec2 g=vec2(texture2D(relief,uv+vec2(e,0.)).r-h,texture2D(relief,uv+vec2(0.,e)).r-h);
    n=vec3(p.xy*.24-vec2(g.x*side,g.y)*1.5,side);
    n.xy+=p.xy/max(l,.01)*smoothstep(.955,1.,l)*1.1;
    shade=mix(.80,1.,h)*(1.-.35*smoothstep(.80,.875,l)*(1.-smoothstep(.875,.90,l)));
  }else{
    float a=atan(p.y,p.x),w=sin(a*96.);vec2 k=p.xy;
    n=vec3(k+vec2(-k.y,k.x)*w*.55,p.z/T*.35);shade=.72+.28*cos(a*96.);
  }
  n=normalize(M*n);
  vec3 v=reflect(vec3(0.,0.,-1.),n);float f=pow(1.-clamp(n.z,0.,1.),5.);
  vec3 gold=mix(vec3(1.,.72,.25),vec3(1.,.93,.75),f);
  vec3 c=room(v)*gold*shade+gold*.15;
  c=1.-exp(-c*1.75);return vec4(pow(c,vec3(.92)),1.);
}
float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){
  vec2 q=(gl_FragCoord.xy-at)/r;float px=1./r;vec4 sum=vec4(0.);float j=hash(gl_FragCoord.xy)*step(.01,abs(blur));
  for(int i=0;i<8;i++){float f=(float(i)+j)/8.;vec2 o=vec2(fract(float(i)*.375+.0625),(float(i)+.5)/8.)-.5;sum+=coin(q+o*px,spin+blur*(f-.5));}
  sum/=8.;
  float wide=abs(cos(spin))*.93+.12,soft=.10+high*.5;vec2 sq=q-vec2(.05+high*.10,-.10-high*.55);
  float sh=(1.-smoothstep(1.-soft,1.+soft,length(sq/vec2(wide+soft*.4,1.))))*(.42-.26*min(high,1.));
  float a=sum.a+(1.-sum.a)*sh;
  gl_FragColor=vec4(sum.rgb+vec3(.10,.01,.02)*sh*(1.-sum.a),a)*alpha;
}`;

/* What is struck into it: a rim, a ring of beads, the sentence round the edge, initials. */
function struck() {
    const c = document.createElement('canvas'); c.width = c.height = 1024;
    const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1024);
    g.translate(512, 512); g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = 58;
    g.beginPath(); g.arc(0, 0, 483, 0, 7); g.stroke();
    for (let i = 0; i < 72; i++) { const a = (i / 72) * Math.PI * 2; g.beginPath(); g.arc(Math.cos(a) * 424, Math.sin(a) * 424, 9, 0, 7); g.fill(); }
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const line = 'JUST A DESIGNER • JUST A DESIGNER • '; g.font = '600 62px "Google Sans", sans-serif';
    [...line].forEach((ch, i) => { g.save(); g.rotate((i / line.length) * Math.PI * 2 - Math.PI * 0.42); g.translate(0, -362); g.fillText(ch, 0, 0); g.restore(); });
    g.font = 'italic 600 400px "Google Sans", sans-serif'; g.fillText('pg', -18, -30);
    return c;
}

export function makeCoin(canvas) {
    const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false });
    if (!gl) return null;
    const p = gl.createProgram();
    for (const [type, code] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
        const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s); gl.attachShader(p, s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
    }
    gl.linkProgram(p); gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    const u = {}; for (const k of ['at', 'r', 'spin', 'tilt', 'roll', 'blur', 'high', 'alpha', 'floor_', 'lamp']) u[k] = gl.getUniformLocation(p, k);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, struck()); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.enable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0);
    let W = 1, H = 1, k = 1, old = null;
    const wipe = () => { if (old) { gl.scissor(...old); gl.clear(gl.COLOR_BUFFER_BIT); old = null; } };
    return {
        size(w, h) { k = Math.min(2, window.devicePixelRatio || 1); W = Math.round(w * k); H = Math.round(h * k); canvas.width = W; canvas.height = H; gl.viewport(0, 0, W, H); old = null; },
        clear: wipe,
        /* x, y and r in page pixels; only the square round the coin is worked out */
        draw({ x, y, r, spin, tilt = 0, roll = 0, blur = 0, high = 0, alpha = 1, floor, lamp }) {
            wipe();
            const R = r * k, X = x * k, Y = H - y * k, reach = Math.ceil(R * (1.35 + high * 1.2));
            old = [Math.floor(X - reach), Math.floor(Y - reach), reach * 2, reach * 2]; gl.scissor(...old);
            gl.uniform2f(u.at, X, Y); gl.uniform1f(u.r, R); gl.uniform1f(u.spin, spin); gl.uniform1f(u.tilt, tilt); gl.uniform1f(u.roll, roll); gl.uniform1f(u.blur, blur); gl.uniform1f(u.high, high); gl.uniform1f(u.alpha, alpha);
            gl.uniform3fv(u.floor_, floor); gl.uniform2fv(u.lamp, lamp);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
        },
    };
}
