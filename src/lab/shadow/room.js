/* The room: a plaster wall, a low sun from the left, and a stack of thin brass
   plates on a wire between them.

   The shadow is not a picture of anything. The plates are projected along the
   sun's rays on to the wall, and what is there is the shadow. For two different
   shapes to be possible, every plate is as wide as the first shape one way and as
   wide as the second the other way; a quarter turn goes from one to the next. */

import data from './rows.json';

const PARTS = 4, SHAPES = Object.values(data), ROWS = SHAPES[0].length, N = SHAPES.length;

const PLATES = `
uniform sampler2D rows_;uniform vec3 at_;uniform float tall,turn,sun,tip,fill,grow;uniform vec2 throw_;
const float ROWS=${ROWS}.;const float N=${N}.;
vec2 part(float row,float shape,int j){shape=mod(shape,N);vec4 q=texelFetch(rows_,ivec2(int(row)*2+j/2,int(shape)),0);return j%2==0?q.xy:q.zw;}
vec2 inside;
float ease(float x){x=clamp(x,0.,1.);return x<.5?4.*x*x*x:1.-pow(-2.*x+2.,3.)/2.;}
/* p: a corner of a unit box. Gives the point in the room, and the plate's own axes. */
vec3 plate(vec3 p,vec3 id,out vec3 U,out vec3 V){
  float s=floor(turn),f=fract(turn),r=id.x/ROWS;
  float k=ease(f*1.75-r*.75),a=k*1.5707963;
  float cs=cos(a),sn=sin(a),cu=cos(sun),su=sin(sun);
  vec3 u=vec3(cu,0.,su),w=vec3(su,0.,-cu);
  U=cs*u+sn*w;V=sn*u-cs*w;
  if(id.x>ROWS-.5){float t=.0042;return at_+U*p.x*t+V*p.z*t+vec3(0.,tall*.5+(p.y*.5+.5)*4.,0.);}
  int i=int(id.y),j=int(id.z);
  vec2 A=part(id.x,s,i),B=part(id.x,s-1.,3-j),C=part(id.x,s+1.,j),D=mix(-B.yx,C,smoothstep(0.,.9,k));
  /* the faces where two parts of a plate touch are inside it, and are left out */
  inside=vec2(0.);vec2 X=vec2(9.),Y=vec2(9.);int ni=i+(p.x>0.?1:-1),nj=j+(p.z>0.?1:-1);
  if(ni>=0&&ni<4){X=part(id.x,s,ni);inside.x=float(abs(p.x>0.?X.x-A.y:X.y-A.x)<.0006);}
  if(nj>=0&&nj<4){Y=mix(-part(id.x,s-1.,3-nj).yx,part(id.x,s+1.,nj),smoothstep(0.,.9,k));inside.y=float(abs(p.z>0.?Y.x-D.y:Y.y-D.x)<.0006);}
  float x=mix(A.x,A.y,p.x*.5+.5)*cos(sun),z=mix(D.x,D.y,p.z*.5+.5)*cos(sun),y=.5-(id.x+.5)/ROWS+p.y*.5*fill/ROWS;
  return at_+(U*x+V*z+vec3(0.,y,0.))*tall;
}
/* the lamp is near enough for a shadow to be larger than the thing */
vec2 onWall(vec3 P){vec3 q=P-at_;return at_.xy+throw_+vec2(q.x+q.z*tan(sun),q.y-q.z*tan(tip))*grow;}`;

const NOISE = `
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}`;

const FILM = `
vec3 film(vec3 c,vec2 px){c*=1.06;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=pow(clamp(c,0.,1.),vec3(1./2.2));return c+(hash(px+fract(time)*61.)-.5)*.022;}`;

const HEAD = '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DShadow;\n';

const S_SHADOW_V = `${HEAD}${PLATES}
in vec3 p;in vec3 id;uniform vec4 area;
void main(){vec3 U,V,P=plate(p,id,U,V);vec2 q=(onWall(P)-area.xy)/area.zw;gl_Position=vec4(q*2.-1.,1.-P.z*.5,1.);}`;
const S_SHADOW_F = `${HEAD}out vec4 o;void main(){o=vec4(1.);}`;

const S_FULL_V = `${HEAD}in vec2 p;out vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;
const S_BLUR_F = `${HEAD}in vec2 v;out vec4 o;uniform sampler2D pic;uniform vec2 by;
void main(){float s=0.,w=0.;for(int i=-12;i<=12;i++){float x=float(i)/5.,g=exp(-x*x*.9);s+=texture(pic,v+by*float(i)).r*g;w+=g;}o=vec4(s/w);}`;

const S_WALL_F = `${HEAD}in vec2 v;out vec4 o;
uniform sampler2D near_,far_;uniform vec4 area;uniform vec2 view;uniform vec3 gel;uniform vec2 pool,spread;uniform float time,day,sun;
${NOISE}${FILM}
float skin(vec2 p){return noise(p*2.3)*.55+noise(p*7.)*.16+noise(p*31.)*.045+noise(p*93.)*.026+noise(p*210.)*.012;}
void main(){
  vec2 P=(v-.5)*view,q=(P-area.xy)/area.zw;
  float m=texture(near_,q).r,wide=texture(far_,q).r;
  /* plaster, seen by the light that rakes across it */
  float e=.004,h=skin(P);vec2 g=vec2(skin(P+vec2(e,0.))-h,skin(P+vec2(0.,e))-h)/e;
  float rake=1.-g.x*.050*sin(sun)-g.y*.012;
  vec3 wall=vec3(.80,.755,.690)*(.965+.07*noise(P*1.3+4.));
  vec2 c=(P-pool)/spread;c=vec2(c.x*.97+c.y*.26,c.y*.97-c.x*.26);float lit=mix(.10,1.,exp(-pow(dot(c,c),1.35)*.85));
  vec3 warm=vec3(1.,.90,.745)*1.16*lit*rake*day,sky=vec3(.150,.155,.168)*(.45+.55*lit)*(1.-.40*wide);
  vec3 through=gel*(1.12*lit*day)*mix(1.50,.66,smoothstep(.30,.98,wide));
  /* light that has come through colour is deepest in the middle and glows at the edge */
  vec3 col=wall*(warm*(1.-m)+sky*mix(1.,.30,m*day)+through*m+gel*wide*(1.-m)*.10*day);
  o=vec4(film(col,gl_FragCoord.xy),1.);
}`;

const S_BRASS_V = `${HEAD}${PLATES}
in vec3 p;in vec3 n;in vec3 id;uniform vec2 view;uniform float far;uniform vec4 area;
out vec3 P,G,B;out vec4 lamp;flat out float row;
void main(){vec3 U,V;P=plate(p,id,U,V);G=normalize(U*n.x+V*n.z+vec3(0.,n.y,0.));B=vec3(p.xz,p.y);row=id.x;
  lamp=vec4((onWall(P)-area.xy)/area.zw,1.-P.z*.25-.006,n.y);lamp.z=(1.-P.z*.5)*.5+.5-.0035;
  float w=far-P.z;gl_Position=vec4((P.xy*far)/(view*.5),(P.z*-.2+.1)*w,w);if(abs(n.x)>.5&&inside.x>.5||abs(n.z)>.5&&inside.y>.5)gl_Position=vec4(2.,2.,2.,1.);}`;
const S_BRASS_F = `${HEAD}in vec3 P,G,B;in vec4 lamp;flat in float row;out vec4 o;
uniform sampler2DShadow deep;uniform vec3 at_;uniform float tall;uniform vec3 gel;uniform float far,time,day,sun,tip;
${NOISE}${FILM}
/* what metal sees, going round: a tall window on the left, a dark room in front, one far lamp on the right, and the lit wall behind */
float glow(float a,float at,float w){float x=(a-at)/w;return exp(-x*x);}
vec3 room(vec3 d){
  float a=atan(d.x,d.z),up=d.y;
  vec3 c=mix(vec3(.010,.008,.007),vec3(.055,.05,.05),smoothstep(-.3,.9,up));
  float high=smoothstep(-.75,.35,up)*smoothstep(1.1,.5,up);
  c+=vec3(1.,.88,.72)*day*high*(1.70*glow(a,-2.30,.42)+.30*glow(a,-1.30,.36));
  c+=vec3(1.,.93,.85)*high*(.60*glow(a,1.60,.25)+.05*glow(a,1.0,.40));
  vec3 wall=vec3(.60,.50,.38)*(.25+.75*day)*mix(.35,1.,smoothstep(-.7,.4,up));wall=mix(wall,wall*.25+gel*.9,.65*smoothstep(1.7,2.3,a));
  return mix(c,wall,smoothstep(2.05,2.75,abs(a)));
}
void main(){
  float r=noise(vec2(row*.21,7.3)),r2=noise(vec2(row*.055,31.9))*.8+hash(vec2(row,3.1))*.2;
  vec3 n=normalize(G),e=normalize(vec3(0.,0.,far)-P);
  bool side=abs(lamp.w)<.5;float y=side?B.z:0.;
  /* no two plates hang quite alike; each has a rounded edge */
  float wide=clamp(1.35-fwidth(B.z)*1.15,.25,1.);
  if(side){n.y+=sign(y)*pow(abs(y),6.)*.55*wide+(r-.5)*.03;vec3 t=vec3(-n.z,0.,n.x);n+=t*((r2-.5)*.15+(P.y-at_.y)/tall*.16);n=normalize(n);}
  vec3 L=normalize(vec3(-sin(sun),tan(tip),cos(sun)));
  float seen=0.;for(int i=0;i<4;i++)seen+=texture(deep,vec3(lamp.xy+(vec2(i%2,i/2)-.5)*.0011,lamp.z));seen*=.25;
  float nl=max(dot(n,L),0.),nv=max(dot(n,e),.02);
  vec3 h=normalize(L+e);float nh=max(dot(n,h),0.),a=.10,D=a/(3.14159*pow(nh*nh*(a-1.)+1.,2.));
  vec3 brass=vec3(.93,.600,.255),F=brass+(1.-brass)*pow(1.-nv,5.);
  vec3 v=reflect(-e,n);
  vec3 c=(room(v)*.52+room(normalize(v+vec3(0.,.22,0.)))*.24+room(normalize(v-vec3(0.,.22,0.)))*.24)*F;
  c*=mix(.45,1.,min(1.,seen*nl+.45));
  c+=F*D*nl*seen*.10*day*vec3(1.,.93,.82)+brass*brass*nl*seen*.16*day;
  c*=side?1.-.86*wide*smoothstep(.62,1.,abs(y)):.30;                               /* between two plates it is dark */
  if(row>${ROWS}.-.5)c=vec3(.05)+room(v)*.2;
  o=vec4(film(c,gl_FragCoord.xy),1.);
}`;

export function makeRoom(canvas) {
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'high-performance' });
    if (!gl) return null;
    const make = (vs, fs) => {
        const p = gl.createProgram();
        for (const [type, code] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
        ['p', 'n', 'id'].forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p);
        const u = {}; for (let i = 0, k = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < k; i++) { const { name } = gl.getActiveUniform(p, i); u[name] = gl.getUniformLocation(p, name); }
        return { p, u };
    };
    const shadow = make(S_SHADOW_V, S_SHADOW_F), blur = make(S_FULL_V, S_BLUR_F), wall = make(S_FULL_V, S_WALL_F), brass = make(S_BRASS_V, S_BRASS_F);

    /* one box, and where each copy of it belongs: row, part across, part deep */
    const cube = [], ids = [];
    for (const [ax, s] of [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]]) for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { const v = [0, 0, 0], n = [0, 0, 0]; v[ax] = s; n[ax] = s; v[(ax + 1) % 3] = a; v[(ax + 2) % 3] = b; cube.push(...v, ...n); }
    for (let r = 0; r < ROWS; r++) for (let i = 0; i < PARTS; i++) for (let j = 0; j < PARTS; j++) ids.push(r, i, j);
    ids.push(ROWS, 0, 0); const count = ids.length / 3;
    const buffer = (d) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW); return b; };
    const stack = gl.createVertexArray(); gl.bindVertexArray(stack); buffer(cube);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
    buffer(ids); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(2, 1);
    const sheet = gl.createVertexArray(); gl.bindVertexArray(sheet); buffer([-1, -1, 3, -1, -1, 3]); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    const tex = (w, h, inside, format, type, d = null, filter = gl.LINEAR) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, inside, w, h, 0, format, type, d); for (const k of ['MIN', 'MAG']) gl.texParameteri(gl.TEXTURE_2D, gl[`TEXTURE_${k}_FILTER`], filter); for (const k of ['S', 'T']) gl.texParameteri(gl.TEXTURE_2D, gl[`TEXTURE_WRAP_${k}`], gl.CLAMP_TO_EDGE); return t; };
    const table = new Float32Array(ROWS * 2 * N * 4); SHAPES.forEach((s, i) => s.forEach((line, r) => table.set(line, (i * ROWS * 2 + r * 2) * 4)));
    const rowsTex = tex(ROWS * 2, N, gl.RGBA32F, gl.RGBA, gl.FLOAT, table, gl.NEAREST);
    const S = Math.min(canvas.clientWidth < 900 ? 1024 : 1536, gl.getParameter(gl.MAX_TEXTURE_SIZE)), Q = 192;
    const frameOf = (t, at) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, at || gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return f; };
    const red = (s) => { const t = tex(s, s, gl.R8, gl.RED, gl.UNSIGNED_BYTE); return { t, f: frameOf(t), s }; };
    const hard = red(S), a = red(S), near = red(S), b = red(Q), c = red(Q), far = red(Q);
    const deepTex = tex(S, S, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, hard.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, deepTex, 0);

    const put = (u, v) => { for (const k in v) if (u[k]) { const x = v[k]; if (typeof x === 'number') gl.uniform1f(u[k], x); else gl[`uniform${x.length}fv`](u[k], x); } };
    const pic = (u, k, i, t) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u[k], i); };
    const pass = (from, to, by) => { gl.bindFramebuffer(gl.FRAMEBUFFER, to.f); gl.viewport(0, 0, to.s, to.s); pic(blur.u, 'pic', 0, from.t); gl.uniform2fv(blur.u.by, by); gl.drawArrays(gl.TRIANGLES, 0, 3); };

    return {
        shapes: N,
        draw(s) {
            const { view, at, tall } = s, reach = tall * s.grow * 1.72, mid = [at[0] + s.throw_[0], at[1] + s.throw_[1]];
            const area = [mid[0] - reach / 2, mid[1] - reach / 2, reach, reach], same = { ...s, at_: at, area };
            /* 1. along the light */
            gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
            gl.bindFramebuffer(gl.FRAMEBUFFER, hard.f); gl.viewport(0, 0, S, S); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
            gl.useProgram(shadow.p); put(shadow.u, { ...same, fill: 1.06 }); pic(shadow.u, 'rows_', 0, rowsTex); gl.bindVertexArray(stack); gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, count);
            /* 2. the sun has a size, so the edge of a shadow is soft; and a wide one, for the light it takes from the wall round it */
            gl.disable(gl.DEPTH_TEST); gl.useProgram(blur.p); gl.bindVertexArray(sheet);
            const soft = s.soft / reach / 5; pass(hard, a, [soft, 0]); pass(a, near, [0, soft]);
            pass(near, b, [0.004, 0]); pass(b, c, [0, 0.014]); pass(c, far, [0.014, 0]);
            /* 3. the wall, then the brass in front of it */
            gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); gl.clear(gl.DEPTH_BUFFER_BIT);
            gl.useProgram(wall.p); put(wall.u, same); pic(wall.u, 'near_', 0, near.t); pic(wall.u, 'far_', 1, far.t); gl.drawArrays(gl.TRIANGLES, 0, 3);
            gl.enable(gl.DEPTH_TEST); gl.useProgram(brass.p); put(brass.u, { ...same, fill: 1.004 }); pic(brass.u, 'rows_', 0, rowsTex); pic(brass.u, 'deep', 1, deepTex); gl.bindVertexArray(stack); gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, count);
        },
    };
}
