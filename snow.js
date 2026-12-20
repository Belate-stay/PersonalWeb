// 全站 WebGL 3D 物理飘雪与自然缓积雪引擎：
// 1. 3D 透视相机 + 物理镜头景深 Bokeh + 3D 无散度 Curl Noise 湍流 + 空气动力学欧拉积分；
// 2. 双着色器 GPU 管线：表面程序化次表面散射（SSS）连续软雪层（零内阴影、零生硬黑线、顺圆角斜率羽化消隐）+ 真实 3D 圆形景深雪粒；
// 3. 悬浮卡片严格从 0 起随实际碰撞缓慢累积（约 3~4 分钟达轻薄上限），卡片下沉融入、3D 倾侧、急滚或点击时震落滑散。

const TAU = Math.PI * 2;
const BIN_STEP = 6;
const FOV_TAN = Math.tan((46 * Math.PI) / 360);
const Z_FOCUS = 8.0;
const Z_MIN = 1.5;
const Z_MAX = 20.5;
const Z_CARD_MIN = 3.2;
const Z_CARD_MAX = 13.8;
const MAX_GPU_PARTICLES = 4096;
const MAX_SURFACE_VERTS = 16384;

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (lo, hi) => lo + Math.random() * (hi - lo);
const smoothstep = (a, b, v) => {
  const t = clamp((v - a) / (b - a || 1), 0, 1);
  return t * t * (3 - 2 * t);
};

// ===== 3D 晶格噪声与无散度 Curl Noise =====
function hash3(ix, iy, iz) {
  let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(iz, 2147483647);
  n = (n ^ (n >>> 13)) | 0;
  n = Math.imul(n, 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function noise3(x, y, z) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fy = y - iy;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const uz = fz * fz * (3 - 2 * fz);

  const n000 = hash3(ix, iy, iz);
  const n100 = hash3(ix + 1, iy, iz);
  const n010 = hash3(ix, iy + 1, iz);
  const n110 = hash3(ix + 1, iy + 1, iz);
  const n001 = hash3(ix, iy, iz + 1);
  const n101 = hash3(ix + 1, iy, iz + 1);
  const n011 = hash3(ix, iy + 1, iz + 1);
  const n111 = hash3(ix + 1, iy + 1, iz + 1);

  const nx00 = n000 + (n100 - n000) * ux;
  const nx10 = n010 + (n110 - n010) * ux;
  const nx01 = n001 + (n101 - n001) * ux;
  const nx11 = n011 + (n111 - n011) * ux;
  const nxy0 = nx00 + (nx10 - nx00) * uy;
  const nxy1 = nx01 + (nx11 - nx01) * uy;
  return (nxy0 + (nxy1 - nxy0) * uz) * 2 - 1;
}

function curl3D(x, y, z, t) {
  const sx = x * 0.28;
  const sy = y * 0.28 + t * 0.08;
  const sz = z * 0.24;
  const e = 0.09;
  const inv2e = 1 / (2 * e);

  const dP3_dy = (noise3(sx + 17.3, sy + e, sz - t * 0.06) - noise3(sx + 17.3, sy - e, sz - t * 0.06)) * inv2e;
  const dP2_dz = (noise3(sx - 23.1, sy + t * 0.05, sz + e) - noise3(sx - 23.1, sy + t * 0.05, sz - e)) * inv2e;
  const dP1_dz = (noise3(sx, sy + 31.7, sz + e + t * 0.07) - noise3(sx, sy + 31.7, sz - e + t * 0.07)) * inv2e;
  const dP3_dx = (noise3(sx + 17.3 + e, sy, sz - t * 0.06) - noise3(sx + 17.3 - e, sy, sz - t * 0.06)) * inv2e;
  const dP2_dx = (noise3(sx - 23.1 + e, sy + t * 0.05, sz) - noise3(sx - 23.1 - e, sy + t * 0.05, sz)) * inv2e;
  const dP1_dy = (noise3(sx, sy + 31.7 + e, sz + t * 0.07) - noise3(sx, sy + 31.7 - e, sz + t * 0.07)) * inv2e;

  return [dP3_dy - dP2_dz, dP1_dz - dP3_dx, dP2_dx - dP1_dy];
}

// ===== 着色器 1：3D 飘雪与脱落粒子（真实圆形景深 Bokeh + 次表面散射） =====
const PARTICLE_VERT_SRC = `
precision highp float;
attribute vec2 aPos;
attribute float aSize;
attribute vec4 aProps;
uniform vec2 uViewport;
uniform float uDpr;
varying float vAlpha;
varying float vCoc;
varying float vSeed;
varying float vGlint;
void main() {
  vec2 ndc = (aPos / max(uViewport, vec2(1.0))) * 2.0 - 1.0;
  ndc.y = -ndc.y;
  gl_Position = vec4(ndc, 0.0, 1.0);
  gl_PointSize = clamp(aSize * uDpr, 1.5, 72.0);
  vAlpha = aProps.x;
  vCoc = aProps.y;
  vSeed = aProps.z;
  vGlint = aProps.w;
}
`;

const PARTICLE_FRAG_SRC = `
precision mediump float;
varying float vAlpha;
varying float vCoc;
varying float vSeed;
varying float vGlint;

void main() {
  vec2 uv = gl_PointCoord - vec2(0.5);
  float dist = length(uv);
  if (dist > 0.5) discard;

  float angle = atan(uv.y, uv.x);
  float wobble = (1.0 - vCoc * 0.85) * (0.06 * sin(3.0 * angle + vSeed * 6.283) + 0.035 * cos(5.0 * angle - vSeed * 9.42));
  float r = dist * (1.0 + wobble);
  if (r > 0.5) discard;

  float edgeSoft = mix(0.18, 0.03, smoothstep(0.0, 0.8, vCoc));
  float mask = smoothstep(0.50, edgeSoft, r);

  float opticalRing = smoothstep(0.24, 0.43, r) * (1.0 - smoothstep(0.43, 0.50, r)) * vCoc * 0.30;
  float focalPeak = smoothstep(0.28, 0.0, r) * (1.0 - vCoc * 0.72) * 0.24;

  float nz = sqrt(max(0.0, 1.0 - dot(uv * 2.0, uv * 2.0)));
  vec3 N = normalize(vec3(uv.x * 2.0, -uv.y * 2.0, nz));
  vec3 L = normalize(vec3(-0.35, 0.78, 0.52));
  float wrap = clamp((dot(N, L) + 0.62) / 1.62, 0.0, 1.0);

  vec3 sunlitSnow = vec3(1.0, 1.0, 1.0);
  vec3 sssTint = vec3(0.74, 0.84, 0.89);
  vec3 col = mix(sssTint, sunlitSnow, clamp(wrap * 0.74 + 0.26 + focalPeak, 0.0, 1.0));

  float glintMask = pow(max(0.0, 1.0 - r * 3.0), 4.0) * vGlint;
  col = mix(col, vec3(1.0), clamp(glintMask * 0.6, 0.0, 0.65));

  float shapeAlpha = clamp(mask + opticalRing + glintMask * 0.18, 0.0, 1.0);
  float outAlpha = clamp(vAlpha * shapeAlpha, 0.0, 1.0);
  if (outAlpha < 0.004) discard;
  gl_FragColor = vec4(col * outAlpha, outAlpha);
}
`;

// ===== 着色器 2：卡片上边缘连续积雪体（无内阴影黑线、程序化绒毛羽化边界与微晶闪烁） =====
const SURFACE_VERT_SRC = `
precision highp float;
attribute vec2 aPos;
attribute vec4 aInfo;
uniform vec2 uViewport;
varying float vT;
varying float vHeight;
varying float vSlope;
varying float vWorldX;
void main() {
  vec2 ndc = (aPos / max(uViewport, vec2(1.0))) * 2.0 - 1.0;
  ndc.y = -ndc.y;
  gl_Position = vec4(ndc, 0.0, 1.0);
  vT = aInfo.x;
  vHeight = aInfo.y;
  vSlope = aInfo.z;
  vWorldX = aInfo.w;
}
`;

const SURFACE_FRAG_SRC = `
precision mediump float;
varying float vT;
varying float vHeight;
varying float vSlope;
varying float vWorldX;
uniform float uTime;
uniform float uVeil;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash12(i), hash12(i + vec2(1.0, 0.0)), f.x),
    mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

void main() {
  // 多频噪声制造蓬松粉雪顶廓与边缘疏散雪粉，消除生硬切割线
  float grain = vnoise(vec2(vWorldX * 0.22, 1.7)) * 0.62 + vnoise(vec2(vWorldX * 0.72, 5.3)) * 0.38;
  float crest = 1.0 - (1.0 - grain) * 0.42;

  // 极薄积雪阶段随噪声零星冒尖渐增，不整片突然出现
  float sparseReveal = smoothstep(0.08, 1.55, vHeight + (grain - 0.48) * 1.15);
  if (sparseReveal < 0.02) discard;

  // 底部与卡面平滑柔融合，绝不画深色硬边；圆角两侧随斜率丝滑过渡到 0
  float bottomFade = smoothstep(-0.18, 0.28, vT);
  float topFade = 1.0 - smoothstep(crest - 0.30, crest + 0.08, vT);
  float cornerFade = smoothstep(0.12, 0.55, vSlope);
  float bodyMask = bottomFade * topFade * sparseReveal * cornerFade;
  if (bodyMask < 0.008) discard;

  // 3A 雪体包裹式次表面散射：顶部雪脊亮白受光 + 上廓柔和冷冰描晕（使白墙上的白雪也能自然勾勒出三维轮廓）+ 下雪腹浅冰青体积透光，绝不在卡片内部投生硬黑边
  float sunWrap = smoothstep(0.06, 0.82, vT);
  float ridgeHalo = smoothstep(crest - 0.34, crest - 0.14, vT) * (1.0 - smoothstep(crest - 0.14, crest + 0.06, vT));
  vec3 coolIceSubsurface = vec3(0.72, 0.83, 0.87);
  vec3 sunlitPowder = vec3(1.0, 1.0, 1.0);
  vec3 col = mix(coolIceSubsurface, sunlitPowder, sunWrap * 0.78 + 0.22);
  col = mix(col, vec3(0.75, 0.85, 0.89), ridgeHalo * 0.36);

  float sparkleCell = hash12(floor(vec2(vWorldX * 0.55, gl_FragCoord.y * 0.55)));
  float glint = step(0.992, sparkleCell) * smoothstep(0.42, 0.92, vT) * (0.45 + 0.55 * sin(uTime * 2.3 + sparkleCell * 42.0));
  col = mix(col, vec3(1.0), glint * 0.55);

  float outA = clamp(bodyMask * (0.78 + 0.20 * smoothstep(0.4, 3.8, vHeight)) * uVeil, 0.0, 0.97);
  gl_FragColor = vec4(col * outA, outA);
}
`;

function compileShader(gl, type, src) {
  const sh = gl.createShader(type);
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(sh);
    gl.deleteShader(sh);
    throw new Error(`Snow shader compile error: ${log}`);
  }
  return sh;
}

function createProgram(gl, vsSrc, fsSrc) {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    throw new Error(`Snow program link error: ${gl.getProgramInfoLog(prog)}`);
  }
  return prog;
}

const SURFACE_DEFS = [
  { key: 'dock', selector: '.studio-scroll .project-switch-group', cap: 6.2, corner: 23, mode: 'dock' },
  { key: 'part-works', selector: '.home-reading .home-part--works', cap: 4.8, corner: 0, mode: 'ledge' },
  { key: 'part-notes', selector: '.home-reading .home-part--notes', cap: 4.8, corner: 0, mode: 'ledge' },
  { key: 'part-album', selector: '.home-reading .life-desk', cap: 4.8, corner: 0, mode: 'ledge' },
  { key: 'work-console', selector: '.work-console.reading-surface', cap: 5.8, corner: 15, mode: 'card' },
  { key: 'album-dock', selector: '.home-album-footer.frosted-glass', cap: 5.2, corner: 16, mode: 'mobile-dock' },
  { key: 'about-social', selector: '.about-social.frosted-glass', cap: 6.4, corner: 34, mode: 'tilt-social' },
  { key: 'hobby-post', selector: '.hobby-post', cap: 5.6, corner: 18, mode: 'card' },
  { key: 'tilt-card', selector: '.tilt-card', cap: 5.6, corner: 14, mode: 'tilt-card' },
  { key: 'live-demo', selector: '.live-demo.reading-surface', cap: 5.2, corner: 14, mode: 'card' },
  { key: 'case-cover', selector: '.case-cover img', cap: 5.2, corner: 8, mode: 'card' },
  { key: 'feedback-form', selector: '.feedback-form', cap: 5.6, corner: 18, mode: 'card' },
  { key: 'vlog-player', selector: '.vlog-player:not(.is-fullscreen)', cap: 5.0, corner: 12, mode: 'card' },
  { key: 'site-footer', selector: '.site-footer:not(.album-ending)', cap: 4.6, corner: 0, mode: 'ledge' },
];

export function initSnow() {
  const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)') ?? {
    matches: false,
    addEventListener() {},
    removeEventListener() {},
  };

  const canvas = document.createElement('canvas');
  canvas.className = 'site-snow';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.append(canvas);

  let gl = null;
  let particleProg = null;
  let particleBuf = null;
  let pLocs = null;
  let surfaceProg = null;
  let surfaceBuf = null;
  let sLocs = null;
  let backend = 'none';

  const particleData = new Float32Array(MAX_GPU_PARTICLES * 7);
  const surfaceData = new Float32Array(MAX_SURFACE_VERTS * 6);

  let vw = Math.max(1, window.innerWidth);
  let vh = Math.max(1, window.innerHeight);
  let canvasTop = 64;
  let ch = Math.max(1, vh - canvasTop);
  let dpr = Math.min(window.devicePixelRatio || 1, 1.5);

  let booted = false;
  let bootTimer = 0;
  let rafId = 0;
  let lastTime = 0;
  let simTime = 0;
  let lastScrollY = window.scrollY;
  let disposed = false;

  let routeType = 'home';
  let flurry = 0;
  let flurryHold = 0;
  let flurryMode = 'idle';
  let themeDim = document.documentElement.dataset.theme === 'dark' ? 0.8 : 1;

  let gustX = 0.08;
  let gustTargetX = 0.1;
  let gustZ = 0;
  let gustTimer = 0;

  let pointerX = -9999;
  let pointerY = -9999;
  let pointerVx = 0;
  let pointerVy = 0;
  let pointerSeenAt = -10;

  const flakes = [];
  const shedDrops = [];
  const surfaceMap = new Map();
  let orderedSurfaces = [];
  let occluderRects = [];
  let scanQueued = false;

  function initWebGL() {
    if (gl) return true;
    const opts = { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, powerPreference: 'high-performance' };
    gl = canvas.getContext('webgl2', opts) || canvas.getContext('webgl', opts);
    if (!gl) return false;
    backend = 'webgl';

    particleProg = createProgram(gl, PARTICLE_VERT_SRC, PARTICLE_FRAG_SRC);
    particleBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, particleBuf);
    gl.bufferData(gl.ARRAY_BUFFER, particleData.byteLength, gl.DYNAMIC_DRAW);
    pLocs = {
      aPos: gl.getAttribLocation(particleProg, 'aPos'),
      aSize: gl.getAttribLocation(particleProg, 'aSize'),
      aProps: gl.getAttribLocation(particleProg, 'aProps'),
      uViewport: gl.getUniformLocation(particleProg, 'uViewport'),
      uDpr: gl.getUniformLocation(particleProg, 'uDpr'),
    };

    surfaceProg = createProgram(gl, SURFACE_VERT_SRC, SURFACE_FRAG_SRC);
    surfaceBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, surfaceBuf);
    gl.bufferData(gl.ARRAY_BUFFER, surfaceData.byteLength, gl.DYNAMIC_DRAW);
    sLocs = {
      aPos: gl.getAttribLocation(surfaceProg, 'aPos'),
      aInfo: gl.getAttribLocation(surfaceProg, 'aInfo'),
      uViewport: gl.getUniformLocation(surfaceProg, 'uViewport'),
      uTime: gl.getUniformLocation(surfaceProg, 'uTime'),
      uVeil: gl.getUniformLocation(surfaceProg, 'uVeil'),
    };

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);
    return true;
  }

  function measureCanvasBox() {
    const header = document.querySelector('.site-header');
    const hdrBottom = header ? Math.max(0, header.getBoundingClientRect().bottom) : 0;
    const rect = canvas.getBoundingClientRect();
    canvasTop = rect.top > 0 ? rect.top : hdrBottom;
    vw = Math.max(1, window.innerWidth);
    vh = Math.max(1, window.innerHeight);
    ch = Math.max(1, rect.height > 10 ? rect.height : vh - canvasTop);
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const pw = Math.round(vw * dpr);
    const ph = Math.round(ch * dpr);
    if (canvas.width !== pw || canvas.height !== ph) {
      canvas.width = pw;
      canvas.height = ph;
    }
    if (gl) gl.viewport(0, 0, pw, ph);
  }

  function resize() {
    measureCanvasBox();
    syncSurfaces();
  }

  function targetFlakeCount() {
    const mobile = vw < 860;
    const calm = mobile ? 46 : 98;
    const openBoost = mobile ? 86 : 196;
    return Math.round(calm + openBoost * flurry);
  }

  function projectToScreen(wx, wy, z) {
    const safeZ = Math.max(Z_MIN * 0.7, z);
    const pxPerUnit = (ch * 0.5) / (safeZ * FOV_TAN);
    return [vw * 0.5 + wx * pxPerUnit, ch * 0.5 - wy * pxPerUnit, pxPerUnit];
  }

  function makeFlake(spawnTop = true, boostFlurry = flurry) {
    let z;
    const roll = Math.random();
    const bokehChance = 0.07 + boostFlurry * 0.06;
    if (roll < bokehChance) z = rand(1.65, 3.3);
    else if (roll < 0.72) z = rand(4.0, 12.6);
    else z = rand(12.6, Z_MAX);

    const halfH = z * FOV_TAN;
    const halfW = halfH * (vw / ch);
    const isFlurry = Math.random() < boostFlurry * 0.76;
    const worldDiameter = lerp(0.024, 0.056, Math.random()) * (isFlurry ? lerp(1.06, 1.30, boostFlurry) : 1.0);

    const wx = rand(-halfW * 1.18, halfW * 1.18);
    const wy = spawnTop ? halfH + rand(0.2, halfH * 0.35) : rand(-halfH * 1.05, halfH * 1.15);
    const mass = lerp(0.55, 1.7, (worldDiameter - 0.02) / 0.05);
    const [sx, sy] = projectToScreen(wx, wy, z);

    return {
      wx, wy, z,
      vx: rand(-0.22, 0.22),
      vy: -rand(0.45, 0.95) * Math.sqrt(mass),
      vz: rand(-0.08, 0.08),
      mass,
      drag: rand(2.1, 4.2) / Math.sqrt(mass),
      lift: rand(0.18, 0.48),
      worldDiameter,
      tilt: rand(0, TAU),
      vTilt: rand(-2.2, 2.2),
      seed: Math.random(),
      glintFreq: rand(1.6, 3.8),
      glintPhase: rand(0, TAU),
      flurryTag: isFlurry ? 1 : 0,
      sx, sy,
    };
  }

  function seedInitialFlakes() {
    flakes.length = 0;
    const count = targetFlakeCount();
    for (let i = 0; i < count; i++) flakes.push(makeFlake(false));
  }

  function surfaceTopOffset(localX, width, radius) {
    if (!radius || radius < 2) return 0;
    const r = Math.min(radius, width * 0.45);
    if (localX < r) {
      const dx = r - localX;
      return r - Math.sqrt(Math.max(0, r * r - dx * dx));
    }
    if (localX > width - r) {
      const dx = localX - (width - r);
      return r - Math.sqrt(Math.max(0, r * r - dx * dx));
    }
    return 0;
  }

  function surfaceSlopeCos(localX, width, radius) {
    if (!radius || radius < 2) return 1;
    const r = Math.min(radius, width * 0.45);
    if (localX < r) {
      const dx = (r - localX) / r;
      return Math.sqrt(Math.max(0, 1 - dx * dx));
    }
    if (localX > width - r) {
      const dx = (localX - (width - r)) / r;
      return Math.sqrt(Math.max(0, 1 - dx * dx));
    }
    return 1;
  }

  function elementVisibleCandidate(el) {
    if (!el || !el.isConnected) return false;
    if (el.hidden || el.closest('[hidden],[inert]')) return false;
    const details = el.closest('details');
    if (details && !details.open) return false;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.display === 'contents' || cs.visibility === 'hidden' || Number(cs.opacity) < 0.08) return false;
    const r = el.getBoundingClientRect();
    return r.width >= 80 && r.height >= 18;
  }

  function ensureBins(rec, width) {
    const count = Math.max(8, Math.ceil(width / BIN_STEP) + 1);
    if (rec.bins && rec.bins.length === count) return;
    const prev = rec.bins;
    const next = new Float32Array(count);
    if (prev && prev.length > 1) {
      for (let i = 0; i < count; i++) {
        const srcIdx = (i * (prev.length - 1)) / Math.max(1, count - 1);
        const a = Math.floor(srcIdx);
        const b = Math.min(prev.length - 1, a + 1);
        next[i] = lerp(prev[a], prev[b], srcIdx - a);
      }
    }
    rec.bins = next;
  }

  function maxSnowHeight(rec) {
    if (!rec.bins) return 0;
    let m = 0;
    for (let i = 0; i < rec.bins.length; i++) if (rec.bins[i] > m) m = rec.bins[i];
    return m;
  }

  function sumSnowVolume(rec) {
    if (!rec.bins) return 0;
    let total = 0;
    for (let i = 0; i < rec.bins.length; i++) total += rec.bins[i];
    return total;
  }

  function nonZeroBinsCount(rec) {
    if (!rec.bins) return 0;
    let c = 0;
    for (let i = 0; i < rec.bins.length; i++) if (rec.bins[i] > 0.15) c++;
    return c;
  }

  function clearSurface(rec) {
    if (rec.bins) rec.bins.fill(0);
  }

  // 自然休止角平滑扩散，杜绝尖刺或突兀断点
  function relaxBins(bins, from, to, maxSlope = 0.42, factor = 0.34, passes = 2) {
    const n = bins.length;
    const lo = Math.max(1, from);
    const hi = Math.min(n - 2, to);
    for (let pass = 0; pass < passes; pass++) {
      for (let i = lo; i < hi; i++) {
        const diff = bins[i] - bins[i + 1];
        if (diff > maxSlope) {
          const s = (diff - maxSlope) * factor;
          bins[i] -= s;
          bins[i + 1] += s;
        } else if (-diff > maxSlope) {
          const s = (-diff - maxSlope) * factor;
          bins[i + 1] -= s;
          bins[i] += s;
        }
      }
    }
    bins[0] = 0;
    bins[n - 1] = 0;
  }

  // 严格从 0 开始，仅靠真实 3D 雪粒撞击逐步累积（约 3~4 分钟达柔和轻薄上限）
  function depositImpact(rec, localX, strength) {
    const r = rec.rect;
    if (!r || !rec.bins || localX < 2 || localX > r.width - 2) return false;

    const slope = surfaceSlopeCos(localX, r.width, rec.corner);
    const keepChance = slope * slope;
    if (keepChance < 0.12 || Math.random() > keepChance) return false;

    const n = rec.bins.length;
    const bin = clamp(Math.round((localX / r.width) * (n - 1)), 0, n - 1);
    const localCap = rec.def.cap * (0.28 + 0.72 * slope);
    const headroom = Math.max(0, 1 - rec.bins[bin] / Math.max(0.15, localCap));
    if (headroom <= 0.02) return false;

    const delta = strength * keepChance * headroom;
    const weights = [0.16, 0.44, 0.78, 1.0, 0.78, 0.44, 0.16];
    for (let k = -3; k <= 3; k++) {
      const idx = bin + k;
      if (idx <= 0 || idx >= n - 1) continue;
      const capK = rec.def.cap * (0.28 + 0.72 * surfaceSlopeCos((idx / (n - 1)) * r.width, r.width, rec.corner));
      rec.bins[idx] = Math.min(capK, rec.bins[idx] + delta * weights[k + 3] * 0.48);
    }

    relaxBins(rec.bins, bin - 6, bin + 6, 0.42, 0.34, 2);
    return true;
  }

  function triggerShed(rec, { ratio = 1, dirX = 0, reason = 'shed' } = {}) {
    const r = rec.rect;
    if (!r || !rec.bins) return;
    const bins = rec.bins;
    const n = bins.length;
    const baseZ = 7.4;
    const pxPerUnit = (ch * 0.5) / (baseZ * FOV_TAN);
    let spawned = 0;

    for (let i = 1; i < n - 1; i++) {
      const h = bins[i];
      if (h < 0.18) continue;
      const dropH = h * ratio;
      bins[i] = Math.max(0, h - dropH);

      if (spawned < 160 && (dropH > 0.45 || Math.random() < 0.42)) {
        const localX = (i / (n - 1)) * r.width;
        const sx = r.left + localX;
        const arcY = surfaceTopOffset(localX, r.width, rec.corner);
        const sy = r.top - canvasTop + arcY - h * 0.5;
        if (sy < -40 || sy > ch + 20 || sx < -40 || sx > vw + 40) continue;

        const edgeBias = localX / r.width - 0.5;
        const isCluster = dropH > 1.5;
        shedDrops.push({
          wx: (sx - vw * 0.5) / pxPerUnit,
          wy: (ch * 0.5 - sy) / pxPerUnit,
          z: baseZ + rand(-1.2, 1.2),
          vx: dirX * rand(0.35, 0.95) + edgeBias * rand(0.15, 0.45) + rand(-0.22, 0.22),
          vy: reason === 'tap' ? rand(0.08, 0.42) : rand(-0.18, 0.14),
          vz: rand(-0.15, 0.2),
          gravity: isCluster ? rand(3.1, 4.6) : rand(1.4, 2.5),
          drag: isCluster ? rand(1.0, 1.7) : rand(2.4, 3.6),
          sizePx: clamp(2.1 + dropH * 0.55, 2.0, 6.2),
          alpha: clamp(0.55 + dropH * 0.08, 0.45, 0.92),
          age: 0,
          life: rand(1.1, 2.2),
          canSplit: isCluster && Math.random() < 0.58,
          splitAt: rand(0.12, 0.34),
          seed: Math.random(),
          fromKey: rec.def.key,
        });
        spawned++;
      }
    }
    if (shedDrops.length > 260) shedDrops.splice(0, shedDrops.length - 260);
  }

  // 卡片点击/回弹物理弹雪：围绕击打点与随机谐振节点局部震裂，积雪向上抛射飞散，未击中处保留自然残雪
  function triggerBouncePop(rec, { clientX, strength = 1, quake = false } = {}) {
    const r = rec?.rect;
    if (!r || !rec.bins || !rec.active || rec.occluded || maxSnowHeight(rec) < 0.22) return;
    const bins = rec.bins;
    const n = bins.length;
    const baseZ = 7.4;
    const pxPerUnit = (ch * 0.5) / (baseZ * FOV_TAN);

    const impactLocalX = Number.isFinite(clientX)
      ? clamp(clientX - r.left, 0, r.width)
      : r.width * rand(0.22, 0.78);
    const impactNorm = clamp(impactLocalX / Math.max(1, r.width), 0, 1);
    const ep0Norm = clamp(impactNorm + rand(-0.07, 0.07), 0.06, 0.94);

    const nodes = [{
      pos: ep0Norm,
      spread: rand(0.18, 0.25),
      amp: clamp(0.86 * strength, 0.56, 0.98),
    }];
    if (quake) {
      const extraCount = 3 + ((Math.random() * 2) | 0);
      for (let k = 0; k < extraCount; k++) {
        nodes.push({
          pos: rand(0.10, 0.90),
          spread: rand(0.12, 0.21),
          amp: rand(0.68, 0.96) * clamp(strength * 0.85, 0.85, 1.25),
        });
      }
    } else {
      nodes.push({
        pos: rand(0.10, 0.90),
        spread: rand(0.11, 0.16),
        amp: rand(0.42, 0.68) * strength,
      });
    }

    const phaseA = rand(0, TAU);
    const phaseB = rand(0, TAU);
    const threshold = quake ? 0.10 : 0.16;
    const maxSpawn = quake ? 115 : 64;
    let spawned = 0;

    for (let i = 1; i < n - 1; i++) {
      const h = bins[i];
      if (h < 0.14) continue;
      const normX = i / (n - 1);
      let wave = 0;
      for (let k = 0; k < nodes.length; k++) {
        const d = (normX - nodes[k].pos) / nodes[k].spread;
        const w = nodes[k].amp * Math.exp(-d * d);
        if (w > wave) wave = w;
      }

      const patchNoise = clamp(
        0.72 + 0.26 * Math.sin(i * 0.41 + phaseA) + 0.18 * Math.cos(i * 0.19 + phaseB) + rand(-0.12, 0.12),
        0.18,
        1.15,
      );
      const energy = wave * patchNoise;
      if (energy < threshold) continue;

      const localRatio = clamp(energy * (quake ? 0.94 : 0.84), 0, quake ? 0.96 : 0.90);
      const dropH = h * localRatio;
      bins[i] = Math.max(0, h - dropH);
      if (dropH < 0.12) continue;

      const localX = normX * r.width;
      const sx = r.left + localX;
      const arcY = surfaceTopOffset(localX, r.width, rec.corner);
      const sy = r.top - canvasTop + arcY - h * 0.65;
      if (sy < -40 || sy > ch + 20 || sx < -40 || sx > vw + 40) continue;

      const impulse = clamp(energy * strength, 0.38, 1.45);
      const ep0X = ep0Norm * r.width;
      const outDir = clamp((localX - ep0X) / Math.max(48, r.width * 0.28), -1, 1);

      if (spawned < maxSpawn && (dropH > 0.26 || Math.random() < 0.68)) {
        const isCluster = dropH > 1.15;
        shedDrops.push({
          wx: (sx - vw * 0.5) / pxPerUnit,
          wy: (ch * 0.5 - sy) / pxPerUnit,
          z: baseZ + rand(-1.0, 1.0),
          vx: outDir * rand(0.24, 0.86) * impulse + rand(-0.38, 0.38) + gustX * 0.35,
          vy: rand(1.15, 1.85) * Math.sqrt(impulse),
          vz: rand(-0.55, 0.42),
          gravity: isCluster ? rand(3.3, 4.7) : rand(1.5, 2.5),
          drag: isCluster ? rand(0.95, 1.6) : rand(2.2, 3.4),
          sizePx: clamp(2.6 + dropH * 0.82, 2.5, 6.2),
          alpha: clamp(0.62 + dropH * 0.08, 0.52, 0.95),
          age: 0,
          life: rand(1.15, 2.3),
          canSplit: isCluster && Math.random() < 0.65,
          splitAt: rand(0.10, 0.26),
          seed: Math.random(),
          fromKey: rec.def.key,
        });
        spawned++;

        if (dropH > 0.95 && Math.random() < 0.55 && spawned < maxSpawn) {
          shedDrops.push({
            wx: (sx + rand(-3, 3) - vw * 0.5) / pxPerUnit,
            wy: (ch * 0.5 - sy) / pxPerUnit,
            z: baseZ + rand(-1.2, 1.2),
            vx: outDir * rand(0.18, 0.65) + rand(-0.5, 0.5),
            vy: rand(0.55, 1.35) * impulse,
            vz: rand(-0.35, 0.35),
            gravity: rand(1.1, 2.0),
            drag: rand(2.6, 3.8),
            sizePx: rand(1.5, 2.7),
            alpha: clamp(0.38 + dropH * 0.06, 0.35, 0.72),
            age: 0,
            life: rand(1.0, 1.9),
            canSplit: false,
            splitAt: 99,
            seed: Math.random(),
            fromKey: rec.def.key,
          });
          spawned++;
        }
      }
    }

    relaxBins(bins, 1, n - 2, 0.44, 0.32, 2);
    if (shedDrops.length > 260) shedDrops.splice(0, shedDrops.length - 260);
  }

  function syncSurfaces() {
    const live = new Set();
    const nextList = [];
    for (const def of SURFACE_DEFS) {
      const elements = document.querySelectorAll(def.selector);
      for (const el of elements) {
        if (!elementVisibleCandidate(el)) continue;
        live.add(el);
        let rec = surfaceMap.get(el);
        const cs = getComputedStyle(el);
        const parsedRadius = parseFloat(cs.borderTopLeftRadius);
        const corner = Number.isFinite(parsedRadius) ? parsedRadius : def.corner;
        if (!rec) {
          rec = {
            el,
            def,
            corner: def.corner ? Math.min(corner, 46) : 0,
            bins: null,
            rect: null,
            prevLift: 1,
            prevTiltX: 0,
            prevTiltY: 0,
            active: true,
            occluded: false,
            shedCooldown: 0,
          };
          surfaceMap.set(el, rec);
        } else {
          rec.def = def;
          rec.corner = def.corner ? Math.min(corner, 46) : 0;
        }
        nextList.push(rec);
      }
    }
    for (const el of surfaceMap.keys()) {
      if (!live.has(el)) surfaceMap.delete(el);
    }
    orderedSurfaces = nextList;
  }

  function queueScan() {
    if (scanQueued || disposed) return;
    scanQueued = true;
    requestAnimationFrame(() => {
      scanQueued = false;
      if (!disposed) syncSurfaces();
    });
  }

  function readTilt(el, mode) {
    const cs = getComputedStyle(el);
    if (mode === 'tilt-social') {
      return [
        parseFloat(cs.getPropertyValue('--social-rotate-x')) || 0,
        parseFloat(cs.getPropertyValue('--social-rotate-y')) || 0,
      ];
    }
    return [
      parseFloat(cs.getPropertyValue('--card-rotate-x')) || 0,
      parseFloat(cs.getPropertyValue('--card-rotate-y')) || 0,
    ];
  }

  function measureSurfaces(dt, scrollDelta) {
    const homeDock = document.querySelector('.studio-scroll .project-switch');
    let dockLift = 1;
    if (homeDock) {
      const raw = getComputedStyle(homeDock).getPropertyValue('--dock-lift').trim();
      dockLift = raw === '' ? 1 : clamp(parseFloat(raw) || 0, 0, 1);
    }

    occluderRects = [];
    for (const sel of ['.home-reading .home-part--works', '.home-reading .home-part--notes', '.home-reading .life-desk', '.is-searching #site-search', '#site-search:not([inert])', 'dialog[open]']) {
      const node = document.querySelector(sel);
      if (!node) continue;
      const r = node.getBoundingClientRect();
      if (r.height > 8 && r.bottom > canvasTop && r.top < vh) {
        occluderRects.push({ node, top: r.top, isOverlay: sel.includes('site-search') || sel.startsWith('dialog') });
      }
    }

    for (const rec of orderedSurfaces) {
      const { el, def } = rec;
      if (!el.isConnected || el.hidden || el.closest('[inert]')) {
        rec.active = false;
        clearSurface(rec);
        continue;
      }
      const r = el.getBoundingClientRect();
      rec.rect = r;
      if (r.width < 80 || r.height < 18) {
        rec.active = false;
        clearSurface(rec);
        continue;
      }

      ensureBins(rec, r.width);
      rec.shedCooldown = Math.max(0, rec.shedCooldown - dt);

      let occluded = false;
      for (const occ of occluderRects) {
        if (occ.node === el || occ.node.contains(el)) continue;
        if (occ.isOverlay) { occluded = true; break; }
        if ((def.mode === 'dock' || el.closest('.studio-pin')) && r.top >= occ.top - 4) { occluded = true; break; }
        if (el.closest('.home-part--works') && occ.node.matches('.home-part--notes, .life-desk') && r.top >= occ.top - 4) { occluded = true; break; }
        if (el.closest('.home-part--notes') && occ.node.matches('.life-desk') && r.top >= occ.top - 4) { occluded = true; break; }
      }

      const offscreenTop = r.top < canvasTop + 4;
      const offscreenBottom = r.top > vh - 12;
      rec.occluded = occluded;

      if (def.mode === 'dock') {
        const dLift = dockLift - rec.prevLift;
        const canHold = dockLift >= 0.58 && !occluded && !offscreenTop && !offscreenBottom;
        if (!canHold && rec.active) {
          triggerShed(rec, { ratio: 1, dirX: dLift * -3.5, reason: 'dock-merge' });
        } else if (canHold && dLift < -0.025 && dockLift < 0.88 && rec.shedCooldown <= 0) {
          triggerShed(rec, { ratio: 0.42, dirX: 0.4, reason: 'dock-drop' });
          rec.shedCooldown = 0.20;
        }
        rec.prevLift = dockLift;
        rec.active = canHold;
      } else if (def.mode === 'tilt-social') {
        const [rx, ry] = readTilt(el, def.mode);
        const tiltDelta = Math.abs(rx - rec.prevTiltX) + Math.abs(ry - rec.prevTiltY);
        const tiltMag = Math.abs(rx) + Math.abs(ry);
        if (!occluded && !offscreenTop && !offscreenBottom && rec.shedCooldown <= 0 &&
            ((tiltDelta > 1.75 && maxSnowHeight(rec) > 0.45) || (tiltMag > 6.4 && maxSnowHeight(rec) > 0.7))) {
          const slideDir = Math.sign(ry) || (Math.random() < 0.5 ? -1 : 1);
          triggerShed(rec, { ratio: 0.16, dirX: slideDir * 0.7, reason: 'tilt' });
          rec.shedCooldown = 0.72;
        }
        rec.prevTiltX = rx;
        rec.prevTiltY = ry;
        rec.active = !occluded && !offscreenTop && !offscreenBottom;
      } else if (def.mode === 'tilt-card') {
        const [rx, ry] = readTilt(el, def.mode);
        const tiltDelta = Math.abs(rx - rec.prevTiltX) + Math.abs(ry - rec.prevTiltY);
        const tiltMag = Math.abs(rx) + Math.abs(ry);
        if (!occluded && !offscreenTop && !offscreenBottom && rec.shedCooldown <= 0 &&
            ((tiltDelta > 1.2 && maxSnowHeight(rec) > 0.35) || (tiltMag > 2.6 && maxSnowHeight(rec) > 0.6))) {
          const slideDir = Math.sign(ry) || (Math.random() < 0.5 ? -1 : 1);
          triggerShed(rec, { ratio: 0.68, dirX: slideDir * 1.1, reason: 'tilt' });
          rec.shedCooldown = 0.35;
        }
        rec.prevTiltX = rx;
        rec.prevTiltY = ry;
        rec.active = !occluded && !offscreenTop && !offscreenBottom;
      } else {
        rec.active = !occluded && !offscreenTop && !offscreenBottom;
      }

      if (occluded) clearSurface(rec);

      if (rec.active && Math.abs(scrollDelta) > 34 && rec.shedCooldown <= 0 && maxSnowHeight(rec) > 0.7) {
        triggerShed(rec, { ratio: 0.22, dirX: 0, reason: 'scroll-jolt' });
        rec.shedCooldown = 0.3;
      }
    }
  }

  function updateFlurry(dt) {
    if (routeType === 'home') {
      if (window.scrollY > 120) {
        flurryHold = 0;
        flurryMode = 'fading';
      }
      if (flurryMode === 'opening') {
        flurryHold -= dt;
        if (flurryHold <= 0) flurryMode = 'fading';
      } else if (flurryMode === 'fading') {
        const rate = window.scrollY > 120 ? 1.25 : 0.27;
        flurry = Math.max(0, flurry - dt * rate);
        if (flurry === 0) flurryMode = 'idle';
      }
    } else if (flurry > 0) {
      flurry = Math.max(0, flurry - dt * 1.4);
      if (flurry === 0) flurryMode = 'idle';
    }
  }

  function stepPhysics(dt, allowMeasure = true) {
    simTime += dt;
    const currentScrollY = window.scrollY;
    const scrollDelta = clamp(currentScrollY - lastScrollY, -120, 120);
    lastScrollY = currentScrollY;

    gustTimer -= dt;
    if (gustTimer <= 0) {
      gustTimer = rand(3.5, 8.5);
      gustTargetX = rand(-0.55, 0.65);
    }
    gustX += (gustTargetX - gustX) * Math.min(1, dt * 0.45);
    gustZ = Math.sin(simTime * 0.17) * 0.18;

    updateFlurry(dt);
    if (allowMeasure) measureSurfaces(dt, scrollDelta);

    const desired = targetFlakeCount();
    while (flakes.length < desired && flakes.length < desired + 8) {
      flakes.push(makeFlake(flakes.length >= Math.min(desired, 72)));
    }
    if (flakes.length > desired + 16 && Math.random() < 0.35) {
      flakes.pop();
    }

    const activeSurfaces = orderedSurfaces.filter(s => s.active && s.rect);
    const hasPointerWake = (simTime - pointerSeenAt) < 0.35;
    const aspect = vw / ch;

    for (let i = flakes.length - 1; i >= 0; i--) {
      const f = flakes[i];
      if (f.flurryTag && flurry < 0.04 && f.sy > ch + 20) {
        flakes.splice(i, 1);
        continue;
      }

      const [cx, cy, cz] = curl3D(f.wx, f.wy, f.z, simTime);
      const flutter = Math.sin(f.tilt) * f.lift;
      const airVx = gustX + cx * 0.42 + flutter;
      const airVy = cy * 0.24 - 0.14;
      const airVz = gustZ + cz * 0.28;

      const relVx = f.vx - airVx;
      const relVy = f.vy - airVy;
      const relVz = f.vz - airVz;
      const relSpeed = Math.hypot(relVx, relVy, relVz);
      const quadDrag = f.drag * (0.85 + 0.38 * relSpeed);

      const grav = 0.85 * f.mass;
      f.vx += (-relVx * quadDrag + Math.cos(f.tilt * 2) * f.lift * 0.28) * dt;
      f.vy += (-grav - relVy * quadDrag + Math.abs(Math.cos(f.tilt)) * f.lift * 0.22) * dt;
      f.vz += (-relVz * quadDrag) * dt;

      if (hasPointerWake) {
        const dx = f.sx - pointerX;
        const dy = f.sy - pointerY;
        const dist2 = dx * dx + dy * dy;
        if (dist2 < 8600 && dist2 > 9) {
          const dist = Math.sqrt(dist2);
          const near = 1 - dist / 93;
          f.vx += (pointerVx * 0.0022 + (dx / dist) * 1.1) * near * dt * 4;
          f.vy -= (pointerVy * 0.0018 + (dy / dist) * 0.7) * near * dt * 3;
        }
      }

      const prevSy = f.sy;
      f.wx += f.vx * dt;
      f.wy += f.vy * dt;
      f.z = clamp(f.z + f.vz * dt, Z_MIN, Z_MAX);
      f.tilt += f.vTilt * dt;

      if (scrollDelta !== 0) {
        const pxPerUnit = (ch * 0.5) / (f.z * FOV_TAN);
        f.wy += (scrollDelta * 0.18) / pxPerUnit;
      }

      const halfH = f.z * FOV_TAN;
      const halfW = halfH * aspect;
      if (f.wx < -halfW * 1.24) f.wx = halfW * 1.18;
      else if (f.wx > halfW * 1.24) f.wx = -halfW * 1.18;

      const [sx, sy] = projectToScreen(f.wx, f.wy, f.z);
      f.sx = sx;
      f.sy = sy;

      // 真实碰撞沉积（校准为 3~4 分钟缓慢达到轻薄上限）
      if (f.z >= Z_CARD_MIN && f.z <= Z_CARD_MAX && f.vy < 0 && sy >= prevSy) {
        let landed = false;
        for (let sIdx = 0; sIdx < activeSurfaces.length; sIdx++) {
          const s = activeSurfaces[sIdx];
          const r = s.rect;
          if (sx < r.left + 2 || sx > r.right - 2) continue;
          const localX = sx - r.left;
          const rimLocalY = (r.top - canvasTop) + surfaceTopOffset(localX, r.width, s.corner);
          if (prevSy <= rimLocalY + 5 && sy >= rimLocalY - 2 && sy <= rimLocalY + 14) {
            const deposited = depositImpact(s, localX, (f.worldDiameter * 23.0) + 0.48);
            if (deposited) {
              landed = true;
              break;
            }
          }
        }
        if (landed) {
          flakes.splice(i, 1);
          if (flakes.length < desired) flakes.push(makeFlake(true));
          continue;
        }
      }

      if (f.wy < -halfH - 0.55 || f.wy > halfH + 1.8) {
        if (flakes.length > desired) flakes.splice(i, 1);
        else Object.assign(f, makeFlake(f.wy < -halfH));
      }
    }

    for (let i = shedDrops.length - 1; i >= 0; i--) {
      const p = shedDrops[i];
      p.age += dt;
      const [cx, cy, cz] = curl3D(p.wx, p.wy, p.z, simTime);
      const airVx = gustX + cx * 0.35;
      const airVy = cy * 0.18;
      const rvx = p.vx - airVx;
      const rvy = p.vy - airVy;
      const spd = Math.hypot(rvx, rvy);
      const k = p.drag * (0.7 + 0.4 * spd);

      p.vx -= rvx * k * dt;
      p.vy += (-p.gravity - rvy * k) * dt;
      p.vz += (cz * 0.25 - p.vz * p.drag) * dt;
      p.wx += p.vx * dt;
      p.wy += p.vy * dt;
      p.z = clamp(p.z + p.vz * dt, Z_MIN, Z_MAX);

      if (scrollDelta !== 0) {
        const pxPerUnit = (ch * 0.5) / (p.z * FOV_TAN);
        p.wy += (scrollDelta * 0.25) / pxPerUnit;
      }

      if (p.canSplit && p.age >= p.splitAt) {
        p.canSplit = false;
        p.sizePx *= 0.65;
        p.gravity *= 0.62;
        if (shedDrops.length < 240) {
          for (let k2 = 0; k2 < 2; k2++) {
            shedDrops.push({
              wx: p.wx + rand(-0.04, 0.04),
              wy: p.wy + rand(-0.03, 0.02),
              z: p.z,
              vx: p.vx * 0.72 + rand(-0.28, 0.28),
              vy: p.vy * 0.68 + rand(-0.12, 0.12),
              vz: rand(-0.1, 0.1),
              gravity: rand(1.1, 2.0),
              drag: rand(2.6, 3.9),
              sizePx: rand(1.7, 3.0),
              alpha: p.alpha * 0.8,
              age: 0,
              life: rand(0.9, 1.7),
              canSplit: false,
              splitAt: 99,
              seed: Math.random(),
              fromKey: p.fromKey,
            });
          }
        }
      }

      const [sx, sy] = projectToScreen(p.wx, p.wy, p.z);
      if (p.age > 0.18 && p.vy < -0.2) {
        for (let sIdx = 0; sIdx < activeSurfaces.length; sIdx++) {
          const s = activeSurfaces[sIdx];
          if (s.def.key === p.fromKey) continue;
          const r = s.rect;
          if (sx >= r.left + 2 && sx <= r.right - 2) {
            const localX = sx - r.left;
            const rimY = (r.top - canvasTop) + surfaceTopOffset(localX, r.width, s.corner);
            if (sy >= rimY - 2 && sy <= rimY + 12) {
              depositImpact(s, localX, 0.5);
              p.age = p.life;
              break;
            }
          }
        }
      }

      if (p.age >= p.life || sy > ch + 28) shedDrops.splice(i, 1);
    }
  }

  function readingVeilAlpha() {
    if (['article', 'novel', 'journal', 'guestbook', 'third-party', 'vision', 'idol'].includes(routeType)) {
      return 0.72;
    }
    return 1.0;
  }

  function pushSurfaceVert(vCount, x, y, t, h, slope, wx) {
    if (vCount >= MAX_SURFACE_VERTS) return vCount;
    const base = vCount * 6;
    surfaceData[base] = x;
    surfaceData[base + 1] = y;
    surfaceData[base + 2] = t;
    surfaceData[base + 3] = h;
    surfaceData[base + 4] = slope;
    surfaceData[base + 5] = wx;
    return vCount + 1;
  }

  function pushGpuParticle(count, sx, sy, sizePx, alpha, coc, seed, glint) {
    if (count >= MAX_GPU_PARTICLES) return count;
    const base = count * 7;
    particleData[base] = sx;
    particleData[base + 1] = sy;
    particleData[base + 2] = sizePx;
    particleData[base + 3] = alpha;
    particleData[base + 4] = coc;
    particleData[base + 5] = seed;
    particleData[base + 6] = glint;
    return count + 1;
  }

  function render() {
    if (!gl || !particleProg || !surfaceProg) return;
    gl.clear(gl.COLOR_BUFFER_BIT);

    const veil = readingVeilAlpha();

    // 1. 连续程序化 SSS 雪层网格（只在真实出现积雪的段落生成，平滑顺圆角自然消失）
    let svCount = 0;
    for (let sIdx = 0; sIdx < orderedSurfaces.length; sIdx++) {
      const s = orderedSurfaces[sIdx];
      if (!s.active || s.occluded || !s.rect || !s.bins) continue;
      const r = s.rect;
      const topY = r.top - canvasTop;
      if (topY < -8 || topY > ch + 14) continue;
      const bins = s.bins;
      const n = bins.length;
      if (n < 4) continue;

      let prev = null;
      for (let i = 0; i < n; i++) {
        const h = bins[i];
        const nextH = i + 1 < n ? bins[i + 1] : 0;
        const prevH = i > 0 ? bins[i - 1] : 0;
        const visibleSpan = h > 0.04 || prevH > 0.04 || nextH > 0.04;
        if (!visibleSpan) {
          prev = null;
          continue;
        }
        const localX = (i / (n - 1)) * r.width;
        const sx = r.left + localX;
        const arcY = surfaceTopOffset(localX, r.width, s.corner);
        const slope = surfaceSlopeCos(localX, r.width, s.corner);
        const baseY = topY + arcY + 0.5;
        const topEdge = baseY - (Math.max(h, 0.35) * 1.48 + 1.6);
        const cur = { sx, baseY, topEdge, h, slope, wx: sx };

        if (prev && svCount + 6 <= MAX_SURFACE_VERTS) {
          svCount = pushSurfaceVert(svCount, prev.sx, prev.baseY, -0.18, prev.h, prev.slope, prev.wx);
          svCount = pushSurfaceVert(svCount, prev.sx, prev.topEdge, 1.25, prev.h, prev.slope, prev.wx);
          svCount = pushSurfaceVert(svCount, cur.sx, cur.baseY, -0.18, cur.h, cur.slope, cur.wx);

          svCount = pushSurfaceVert(svCount, prev.sx, prev.topEdge, 1.25, prev.h, prev.slope, prev.wx);
          svCount = pushSurfaceVert(svCount, cur.sx, cur.topEdge, 1.25, cur.h, cur.slope, cur.wx);
          svCount = pushSurfaceVert(svCount, cur.sx, cur.baseY, -0.18, cur.h, cur.slope, cur.wx);
        }
        prev = cur;
      }
    }

    if (svCount > 0) {
      gl.useProgram(surfaceProg);
      gl.bindBuffer(gl.ARRAY_BUFFER, surfaceBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, surfaceData.subarray(0, svCount * 6));
      gl.enableVertexAttribArray(sLocs.aPos);
      gl.vertexAttribPointer(sLocs.aPos, 2, gl.FLOAT, false, 24, 0);
      gl.enableVertexAttribArray(sLocs.aInfo);
      gl.vertexAttribPointer(sLocs.aInfo, 4, gl.FLOAT, false, 24, 8);
      gl.uniform2f(sLocs.uViewport, vw, ch);
      gl.uniform1f(sLocs.uTime, simTime);
      gl.uniform1f(sLocs.uVeil, veil);
      gl.drawArrays(gl.TRIANGLES, 0, svCount);
    }

    // 2. 3D 飘雪与脱落粒子（单次 drawArrays）
    const pVeil = veil * themeDim;
    let pCount = 0;
    for (let i = 0; i < shedDrops.length; i++) {
      const p = shedDrops[i];
      const [sx, sy] = projectToScreen(p.wx, p.wy, p.z);
      if (sy < -24 || sy > ch + 24 || sx < -24 || sx > vw + 24) continue;
      const fade = 1 - smoothstep(p.life * 0.68, p.life, p.age);
      const coc = clamp(Math.abs(p.z - Z_FOCUS) / p.z * 0.35, 0, 0.55);
      pCount = pushGpuParticle(pCount, sx, sy, p.sizePx, p.alpha * fade * pVeil, coc, p.seed, 0.0);
    }

    for (let i = 0; i < flakes.length; i++) {
      const f = flakes[i];
      const [sx, sy, pxPerUnit] = projectToScreen(f.wx, f.wy, f.z);
      f.sx = sx;
      f.sy = sy;
      if (sy < -36 || sy > ch + 36 || sx < -36 || sx > vw + 36) continue;

      const coc = clamp(Math.abs(f.z - Z_FOCUS) / Math.max(1.0, f.z), 0, 1);
      const basePx = f.worldDiameter * pxPerUnit;
      const pointSize = basePx + coc * (f.z < Z_FOCUS ? 13.0 : 2.2);
      const depthFade = smoothstep(Z_MAX, 11.5, f.z) * 0.65 + 0.35;
      const nearDim = 1.0 / (1.0 + coc * (f.z < Z_FOCUS ? 2.1 : 0.45));
      const flurryFade = f.flurryTag ? clamp(0.42 + 0.58 * flurry, 0, 1) : 1.0;
      const alpha = clamp(0.84 * depthFade * nearDim * flurryFade * pVeil, 0.06, 0.90);
      const glint = (1.0 - coc) * Math.max(0, Math.sin(simTime * f.glintFreq + f.glintPhase) - 0.95) * 18.0;

      pCount = pushGpuParticle(pCount, sx, sy, pointSize, alpha, coc, f.seed, glint);
    }

    if (pCount > 0) {
      gl.useProgram(particleProg);
      gl.bindBuffer(gl.ARRAY_BUFFER, particleBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, particleData.subarray(0, pCount * 7));
      gl.enableVertexAttribArray(pLocs.aPos);
      gl.vertexAttribPointer(pLocs.aPos, 2, gl.FLOAT, false, 28, 0);
      gl.enableVertexAttribArray(pLocs.aSize);
      gl.vertexAttribPointer(pLocs.aSize, 1, gl.FLOAT, false, 28, 8);
      gl.enableVertexAttribArray(pLocs.aProps);
      gl.vertexAttribPointer(pLocs.aProps, 4, gl.FLOAT, false, 28, 12);
      gl.uniform2f(pLocs.uViewport, vw, ch);
      gl.uniform1f(pLocs.uDpr, dpr);
      gl.drawArrays(gl.POINTS, 0, pCount);
    }
  }

  function frame(now) {
    rafId = 0;
    if (disposed || !booted || document.hidden || reduced.matches) return;
    const dt = lastTime ? Math.min((now - lastTime) / 1000, 0.05) : 0.016;
    lastTime = now;
    stepPhysics(dt, true);
    render();
    rafId = requestAnimationFrame(frame);
  }

  function startLoop() {
    if (disposed || !booted || reduced.matches || document.hidden || rafId) return;
    lastTime = 0;
    rafId = requestAnimationFrame(frame);
  }

  function stopLoop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    lastTime = 0;
  }

  function boot() {
    if (disposed || booted) return;
    booted = true;
    measureCanvasBox();
    if (!initWebGL()) return;
    syncSurfaces();
    if (!flakes.length) seedInitialFlakes();
    if (!reduced.matches) {
      canvas.classList.add('is-live');
      startLoop();
    }
  }

  function onPointerMove(e) {
    if (e.pointerType !== 'mouse') return;
    const dt = Math.max(0.016, simTime - pointerSeenAt);
    const localY = e.clientY - canvasTop;
    pointerVx = clamp((e.clientX - pointerX) / dt, -280, 280);
    pointerVy = clamp((localY - pointerY) / dt, -280, 280);
    pointerX = e.clientX;
    pointerY = localY;
    pointerSeenAt = simTime;
  }

  function onPointerDown(e) {
    const target = e.target instanceof Element ? e.target : null;
    if (!target) return;
    for (const rec of orderedSurfaces) {
      if (!rec.active) continue;
      if (rec.el === target || rec.el.contains(target)) {
        if (rec.def.key === 'about-social') break;
        if (maxSnowHeight(rec) > 0.35 && rec.shedCooldown <= 0) {
          triggerBouncePop(rec, { clientX: e.clientX, strength: 0.62, quake: false });
          rec.shedCooldown = 0.22;
        }
        break;
      }
    }
  }

  function onCardBounce(e) {
    const el = e.detail?.element;
    if (!el) return;
    let rec = surfaceMap.get(el);
    if (!rec && el.isConnected) {
      syncSurfaces();
      rec = surfaceMap.get(el);
    }
    if (rec && rec.active && !rec.occluded && maxSnowHeight(rec) > 0.22) {
      const isQuake = Boolean(e.detail?.quake);
      triggerBouncePop(rec, {
        clientX: e.detail?.clientX,
        strength: e.detail?.strength ?? 1,
        quake: isQuake,
      });
      rec.shedCooldown = isQuake ? 0.35 : 0.10;
    }
  }

  const onVisibility = () => {
    if (document.hidden) stopLoop();
    else startLoop();
  };

  const onReduceChange = () => {
    if (reduced.matches) {
      stopLoop();
      canvas.classList.remove('is-live');
      if (gl) gl.clear(gl.COLOR_BUFFER_BIT);
    } else if (booted) {
      canvas.classList.add('is-live');
      syncSurfaces();
      if (!flakes.length) seedInitialFlakes();
      startLoop();
    }
  };

  const domObserver = new MutationObserver(records => {
    if (records.some(r => [...r.addedNodes, ...r.removedNodes].some(n => n.nodeType === 1 && !n.matches('.site-snow,.system-ink,.uiv-glider,.system-toast')))) {
      queueScan();
    }
  });
  const mainEl = document.getElementById('main') || document.body;
  domObserver.observe(mainEl, { childList: true, subtree: true });

  const onThemeChange = e => {
    themeDim = e.detail?.theme === 'dark' ? 0.8 : 1;
  };

  const onXmasBurst = e => {
    if (!booted || reduced.matches) return;
    const sx = Number(e.detail?.x);
    const sy = Number(e.detail?.y);
    if (!Number.isFinite(sx) || !Number.isFinite(sy)) return;
    const strength = clamp(Number(e.detail?.strength) || 1, 0.5, 2.0);
    const localY = sy - canvasTop;
    const baseZ = 5.4;
    const pxPerUnit = (ch * 0.5) / (baseZ * FOV_TAN);
    const count = Math.round(22 * strength);
    for (let i = 0; i < count && shedDrops.length < 360; i++) {
      const a = rand(0, TAU);
      const spd = rand(0.25, 1.35) * strength;
      shedDrops.push({
        wx: (sx + rand(-18, 18) - vw * 0.5) / pxPerUnit,
        wy: (ch * 0.5 - (localY + rand(-14, 14))) / pxPerUnit,
        z: baseZ + rand(-1.5, 1.8),
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd * 0.75 + rand(0.35, 1.05),
        vz: rand(-0.4, 0.4),
        gravity: rand(1.1, 2.2),
        drag: rand(2.2, 3.6),
        sizePx: rand(2.2, 5.2),
        alpha: rand(0.55, 0.92),
        age: 0,
        life: rand(1.1, 2.1),
      });
    }
    startLoop();
  };

  window.addEventListener('resize', resize, { passive: true });
  document.addEventListener('belate:layout', queueScan);
  document.addEventListener('belate:card-bounce', onCardBounce);
  document.addEventListener('belate:theme', onThemeChange);
  document.addEventListener('belate:xmas-burst', onXmasBurst);
  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  document.addEventListener('pointerdown', onPointerDown, { passive: true });
  reduced.addEventListener('change', onReduceChange);

  bootTimer = setTimeout(boot, 180);

  function onRouteChange(route, { initial = false } = {}) {
    routeType = route?.type || 'home';
    lastScrollY = window.scrollY;
    shedDrops.length = 0;

    if (routeType === 'home' && (initial || window.scrollY < 160)) {
      flurry = 1.0;
      flurryHold = 2.1;
      flurryMode = 'opening';
    } else if (routeType !== 'home' && flurryMode === 'opening') {
      flurryMode = 'fading';
      flurryHold = 0;
    }

    for (const rec of orderedSurfaces) clearSurface(rec);
    if (booted) {
      measureCanvasBox();
      syncSurfaces();
      if (!flakes.length || initial) seedInitialFlakes();
      startLoop();
    }
  }

  globalThis.__belateSnow = {
    getState() {
      const settledGrains = orderedSurfaces.reduce((acc, s) => acc + nonZeroBinsCount(s), 0);
      return {
        backend,
        running: booted && Boolean(rafId) && !reduced.matches,
        reduced: reduced.matches,
        routeType,
        flurry: Number(flurry.toFixed(3)),
        flurryMode,
        activeFlakes: flakes.length,
        settledGrains,
        shedParticles: shedDrops.length,
        upwardShedCount: shedDrops.filter(p => p.vy > 0.15).length,
        surfaceCount: orderedSurfaces.length,
        surfaces: orderedSurfaces.map(s => ({
          key: s.def.key,
          active: s.active,
          occluded: s.occluded,
          maxHeight: Number(maxSnowHeight(s).toFixed(2)),
          totalSnow: Number(sumSnowVolume(s).toFixed(2)),
          cap: s.def.cap,
          grainCount: nonZeroBinsCount(s),
        })),
      };
    },
    fastForward(seconds) {
      if (!booted) boot();
      const steps = Math.max(0, Math.round(seconds * 30));
      measureSurfaces(0.033, 0);
      for (let i = 0; i < steps; i++) stepPhysics(1 / 30, i % 10 === 0);
      render();
      return this.getState();
    },
  };

  return {
    onRouteChange,
    scan: queueScan,
    destroy() {
      disposed = true;
      clearTimeout(bootTimer);
      stopLoop();
      domObserver.disconnect();
      window.removeEventListener('resize', resize);
      document.removeEventListener('belate:layout', queueScan);
      document.removeEventListener('belate:card-bounce', onCardBounce);
      document.removeEventListener('belate:theme', onThemeChange);
      document.removeEventListener('belate:xmas-burst', onXmasBurst);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerdown', onPointerDown);
      reduced.removeEventListener('change', onReduceChange);
      canvas.remove();
      delete globalThis.__belateSnow;
    },
  };
}
