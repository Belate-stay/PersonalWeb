import { asset, projects } from './content.js';
import { MC_CHAPTERS, MC_REMOTE_URL, resolveMerryChristmasVideoUrl } from './merrychristmas-demo.js';

function formatClock(sec) {
  if (!Number.isFinite(sec) || sec < 0) return '00:00';
  const s = Math.floor(sec);
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function makeVideoDemo({ title, start = 0, end = 59, badge, steps = null, showChapters = false }) {
  const p = projects.merrychristmas;
  const poster = asset(p.cover);
  const src = resolveMerryChristmasVideoUrl();

  return {
    title,
    theme: 'merrychristmas',
    follow: false,
    beats: [120, 420],
    markup() {
      const chaptersHtml = showChapters
        ? `<div class="demo-mc-chapters" role="group" aria-label="章节快速跳转">${MC_CHAPTERS.map((c, i) =>
            `<button type="button" data-dmc-seek="${c.time}" aria-pressed="${i === 0}"><span>${c.label}</span>${c.title}</button>`
          ).join('')}</div>`
        : '';
      const stepsHtml = steps
        ? `<ol class="demo-mc-steps" aria-label="场景节点">${steps.map((s, i) =>
            `<li data-dmc-step="${s.at}" data-active="${i === 0 ? 'true' : 'false'}"><i></i><span>${s.label}</span></li>`
          ).join('')}</ol>`
        : '';
      return `<div class="demo-mc" data-dmc-root>
        <div class="demo-mc-frame">
          <video class="demo-mc-video" data-dmc-video src="${src}" poster="${poster}" muted loop playsinline preload="metadata" aria-label="${title}"></video>
          <div class="demo-mc-shade" aria-hidden="true"></div>
          <div class="demo-mc-top">
            <span class="demo-mc-pill"><i aria-hidden="true"></i>${badge}</span>
            <a class="demo-mc-ext" href="${p.url}" target="_blank" rel="noopener noreferrer">在线体验 ↗</a>
          </div>
          <div class="demo-mc-bar">
            <button type="button" class="demo-mc-btn" data-dmc-toggle aria-label="播放或暂停">❚❚</button>
            <button type="button" class="demo-mc-btn" data-dmc-mute aria-label="静音或开启声音" aria-pressed="true">静音</button>
            <div class="demo-mc-rail" data-dmc-rail role="slider" tabindex="0" aria-label="播放进度" aria-valuemin="${start}" aria-valuemax="${end}" aria-valuenow="${start}">
              <div class="demo-mc-fill" data-dmc-fill></div>
            </div>
            <span class="demo-mc-clock" data-dmc-clock>${formatClock(start)} / ${formatClock(end)}</span>
          </div>
        </div>
        ${chaptersHtml}
        ${stepsHtml}
      </div>`;
    },
    prepare(view, signal) {
      const root = view.querySelector('[data-dmc-root]');
      const video = root.querySelector('[data-dmc-video]');
      const toggle = root.querySelector('[data-dmc-toggle]');
      const mute = root.querySelector('[data-dmc-mute]');
      const rail = root.querySelector('[data-dmc-rail]');
      const fill = root.querySelector('[data-dmc-fill]');
      const clock = root.querySelector('[data-dmc-clock]');
      const seekBtns = [...root.querySelectorAll('[data-dmc-seek]')];
      const stepEls = [...root.querySelectorAll('[data-dmc-step]')];
      const figure = view.closest('.work-demonstration');
      const reduced = matchMedia('(prefers-reduced-motion: reduce)');
      let visible = false;
      let userPaused = false;
      let triedFallback = false;
      let initialized = false;

      video.addEventListener('error', () => {
        if (!triedFallback && !video.src.endsWith(MC_REMOTE_URL)) {
          triedFallback = true;
          video.src = MC_REMOTE_URL;
          video.load();
        }
      }, { signal });

      function seekInitial() {
        if (initialized) return;
        initialized = true;
        if (start > 0) {
          try { video.currentTime = start; } catch { /* wait until metadata */ }
        }
      }

      function syncUi() {
        const cur = video.currentTime || start;
        const span = Math.max(1, end - start);
        const pct = Math.max(0, Math.min(100, ((cur - start) / span) * 100));
        fill.style.width = `${pct.toFixed(1)}%`;
        rail.setAttribute('aria-valuenow', String(Math.round(cur)));
        clock.textContent = `${formatClock(cur)} / ${formatClock(end)}`;
        const playing = !video.paused && !video.ended;
        toggle.textContent = playing ? '❚❚' : '▶';
        mute.textContent = video.muted ? '静音' : '有声';
        mute.setAttribute('aria-pressed', String(video.muted));
        if (seekBtns.length) {
          let active = 0;
          for (let i = seekBtns.length - 1; i >= 0; i--) {
            if (cur >= Number(seekBtns[i].dataset.dmcSeek) - 0.35) { active = i; break; }
          }
          seekBtns.forEach((btn, i) => btn.setAttribute('aria-pressed', String(i === active)));
        }
        if (stepEls.length) {
          let active = 0;
          for (let i = stepEls.length - 1; i >= 0; i--) {
            if (cur >= Number(stepEls[i].dataset.dmcStep) - 0.35) { active = i; break; }
          }
          stepEls.forEach((el, i) => el.dataset.active = String(i <= active));
        }
      }

      function syncPlayback() {
        const closed = figure?.hasAttribute('data-demo-closed');
        if (!visible || closed || document.hidden || userPaused || reduced.matches) {
          if (!video.paused) video.pause();
          syncUi();
          return;
        }
        seekInitial();
        video.play().then(syncUi).catch(syncUi);
      }

      video.addEventListener('loadedmetadata', () => {
        if (start > 0 && video.currentTime < start - 0.5) video.currentTime = start;
        syncPlayback();
      }, { signal });

      video.addEventListener('timeupdate', () => {
        if (end < 58.5 && video.currentTime >= end) video.currentTime = start;
        syncUi();
      }, { signal });

      ['play', 'pause', 'volumechange'].forEach(ev => video.addEventListener(ev, syncUi, { signal }));

      toggle.addEventListener('click', () => {
        if (video.paused) { userPaused = false; video.play().then(syncUi).catch(syncUi); }
        else { userPaused = true; video.pause(); syncUi(); }
      }, { signal });

      video.addEventListener('click', () => toggle.click(), { signal });

      mute.addEventListener('click', () => {
        video.muted = !video.muted;
        syncUi();
      }, { signal });

      seekBtns.forEach(btn => {
        btn.addEventListener('click', () => {
          video.currentTime = Number(btn.dataset.dmcSeek) || 0;
          userPaused = false;
          video.play().then(syncUi).catch(syncUi);
        }, { signal });
      });

      rail.addEventListener('pointerdown', event => {
        const rect = rail.getBoundingClientRect();
        const ratio = Math.max(0, Math.min(1, (event.clientX - rect.left) / Math.max(1, rect.width)));
        video.currentTime = start + ratio * Math.max(1, end - start);
        userPaused = false;
        video.play().then(syncUi).catch(syncUi);
      }, { signal });

      const io = new IntersectionObserver(([entry]) => {
        visible = entry.intersectionRatio >= 0.12;
        syncPlayback();
      }, { threshold: 0.12 });
      io.observe(view);

      const mo = figure ? new MutationObserver(syncPlayback) : null;
      if (figure && mo) mo.observe(figure, { attributes: true, attributeFilter: ['data-demo-closed'] });

      document.addEventListener('visibilitychange', syncPlayback, { signal });
      signal.addEventListener('abort', () => {
        io.disconnect();
        mo?.disconnect();
        video.pause();
      }, { once: true });

      syncUi();
      return () => {};
    },
  };
}

export const merryChristmasDemos = [
  [
    makeVideoDemo({
      title: '1080P60 完整实机宣传片',
      start: 0,
      end: 59,
      badge: '1080P · 60fps 实机演示',
      showChapters: true,
    }),
  ],
  [
    makeVideoDemo({
      title: '孤烛探索与虚空船渡海',
      start: 0,
      end: 31,
      badge: '暗夜寻光 · 四岛点亮',
      steps: [
        { at: 0, label: '拾起门前孤烛' },
        { at: 7, label: '开宝箱掘出船钥' },
        { at: 14, label: '驾虚空船渡星海' },
        { at: 22, label: '依次点亮四岛符石' },
      ],
    }),
  ],
  [
    makeVideoDemo({
      title: '命运齿轮转动与礼花归屋',
      start: 33,
      end: 59,
      badge: 'LUMOS MAXIMA · 礼花与归屋',
      steps: [
        { at: 33, label: '激活圣夜法阵' },
        { at: 37, label: '命运齿轮与五彩礼花' },
        { at: 44, label: '暴雪逼近推开家门' },
        { at: 51, label: '炉火温暖晚安结局' },
      ],
    }),
  ],
];
