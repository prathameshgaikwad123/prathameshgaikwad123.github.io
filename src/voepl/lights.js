/* The banner in a dark room. The whole of it, its lights and the eye that moves
   over it are one picture drawn by the graphics card, so nothing on the page is
   painted again while it runs. */

import { bitmap, build, fit, texture } from './gl.js';

const VERT = `#version 300 es
layout(location=0) in vec2 at;
out vec2 p;
void main(){ p = at; gl_Position = vec4(at, 0., 1.); }`;

const frag = (n) => `#version 300 es
precision highp float;
in vec2 p;
out vec4 colour;
uniform sampler2D banner;
uniform vec4 lamp[${n}];   /* middle, reach, and how bright */
uniform vec2 eye, reach;   /* where the eye is, and how much of the banner it sees */
uniform float paper;       /* the light on the paper round the picture */
const float SHAPE = ${(1600 / 1006).toFixed(5)};
void main(){
  vec2 uv = eye + p * reach * vec2(.5, -.5);
  vec3 dark = vec3(.0157, .0275, .051);
  vec2 off = (abs(uv - .5) - .5) * vec2(SHAPE, 1.);
  float edge = max(off.x, off.y);
  float inside = 1. - smoothstep(-fwidth(edge), fwidth(edge), edge);

  /* The room of the picture has rounded corners on the paper. */
  vec2 mid = vec2(.4996, .67), half_ = vec2(.4534, .4085);
  vec2 q = (abs(uv - mid) - half_) * vec2(SHAPE, 1.) + .054;
  float wall = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - .054;
  float room = 1. - smoothstep(-.0015, .0015, wall);

  float sum = 0.;
  for (int i = 0; i < ${n}; i++) {
    vec2 d = (uv - lamp[i].xy) * vec2(SHAPE, .92) / lamp[i].z;
    sum += lamp[i].w * exp(-dot(d, d) * 1.15);
  }
  float lit = mix(paper, max(1. - exp(-sum * 1.9), paper), room);
  vec3 c = texture(banner, clamp(uv, 0., 1.)).rgb;
  float grey = dot(c, vec3(.3, .59, .11));
  c = mix(vec3(grey) * .055 + dark * .6, c, lit);
  colour = vec4(mix(dark, c, inside), 1.);
}`;

export async function mountLights(canvas, { lamps, src, onLost }) {
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
    if (!gl) return null;
    const picture = await bitmap(src);
    const U = build(gl, VERT, frag(lamps.length));
    if (!U) return null;
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    texture(gl, 0, picture);

    const lost = (e) => { e.preventDefault(); onLost(); };
    canvas.addEventListener('webglcontextlost', lost);
    const lamp = new Float32Array(lamps.length * 4);
    let shape = 1;

    return {
        size(w, h) {
            fit(canvas, w, h, 2400000);
            gl.viewport(0, 0, canvas.width, canvas.height);
            shape = w / h / (1600 / 1006);
        },
        /* `width` is how much of the banner's width is seen across. */
        draw({ x, y, width, bright, paper }) {
            lamps.forEach(([, cx, cy, r], i) => lamp.set([cx / 100, cy / 100, (r / 100) * 1.25, bright[i]], i * 4));
            gl.uniform4fv(U.lamp, lamp);
            gl.uniform2f(U.eye, x, y);
            gl.uniform2f(U.reach, width, width / shape);
            gl.uniform1f(U.paper, paper);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
        },
        get shape() { return shape; },
        destroy() {
            canvas.removeEventListener('webglcontextlost', lost);
            const end = gl.getExtension('WEBGL_lose_context');
            if (end) end.loseContext();
        },
    };
}
