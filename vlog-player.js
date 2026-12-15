import { videos, videoUrl, localVideoCandidates } from './videos.js';

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];

const svg = (body, size = 20) =>
  `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

const ICONS = {
  play: `<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M8.2 5.4c-.7-.4-1.6.1-1.6.9v11.4c0 .8.9 1.3 1.6.9l9.7-5.7c.7-.4.7-1.4 0-1.8L8.2 5.4Z"/></svg>`,
  playLarge: `<svg viewBox="0 0 24 24" width="30" height="30" fill="currentColor" aria-hidden="true"><path d="M8.2 5.2c-.8-.45-1.7.12-1.7 1v11.6c0 .88.9 1.45 1.7 1l10.1-5.8c.75-.43.75-1.57 0-2L8.2 5.2Z"/></svg>`,
  pause: `<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><rect x="6.5" y="5.5" width="3.8" height="13" rx="1.2"/><rect x="13.7" y="5.5" width="3.8" height="13" rx="1.2"/></svg>`,
  back10: svg('<path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>', 17),
  fwd10: svg('<path d="M15 14l5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>', 17),
  volHigh: svg('<path d="M11 5L6 9H3v6h3l5 4V5Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.8 5.8a9 9 0 0 1 0 12.4"/>', 19),
  volLow: svg('<path d="M11 5L6 9H3v6h3l5 4V5Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/>', 19),
  volMute: svg('<path d="M11 5L6 9H3v6h3l5 4V5Z"/><path d="M22 9l-6 6"/><path d="M16 9l6 6"/>', 19),
  pip: svg('<rect x="3" y="5" width="18" height="14" rx="2"/><rect x="12" y="11" width="7" height="5" rx="1" fill="currentColor"/>', 18),
  fullEnter: svg('<path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/>', 18),
  fullExit: svg('<path d="M4 14h4v4m12-4h-4v4m4-8h-4V6M4 10h4V6"/>', 18),
  lock: svg('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', 12),
  check: svg('<path d="M5 12.5l4.2 4.2L19 7.5"/>', 15),
};

const escape = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
  const total = Math.floor(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function vlogPlayerMarkup(video) {
  const defaultSource = video.sources.find(s => s.isDefault) || video.sources[0];
  const locked = video.sources.length <= 1 || Boolean(defaultSource.locked);
  const pipSupported = typeof document !== 'undefined' && document.pictureInPictureEnabled;
  const speedItems = SPEEDS.map(rate => {
    const label = rate === 1 ? '1.0× 正常' : `${rate}×`;
    return `<button type="button" class="vlog-menu-item" role="menuitemradio" aria-checked="${rate === 1}" data-speed="${rate}">
      <span>${label}</span><span class="vlog-menu-check">${ICONS.check}</span>
    </button>`;
  }).join('');
  const qualityItems = video.sources.map(src => `<button type="button" class="vlog-menu-item" role="menuitemradio" aria-checked="${src.id === defaultSource.id}" data-quality="${escape(src.id)}">
    <span class="vlog-menu-title">${escape(src.label)}</span>
    <span class="vlog-menu-meta">${escape(src.note || `${src.fps}fps`)}</span>
    <span class="vlog-menu-check">${ICONS.check}</span>
  </button>`).join('');

  return `<div class="vlog-player" data-vlog-player data-vlog-id="${escape(video.id)}" data-state="idle">
    <video class="vlog-video" playsinline preload="metadata" src="${escape(videoUrl(defaultSource))}" aria-label="${escape(video.title)} 视频播放器"></video>
    <img class="vlog-poster-img" src="${escape(video.poster)}" width="${video.master.width}" height="${video.master.height}" alt="${escape(video.title)}" decoding="async" draggable="false">
    <div class="vlog-loading" hidden aria-hidden="true"><span class="vlog-spinner"></span></div>
    <div class="vlog-osd-pill" data-vlog-osd hidden aria-live="polite"></div>
    <div class="vlog-burst vlog-burst--left" data-vlog-burst="left" hidden aria-hidden="true"><span>◂◂ -10s</span></div>
    <div class="vlog-burst vlog-burst--right" data-vlog-burst="right" hidden aria-hidden="true"><span>+10s ▸▸</span></div>
    <div class="vlog-pulse" data-vlog-pulse hidden aria-hidden="true"></div>
    <div class="vlog-fallback-note" data-vlog-error hidden role="status">
      <p>当前网络地址暂未检测到视频文件，请在 GitHub Releases 上传对应原片，或启动本地预览播放完整视频。</p>
    </div>
    <button type="button" class="vlog-center-play" data-vlog-center-play aria-label="播放 ${escape(video.title)}">
      <span class="vlog-center-ring">${ICONS.playLarge}</span>
    </button>
    <div class="vlog-chrome" data-vlog-chrome>
      <div class="vlog-scrubber-wrap">
        <div class="vlog-scrubber" role="slider" tabindex="0" aria-label="播放进度" aria-valuemin="0" aria-valuemax="${Math.round(video.duration)}" aria-valuenow="0" aria-valuetext="00:00">
          <div class="vlog-track">
            <div class="vlog-track-buffered" data-vlog-buffered></div>
            <div class="vlog-track-fill" data-vlog-fill></div>
          </div>
          <div class="vlog-thumb" data-vlog-thumb></div>
          <div class="vlog-hover-tip" data-vlog-tip hidden aria-hidden="true">00:00</div>
        </div>
      </div>
      <div class="vlog-bar">
        <div class="vlog-bar-left">
          <button type="button" class="vlog-btn vlog-btn-play" data-vlog-play aria-label="播放">${ICONS.play}</button>
          <button type="button" class="vlog-btn vlog-btn-step" data-vlog-seek="-10" aria-label="快退 10 秒" title="快退 10 秒 (←)">${ICONS.back10}<span class="vlog-step-badge">10</span></button>
          <button type="button" class="vlog-btn vlog-btn-step" data-vlog-seek="10" aria-label="快进 10 秒" title="快进 10 秒 (→)">${ICONS.fwd10}<span class="vlog-step-badge">10</span></button>
          <div class="vlog-volume">
            <button type="button" class="vlog-btn" data-vlog-mute aria-label="静音 (M)" title="静音 (M)">${ICONS.volHigh}</button>
            <div class="vlog-volume-drawer">
              <input type="range" class="vlog-volume-slider" data-vlog-volume min="0" max="1" step="0.02" value="1" aria-label="音量">
            </div>
          </div>
          <div class="vlog-time" aria-label="播放时间"><span data-vlog-current>00:00</span><span class="vlog-time-sep">/</span><span data-vlog-duration>${video.durationLabel}</span></div>
        </div>
        <div class="vlog-bar-right">
          <div class="vlog-popover-anchor">
            <button type="button" class="vlog-pill-btn" data-vlog-speed-btn aria-haspopup="menu" aria-expanded="false" aria-label="播放倍速">1.0×</button>
            <div class="vlog-menu" role="menu" aria-label="选择倍速" data-vlog-speed-menu hidden>${speedItems}</div>
          </div>
          <div class="vlog-popover-anchor">
            <button type="button" class="vlog-pill-btn vlog-quality-btn" data-vlog-quality-btn${locked ? ' data-locked="true" aria-disabled="true" title="当前仅提供 720P 原片，不支持切换清晰度"' : ' aria-haspopup="menu" aria-expanded="false"'} aria-label="${locked ? `清晰度 ${defaultSource.label}（已锁定，不可调节）` : '切换清晰度'}">
              <span>${escape(defaultSource.label)}</span>${locked ? `<span class="vlog-lock-icon">${ICONS.lock}</span>` : ''}
            </button>
            ${locked ? '' : `<div class="vlog-menu vlog-quality-menu" role="menu" aria-label="选择清晰度" data-vlog-quality-menu hidden>${qualityItems}</div>`}
          </div>
          ${pipSupported ? `<button type="button" class="vlog-btn vlog-btn-pip" data-vlog-pip aria-label="画中画" title="画中画">${ICONS.pip}</button>` : ''}
          <button type="button" class="vlog-btn vlog-btn-full" data-vlog-fullscreen aria-label="全屏 (F)" title="全屏 (F)">${ICONS.fullEnter}</button>
        </div>
      </div>
    </div>
  </div>`;
}

export function mountVlogPlayer(root, id) {
  const spec = videos.find(v => v.id === id);
  const player = root.querySelector('[data-vlog-player]');
  if (!spec || !player) return () => {};

  const videoEl = player.querySelector('.vlog-video');
  const posterEl = player.querySelector('.vlog-poster-img');
  const loadingEl = player.querySelector('.vlog-loading');
  const osdEl = player.querySelector('[data-vlog-osd]');
  const burstLeft = player.querySelector('[data-vlog-burst="left"]');
  const burstRight = player.querySelector('[data-vlog-burst="right"]');
  const pulseEl = player.querySelector('[data-vlog-pulse]');
  const errorEl = player.querySelector('[data-vlog-error]');
  const centerPlay = player.querySelector('[data-vlog-center-play]');
  const scrubber = player.querySelector('.vlog-scrubber');
  const bufferedEl = player.querySelector('[data-vlog-buffered]');
  const fillEl = player.querySelector('[data-vlog-fill]');
  const thumbEl = player.querySelector('[data-vlog-thumb]');
  const tipEl = player.querySelector('[data-vlog-tip]');
  const playBtn = player.querySelector('[data-vlog-play]');
  const muteBtn = player.querySelector('[data-vlog-mute]');
  const volSlider = player.querySelector('[data-vlog-volume]');
  const currentEl = player.querySelector('[data-vlog-current]');
  const durationEl = player.querySelector('[data-vlog-duration]');
  const speedBtn = player.querySelector('[data-vlog-speed-btn]');
  const speedMenu = player.querySelector('[data-vlog-speed-menu]');
  const qualityBtn = player.querySelector('[data-vlog-quality-btn]');
  const qualityMenu = player.querySelector('[data-vlog-quality-menu]');
  const pipBtn = player.querySelector('[data-vlog-pip]');
  const fullBtn = player.querySelector('[data-vlog-fullscreen]');

  const controller = new AbortController();
  const { signal } = controller;
  let activeSource = spec.sources.find(s => s.isDefault) || spec.sources[0];
  let baseSpeed = 1;
  let hasStarted = false;
  let scrubbing = false;
  let triedLocalFallback = false;
  let idleTimer = 0;
  let osdTimer = 0;
  let burstTimer = 0;
  let pulseTimer = 0;
  let holdTimer = 0;
  let holdKey = null;
  let holdBaselineRate = 1;
  let holdWasPaused = false;
  let rewindInterval = 0;
  let pointerHoldTimer = 0;
  let pointerHoldActive = false;
  let tapTimer = 0;

  function showOsd(text, persistent = false) {
    clearTimeout(osdTimer);
    osdEl.textContent = text;
    osdEl.hidden = false;
    osdEl.classList.add('is-visible');
    if (!persistent) {
      osdTimer = setTimeout(() => {
        osdEl.classList.remove('is-visible');
        osdEl.hidden = true;
      }, 1150);
    }
  }
  function hideOsd() {
    clearTimeout(osdTimer);
    osdEl.classList.remove('is-visible');
    osdEl.hidden = true;
  }

  function showBurst(side) {
    clearTimeout(burstTimer);
    burstLeft.hidden = side !== 'left';
    burstRight.hidden = side !== 'right';
    const target = side === 'left' ? burstLeft : burstRight;
    target.classList.remove('is-active');
    void target.offsetWidth;
    target.classList.add('is-active');
    burstTimer = setTimeout(() => {
      target.classList.remove('is-active');
      target.hidden = true;
    }, 520);
  }

  function showPulse(kind) {
    clearTimeout(pulseTimer);
    pulseEl.innerHTML = kind === 'play' ? ICONS.playLarge : ICONS.pause;
    pulseEl.hidden = false;
    pulseEl.classList.remove('is-active');
    void pulseEl.offsetWidth;
    pulseEl.classList.add('is-active');
    pulseTimer = setTimeout(() => {
      pulseEl.classList.remove('is-active');
      pulseEl.hidden = true;
    }, 420);
  }

  function wakeControls() {
    player.classList.remove('is-idle');
    clearTimeout(idleTimer);
    if (videoEl.paused || scrubbing || !speedMenu?.hidden || !qualityMenu?.hidden) return;
    idleTimer = setTimeout(() => {
      if (!videoEl.paused && !scrubbing && speedMenu?.hidden && (!qualityMenu || qualityMenu.hidden)) {
        player.classList.add('is-idle');
      }
    }, 2400);
  }

  function syncPlayState() {
    const playing = !videoEl.paused && !videoEl.ended;
    if (playing) hasStarted = true;
    player.dataset.state = playing ? 'playing' : hasStarted ? 'paused' : 'idle';
    playBtn.innerHTML = playing ? ICONS.pause : ICONS.play;
    playBtn.setAttribute('aria-label', playing ? '暂停 (Space)' : '播放 (Space)');
    centerPlay.hidden = playing || hasStarted;
    if (hasStarted) posterEl.classList.add('is-hidden');
    else posterEl.classList.remove('is-hidden');
    wakeControls();
  }

  function syncProgress(overrideTime = null) {
    const duration = Number.isFinite(videoEl.duration) && videoEl.duration > 0 ? videoEl.duration : spec.duration;
    const current = overrideTime ?? videoEl.currentTime ?? 0;
    const pct = Math.max(0, Math.min(1, current / duration));
    fillEl.style.transform = `scaleX(${pct})`;
    thumbEl.style.left = `${pct * 100}%`;
    currentEl.textContent = formatTime(current);
    durationEl.textContent = formatTime(duration);
    scrubber.setAttribute('aria-valuemax', String(Math.round(duration)));
    scrubber.setAttribute('aria-valuenow', String(Math.round(current)));
    scrubber.setAttribute('aria-valuetext', `${formatTime(current)} / ${formatTime(duration)}`);
    if (videoEl.buffered?.length && duration > 0) {
      try {
        const end = videoEl.buffered.end(videoEl.buffered.length - 1);
        bufferedEl.style.transform = `scaleX(${Math.max(0, Math.min(1, end / duration))})`;
      } catch {}
    }
  }

  function syncVolumeUI() {
    const muted = videoEl.muted || videoEl.volume === 0;
    const vol = muted ? 0 : videoEl.volume;
    volSlider.value = String(vol);
    muteBtn.innerHTML = muted ? ICONS.volMute : vol < 0.5 ? ICONS.volLow : ICONS.volHigh;
    muteBtn.setAttribute('aria-label', muted ? '取消静音 (M)' : '静音 (M)');
  }

  function closeMenus() {
    if (speedMenu && !speedMenu.hidden) {
      speedMenu.hidden = true;
      speedBtn.setAttribute('aria-expanded', 'false');
    }
    if (qualityMenu && !qualityMenu.hidden) {
      qualityMenu.hidden = true;
      qualityBtn.setAttribute('aria-expanded', 'false');
    }
  }

  function setSpeed(rate, persist = true) {
    videoEl.playbackRate = rate;
    if (persist) {
      baseSpeed = rate;
      speedBtn.textContent = rate === 1 ? '1.0×' : `${rate}×`;
      speedMenu?.querySelectorAll('[data-speed]').forEach(btn => {
        btn.setAttribute('aria-checked', String(Number(btn.dataset.speed) === rate));
      });
    }
  }

  function togglePlay(withPulse = false) {
    errorEl.hidden = true;
    if (videoEl.paused || videoEl.ended) {
      videoEl.play().then(() => {
        if (withPulse) showPulse('play');
      }).catch(() => {});
    } else {
      videoEl.pause();
      if (withPulse) showPulse('pause');
    }
  }

  function seekBy(delta) {
    const duration = Number.isFinite(videoEl.duration) && videoEl.duration > 0 ? videoEl.duration : spec.duration;
    const next = Math.max(0, Math.min(duration, (videoEl.currentTime || 0) + delta));
    videoEl.currentTime = next;
    syncProgress(next);
    showBurst(delta >= 0 ? 'right' : 'left');
    wakeControls();
  }

  function changeVolume(delta) {
    if (videoEl.muted && delta > 0) videoEl.muted = false;
    const next = Math.max(0, Math.min(1, Math.round((videoEl.volume + delta) * 100) / 100));
    videoEl.volume = next;
    if (next === 0) videoEl.muted = true;
    syncVolumeUI();
    showOsd(`音量 ${Math.round((videoEl.muted ? 0 : next) * 100)}%`);
    wakeControls();
  }

  function switchQuality(nextId) {
    const nextSource = spec.sources.find(s => s.id === nextId);
    if (!nextSource || nextSource.id === activeSource.id) { closeMenus(); return; }
    const resumeTime = videoEl.currentTime || 0;
    const wasPlaying = !videoEl.paused && !videoEl.ended;
    activeSource = nextSource;
    triedLocalFallback = false;
    errorEl.hidden = true;
    loadingEl.hidden = false;
    closeMenus();
    qualityBtn.firstElementChild.textContent = nextSource.label;
    qualityMenu?.querySelectorAll('[data-quality]').forEach(btn => {
      btn.setAttribute('aria-checked', String(btn.dataset.quality === nextId));
    });
    const onReady = () => {
      if (resumeTime > 0 && Number.isFinite(videoEl.duration)) {
        videoEl.currentTime = Math.min(resumeTime, videoEl.duration);
      }
      videoEl.playbackRate = baseSpeed;
      loadingEl.hidden = true;
      if (wasPlaying) videoEl.play().catch(() => {});
      showOsd(`已切换至 ${nextSource.label}`);
    };
    videoEl.addEventListener('loadedmetadata', onReady, { once: true, signal });
    videoEl.src = videoUrl(nextSource);
    videoEl.load();
  }

  function toggleFullscreen() {
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    } else {
      player.requestFullscreen?.().catch(() => {});
    }
  }

  // Controls interactions
  centerPlay.addEventListener('click', event => {
    event.stopPropagation();
    togglePlay(false);
  }, { signal });

  playBtn.addEventListener('click', () => togglePlay(false), { signal });
  player.addEventListener('click', event => {
    if (event.target.closest('.vlog-chrome, .vlog-menu, .vlog-center-play, [data-vlog-control]')) return;
    if (pointerHoldActive) return;
    if (!speedMenu?.hidden || (qualityMenu && !qualityMenu.hidden)) {
      closeMenus();
      return;
    }
    if (event.detail >= 2) {
      clearTimeout(tapTimer);
      const rect = player.getBoundingClientRect();
      const ratio = (event.clientX - rect.left) / (rect.width || 1);
      if (ratio < 0.34) seekBy(-10);
      else if (ratio > 0.66) seekBy(10);
      else toggleFullscreen();
      return;
    }
    clearTimeout(tapTimer);
    tapTimer = setTimeout(() => togglePlay(true), 185);
  }, { signal });

  // Pointer long-press on stage -> temporary 2.0x boost
  player.addEventListener('pointerdown', event => {
    if (event.button !== 0 || event.target.closest('.vlog-chrome, .vlog-menu, .vlog-center-play')) return;
    pointerHoldActive = false;
    clearTimeout(pointerHoldTimer);
    pointerHoldTimer = setTimeout(() => {
      if (holdKey) return;
      pointerHoldActive = true;
      holdBaselineRate = baseSpeed;
      holdWasPaused = videoEl.paused;
      if (holdWasPaused) videoEl.play().catch(() => {});
      setSpeed(2, false);
      showOsd('▸▸ 2.0× 倍速播放中', true);
    }, 280);
  }, { signal });
  const endPointerHold = () => {
    clearTimeout(pointerHoldTimer);
    if (!pointerHoldActive) return;
    setTimeout(() => { pointerHoldActive = false; }, 40);
    setSpeed(holdBaselineRate, false);
    if (holdWasPaused) videoEl.pause();
    hideOsd();
  };
  window.addEventListener('pointerup', endPointerHold, { signal });
  window.addEventListener('pointercancel', endPointerHold, { signal });

  player.querySelectorAll('[data-vlog-seek]').forEach(btn => {
    btn.addEventListener('click', () => seekBy(Number(btn.dataset.vlogSeek)), { signal });
  });

  muteBtn.addEventListener('click', () => {
    videoEl.muted = !videoEl.muted;
    if (!videoEl.muted && videoEl.volume === 0) videoEl.volume = 0.6;
    syncVolumeUI();
    showOsd(videoEl.muted ? '已静音' : `音量 ${Math.round(videoEl.volume * 100)}%`);
  }, { signal });

  volSlider.addEventListener('input', () => {
    const val = Number(volSlider.value);
    videoEl.volume = val;
    videoEl.muted = val === 0;
    syncVolumeUI();
    wakeControls();
  }, { signal });

  speedBtn.addEventListener('click', event => {
    event.stopPropagation();
    const opening = speedMenu.hidden;
    closeMenus();
    speedMenu.hidden = !opening;
    speedBtn.setAttribute('aria-expanded', String(opening));
    wakeControls();
  }, { signal });

  speedMenu?.addEventListener('click', event => {
    const item = event.target.closest('[data-speed]');
    if (!item) return;
    const rate = Number(item.dataset.speed);
    setSpeed(rate, true);
    closeMenus();
    showOsd(rate === 1 ? '正常倍速 1.0×' : `倍速 ${rate}×`);
  }, { signal });

  qualityBtn.addEventListener('click', event => {
    event.stopPropagation();
    if (qualityBtn.dataset.locked === 'true') {
      showOsd('仅提供 720P 原片，不支持切换清晰度');
      return;
    }
    const opening = qualityMenu.hidden;
    closeMenus();
    qualityMenu.hidden = !opening;
    qualityBtn.setAttribute('aria-expanded', String(opening));
    wakeControls();
  }, { signal });

  qualityMenu?.addEventListener('click', event => {
    const item = event.target.closest('[data-quality]');
    if (item) switchQuality(item.dataset.quality);
  }, { signal });

  pipBtn?.addEventListener('click', () => {
    if (document.pictureInPictureElement === videoEl) document.exitPictureInPicture?.().catch(() => {});
    else videoEl.requestPictureInPicture?.().catch(() => {});
  }, { signal });

  fullBtn.addEventListener('click', toggleFullscreen, { signal });
  document.addEventListener('fullscreenchange', () => {
    const isFull = document.fullscreenElement === player;
    player.classList.toggle('is-fullscreen', isFull);
    fullBtn.innerHTML = isFull ? ICONS.fullExit : ICONS.fullEnter;
    fullBtn.setAttribute('aria-label', isFull ? '退出全屏 (F)' : '全屏 (F)');
    wakeControls();
  }, { signal });

  // Interactive progress scrubber + hover preview tooltip
  function scrubPosition(clientX) {
    const rect = scrubber.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / (rect.width || 1)));
    const duration = Number.isFinite(videoEl.duration) && videoEl.duration > 0 ? videoEl.duration : spec.duration;
    return { ratio, time: ratio * duration, x: ratio * rect.width, width: rect.width };
  }
  function paintTip(pos) {
    tipEl.textContent = formatTime(pos.time);
    tipEl.hidden = false;
    const clampedX = Math.max(24, Math.min(pos.width - 24, pos.x));
    tipEl.style.left = `${clampedX}px`;
  }
  scrubber.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    scrubbing = true;
    scrubber.setPointerCapture(event.pointerId);
    const pos = scrubPosition(event.clientX);
    paintTip(pos);
    videoEl.currentTime = pos.time;
    syncProgress(pos.time);
    wakeControls();
  }, { signal });
  scrubber.addEventListener('pointermove', event => {
    const pos = scrubPosition(event.clientX);
    paintTip(pos);
    if (scrubbing) {
      videoEl.currentTime = pos.time;
      syncProgress(pos.time);
    }
  }, { signal });
  scrubber.addEventListener('pointerleave', () => {
    if (!scrubbing) tipEl.hidden = true;
  }, { signal });
  const endScrub = event => {
    if (!scrubbing) return;
    scrubbing = false;
    if (scrubber.hasPointerCapture?.(event.pointerId)) scrubber.releasePointerCapture(event.pointerId);
    tipEl.hidden = true;
    wakeControls();
  };
  scrubber.addEventListener('pointerup', endScrub, { signal });
  scrubber.addEventListener('pointercancel', endScrub, { signal });

  // Keyboard shortcuts: tap Left/Right -> -10s/+10s, Up/Down -> +/-10% volume, Hold any arrow -> speed/rewind
  function finishKeyHold() {
    clearTimeout(holdTimer);
    clearInterval(rewindInterval);
    rewindInterval = 0;
    if (!holdKey) return;
    if (holdKey === 'ArrowRight' || holdKey === 'ArrowUp' || holdKey === 'ArrowDown') {
      setSpeed(holdBaselineRate, false);
      if (holdWasPaused) videoEl.pause();
    }
    holdKey = null;
    hideOsd();
  }

  window.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
    if (document.querySelector('dialog[open]') || event.target.closest('input, textarea, select, [contenteditable="true"]')) return;
    if (event.key === 'Escape') {
      if (!speedMenu?.hidden || (qualityMenu && !qualityMenu.hidden)) {
        event.preventDefault();
        closeMenus();
      }
      return;
    }
    if (event.key === ' ' || event.key === 'k' || event.key === 'K') {
      if (event.key === ' ' && event.target.closest('.vlog-chrome button, .vlog-menu button')) return;
      event.preventDefault();
      if (!event.repeat) togglePlay(true);
      return;
    }
    if ((event.key === 'm' || event.key === 'M') && !event.repeat) {
      event.preventDefault();
      muteBtn.click();
      return;
    }
    if ((event.key === 'f' || event.key === 'F') && !event.repeat) {
      event.preventDefault();
      toggleFullscreen();
      return;
    }
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
    if (event.target.closest('.vlog-menu')) return;
    event.preventDefault();
    if (event.repeat || holdTimer || holdKey) return;

    const arrow = event.key;
    holdTimer = setTimeout(() => {
      holdTimer = 0;
      holdKey = arrow;
      if (arrow === 'ArrowRight' || arrow === 'ArrowUp') {
        holdBaselineRate = baseSpeed;
        holdWasPaused = videoEl.paused;
        if (holdWasPaused) videoEl.play().catch(() => {});
        setSpeed(2, false);
        showOsd('▸▸ 2.0× 倍速快进', true);
      } else if (arrow === 'ArrowDown') {
        holdBaselineRate = baseSpeed;
        holdWasPaused = videoEl.paused;
        if (holdWasPaused) videoEl.play().catch(() => {});
        setSpeed(0.5, false);
        showOsd('▾ 0.5× 慢放', true);
      } else if (arrow === 'ArrowLeft') {
        showOsd('◂◂ 连续快退', true);
        seekBy(-5);
        rewindInterval = setInterval(() => seekBy(-5), 220);
      }
    }, 260);
    scrubber.dataset.pendingArrow = arrow;
  }, { signal });

  window.addEventListener('keyup', event => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
    if (holdTimer && scrubber.dataset.pendingArrow === event.key) {
      clearTimeout(holdTimer);
      holdTimer = 0;
      delete scrubber.dataset.pendingArrow;
      if (event.key === 'ArrowRight') seekBy(10);
      else if (event.key === 'ArrowLeft') seekBy(-10);
      else if (event.key === 'ArrowUp') changeVolume(0.1);
      else if (event.key === 'ArrowDown') changeVolume(-0.1);
      return;
    }
    delete scrubber.dataset.pendingArrow;
    if (holdKey === event.key) finishKeyHold();
  }, { signal });

  window.addEventListener('blur', finishKeyHold, { signal });
  document.addEventListener('pointerdown', event => {
    if (!player.contains(event.target)) closeMenus();
  }, { signal });
  player.addEventListener('pointermove', wakeControls, { passive: true, signal });
  player.addEventListener('focusin', wakeControls, { signal });

  // Video element lifecycle listeners
  videoEl.addEventListener('play', syncPlayState, { signal });
  videoEl.addEventListener('pause', syncPlayState, { signal });
  videoEl.addEventListener('ended', syncPlayState, { signal });
  videoEl.addEventListener('timeupdate', () => syncProgress(), { signal });
  videoEl.addEventListener('progress', () => syncProgress(), { signal });
  videoEl.addEventListener('loadedmetadata', () => { loadingEl.hidden = true; syncProgress(); }, { signal });
  videoEl.addEventListener('waiting', () => { if (hasStarted) loadingEl.hidden = false; }, { signal });
  videoEl.addEventListener('canplay', () => { loadingEl.hidden = true; }, { signal });
  videoEl.addEventListener('error', () => {
    loadingEl.hidden = true;
    const fallback = localVideoCandidates(activeSource);
    if (!triedLocalFallback && videoEl.getAttribute('src') !== fallback) {
      triedLocalFallback = true;
      videoEl.src = fallback;
      videoEl.load();
      return;
    }
    errorEl.hidden = false;
  }, { signal });

  syncPlayState();
  syncVolumeUI();
  syncProgress(0);

  return () => {
    controller.abort();
    finishKeyHold();
    clearTimeout(idleTimer);
    clearTimeout(osdTimer);
    clearTimeout(burstTimer);
    clearTimeout(pulseTimer);
    clearTimeout(pointerHoldTimer);
    clearTimeout(tapTimer);
    videoEl.pause();
  };
}
