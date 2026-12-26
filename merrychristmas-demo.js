import { asset, projects } from './content.js';
import { VIDEO_RELEASE_BASE } from './videos.js';

export const MC_VIDEO_FILE = 'merrychristmas-promo.mp4';
export const MC_REMOTE_URL = `${VIDEO_RELEASE_BASE.replace(/\/+$/, '')}/${MC_VIDEO_FILE}`;
export const MC_LOCAL_URL = `./Videos/${MC_VIDEO_FILE}`;

export const MC_CHAPTERS = [
  { id: 'candle', time: 0, label: '00:00', title: '孤烛寻光', sub: '冬夜深沉 · 唯有一盏孤烛' },
  { id: 'voyage', time: 14, label: '00:14', title: '驾舟渡星海', sub: '掘开冻雪 · 点亮四座浮空群屿' },
  { id: 'climax', time: 34, label: '00:34', title: '命运齿轮·礼花', sub: '圣夜群岛齐明 · 五彩礼花绽放' },
  { id: 'cabin', time: 45, label: '00:45', title: '暴雪归屋', sub: '推开温暖家门 · 炉火与晚安结局' },
];

export function resolveMerryChristmasVideoUrl() {
  const loc = globalThis.location;
  if (!loc || loc.protocol === 'file:') return MC_LOCAL_URL;
  const host = loc.hostname;
  const isLocal = host === 'localhost' || host === '127.0.0.1' || host === '::1' ||
    /^10\./.test(host) || /^192\.168\./.test(host) || /^172\.(1[6-9]|2\d|3[01])\./.test(host);
  return isLocal ? MC_LOCAL_URL : MC_REMOTE_URL;
}

function fmt(sec) {
  if (!Number.isFinite(sec) || sec < 0) return '00:00';
  const t = Math.floor(sec);
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
}

export function merryChristmasMarkup({ compact = false } = {}) {
  const p = projects.merrychristmas;
  const poster = asset(p.cover);
  const src = resolveMerryChristmasVideoUrl();
  const chapters = MC_CHAPTERS.map((c, i) => `
    <button type="button" class="mc-chapter-btn" data-mc-chapter="${i}" data-mc-time="${c.time}" aria-pressed="${i === 0}">
      <span class="mc-chapter-time">${c.label}</span>
      <strong>${c.title}</strong>
    </button>
  `).join('');

  return `<div class="mc-stage-layout${compact ? ' is-detail' : ''}" data-mc-root data-mc-interactive>
    <div class="mc-cinema-card" data-mc-cinema>
      <div class="mc-video-shell">
        <video class="mc-video" data-mc-video data-src="${src}" poster="${poster}" muted loop playsinline preload="none" aria-label="MerryChristmas 3D 圣诞浮空岛实机宣传片"></video>
        <div class="mc-video-vignette" aria-hidden="true"></div>
        <div class="mc-video-top">
          <span class="mc-live-tag"><i aria-hidden="true"></i>1080P · 60fps 实机录屏</span>
          <span class="mc-caption-pill" data-mc-caption>${MC_CHAPTERS[0].sub}</span>
        </div>
        <button type="button" class="mc-center-btn" data-mc-play-center aria-label="播放宣传片">
          <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true"><path d="M8 5.6c0-.8.88-1.3 1.58-.88l9.8 6.4a1.02 1.02 0 0 1 0 1.76l-9.8 6.4C8.88 19.7 8 19.2 8 18.4V5.6Z"/></svg>
        </button>
        <div class="mc-video-controls" data-mc-controls>
          <button type="button" class="mc-ctrl-btn" data-mc-toggle aria-label="播放或暂停">
            <span data-mc-play-icon>❚❚</span>
          </button>
          <button type="button" class="mc-ctrl-btn" data-mc-mute aria-label="开启或关闭声音" aria-pressed="true">
            <span data-mc-mute-label>静音</span>
          </button>
          <div class="mc-progress" data-mc-progress role="slider" tabindex="0" aria-label="视频进度" aria-valuemin="0" aria-valuemax="59" aria-valuenow="0">
            <div class="mc-progress-fill" data-mc-fill></div>
          </div>
          <span class="mc-time-readout" data-mc-time-text>00:00 / 00:59</span>
          <button type="button" class="mc-ctrl-btn" data-mc-full aria-label="全屏观看">⛶</button>
        </div>
      </div>
      <div class="mc-chapters" role="group" aria-label="影片章节跳转">${chapters}</div>
    </div>

    <aside class="mc-info-rail" aria-label="作品亮点与在线入口">
      <div class="mc-rail-badge">NOCTIS NOEL · 命运圣夜浮屿</div>
      <h3 class="mc-rail-title">从一盏孤烛开始，点亮整座浮空圣诞岛</h3>
      <p class="mc-rail-desc">纯 Three.js 单文件离线 3D 交互世界。无需下载，打开网页即可操控小人寻光、驾虚空船渡星海，触发命运齿轮与专属星空礼花。</p>
      <ul class="mc-rail-list">
        <li><span>✦</span><div><strong>零 HUD 电影视角</strong><small>360° 自由环绕 · 可互动物体泛起微光提示</small></div></li>
        <li><span>⚙</span><div><strong>命运齿轮与礼花</strong><small>四岛符石齐明 · 唤醒圣夜法阵与星空刻字</small></div></li>
        <li><span>🎁</span><div><strong>一人一岛专属礼赠</strong><small>支持自定义收礼人名字、帆印与双密码宝箱</small></div></li>
      </ul>
      <div class="mc-rail-cta">
        <a class="mc-play-link" href="${p.url}" target="_blank" rel="noopener noreferrer">
          <span>进入在线 3D 圣诞岛</span>
          <span class="mc-link-arrow" aria-hidden="true">↗</span>
        </a>
        <a class="mc-repo-link" href="${p.repo}" target="_blank" rel="noopener noreferrer">GitHub 开源模板 ↗</a>
      </div>
    </aside>
  </div>`;
}

export function mountMerryChristmas(root, { signal, enabled = () => true, autoplay = true } = {}) {
  const host = root.querySelector('[data-mc-root]');
  if (!host) return { setActive() {}, pause() {} };
  const video = host.querySelector('[data-mc-video]');
  const cinema = host.querySelector('[data-mc-cinema]');
  const playCenter = host.querySelector('[data-mc-play-center]');
  const toggleBtn = host.querySelector('[data-mc-toggle]');
  const playIcon = host.querySelector('[data-mc-play-icon]');
  const muteBtn = host.querySelector('[data-mc-mute]');
  const muteLabel = host.querySelector('[data-mc-mute-label]');
  const progress = host.querySelector('[data-mc-progress]');
  const fill = host.querySelector('[data-mc-fill]');
  const timeText = host.querySelector('[data-mc-time-text]');
  const caption = host.querySelector('[data-mc-caption]');
  const fullBtn = host.querySelector('[data-mc-full]');
  const chapterBtns = [...host.querySelectorAll('[data-mc-chapter]')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  let isVisible = true;
  let userPaused = false;
  let triedRemoteFallback = false;
  let sourceAttached = false;

  function ensureSource() {
    if (sourceAttached) return;
    sourceAttached = true;
    const targetSrc = video.dataset.src || resolveMerryChristmasVideoUrl();
    video.preload = 'metadata';
    video.src = targetSrc;
    video.load();
  }

  video.addEventListener('error', () => {
    if (!sourceAttached) return;
    if (!triedRemoteFallback && video.currentSrc !== MC_REMOTE_URL && !video.src.endsWith(MC_REMOTE_URL)) {
      triedRemoteFallback = true;
      video.src = MC_REMOTE_URL;
      video.load();
    }
  }, { signal });

  function syncUi() {
    const playing = !video.paused && !video.ended;
    cinema.classList.toggle('is-playing', playing);
    playIcon.textContent = playing ? '❚❚' : '▶';
    toggleBtn.setAttribute('aria-label', playing ? '暂停' : '播放');
    playCenter.hidden = playing;
    muteBtn.setAttribute('aria-pressed', String(video.muted));
    muteLabel.textContent = video.muted ? '静音' : '有声';
    const dur = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 59;
    const cur = video.currentTime || 0;
    const pct = Math.max(0, Math.min(100, (cur / dur) * 100));
    fill.style.width = `${pct.toFixed(2)}%`;
    progress.setAttribute('aria-valuemax', String(Math.round(dur)));
    progress.setAttribute('aria-valuenow', String(Math.round(cur)));
    timeText.textContent = `${fmt(cur)} / ${fmt(dur)}`;

    let activeIdx = 0;
    for (let i = MC_CHAPTERS.length - 1; i >= 0; i--) {
      if (cur >= MC_CHAPTERS[i].time - 0.3) {
        activeIdx = i;
        break;
      }
    }
    chapterBtns.forEach((btn, i) => btn.setAttribute('aria-pressed', String(i === activeIdx)));
    if (caption) caption.textContent = MC_CHAPTERS[activeIdx].sub;
  }

  function tryPlay() {
    if (!enabled() || !isVisible || document.hidden || userPaused || reduced.matches) return;
    ensureSource();
    video.play().then(syncUi).catch(syncUi);
  }

  function pause() {
    if (!video.paused) video.pause();
    syncUi();
  }

  function togglePlay() {
    if (video.paused || video.ended) {
      userPaused = false;
      ensureSource();
      video.play().then(syncUi).catch(syncUi);
    } else {
      userPaused = true;
      video.pause();
      syncUi();
    }
  }

  function seekTo(seconds) {
    ensureSource();
    const dur = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 59;
    video.currentTime = Math.max(0, Math.min(dur - 0.1, seconds));
    userPaused = false;
    video.play().then(syncUi).catch(syncUi);
  }

  toggleBtn.addEventListener('click', togglePlay, { signal });
  playCenter.addEventListener('click', togglePlay, { signal });
  video.addEventListener('click', togglePlay, { signal });

  muteBtn.addEventListener('click', () => {
    video.muted = !video.muted;
    syncUi();
  }, { signal });

  fullBtn.addEventListener('click', () => {
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    else (cinema.requestFullscreen?.() || video.requestFullscreen?.())?.catch?.(() => {});
  }, { signal });

  chapterBtns.forEach(btn => {
    btn.addEventListener('click', () => seekTo(Number(btn.dataset.mcTime) || 0), { signal });
  });

  progress.addEventListener('pointerdown', event => {
    const rect = progress.getBoundingClientRect();
    const dur = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 59;
    const ratio = Math.max(0, Math.min(1, (event.clientX - rect.left) / Math.max(1, rect.width)));
    seekTo(ratio * dur);
  }, { signal });

  progress.addEventListener('keydown', event => {
    if (event.key === 'ArrowRight') { event.preventDefault(); seekTo((video.currentTime || 0) + 5); }
    else if (event.key === 'ArrowLeft') { event.preventDefault(); seekTo((video.currentTime || 0) - 5); }
  }, { signal });

  ['play', 'pause', 'timeupdate', 'loadedmetadata', 'volumechange', 'ended'].forEach(ev => {
    video.addEventListener(ev, syncUi, { signal });
  });

  const observer = new IntersectionObserver(([entry]) => {
    isVisible = entry.intersectionRatio >= 0.15;
    if (isVisible && autoplay) tryPlay();
    else pause();
  }, { threshold: 0.15 });
  observer.observe(host);
  signal?.addEventListener('abort', () => {
    observer.disconnect();
    video.pause();
  }, { once: true });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
    else if (autoplay) tryPlay();
  }, { signal });

  syncUi();
  if (autoplay) tryPlay();

  return {
    setActive(active) {
      if (active) {
        userPaused = false;
        tryPlay();
      } else {
        pause();
      }
    },
    pause,
  };
}
