/* The first picture becomes the drawing as the page is scrolled. White lines run
   down from the tip of the crystal over the picture; the picture drains away and
   they are ink on the collection's grey; then the colour runs down. The order the
   ink goes down in is worked out beforehand (ink.webp: red is when, green is how
   much), so the shader has only to compare. */

const VERT = 'attribute vec2 p;varying vec2 u;void main(){u=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
const FRAG = `precision highp float;varying vec2 u;uniform sampler2D a,b,i;uniform float t;
void main(){
  vec3 pic=texture2D(a,u).rgb,art=texture2D(b,u).rgb,ink=texture2D(i,u).rgb,paper=vec3(.6275,.6157,.5961);
  float line=smoothstep(.05,.56,t)*1.03,drain=smoothstep(.55,.70,t),run=smoothstep(.70,.96,t);
  float drawn=ink.g*smoothstep(line,line-.012,ink.r)*step(.0001,line);
  float dim=mix(1.,.62,smoothstep(.05,.2,t)*(1.-drain));
  float fall=smoothstep(drain*1.5-.35,drain*1.5,u.y+.05*sin(u.x*9.));
  vec3 c=mix(paper,pic*dim,drain<=0.?1.:fall);
  vec3 tone=mix(vec3(1.),vec3(0.),1.-(drain<=0.?1.:fall));
  c=mix(c,tone,drawn);
  float tip=ink.g*smoothstep(line-.05,line-.004,ink.r)*smoothstep(line+.004,line-.004,ink.r)*(1.-smoothstep(.98,1.03,line));
  c=mix(c,vec3(1.,.93,.7),tip);
  float far=distance(u,vec2(.24,.0))+.02*sin(u.x*22.)+.012*sin(u.y*31.+u.x*7.),front=run*1.36-.03;
  float lit=smoothstep(front,front-.012,far);
  c=mix(c,art,lit);
  c+=(1.-smoothstep(0.,.02,abs(far-front)))*.35*step(.001,run)*(1.-step(.999,run))*smoothstep(.02,.12,distance(art,paper));
  gl_FragColor=vec4(c,1.);}`;

const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

export async function mountDraw(canvas, urls, onLost) {
    const pics = await Promise.all(urls.map(load));
    const gl = canvas.getContext('webgl', { antialias: false, alpha: false });
    if (!gl) return null;
    const part = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const prog = gl.createProgram();
    gl.attachShader(prog, part(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, part(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const at = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    pics.forEach((pic, n) => {
        gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, pic);
        for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
        gl.uniform1i(gl.getUniformLocation(prog, 'abi'[n]), n);
    });
    const time = gl.getUniformLocation(prog, 't');
    let now = -1, to = 0, raf = 0, last = 0;
    const paint = () => { gl.uniform1f(time, now); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    const tick = (stamp) => {
        const dt = Math.min(0.05, Math.max(0, stamp - last) / 1000); last = stamp;
        now += (to - now) * (1 - Math.exp(-dt * 12));                            /* a wheel moves in steps: this does not */
        if (Math.abs(to - now) < 0.0004) now = to;
        paint(); raf = now === to ? 0 : requestAnimationFrame(tick);
    };
    const size = () => {
        const w = Math.round(canvas.clientWidth * Math.min(2, window.devicePixelRatio || 1));
        if (!w || w === canvas.width) return;
        canvas.width = canvas.height = Math.min(1400, w); gl.viewport(0, 0, canvas.width, canvas.height); if (now >= 0) paint();
    };
    const watch = new ResizeObserver(size); watch.observe(canvas); size();
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); cancelAnimationFrame(raf); onLost(); }, { once: true });
    return {
        set(t) { to = t; if (now < 0) { now = t; paint(); } else if (!raf && now !== to) { last = performance.now(); raf = requestAnimationFrame(tick); } },
        destroy() { cancelAnimationFrame(raf); watch.disconnect(); const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); },
    };
}
