/* What the two scenes on this page share. */

/* Pictures are fetched and unpacked off the main thread where that is possible,
   so the page never stops to wait for them. */
export async function bitmap(src) {
    if (typeof createImageBitmap === 'function') {
        const answer = await fetch(src);
        if (!answer.ok) throw new Error(src);
        return createImageBitmap(await answer.blob());
    }
    const img = new Image();
    img.src = src;
    await img.decode();
    return img;
}

export function build(gl, vert, frag) {
    const program = gl.createProgram();
    [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]].forEach(([type, text]) => {
        const s = gl.createShader(type);
        gl.shaderSource(s, text);
        gl.compileShader(s);
        gl.attachShader(program, s);
    });
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
    gl.useProgram(program);
    const U = {};
    for (let i = 0; i < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); i += 1) {
        const { name } = gl.getActiveUniform(program, i);
        U[name.replace('[0]', '')] = gl.getUniformLocation(program, name);
    }
    return U;
}

export function texture(gl, unit, image) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (image.close) image.close();
}

/* As sharp as the screen, up to a number of pixels any phone can fill in time. */
export function fit(canvas, w, h, most) {
    const ratio = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(most / (w * h)));
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    return ratio;
}
