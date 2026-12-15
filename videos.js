// VLOG 视频数据：本地优先直连 ./Videos/，公网（HTTPS 非本地）支持经由 GitHub Releases 或 <meta name="belate-video-base"> 访问未压缩原片。
export const VIDEO_RELEASE_BASE = 'https://github.com/Belate-stay/PersonalWeb/releases/download/vlog-media';

export const videos = [
  {
    id: 'gao-zhong-hui-yi-lu',
    title: '高中回忆录',
    poster: './PhotoPreviews/vlog-gao-zhong-hui-yi-lu.webp',
    duration: 257.84,
    durationLabel: '04:18',
    master: {
      file: '高中回忆录.mp4',
      bytes: 60557439,
      width: 1280,
      height: 720,
      fps: 30,
    },
    sources: [
      {
        id: '720p',
        label: '720P',
        badge: '720P',
        note: '原片直出 · 30fps',
        file: '高中回忆录.mp4',
        remoteFile: 'gao-zhong-hui-yi-lu.mp4',
        bytes: 60557439,
        width: 1280,
        height: 720,
        fps: 30,
        locked: true,
        isDefault: true,
      },
    ],
    story: `后知后觉，想起高中的晚自习，那时我笔写风骚，是文学、艺术、知识和思想的巅峰。\n后来...`,
  },
  {
    id: 'mei-tuan-zhong-bao',
    title: '美团众包',
    poster: './PhotoPreviews/vlog-mei-tuan-zhong-bao.webp',
    duration: 220.01,
    durationLabel: '03:40',
    master: {
      file: '美团众包.mp4',
      bytes: 1194559416,
      width: 3840,
      height: 2160,
      fps: 60,
    },
    sources: [
      {
        id: '720p',
        label: '720P',
        badge: '720P',
        note: '默认流畅 · 60fps',
        file: '美团众包_720P.mp4',
        remoteFile: 'mei-tuan-zhong-bao_720p.mp4',
        bytes: 137807678,
        width: 1280,
        height: 720,
        fps: 60,
        isDefault: true,
      },
      {
        id: '4k',
        label: '4K',
        badge: '4K',
        note: '原画未压缩 · 60fps',
        file: '美团众包.mp4',
        remoteFile: 'mei-tuan-zhong-bao_4k.mp4',
        bytes: 1194559416,
        width: 3840,
        height: 2160,
        fps: 60,
        original: true,
      },
    ],
    story: `跑外卖，我有三不跑。\n太热不跑\n钱少不跑\n心情不好也不跑\n可是...`,
  },
  {
    id: 'zhi-1208',
    title: '致 1208',
    poster: './PhotoPreviews/vlog-zhi-1208.webp',
    duration: 332.27,
    durationLabel: '05:32',
    master: {
      file: '致 1208_4K.mp4',
      bytes: 1717607237,
      width: 3840,
      height: 2160,
      fps: 60,
    },
    sources: [
      {
        id: '720p',
        label: '720P',
        badge: '720P',
        note: '默认流畅 · 60fps',
        file: '致 1208_720P.mp4',
        remoteFile: 'zhi-1208_720p.mp4',
        bytes: 78876344,
        width: 1280,
        height: 720,
        fps: 60,
        isDefault: true,
      },
      {
        id: '1080p',
        label: '1080P',
        badge: '1080P',
        note: '高清原片 · 60fps',
        file: '致 1208_1080P.mp4',
        remoteFile: 'zhi-1208_1080p.mp4',
        bytes: 1090486485,
        width: 1920,
        height: 1080,
        fps: 60,
      },
      {
        id: '4k',
        label: '4K',
        badge: '4K',
        note: '4K 原画未压缩 · 60fps',
        file: '致 1208_4K.mp4',
        remoteFile: 'zhi-1208_4k.mp4',
        bytes: 1717607237,
        width: 3840,
        height: 2160,
        fps: 60,
        original: true,
      },
    ],
    story: `我们之间的回忆，全部都小心的收集。\n2026，把握当下。`,
  },
];

export const vlogDetailHref = vlog => `#/vlog/${encodeURIComponent(vlog.id)}`;

export function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '—';
  if (bytes >= 1e9) return `${(bytes / 1e9).toFixed(2)} GB`;
  return `${(bytes / 1e6).toFixed(2)} MB`;
}

function isLocalEnvironment() {
  const loc = globalThis.location;
  if (!loc) return true;
  if (loc.protocol === 'file:') return true;
  const host = loc.hostname;
  return host === 'localhost' || host === '127.0.0.1' || host === '::1' ||
    /^10\./.test(host) || /^192\.168\./.test(host) || /^172\.(1[6-9]|2\d|3[01])\./.test(host);
}

function configuredRemoteBase() {
  const globalBase = typeof globalThis.BELATE_VIDEO_BASE === 'string' ? globalThis.BELATE_VIDEO_BASE.trim() : '';
  const metaBase = globalThis.document?.querySelector?.('meta[name="belate-video-base"]')?.content?.trim() || '';
  return (globalBase || metaBase || VIDEO_RELEASE_BASE).replace(/\/+$/, '');
}

export function videoUrl(source, { download = false } = {}) {
  if (!source) return '';
  const encoded = encodeURIComponent(source.file);
  const localHref = `./Videos/${encoded}`;
  if (globalThis.location?.protocol === 'file:') {
    return download ? `http://127.0.0.1:4173/Videos/${encoded}?download` : localHref;
  }
  if (isLocalEnvironment()) {
    return download ? `${localHref}?download` : localHref;
  }
  if (source.remoteUrl) return source.remoteUrl;
  const base = configuredRemoteBase();
  if (!base) return download ? `${localHref}?download` : localHref;
  const remoteFile = source.remoteFile ?? source.file;
  return `${base}/${encodeURIComponent(remoteFile)}`;
}

export function localVideoCandidates(source) {
  return `./Videos/${encodeURIComponent(source.file)}`;
}
