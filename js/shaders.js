// All GLSL shader code (the programs that run on the graphics card).

Lily.shaders = (function () {
  const FS_HEADER = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
`;

  // Colour grade (same maths as the earlier version) + a hash for grain
  const GRADE = `
uniform float uSat, uDarken, uContrast, uPinkHue, uYellowHue, uGrain;
vec3 rgb2hsl(vec3 c) {
  float mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b));
  float l = (mx + mn) * 0.5, h = 0.0, s = 0.0, d = mx - mn;
  if (d > 1e-5) {
    s = l > 0.5 ? d / (2.0 - mx - mn) : d / (mx + mn);
    if (mx == c.r) h = (c.g - c.b) / d + (c.g < c.b ? 6.0 : 0.0);
    else if (mx == c.g) h = (c.b - c.r) / d + 2.0;
    else h = (c.r - c.g) / d + 4.0;
    h *= 60.0;
  }
  return vec3(h, s, l);
}
float hue2rgb(float p, float q, float t) {
  t = fract(t);
  if (t < 1.0 / 6.0) return p + (q - p) * 6.0 * t;
  if (t < 0.5) return q;
  if (t < 2.0 / 3.0) return p + (q - p) * (2.0 / 3.0 - t) * 6.0;
  return p;
}
vec3 hsl2rgb(vec3 c) {
  float h = c.x / 360.0, s = c.y, l = c.z;
  float q = l < 0.5 ? l * (1.0 + s) : l + s - l * s, p = 2.0 * l - q;
  return vec3(hue2rgb(p, q, h + 1.0 / 3.0), hue2rgb(p, q, h), hue2rgb(p, q, h - 1.0 / 3.0));
}
float wrapA(float a) { return mod(a + 540.0, 360.0) - 180.0; }
vec3 grade(vec3 c, float n) {
  vec3 q = rgb2hsl(c);
  float h = q.x, s = q.y, l = q.z;
  float yel = clamp((h - 22.0) / 18.0, 0.0, 1.0) * step(h, 100.0);   // 0 = pink, 1 = yellow
  float pinkH = uPinkHue + wrapA(h - uPinkHue) * 0.55;
  float yelH = uYellowHue + (h - 45.0) * 0.4;
  h = pinkH + wrapA(yelH - pinkH) * yel;
  s = min(0.92, s * (uSat - yel * 0.75) + 0.04);
  l = 0.5 + (l * (uDarken - yel * 0.22) - 0.5) * uContrast + n * uGrain;
  return hsl2rgb(vec3(h, s, clamp(l, 0.03, 0.95)));
}
`;

  const HASH = `
float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
`;

  // Petal bending, shared by the flower mesh and the hairs.
  // Two waves travel around the flower so each petal moves on its own timing;
  // tips (far from the centre) bend the most.
  const BEND = `
uniform vec2 uCenter, uRes, uPos, uW1, uW2;
uniform vec4 uM;
uniform float uMaxR, uFlutter, uRipple, uBreath, uWindBend, uOpen, uTouchR;
uniform vec3 uTouch;
vec2 bendP(vec2 p) {
  float rn = min(1.2, length(p) / uMaxR);
  float th = atan(p.y, p.x);
  float w1 = sin(2.0 * th) * uW1.x + cos(2.0 * th) * uW1.y;
  float w2 = sin(3.0 * th + 1.0) * uW2.x + cos(3.0 * th + 1.0) * uW2.y;
  float bend = rn * rn * (uFlutter * w1 + uRipple * w2 + uWindBend);
  p *= 1.0 + rn * uBreath * w1;
  p = vec2(p.x - p.y * bend, p.y + p.x * bend);
  // Opening: while closed, the petals are twisted and pulled in toward the centre
  float tw = (1.0 - uOpen) * 1.8 * rn, c = cos(tw), s = sin(tw);
  return vec2(c * p.x - s * p.y, s * p.x + c * p.y) * mix(0.15, 1.0, uOpen);
}
vec2 toScreen(vec2 p) { return vec2(uM.x * p.x + uM.y * p.y, uM.z * p.x + uM.w * p.y) + uPos; }
// Pushes points away from the finger / mouse
vec2 touch(vec2 s) {
  vec2 d = s - uTouch.xy;
  float L = length(d) + 0.001;
  return s + d / L * uTouch.z * uTouchR * 0.25 * exp(-L * L / (uTouchR * uTouchR));
}
vec4 clip(vec2 s) { return vec4(s.x / uRes.x * 2.0 - 1.0, 1.0 - s.y / uRes.y * 2.0, 0.0, 1.0); }
`;

  // ---- Flower: the photo on a bendable triangle mesh ----
  const flowerVS = `
attribute vec2 aUv;
uniform vec2 uTexSize;
varying vec2 vUv, vGrain;
varying float vWave;
varying vec4 vRot;
${BEND}
void main() {
  vUv = aUv;
  vGrain = aUv * uTexSize * 1.6;                              // grain cells (photo pixels)
  vec2 p = aUv * uTexSize - uCenter;
  float rn = min(1.2, length(p) / uMaxR), th = atan(p.y, p.x);
  float w1 = sin(2.0 * th) * uW1.x + cos(2.0 * th) * uW1.y;
  vWave = rn * rn * (w1 * uFlutter * 7.0 + uWindBend * 4.0);  // how tilted this bit of petal is right now
  vRot = uM / length(uM.xz);                                  // flower rotation (for turning the 3D shape)
  gl_Position = clip(touch(toScreen(bendP(p))));
}`;

  const flowerFS = FS_HEADER + GRADE + HASH + `
// (uTexSize is deliberately NOT declared here: a uniform used by both shaders must have the
// same precision in each, and phones without highp fragment shaders would fail to link)
uniform sampler2D uTex, uDist, uNorm;
uniform vec3 uRimCol, uLight;
uniform float uDim, uRimW, uRimStrength, uShade, uSheen, uFade;
varying vec2 vUv, vGrain;
varying float vWave;
varying vec4 vRot;
void main() {
  vec4 c = texture2D(uTex, vUv);
  float a = smoothstep(0.3, 0.7, c.a) * uFade;
  if (a < 0.01) discard;
  float n = hash(floor(vGrain)) - 0.5;
  vec3 col = grade(c.rgb, n);

  // Lighting from the 3D shape, turned with the flower and tilted as the petal sways
  vec3 nm = texture2D(uNorm, vUv).xyz * 2.0 - 1.0;
  nm.xy = vec2(vRot.x * nm.x + vRot.y * nm.y, vRot.z * nm.x + vRot.w * nm.y);
  nm.x += vWave * 0.5;
  nm = normalize(nm);
  float diff = dot(nm, uLight) * 0.5 + 0.5;
  col *= mix(1.0 - uShade * 0.6, 1.0 + uShade * 0.2, diff);
  vec3 hv = normalize(uLight + vec3(0.0, 0.0, 1.0));
  col += pow(max(dot(nm, hv), 0.0), 28.0) * uSheen * vec3(1.0, 0.9, 0.96);
  float d = texture2D(uDist, vUv).r * 16.0;                       // distance to edge, photo pixels
  float rim = pow(clamp(1.0 - (d - 1.0) / uRimW, 0.0, 1.0), 1.6) * uRimStrength;
  col = mix(col, uRimCol, rim);
  gl_FragColor = vec4(col * uDim, a);
}`;

  // ---- Hairs: thin tapered strips sticking out of the edges ----
  const hairVS = `
attribute vec2 aBase, aDir;
attribute float aEnd, aSide, aWhite, aAlpha, aSeed;
attribute vec3 aCol;
uniform float uTime, uWob, uPush, uHairW, uDim;
uniform vec3 uRimCol;
varying vec3 vCol;
varying float vAlpha, vSide;
${BEND}
${GRADE}
void main() {
  vec2 s0 = touch(toScreen(bendP(aBase)));
  vec2 e = s0 + vec2(uM.x * aDir.x + uM.y * aDir.y, uM.z * aDir.x + uM.w * aDir.y)
          + uWob * vec2(sin(uTime * 4.3 + aSeed * 1.7), cos(uTime * 3.7 + aSeed * 2.3))
          + vec2(uPush, 0.0);
  vec2 dv = e - s0;
  vec2 nrm = vec2(-dv.y, dv.x) / max(length(dv), 0.001);
  vec2 s = mix(s0, e, aEnd) + nrm * aSide * uHairW * (1.0 - aEnd * 0.85);
  gl_Position = clip(s);
  vCol = mix(grade(aCol, 0.0), uRimCol, aWhite) * uDim;
  vAlpha = aAlpha * (1.0 - aEnd * 0.8) * smoothstep(0.35, 1.0, uOpen);
  vSide = aSide;
}`;

  const hairFS = FS_HEADER + `
varying vec3 vCol;
varying float vAlpha, vSide;
void main() {
  gl_FragColor = vec4(vCol, vAlpha * (1.0 - vSide * vSide * 0.75));
}`;

  // ---- Ribbons: stems and leaves ----
  const ribbonVS = `
attribute vec2 aPos;
attribute float aSide, aT;
uniform vec2 uRes;
varying float vSide, vT;
void main() {
  vSide = aSide; vT = aT;
  gl_Position = vec4(aPos.x / uRes.x * 2.0 - 1.0, 1.0 - aPos.y / uRes.y * 2.0, 0.0, 1.0);
}`;

  const ribbonFS = FS_HEADER + HASH + `
uniform vec3 uColA, uColB;
uniform float uMid;
varying float vSide, vT;
void main() {
  vec3 col = mix(uColA, uColB, smoothstep(-1.0, 1.0, vSide));            // lit from one side
  col += uMid * (1.0 - smoothstep(0.0, 0.1, abs(vSide))) * vec3(0.06, 0.1, 0.03); // leaf midrib
  col *= 0.85 + 0.3 * hash(floor(gl_FragCoord.xy / 1.5));                 // grain
  float a = 1.0 - smoothstep(0.75, 1.0, abs(vSide));
  gl_FragColor = vec4(col, a);
}`;

  // ---- Full-screen passes ----
  const quadVS = `
attribute vec2 aPos;
varying vec2 vUv;
void main() { vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }`;

  // Smears the flowers' own pixels sideways along random rows.
  // The rows drift slowly upward and lean with the wind; uSamples is lowered on slow devices.
  const streakFS = FS_HEADER + `
uniform sampler2D uScene, uBack;
uniform vec2 uRes;
uniform float uTime, uLen, uStrength, uDensity, uBandTop, uBandBot, uScroll, uWind, uSamples;
varying vec2 vUv;
// hash without sin(): sin of big numbers is garbage on phones with medium-precision floats
float h1(float p) { p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); }
void main() {
  float sy = 1.0 - vUv.y;
  float band = smoothstep(uBandTop, uBandTop + 0.1, sy) * (1.0 - smoothstep(uBandBot - 0.1, uBandBot, sy));
  float rc = vUv.y * uRes.y / 1.5 + uScroll;          // row coordinate, slowly moving
  float row = floor(rc);
  float profile = sin(fract(rc) * 3.14159) * 1.4;     // soft row edges, so moving rows don't flicker
  float r1 = h1(row * 1.37 + 0.1), r2 = h1(row * 7.11 + 3.0), r3 = h1(row * 3.73 + 9.0);
  if (band < 0.01 || r3 > uDensity) { gl_FragColor = vec4(0.0); return; }
  float pulse = smoothstep(0.3, 0.8, sin(uTime * (0.25 + r2 * 0.6) + r1 * 6.283) * 0.5 + 0.5);
  float len = uLen * (0.35 + r2 * 0.9) * (1.0 + abs(uWind) * 0.5);
  float drift = sin(uTime * 0.3 + r1 * 6.283) * 0.03 - uWind;
  vec3 acc = vec3(0.0);
  float wsum = 0.0;
  for (int i = 0; i < 24; i++) {
    if (float(i) >= uSamples) break;
    float f = float(i) / (uSamples - 1.0) * 2.0 - 1.0;
    float w = 1.0 - abs(f);
    vec2 q = vec2(vUv.x + f * len + drift, vUv.y);
    acc += (texture2D(uScene, q).rgb + texture2D(uBack, q).rgb * 0.7) * w;
    wsum += w;
  }
  acc /= max(wsum, 0.001);
  float lum = dot(acc, vec3(0.3, 0.59, 0.11));
  vec3 col = mix(acc, vec3(lum) * vec3(1.0, 0.96, 1.06) * 1.7, 0.7);      // mostly silvery
  col += vec3(0.75, 0.74, 0.85) * 0.035 * r1;                             // faint base line
  gl_FragColor = vec4(col * band * pulse * profile * uStrength * (0.45 + r1 * 0.9), 1.0);
}`;

  // Background + streaks behind, flowers on top
  const compositeFS = FS_HEADER + `
uniform sampler2D uScene, uStreak, uBack;
uniform vec3 uBg;
varying vec2 vUv;
void main() {
  vec4 s = texture2D(uScene, vUv), b = texture2D(uBack, vUv);
  vec3 col = uBg + texture2D(uStreak, vUv).rgb;   // background + streaks
  col = col * (1.0 - b.a) + b.rgb;                // blurred far flowers
  col = col * (1.0 - s.a) + s.rgb;                // sharp near flowers
  gl_FragColor = vec4(col, 1.0);
}`;

  // Keeps only bright parts, for the glow
  const brightFS = FS_HEADER + `
uniform sampler2D uSrc;
uniform float uThreshold;
varying vec2 vUv;
void main() {
  vec3 c = texture2D(uSrc, vUv).rgb;
  gl_FragColor = vec4(max(c - uThreshold, 0.0) / (1.0 - uThreshold), 1.0);
}`;

  const blurFS = FS_HEADER + `
uniform sampler2D uSrc;
uniform vec2 uStep;
varying vec2 vUv;
void main() {
  vec4 c = texture2D(uSrc, vUv) * 0.227;
  c += (texture2D(uSrc, vUv + uStep * 1.38) + texture2D(uSrc, vUv - uStep * 1.38)) * 0.316;
  c += (texture2D(uSrc, vUv + uStep * 3.23) + texture2D(uSrc, vUv - uStep * 3.23)) * 0.07;
  gl_FragColor = c;
}`;

  const finalFS = FS_HEADER + HASH + `
uniform sampler2D uSrc, uBloom;
uniform float uBloomStrength, uTime, uChroma;
varying vec2 vUv;
void main() {
  vec2 off = (vUv - 0.5) * uChroma;                                           // lens colour fringe
  vec3 col = vec3(texture2D(uSrc, vUv + off).r, texture2D(uSrc, vUv).g, texture2D(uSrc, vUv - off).b);
  col += texture2D(uBloom, vUv).rgb * uBloomStrength;
  float d = length((vUv - 0.5) * vec2(1.0, 1.1));
  col *= 1.0 - smoothstep(0.45, 0.95, d) * 0.55;                               // vignette
  col += (hash(gl_FragCoord.xy + fract(uTime) * 91.0) - 0.5) * 0.02;         // film grain
  gl_FragColor = vec4(col, 1.0);
}`;

  // ---- Pollen: soft glowing points drifting upward ----
  const pollenVS = `
attribute vec4 aSeed;            // x, y, speed, size
uniform float uTime, uDrift, uDpr, uFall;
uniform vec2 uRes, uCam;
varying float vA, vRot;
void main() {
  float dir = uFall > 0.5 ? 1.0 : -1.0;                     // falling petals or rising pollen
  float y = fract(aSeed.y + dir * uTime * aSeed.z * 0.015);
  float sway = uFall > 0.5 ? 0.035 : 0.01;
  float x = fract(aSeed.x + uDrift * (0.5 + aSeed.z) + sin(uTime * 0.3 + aSeed.y * 20.0) * sway);
  vec2 s = vec2(x, y) * uRes + uCam * 1.3;
  gl_Position = vec4(s.x / uRes.x * 2.0 - 1.0, 1.0 - s.y / uRes.y * 2.0, 0.0, 1.0);
  gl_PointSize = aSeed.w * uDpr;
  vA = (0.25 + 0.6 * (0.5 + 0.5 * sin(uTime * (1.0 + aSeed.z * 3.0) + aSeed.x * 40.0))) * sin(y * 3.1416);
  vRot = aSeed.x * 31.4 + uTime * (0.6 + aSeed.z) * dir;     // petals tumble as they fall
}`;
  const pollenFS = FS_HEADER + `
uniform float uFade, uPetal;
uniform vec3 uPCol;
varying float vA, vRot;
void main() {
  vec2 p = gl_PointCoord - 0.5;
  float a;
  if (uPetal > 0.5) {
    // a small petal: an oval with a notch at one end, tumbling (squashed by cos for a 3D flip)
    float c = cos(vRot), s = sin(vRot);
    p = vec2(c * p.x - s * p.y, s * p.x + c * p.y);
    p.x /= max(0.55, abs(cos(vRot * 0.7)));
    float d = length(vec2(p.x * 1.7, p.y));
    float notch = smoothstep(0.06, 0.0, length(p - vec2(0.0, -0.42)));
    a = min(1.0, smoothstep(0.48, 0.36, d) * (1.0 - notch) * 2.0);
  } else {
    a = smoothstep(0.5, 0.0, length(p));
  }
  float alpha = uPetal > 0.5 ? min(1.0, a * vA * 1.7) : a * vA;   // petals: more solid than pollen
  gl_FragColor = vec4(uPCol, alpha * uFade);
}`;

  return { pollenVS, pollenFS, flowerVS, flowerFS, hairVS, hairFS, ribbonVS, ribbonFS, quadVS, streakFS, compositeFS, brightFS, blurFS, finalFS };
})();
