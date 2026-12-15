// 深色/浅色主题状态与 Telegram 式锐利圆弧 + 贴边液态毛细吸附转场：未显式选择时跟随系统 prefers-color-scheme。
const root = document.documentElement;
const KEY = 'belate-theme';
const media = matchMedia('(prefers-color-scheme: dark)');
const reducedMq = matchMedia('(prefers-reduced-motion: reduce)');
const DURATION = 660;

let activeTheme = null;
let rafId = 0;

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a || 1), 0, 1);
  return t * t * (3 - 2 * t);
};

function sdRoundedBox(x, y, cx, cy, hx, hy, cr) {
  const qx = Math.abs(x - cx) - (hx - cr);
  const qy = Math.abs(y - cy) - (hy - cr);
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - cr;
}

function smax(a, b, k) {
  if (k <= 0.001) return Math.max(a, b);
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.max(a, b) + h * h * k * 0.25;
}

// 预计算 360 个极坐标方向（1° 步进）：彻底摆脱 Marching Squares 网格拼接与浮点键断裂问题
const RAYS = 360;
const RAY_COS = new Float64Array(RAYS);
const RAY_SIN = new Float64Array(RAYS);
for (let i = 0; i < RAYS; i++) {
  const a = (i * Math.PI * 2) / RAYS;
  RAY_COS[i] = Math.cos(a);
  RAY_SIN[i] = Math.sin(a);
}

// p ∈ [0, 1] 表示深色层从按钮中心(0)到全屏覆盖(1)的半径进度：
// 严格星形极坐标单闭合曲线（wCorner >= 0.265*k > 0.25*k 保证沿任意射线严格单调递减，
// 绝无断环、斜切穿孔、回卷钩爪或角落孤岛）；屏幕中段为纯净圆弧，仅在贴近直边时微微贴合，四角柔和吸附。
function buildMeniscusClip(p, W, H, x0, y0, Rmax) {
  if (p <= 0.002) return `circle(0px at ${x0.toFixed(1)}px ${y0.toFixed(1)}px)`;
  if (p >= 0.992) return 'none';

  const M = Math.min(W, H);
  const kMax = Math.min(132, M * 0.16);
  const wCornerMax = Math.max(14, kMax * 0.265);
  const reachCornerMax = Math.pow(Math.sqrt(kMax) - Math.sqrt(wCornerMax), 2);
  const targetR = Rmax - reachCornerMax + 22;
  const R = 10 + p * (targetR - 10);

  if (p <= 0.15) {
    return `circle(${R.toFixed(1)}px at ${x0.toFixed(1)}px ${y0.toFixed(1)}px)`;
  }

  const k = lerp(0, kMax, smoothstep(0.15, 0.88, p));
  const wCorner = Math.max(14, k * 0.265);
  const wEdge = Math.max(wCorner + 4, k * 0.44);
  const cr = (Math.SQRT2 * wEdge - wCorner) / (Math.SQRT2 - 1);
  const cx = W * 0.5;
  const cy = H * 0.5;
  const hx = cx + wEdge;
  const hy = cy + wEdge;
  const reachMax = Math.pow(Math.sqrt(k) - Math.sqrt(wCorner), 2) + 2;

  const pts = [];
  const margin = 120;
  for (let i = 0; i < RAYS; i++) {
    const ca = RAY_COS[i];
    const sa = RAY_SIN[i];
    const bx = x0 + R * ca;
    const by = y0 + R * sa;
    let r = R;
    // 快速路径：远离四边时 sWall <= -k，直接为精确圆弧半径 R
    const sw0 = sdRoundedBox(clamp(bx, 0, W), clamp(by, 0, H), cx, cy, hx, hy, cr);
    if (sw0 > -k) {
      let lo = R;
      let hi = R + reachMax;
      for (let iter = 0; iter < 8; iter++) {
        const mid = (lo + hi) * 0.5;
        const mx = x0 + mid * ca;
        const my = y0 + mid * sa;
        const sw = sdRoundedBox(clamp(mx, 0, W), clamp(my, 0, H), cx, cy, hx, hy, cr);
        if (smax(R - mid, sw, k) >= 0) lo = mid;
        else hi = mid;
      }
      r = (lo + hi) * 0.5;
    }
    const px = x0 + r * ca;
    const py = y0 + r * sa;
    const farOff = px < -margin || px > W + margin || py < -margin || py > H + margin;
    if (!farOff || i % 6 === 0) {
      pts.push(px, py);
    }
  }

  const count = pts.length >> 1;
  if (count < 4) return `circle(${R.toFixed(1)}px at ${x0.toFixed(1)}px ${y0.toFixed(1)}px)`;
  const lx = (pts[(count - 1) * 2] + pts[0]) * 0.5;
  const ly = (pts[(count - 1) * 2 + 1] + pts[1]) * 0.5;
  let d = `M${lx.toFixed(1)} ${ly.toFixed(1)}`;
  for (let i = 0; i < count; i++) {
    const j = (i + 1) % count;
    const x1 = pts[i * 2];
    const y1 = pts[i * 2 + 1];
    const mx = (x1 + pts[j * 2]) * 0.5;
    const my = (y1 + pts[j * 2 + 1]) * 0.5;
    d += `Q${x1.toFixed(1)} ${y1.toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`;
  }
  return `path("${d}Z")`;
}

function stored() {
  try {
    const value = localStorage.getItem(KEY);
    return value === 'dark' || value === 'light' ? value : null;
  } catch {
    return null;
  }
}

function save(theme) {
  try {
    localStorage.setItem(KEY, theme);
  } catch {}
}

function apply(theme) {
  root.dataset.theme = theme;
  root.style.colorScheme = theme;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = theme === 'dark' ? '#0f1513' : '#f6f7f4';
  const button = document.querySelector('.site-header .theme-toggle');
  if (button) {
    const dark = theme === 'dark';
    button.setAttribute('aria-pressed', String(dark));
    const label = dark ? '切换到浅色模式' : '切换到深色模式';
    button.setAttribute('aria-label', label);
    button.setAttribute('title', label);
  }
  document.dispatchEvent(new CustomEvent('belate:theme', { detail: { theme } }));
}

function applyWithoutTransitions(theme) {
  root.classList.add('theme-instant');
  apply(theme);
  getComputedStyle(root).color;
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('theme-instant')));
}

export function settleThemeTransition() {
  if (rafId) {
    cancelAnimationFrame(rafId);
    rafId = 0;
  }
  activeTheme?.skipTransition();
  activeTheme = null;
  root.classList.remove('theme-shift');
  delete root.dataset.themeDir;
  root.style.removeProperty('--theme-clip');
}

function switchTo(next, button) {
  save(next);
  if (
    reducedMq.matches ||
    !document.startViewTransition ||
    root.dataset.navigation ||
    document.querySelector('dialog[open]')
  ) {
    settleThemeTransition();
    applyWithoutTransitions(next);
    return;
  }

  settleThemeTransition();
  const box = button.getBoundingClientRect();
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;
  const W = innerWidth;
  const H = innerHeight;
  const Rmax = Math.hypot(Math.max(x, W - x), Math.max(y, H - y));
  // 复刻 Telegram 双向质感：切深色时深色从按钮由内向外一体扩张；切浅色时深色顺边缘脱离并收回按钮
  const expanding = next === 'dark';

  root.style.setProperty('--theme-x', `${x}px`);
  root.style.setProperty('--theme-y', `${y}px`);
  root.style.setProperty('--theme-clip', expanding ? `circle(10px at ${x.toFixed(1)}px ${y.toFixed(1)}px)` : 'none');
  root.dataset.themeDir = expanding ? 'expand' : 'shrink';
  root.classList.add('theme-shift');

  const vt = document.startViewTransition(() => {
    applyWithoutTransitions(next);
  });

  activeTheme = vt;

  vt.ready.then(() => {
    if (activeTheme !== vt) return;
    const start = performance.now();
    const tick = now => {
      if (activeTheme !== vt) return;
      const t = clamp((now - start) / DURATION, 0, 1);
      // 先快后慢非线性曲线：起步果断，末段柔顺贴合/收拢
      const p = expanding
        ? 1 - Math.pow(1 - t, 2.25)
        : Math.pow(1 - t, 2.25);
      root.style.setProperty('--theme-clip', buildMeniscusClip(p, W, H, x, y, Rmax));
      if (t < 1) rafId = requestAnimationFrame(tick);
      else rafId = 0;
    };
    rafId = requestAnimationFrame(tick);
  }).catch(() => {});

  vt.finished.finally(() => {
    if (activeTheme !== vt) return;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    root.classList.remove('theme-shift');
    delete root.dataset.themeDir;
    root.style.removeProperty('--theme-clip');
    activeTheme = null;
  });
}

export function initTheme() {
  const button = document.querySelector('.site-header .theme-toggle');
  const current = root.dataset.theme === 'dark' ? 'dark' : 'light';
  apply(current);
  button?.addEventListener('click', () => {
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    switchTo(next, button);
  });
  const onMediaChange = () => {
    if (!stored()) applyWithoutTransitions(media.matches ? 'dark' : 'light');
  };
  if (media.addEventListener) media.addEventListener('change', onMediaChange);
  else media.addListener?.(onMediaChange);
}
