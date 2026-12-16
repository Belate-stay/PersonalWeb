// 轻量站内访问埋点：仅在公网 HTTPS 页面生效（本地预览与离线单文件不发请求），
// 记录路由 PV/UV、外部来源、深浅色偏好与前台停留时长（切标签自动停表）。
const VISITOR_KEY = 'belate-feedback-visitor';

function beaconOrigin() {
  if (location.protocol !== 'https:') return null;
  const host = location.hostname;
  if (host === 'localhost' || host === '127.0.0.1' || host === '::1') return null;
  const val = document.querySelector('meta[name="belate-feedback"]')?.content?.trim();
  if (!val) return null;
  try {
    const u = new URL(val);
    return u.protocol === 'https:' ? u.origin : null;
  } catch {
    return null;
  }
}

function getVisitor() {
  let id = '';
  try { id = localStorage.getItem(VISITOR_KEY) || ''; } catch {}
  if (!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(id)) {
    id = crypto.randomUUID();
    try { localStorage.setItem(VISITOR_KEY, id); } catch {}
  }
  return id;
}

function routePath(route) {
  if (!route || route.type === 'home') return '/';
  if (route.id && route.chapter) return `/${route.type}/${route.id}/${route.chapter}`;
  if (route.id) return `/${route.type}/${route.id}`;
  return `/${route.type}`;
}

let activeKey = null;
let activeRoute = '/';
let lastTick = 0;
let timer = 0;
let sentInitialRef = false;
let boundLifecycle = false;

function sendBeaconPayload(origin, payload) {
  try {
    fetch(origin + '/belate-beacon', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      keepalive: true,
    }).catch(() => {});
  } catch {}
}

function flushDwell(origin) {
  if (!activeKey || !lastTick) return;
  const now = Date.now();
  const delta = Math.min(60000, Math.max(0, now - lastTick));
  lastTick = document.visibilityState === 'visible' ? now : 0;
  if (delta < 1000) return;
  sendBeaconPayload(origin, {
    kind: 'ping',
    visitor: getVisitor(),
    visitKey: activeKey,
    route: activeRoute,
    deltaMs: delta,
  });
}

export function trackRoute(route, title) {
  const origin = beaconOrigin();
  if (!origin) return;

  flushDwell(origin);
  clearInterval(timer);

  const path = routePath(route);
  const visitKey = crypto.randomUUID().replace(/-/g, '');
  activeKey = visitKey;
  activeRoute = path;
  lastTick = document.visibilityState === 'visible' ? Date.now() : 0;

  const referrer = sentInitialRef ? '' : (document.referrer || '');
  sentInitialRef = true;

  sendBeaconPayload(origin, {
    kind: 'view',
    visitor: getVisitor(),
    visitKey,
    route: path,
    title: String(title || '').slice(0, 100),
    referrer: referrer.slice(0, 300),
    device: matchMedia('(max-width: 760px)').matches ? 'mobile' : 'desktop',
    theme: document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light',
  });

  timer = setInterval(() => {
    if (document.visibilityState === 'visible') flushDwell(origin);
  }, 15000);

  if (!boundLifecycle) {
    boundLifecycle = true;
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') flushDwell(origin);
      else lastTick = Date.now();
    });
    window.addEventListener('pagehide', () => flushDwell(origin));
  }
}
