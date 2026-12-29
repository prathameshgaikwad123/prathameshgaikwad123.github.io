/* WebGL2 with the tedious parts taken out. A world asks its host for one of these:

     const g = host.gl();                                   // null where there is no WebGL2: draw something flat instead
     const p = g.program(`in vec2 uv; out vec4 c; uniform float t; void main(){ c = vec4(uv, sin(t), 1.); }`);
     g.draw(p, { t });                                      // over the whole canvas

   Shaders are written without a #version line; it and the precisions are added. */

const HEAD = '#version 300 es\nprecision highp float; precision highp int; precision highp sampler2D;\n';
/* one triangle that covers everything; uv runs 0 to 1 across what is seen, y up */
const COVER = 'out vec2 uv; void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); uv = p; gl_Position = vec4(p * 2. - 1., 0., 1.); }';

export function makeGl(canvas, { alpha = false, antialias = false, depth = false } = {}) {
  const gl = canvas.getContext('webgl2', { alpha, antialias, depth, premultipliedAlpha: true, powerPreference: 'high-performance' });
  if (!gl) return null;
  const half = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');
  gl.getExtension('OES_texture_float_linear');
  const empty = gl.createVertexArray();
  let lost = false; canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; });

  /* ---------- programs ---------- */
  function compile(type, src) {
    const s = gl.createShader(type); gl.shaderSource(s, HEAD + src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) {
      const log = gl.getShaderInfoLog(s), at = Number((/ERROR: 0:(\d+)/.exec(log) || [])[1] || 0), lines = (HEAD + src).split('\n');
      throw new Error(`Shader: ${log}\n${lines.slice(Math.max(0, at - 3), at + 2).map((l, i) => `${Math.max(0, at - 3) + i + 1}: ${l}`).join('\n')}`);
    }
    return s;
  }
  function program(frag, vert = COVER) {
    const p = gl.createProgram(); gl.attachShader(p, compile(gl.VERTEX_SHADER, vert)); gl.attachShader(p, compile(gl.FRAGMENT_SHADER, frag)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(`Link: ${gl.getProgramInfoLog(p)}`);
    const uniforms = new Map(), attributes = [];
    for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const u = gl.getActiveUniform(p, i); uniforms.set(u.name.replace(/\[0\]$/, ''), { type: u.type, many: u.size > 1 || u.name.endsWith('[0]'), at: gl.getUniformLocation(p, u.name) }); }
    for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES); i < n; i++) { const a = gl.getActiveAttrib(p, i); if (!a.name.startsWith('gl_')) attributes.push({ name: a.name, at: gl.getAttribLocation(p, a.name) }); }
    return { p, uniforms, attributes };
  }
  function give(prog, values) {
    let unit = 0;
    for (const key in values) {
      const u = prog.uniforms.get(key), v = values[key]; if (!u || v === undefined || v === null) continue;
      switch (u.type) {
        case gl.FLOAT: if (u.many) gl.uniform1fv(u.at, v); else gl.uniform1f(u.at, v); break;
        case gl.FLOAT_VEC2: gl.uniform2fv(u.at, v); break;
        case gl.FLOAT_VEC3: gl.uniform3fv(u.at, v); break;
        case gl.FLOAT_VEC4: gl.uniform4fv(u.at, v); break;
        case gl.INT: case gl.BOOL: if (u.many) gl.uniform1iv(u.at, v); else gl.uniform1i(u.at, v); break;
        case gl.FLOAT_MAT2: gl.uniformMatrix2fv(u.at, false, v); break;
        case gl.FLOAT_MAT3: gl.uniformMatrix3fv(u.at, false, v); break;
        case gl.FLOAT_MAT4: gl.uniformMatrix4fv(u.at, false, v); break;
        case gl.SAMPLER_2D: gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, v.tex || v); gl.uniform1i(u.at, unit++); break;
        default: break;
      }
    }
  }

  /* ---------- textures ---------- */
  const WRAP = { clamp: gl.CLAMP_TO_EDGE, repeat: gl.REPEAT, mirror: gl.MIRRORED_REPEAT };
  function shape({ wrap = 'clamp', filter = 'linear', mip = false }) {
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, WRAP[wrap]); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, WRAP[wrap]);
    const f = filter === 'nearest' ? gl.NEAREST : gl.LINEAR; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : f);
  }
  /* from a canvas, an image, or { w, h, data, format }: format 'r', 'rg' or 'rgba'; a Float32Array makes a float texture.
     flip: canvases are drawn top down and uv.y runs up, so they are turned over unless told not to be */
  function texture(source, { flip = true, mip = false, premultiply = false, ...rest } = {}) {
    const t = { tex: gl.createTexture(), w: 1, h: 1 };
    t.set = (src) => {
      gl.bindTexture(gl.TEXTURE_2D, t.tex); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      if (src && src.data && src.w) {
        const f = src.data instanceof Float32Array, k = src.format || 'rgba', fmt = { r: gl.RED, rg: gl.RG, rgba: gl.RGBA }[k];
        const inside = f ? { r: gl.R32F, rg: gl.RG32F, rgba: gl.RGBA32F }[k] : { r: gl.R8, rg: gl.RG8, rgba: gl.RGBA8 }[k];
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
        gl.texImage2D(gl.TEXTURE_2D, 0, inside, src.w, src.h, 0, fmt, f ? gl.FLOAT : gl.UNSIGNED_BYTE, src.data); t.w = src.w; t.h = src.h;
      } else if (src) {
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, flip); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, premultiply);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); t.w = src.naturalWidth || src.width; t.h = src.naturalHeight || src.height;
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      } else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
      shape({ ...rest, mip: mip && Boolean(src) }); if (mip && src) gl.generateMipmap(gl.TEXTURE_2D);
      return t;
    };
    t.free = () => gl.deleteTexture(t.tex);
    return t.set(source);
  }
  /* a picture by its address: usable at once (empty), filled when it comes; await t.ready if you need it */
  function load(url, options) {
    const t = texture(null, options), i = new Image(); i.src = url;
    t.ready = i.decode().then(() => { if (!lost) t.set(i); return t; });
    return t;
  }

  /* ---------- somewhere to draw that is not the screen ---------- */
  function target(w, h, { type = 'half', channels = 'rgba', data = null, ...rest } = {}) {
    w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h));
    const real = type !== 'byte' && half, fmt = { r: gl.RED, rg: gl.RG, rgba: gl.RGBA }[channels];
    const inside = !real ? { r: gl.R8, rg: gl.RG8, rgba: gl.RGBA8 }[channels] : type === 'float' ? { r: gl.R32F, rg: gl.RG32F, rgba: gl.RGBA32F }[channels] : { r: gl.R16F, rg: gl.RG16F, rgba: gl.RGBA16F }[channels];
    const tex = gl.createTexture(), fb = gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, inside, w, h, 0, fmt, !real ? gl.UNSIGNED_BYTE : type === 'float' ? gl.FLOAT : gl.HALF_FLOAT, data); shape(rest);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.clearColor(0, 0, 0, 0); if (!data) gl.clear(gl.COLOR_BUFFER_BIT);
    return { tex, fb, w, h, real: Boolean(real), free() { gl.deleteTexture(tex); gl.deleteFramebuffer(fb); } };
  }
  /* two of them, for anything worked out from what it was a moment ago: read from .now, draw to .next, then .swap() */
  function pair(w, h, options) { const d = { now: target(w, h, options), next: target(w, h, options), swap() { const x = d.now; d.now = d.next; d.next = x; }, free() { d.now.free(); d.next.free(); } }; return d; }

  /* ---------- shapes ----------
     attributes: { position: { size: 3, data: Float32Array, each: 0, live: false } }; each: 1 for one value per copy.
     Names are matched with the vertex shader's. */
  function mesh(attributes, index = null) {
    const m = { attributes: {}, count: 0, copies: 0, index: null, seats: new Map() };
    for (const name in attributes) {
      const a = attributes[name], b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, a.data, a.live ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
      m.attributes[name] = { ...a, b }; const n = a.data.length / a.size; if (a.each) m.copies = n; else m.count = n;
    }
    if (index) { m.index = gl.createBuffer(); m.big = index instanceof Uint32Array; m.count = index.length; gl.bindVertexArray(null); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.index); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW); }
    m.set = (name, data) => { const a = m.attributes[name]; gl.bindBuffer(gl.ARRAY_BUFFER, a.b); if (data.length > a.data.length) gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW); else gl.bufferSubData(gl.ARRAY_BUFFER, 0, data); a.data = data; };
    m.free = () => { for (const k in m.attributes) gl.deleteBuffer(m.attributes[k].b); if (m.index) gl.deleteBuffer(m.index); m.seats.forEach((v) => gl.deleteVertexArray(v)); };
    return m;
  }
  function seat(m, prog) {
    let v = m.seats.get(prog); if (v) return v;
    v = gl.createVertexArray(); gl.bindVertexArray(v);
    for (const { name, at } of prog.attributes) { const a = m.attributes[name]; if (!a) continue; gl.bindBuffer(gl.ARRAY_BUFFER, a.b); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, a.size, gl.FLOAT, false, 0, 0); if (a.each) gl.vertexAttribDivisor(at, a.each); }
    if (m.index) gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.index);
    m.seats.set(prog, v); return v;
  }

  /* draw a program. to: a target, or the canvas. mesh: a shape, or the whole of it. count, copies: fewer than all.
     mode: 'triangles', 'strip', 'lines', 'line', 'points'. blend: 'over' (premultiplied), 'add', 'multiply', 'screen',
     'max' (the larger of the two), 'shade' (takes the colour away, but only from what has been given alpha).
     depth: test and write depth (ask for the canvas with { depth: true }); write: false only tests it. clear: [r, g, b, a] first. box: [x, y, w, h] in pixels */
  const MODE = { triangles: gl.TRIANGLES, strip: gl.TRIANGLE_STRIP, lines: gl.LINES, line: gl.LINE_STRIP, points: gl.POINTS };
  function draw(prog, values, { to = null, mesh: m = null, count, copies, mode = 'triangles', blend = null, depth: deep = false, write = true, clear = null, box = null } = {}) {
    if (lost) return;
    gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.fb : null);
    if (box) gl.viewport(...box); else gl.viewport(0, 0, to ? to.w : canvas.width, to ? to.h : canvas.height);
    if (clear) { gl.clearColor(...clear); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); }
    if (deep) { gl.enable(gl.DEPTH_TEST); gl.depthMask(write); } else gl.disable(gl.DEPTH_TEST);
    if (blend) {
      gl.enable(gl.BLEND); if (blend !== 'max' && blend !== 'shade') gl.blendEquation(gl.FUNC_ADD);
      if (blend === 'add') gl.blendFunc(gl.ONE, gl.ONE); else if (blend === 'multiply') gl.blendFunc(gl.DST_COLOR, gl.ZERO); else if (blend === 'max') { gl.blendEquation(gl.MAX); gl.blendFunc(gl.ONE, gl.ONE); }
      else if (blend === 'shade') { gl.blendEquationSeparate(gl.FUNC_REVERSE_SUBTRACT, gl.FUNC_ADD); gl.blendFuncSeparate(gl.DST_ALPHA, gl.ONE, gl.ZERO, gl.ONE); } else if (blend === 'screen') gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR); else gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    } else gl.disable(gl.BLEND);
    gl.useProgram(prog.p); give(prog, values || {});
    if (!m) { gl.bindVertexArray(empty); gl.drawArrays(gl.TRIANGLES, 0, 3); return; }
    gl.bindVertexArray(seat(m, prog)); const n = count === undefined ? m.count : count, k = copies === undefined ? m.copies : copies, how = MODE[mode];
    if (m.index) { const it = m.big ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT; if (k) gl.drawElementsInstanced(how, n, it, 0, k); else gl.drawElements(how, n, it, 0); }
    else if (k) gl.drawArraysInstanced(how, 0, n, k); else gl.drawArrays(how, 0, n);
    gl.bindVertexArray(null);
  }

  return { gl, canvas, program, texture, load, target, pair, mesh, draw, get lost() { return lost; }, destroy() { const x = gl.getExtension('WEBGL_lose_context'); lost = true; if (x) x.loseContext(); } };
}
