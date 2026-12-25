/* A cut stone, by following light through it. For every point of the picture a ray
   goes in, bends, is thrown from facet to facet, loses colour on the way, and each
   time it gets out it brings in what it sees there: a white studio with two lamps,
   a few dark cards, and the shade of whoever is looking. Nothing is painted. */

const MOST = 74;

const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const FRAG = `precision highp float;
uniform vec4 facet[${MOST}];uniform int facets;uniform mat3 pose;uniform vec2 size;uniform vec3 ink,lamp;uniform float n,fire,zoom,glow,soft;
const int BOUNCES=7;
float card(vec3 d,vec3 c,float w,float s){return smoothstep(w-s,w+s,dot(d,c));}
vec3 studio(vec3 d){
  float up=d.y*.5+.5;
  float v=mix(.42,.98,smoothstep(.10,.85,up));
  v+=2.6*card(d,normalize(vec3(-.55,.72,.42)),.945,.012);
  v+=1.7*card(d,normalize(vec3(.74,.52,.30)),.968,.010);
  v+=3.4*card(d,normalize(lamp),.982,.008);
  v+=.9*card(d,normalize(vec3(.1,.35,-.93)),.90,.03);
  v*=1.-.84*card(d,normalize(vec3(.02,.42,.91)),.925,.035);
  v*=1.-.70*card(d,normalize(vec3(-.93,.20,.22)),.90,.05);
  v*=1.-.70*card(d,normalize(vec3(.90,.10,-.40)),.92,.05);
  v*=1.-.55*card(d,normalize(vec3(-.35,.62,-.70)),.93,.04);
  return vec3(v)*vec3(1.,.985,.96);
}
float fresnel(float c,float e){float s=e*e*(1.-c*c);if(s>=1.)return 1.;float t=sqrt(1.-s),a=(e*c-t)/(e*c+t),b=(c-e*t)/(c+e*t);return .5*(a*a+b*b);}
vec3 through(vec3 o,vec3 d){                                       /* o on the skin, d already inside */
  vec3 got=vec3(0.),left=vec3(1.);
  for(int b=0;b<BOUNCES;b++){
    float t=1e5;vec3 m=vec3(0.,1.,0.);
    for(int i=0;i<${MOST};i++){if(i>=facets)break;vec4 f=facet[i];float q=dot(f.xyz,d);if(q>1e-4){float s=(f.w-dot(f.xyz,o))/q;if(s<t){t=max(s,0.);m=f.xyz;}}}
    o+=d*t;left*=exp(-ink*t);
    float c=dot(d,m),r=fresnel(c,n);
    if(r<.999){vec3 e=n+vec3(-1.,0.,1.)*fire,a=refract(d,-m,e.r),g=refract(d,-m,e.g),h=refract(d,-m,e.b);
      vec3 s=vec3(dot(a,a)>0.?studio(pose*a).r:0.,dot(g,g)>0.?studio(pose*g).g:0.,dot(h,h)>0.?studio(pose*h).b:0.);got+=left*(1.-r)*s;}
    left*=r;d=reflect(d,m);if(max(left.r,max(left.g,left.b))<.02)break;
  }
  return got+left*.45;
}
void main(){
  vec2 q=(gl_FragCoord.xy-.5*size)/(.5*min(size.x,size.y))*zoom;
  vec3 eye=vec3(0.,0.,9.),ray=normalize(vec3(q,-9.));
  vec3 o=eye*pose,d=ray*pose;                                      /* into the stone's own space */
  float a=-1e5,z=1e5;vec3 m=vec3(0.);float edge=1e5;
  for(int i=0;i<${MOST};i++){if(i>=facets)break;vec4 f=facet[i];float c=dot(f.xyz,d),h=f.w-dot(f.xyz,o);if(c<0.){float t=h/c;if(t>a){edge=t-a;a=t;m=f.xyz;}else edge=min(edge,a-t);}else if(c>0.)z=min(z,h/c);else if(h<0.){a=1e5;}}
  float cover=smoothstep(0.,soft,z-a);
  if(cover<=0.){gl_FragColor=vec4(0.);return;}
  vec3 p=o+d*a;float c=-dot(d,m),r=fresnel(c,1./n);
  vec3 col=through(p,refract(d,m,1./n))*(1.-r)+studio(pose*reflect(d,m))*r*.92;
  col+=(.05+.5*col)*.35*(1.-smoothstep(0.,soft*.34,edge));           /* a cut edge takes the light */
  col*=glow;float top=max(col.r,max(col.g,col.b));                   /* what is brighter than white goes to white, not to neon */
  col=mix(col,vec3(top),smoothstep(.75,3.2,top)*.62);col=1.-exp(-col*1.32);col=mix(vec3(dot(col,vec3(.3,.55,.15))),col,1.04);col=pow(clamp(col,0.,1.),vec3(.94));
  gl_FragColor=vec4(col*cover,cover);
}`;

const mul = (a, b) => [0, 1, 2].flatMap((c) => [0, 1, 2].map((r) => a[r] * b[c * 3] + a[r + 3] * b[c * 3 + 1] + a[r + 6] * b[c * 3 + 2]));
export const turnX = (a) => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, c, s, 0, -s, c]; };
export const turnY = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 1, 0, s, 0, c]; };
export const turnZ = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, s, 0, -s, c, 0, 0, 0, 1]; };
export const pose = (...m) => m.reduce(mul);

/* One card draws them all; whoever wants a stone copies it from here. */
export function makeGem() {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    if (!gl) return null;
    const p = gl.createProgram();
    for (const [type, code] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s); gl.attachShader(p, s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s)); }
    gl.linkProgram(p); gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(p, 'p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    const at = {}; for (const u of ['facet', 'facets', 'pose', 'size', 'ink', 'lamp', 'n', 'fire', 'zoom', 'glow', 'soft']) at[u] = gl.getUniformLocation(p, u);
    let cut = null;
    return {
        canvas,
        lost: () => gl.isContextLost(),
        draw(stone, m, w, h, { zoom = 1.62, lamp = [-0.2, 0.8, 0.5], glow = 1, ink = stone.ink } = {}) {
            if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
            if (cut !== stone.planes) { cut = stone.planes; const f = new Float32Array(MOST * 4); cut.forEach((v, i) => f.set(v, i * 4)); gl.uniform4fv(at.facet, f); gl.uniform1i(at.facets, cut.length); }
            gl.uniformMatrix3fv(at.pose, false, m); gl.uniform2f(at.size, w, h); gl.uniform3fv(at.ink, ink); gl.uniform3fv(at.lamp, lamp); gl.uniform1f(at.n, stone.n); gl.uniform1f(at.fire, stone.fire); gl.uniform1f(at.zoom, zoom); gl.uniform1f(at.glow, glow); gl.uniform1f(at.soft, (zoom * 4.2) / Math.min(w, h));
            gl.drawArrays(gl.TRIANGLES, 0, 3);
        },
        destroy() { const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); },
    };
}
