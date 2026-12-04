// Small WebGL helpers: shaders, textures, render targets and attributes.

Lily.gl = (function () {
  const canvas = document.getElementById('canvas');
  const opts = { antialias: false, alpha: false, depth: false, stencil: false, premultipliedAlpha: false };
  let gl = null;
  try { gl = canvas.getContext('webgl', opts) || canvas.getContext('experimental-webgl', opts); } catch (e) { gl = null; }
  if (!gl) return null;

  function compile(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      const lines = src.split('\n').map((l, i) => (i + 1) + ': ' + l).join('\n');
      throw new Error(gl.getShaderInfoLog(s) + '\n' + lines);
    }
    return s;
  }

  // Compiles a program and looks up all its uniforms and attributes by name
  function program(vsSrc, fsSrc) {
    const p = gl.createProgram();
    gl.attachShader(p, compile(gl.VERTEX_SHADER, vsSrc));
    gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fsSrc));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}, a = {};
    const nu = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < nu; i++) {
      const info = gl.getActiveUniform(p, i);
      u[info.name] = gl.getUniformLocation(p, info.name);
    }
    const na = gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES);
    for (let i = 0; i < na; i++) {
      const info = gl.getActiveAttrib(p, i);
      a[info.name] = gl.getAttribLocation(p, info.name);
    }
    return { p, u, a };
  }

  // Sets uniforms from a plain object: numbers -> float, arrays -> vec2/3/4.
  // Names the shader doesn't use are skipped.
  function set(prog, values) {
    for (const k in values) {
      const loc = prog.u[k];
      if (loc == null) continue;
      const v = values[k];
      if (typeof v === 'number') gl.uniform1f(loc, v);
      else if (v.length === 2) gl.uniform2f(loc, v[0], v[1]);
      else if (v.length === 3) gl.uniform3f(loc, v[0], v[1], v[2]);
      else gl.uniform4f(loc, v[0], v[1], v[2], v[3]);
    }
  }

  function use(prog, values) {
    gl.useProgram(prog.p);
    if (values) set(prog, values);
  }

  function tex(unit, prog, name, texture) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    const loc = prog.u[name];
    if (loc != null) gl.uniform1i(loc, unit);
  }

  function texture(w, h, format, data) {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, format, w, h, 0, format, gl.UNSIGNED_BYTE, data || null);
    return t;
  }

  // An off-screen image we can draw into and then read in a later pass
  function target(w, h) {
    w = Math.max(1, w | 0); h = Math.max(1, h | 0);
    const t = texture(w, h, gl.RGBA, null);
    const fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { fb, tex: t, w, h };
  }

  function bindTarget(t) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.fb : null);
    gl.viewport(0, 0, t ? t.w : canvas.width, t ? t.h : canvas.height);
  }

  function free(t) {
    if (!t) return;
    gl.deleteFramebuffer(t.fb);
    gl.deleteTexture(t.tex);
  }

  // Attributes: enable, then disable after drawing so programs don't interfere
  let enabled = [];
  function attrib(prog, name, buf, size, strideFloats, offsetFloats) {
    const loc = prog.a[name];
    if (loc == null) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, strideFloats * 4, offsetFloats * 4);
    enabled.push(loc);
  }
  function done() {
    for (const loc of enabled) gl.disableVertexAttribArray(loc);
    enabled = [];
  }

  // Full-screen rectangle for post-processing passes
  let quad = makeQuad();
  function makeQuad() {
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    return b;
  }
  function drawQuad(prog) {
    attrib(prog, 'aPos', quad, 2, 2, 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    done();
  }

  function buffer(data, target) {
    const b = gl.createBuffer();
    gl.bindBuffer(target || gl.ARRAY_BUFFER, b);
    gl.bufferData(target || gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    return b;
  }

  // After the browser gives a lost WebGL context back, everything on the GPU is gone:
  // recreate our own pieces (scene.js and flower.js rebuild theirs)
  function restore() {
    enabled = [];
    quad = makeQuad();
  }

  return { gl, canvas, restore, program, set, use, tex, texture, target, bindTarget, free, attrib, done, drawQuad, buffer };
})();
