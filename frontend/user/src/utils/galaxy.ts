
// custom: Native WebGL port of the supplied React Bits Galaxy shader.
const MAX_LAYERS = 8;
const MAX_COLORS = 4;

const VERTEX = `#version 300 es
in vec2 aPosition;
void main() {
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
precision highp int;
uniform float uTime;
uniform vec2 uResolution;
uniform vec2 uFocal;
uniform vec2 uRotation;
uniform float uGloss;
uniform float uDepth;
uniform float uDensity;
uniform float uHueShift;
uniform float uSpeed;
uniform vec2 uMouse;
uniform float uStarGlow;
uniform float uFlareGain;
uniform float uSquash;
uniform float uSaturation;
uniform float uMouseRepulsion;
uniform float uTwinkleIntensity;
uniform float uRotationAngle;
uniform float uRepulsionStrength;
uniform float uMouseActiveFactor;
uniform float uAutoCenterRepulsion;
uniform int uLayers;
uniform vec3 uColors[${MAX_COLORS}];
uniform int uColorCount;
uniform float uWarp;
uniform float uReveal;
uniform float uMode;
uniform vec3 uBackground;
uniform float uOpacity;
out vec4 outColor;

#define STAR_COLOR_CUTOFF 0.2
#define MAT45 mat2(0.7071, -0.7071, 0.7071, 0.7071)
#define PERIOD 3.0

float Hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float tri(float x) {
  return abs(fract(x) * 2.0 - 1.0);
}

float tris(float x) {
  float t = fract(x);
  return 1.0 - smoothstep(0.0, 1.0, abs(2.0 * t - 1.0));
}

float trisn(float x) {
  float t = fract(x);
  return 2.0 * (1.0 - smoothstep(0.0, 1.0, abs(2.0 * t - 1.0))) - 1.0;
}

vec3 hsv2rgb(vec3 c) {
  vec4 K = vec4(1.0, 2.0 / 3.0, 1.0 / 3.0, 3.0);
  vec3 p = abs(fract(c.xxx + K.xyz) * 6.0 - K.www);
  return c.z * mix(K.xxx, clamp(p - K.xxx, 0.0, 1.0), c.y);
}

float Star(vec2 uv, float flare, vec2 radial, float invReach) {
#ifdef WARP
  float along = dot(uv, radial);
  float d = sqrt(max(dot(uv, uv) - uSquash * along * along, 0.0));
#else
  float d = length(uv);
#endif
  float m = uStarGlow / d;
  float rays = smoothstep(0.0, 1.0, 1.0 - abs(uv.x * uv.y * 1000.0));
  m += rays * flare * uFlareGain;
  uv *= MAT45;
  rays = smoothstep(0.0, 1.0, 1.0 - abs(uv.x * uv.y * 1000.0));
  m += rays * 0.3 * flare * uFlareGain;
  m *= smoothstep(1.0, 0.2, d * invReach);
#ifdef WARP
  m *= mix(1.0, smoothstep(1.0, 0.55, length(uv) * invReach), min(uWarp * 4.0, 1.0));
#endif
  return m;
}

vec3 StarLayer(vec2 uv, vec2 radial, vec2 repelAt, float pushCells, float spread) {
  vec3 col = vec3(0.0);
  vec2 gv = fract(uv) - 0.5;
  vec2 id = floor(uv);
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec2 offset = vec2(float(x), float(y));
      vec2 si = id + offset;
      float seed = Hash21(si);
      float size = fract(seed * 345.32);
      float glossLocal = tri(uGloss / (PERIOD * seed + 1.0));
      float flareSize = smoothstep(0.9, 1.0, size) * glossLocal;

#ifdef PALETTE
      float pick = Hash21(si + 7.0) * float(uColorCount);
      vec3 base = uColors[int(min(floor(pick), float(uColorCount - 1)))];
#else
      float red = smoothstep(STAR_COLOR_CUTOFF, 1.0, Hash21(si + 1.0)) + STAR_COLOR_CUTOFF;
      float blu = smoothstep(STAR_COLOR_CUTOFF, 1.0, Hash21(si + 3.0)) + STAR_COLOR_CUTOFF;
      float grn = min(red, blu) * seed;
      vec3 base = vec3(red, grn, blu);
      float hue = atan(base.g - base.r, base.b - base.r) / (2.0 * 3.14159) + 0.5;
      hue = fract(hue + uHueShift / 360.0);
      float sat = length(base - vec3(dot(base, vec3(0.299, 0.587, 0.114)))) * uSaturation;
      float val = max(max(base.r, base.g), base.b);
      base = hsv2rgb(vec3(hue, sat, val));
#endif

      vec2 pad = vec2(tris(seed * 34.0 + uTime * uSpeed / 10.0), tris(seed * 38.0 + uTime * uSpeed / 30.0)) - 0.5;
      vec2 shift = vec2(0.0);
      float invReach = 1.0;
#ifdef REPEL
      vec2 away = si + 0.5 + pad - repelAt;
      float dist = length(away);
      float q = dist * spread;
      float cells = pushCells * exp(-q * q);
      float moved = cells * inversesqrt(1.0 + cells * cells * 2.78);
      shift = away * (moved / max(dist, 0.0001));
      invReach = 1.0 / (1.0 - moved);
#endif
      float star = Star(gv - offset - pad - shift, flareSize, radial, invReach);
      float twinkle = trisn(uTime * uSpeed + seed * 6.2831) * 0.5 + 1.0;
      twinkle = mix(1.0, twinkle, uTwinkleIntensity);
      col += star * twinkle * size * base;
    }
  }
  return col;
}

void main() {
  vec2 focalPx = uFocal * uResolution;
  vec2 uv = (gl_FragCoord.xy - focalPx) / uResolution.y;
  vec2 mouseNorm = uMouse - vec2(0.5);

  vec2 repelAt = vec2(0.0);
  float strength = 0.0;
  float push = 0.0;
  if (uAutoCenterRepulsion > 0.0) {
    strength = uAutoCenterRepulsion;
    push = strength * 0.05;
  } else if (uMouseRepulsion > 0.5) {
    repelAt = (uMouse * uResolution - focalPx) / uResolution.y;
    strength = max(uRepulsionStrength, 0.0);
    push = strength * 0.05 * uMouseActiveFactor;
  } else {
    uv += mouseNorm * 0.1 * uMouseActiveFactor;
  }
  float radius = 0.16 + 0.04 * strength;

  vec2 radial = length(uv) > 0.0001 ? normalize(uv) : vec2(1.0, 0.0);
  float angle = uRotationAngle;
  uv = mat2(cos(angle), -sin(angle), sin(angle), cos(angle)) * uv;
  uv = mat2(uRotation.x, -uRotation.y, uRotation.y, uRotation.x) * uv;
  radial = mat2(cos(angle), -sin(angle), sin(angle), cos(angle)) * radial;
  radial = mat2(uRotation.x, -uRotation.y, uRotation.y, uRotation.x) * radial;
  repelAt = mat2(cos(angle), -sin(angle), sin(angle), cos(angle)) * repelAt;
  repelAt = mat2(uRotation.x, -uRotation.y, uRotation.y, uRotation.x) * repelAt;

  vec3 col = vec3(0.0);
  float layers = float(uLayers);
  for (int k = 0; k < ${MAX_LAYERS}; k++) {
    if (k >= uLayers) break;
    float i = float(k) / layers;
    float depth = fract(i + uDepth);
    float scale = mix(20.0 * uDensity, 0.5 * uDensity, depth);
    float fade = depth * smoothstep(1.0, 0.9, depth);
    vec2 offset = vec2(i * 453.32);
    col += StarLayer(uv * scale + offset, radial, repelAt * scale + offset, push * scale, 1.0 / (scale * radius)) * fade;
  }
  col *= uReveal;

  if (uMode > 1.5) {
    vec3 lit = col * smoothstep(0.0, 0.3, length(col));
    float energy = max(max(lit.r, lit.g), lit.b);
    vec3 tint = lit / max(energy, 0.0001);
    vec3 ink = tint * (0.16 / max(dot(tint, vec3(0.2126, 0.7152, 0.0722)), 0.16));
    float coverage = pow(min(energy * 1.3, 1.0), 1.3) * 0.92 * uOpacity;
    outColor = uMode > 2.5 ? vec4(ink * coverage, coverage) : vec4(mix(uBackground, ink, coverage), 1.0);
  } else if (uMode > 0.5) {
    float alpha = min(smoothstep(0.0, 0.3, length(col)), 1.0) * uOpacity;
    outColor = vec4(col * alpha, alpha);
  } else {
    outColor = vec4(mix(uBackground, col, uOpacity), 1.0);
  }
}`;

export function createGalaxy(container: HTMLElement, canvas: HTMLCanvasElement, isLight: () => boolean) {
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false })
  if (!gl) { console.warn('[Galaxy] WebGL2 is unavailable.'); return }
  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader
    console.warn('[Galaxy]', gl.getShaderInfoLog(shader))
    gl.deleteShader(shader)
    return null
  }
  const vertex = compile(gl.VERTEX_SHADER, VERTEX)
  const fragment = compile(gl.FRAGMENT_SHADER, FRAGMENT.replace('\n', '\n#define REPEL\n#define WARP\n'))
  const program = gl.createProgram()
  if (!vertex || !fragment || !program) {
    if (vertex) gl.deleteShader(vertex)
    if (fragment) gl.deleteShader(fragment)
    if (program) gl.deleteProgram(program)
    return
  }
  gl.attachShader(program, vertex)
  gl.attachShader(program, fragment)
  gl.bindAttribLocation(program, 0, 'aPosition')
  gl.linkProgram(program)
  gl.deleteShader(vertex)
  gl.deleteShader(fragment)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.warn('[Galaxy]', gl.getProgramInfoLog(program))
    gl.deleteProgram(program)
    return
  }
  const uniform = (name: string) => gl.getUniformLocation(program, name)
  const names = ['uTime', 'uResolution', 'uFocal', 'uRotation', 'uGloss', 'uDepth', 'uDensity', 'uHueShift',
    'uSpeed', 'uMouse', 'uStarGlow', 'uFlareGain', 'uSquash', 'uSaturation', 'uMouseRepulsion',
    'uTwinkleIntensity', 'uRotationAngle', 'uRepulsionStrength', 'uMouseActiveFactor', 'uAutoCenterRepulsion',
    'uLayers', 'uColorCount', 'uWarp', 'uReveal', 'uMode', 'uBackground', 'uOpacity'] as const
  const u = Object.fromEntries(names.map(name => [name, uniform(name)])) as Record<typeof names[number], WebGLUniformLocation | null>
  const buffer = gl.createBuffer()
  const vao = gl.createVertexArray()
  gl.bindVertexArray(vao)
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  gl.useProgram(program)
  gl.uniform2f(u.uFocal, 0.5, 0.5)
  gl.uniform2f(u.uRotation, 1, 0)
  gl.uniform1f(u.uDensity, 1)
  gl.uniform1f(u.uHueShift, 140)
  gl.uniform1f(u.uSpeed, 1)
  gl.uniform1f(u.uFlareGain, 0.3)
  gl.uniform1f(u.uSaturation, 0)
  gl.uniform1f(u.uMouseRepulsion, 1)
  gl.uniform1f(u.uTwinkleIntensity, 0.3)
  gl.uniform1f(u.uRepulsionStrength, 2)
  gl.uniform1f(u.uAutoCenterRepulsion, 0)
  gl.uniform1i(u.uLayers, 4)
  gl.uniform1i(u.uColorCount, 0)
  gl.uniform3f(u.uBackground, 0, 0, 0)
  gl.uniform1f(u.uOpacity, 1)
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const hover = matchMedia('(hover: hover) and (pointer: fine)')
  let enabled = true
  let disposed = false
  let resizePending = true
  let raf = 0
  let last = 0
  let width = 1
  let height = 1
  let time = 0
  let gloss = 0
  let depth = 0
  let angle = 0
  let boost = 0
  let mx = 0.5
  let my = 0.5
  let px = 0.5
  let py = 0.5
  let active = 0
  let inside = false
  let touch: { id: number; x: number; y: number; at: number } | undefined
  const frame = (now: number) => {
    raf = 0
    if (!enabled || disposed || document.hidden || gl.isContextLost()) return
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60
    last = now
    if (resizePending) {
      width = Math.max(1, container.clientWidth)
      height = Math.max(1, container.clientHeight)
      // A restrained framebuffer keeps the full four-layer shader affordable on high-DPI phones.
      const ratio = Math.min(devicePixelRatio || 1, 1.5)
      canvas.width = Math.round(width * ratio)
      canvas.height = Math.round(height * ratio)
      gl.viewport(0, 0, canvas.width, canvas.height)
      resizePending = false
    }
    if (!motion.matches) {
      time += dt
      gloss += dt * 0.05
      depth += dt * 0.05 * (1 + boost * 14)
      angle += dt * 0.1
      boost *= Math.exp(-dt * 1.3)
    }
    const follow = 1 - Math.exp(-dt / 0.325)
    const target = inside && hover.matches && !motion.matches ? 1 : 0
    active += (target - active) * follow
    mx += (px - mx) * follow
    my += (py - my) * follow
    const stretch = 1 + boost * 5
    gl.useProgram(program)
    gl.bindVertexArray(vao)
    gl.uniform2f(u.uResolution, canvas.width, canvas.height)
    gl.uniform1f(u.uTime, time)
    gl.uniform1f(u.uGloss, gloss)
    gl.uniform1f(u.uDepth, depth)
    gl.uniform2f(u.uMouse, mx, my)
    gl.uniform1f(u.uStarGlow, 0.015 / Math.pow(stretch, 0.6))
    gl.uniform1f(u.uSquash, 1 - 1 / (stretch * stretch))
    gl.uniform1f(u.uRotationAngle, angle)
    gl.uniform1f(u.uMouseActiveFactor, active)
    gl.uniform1f(u.uWarp, boost)
    gl.uniform1f(u.uReveal, 1)
    gl.uniform1f(u.uMode, isLight() ? 3 : 1)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    if (!motion.matches) raf = requestAnimationFrame(frame)
    else last = 0
  }
  const wake = () => { if (!raf && enabled && !disposed && !document.hidden) raf = requestAnimationFrame(frame) }
  const onResize = () => { resizePending = true; wake() }
  const onMove = (event: PointerEvent) => {
    if (touch?.id === event.pointerId && Math.hypot(event.clientX - touch.x, event.clientY - touch.y) > 8) touch = undefined
    if (!enabled || event.pointerType !== 'mouse' || !hover.matches) return
    px = event.clientX / width
    py = 1 - event.clientY / height
    inside = true
  }
  const isControl = (event: PointerEvent) => event.target instanceof Element && event.target.closest('a,button,input,textarea,select,label,[role="button"],[contenteditable="true"]')
  const onDown = (event: PointerEvent) => {
    touch = undefined
    if (!enabled || motion.matches || event.button !== 0 || !event.isPrimary || isControl(event)) return
    if (event.pointerType === 'mouse') boost = Math.min(1.6, boost + 1)
    else touch = { id: event.pointerId, x: event.clientX, y: event.clientY, at: performance.now() }
  }
  const onUp = (event: PointerEvent) => {
    if (touch?.id === event.pointerId && performance.now() - touch.at <= 350 &&
      Math.hypot(event.clientX - touch.x, event.clientY - touch.y) <= 8 && !isControl(event)) boost = Math.min(1.6, boost + 1)
    touch = undefined
  }
  const onLeave = () => { inside = false; touch = undefined }
  const onVisibility = () => { cancelAnimationFrame(raf); raf = 0; last = 0; onLeave(); wake() }
  const onMotion = () => { boost = 0; active = 0; onLeave(); wake() }
  const observer = new ResizeObserver(onResize)
  observer.observe(container)
  window.addEventListener('pointermove', onMove, { passive: true })
  window.addEventListener('pointerdown', onDown, { passive: true })
  window.addEventListener('pointerup', onUp, { passive: true })
  window.addEventListener('pointercancel', onLeave, { passive: true })
  document.documentElement.addEventListener('pointerleave', onLeave)
  document.addEventListener('visibilitychange', onVisibility)
  motion.addEventListener('change', onMotion)
  wake()
  return {
    refresh: wake,
    setActive(value: boolean) {
      enabled = value
      if (!enabled) { cancelAnimationFrame(raf); raf = 0; onLeave() }
      last = 0
      wake()
    },
    dispose() {
      disposed = true
      cancelAnimationFrame(raf)
      observer.disconnect()
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onLeave)
      document.documentElement.removeEventListener('pointerleave', onLeave)
      document.removeEventListener('visibilitychange', onVisibility)
      motion.removeEventListener('change', onMotion)
      gl.deleteBuffer(buffer)
      gl.deleteVertexArray(vao)
      gl.deleteProgram(program)
    }
  }
}
