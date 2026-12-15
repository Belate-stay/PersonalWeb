import { mountAboutHero } from './about-hero.js';


function mountAgentStrip(agents, reduced, signal) {
  const strip = agents.querySelector('.about-agent-window');
  const track = strip.querySelector('.about-agent-track');
  const [before, primary] = track.children;
  const links = [...primary.querySelectorAll('a')];
  let cycle = 0;
  let offset = 0;
  let held = false;
  let lastScroll = window.scrollY;
  let frame;
  let drag;
  let suppressClick = false;

  function positionTrack(x) {
    track.style.transform = `translate3d(${x}px, 0, 0)`;
  }
  function paint() {
    if (reduced.matches || !cycle || held) return;
    // Side copies have the same size and spacing, including across the loop seam.
    positionTrack(((offset % cycle) + cycle) % cycle - cycle);
  }
  function showFocused(link) {
    if (!link?.matches(':focus-visible') || reduced.matches || !cycle) return;
    held = true;
    const relative = link.getBoundingClientRect().left - primary.getBoundingClientRect().left;
    offset = -Math.min(relative, Math.max(0, cycle - strip.clientWidth));
    // Keep the focused original in view, even when its repeat is visible at the seam.
    positionTrack(offset - cycle);
  }
  function measure(entry) {
    cycle = entry?.borderBoxSize?.[0]?.inlineSize || before.offsetWidth || before.getBoundingClientRect().width;
    if (held) showFocused(document.activeElement);
    else paint();
  }
  const resize = new ResizeObserver(entries => measure(entries[0]));
  resize.observe(before);
  measure();
  window.addEventListener('scroll', () => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const top = window.scrollY;
      const delta = top - lastScroll;
      lastScroll = top;
      if (reduced.matches || drag || held) return;
      const bounds = strip.getBoundingClientRect();
      if (bounds.bottom <= 0 || bounds.top >= innerHeight) return;
      offset += delta * .4;
      paint();
    });
  }, { passive: true, signal });
  reduced.addEventListener('change', () => {
    lastScroll = window.scrollY;
    held = false;
    measure();
    if (primary.contains(document.activeElement)) showFocused(document.activeElement);
  }, { signal });
  links.forEach(link => link.addEventListener('focus', () => showFocused(link), { signal }));
  primary.addEventListener('focusout', event => {
    if (!primary.contains(event.relatedTarget)) held = false;
  }, { signal });

  strip.addEventListener('pointerdown', event => {
    suppressClick = false;
    if (reduced.matches || !event.isPrimary || event.button !== 0) return;
    held = false;
    drag = { id: event.pointerId, type: event.pointerType, x: event.clientX, y: event.clientY, start: offset, active: false };
  }, { signal });
  window.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch' || drag?.id !== event.pointerId) return;
    moveDrag(event.clientX, event.clientY);
  }, { passive: true, signal });
  strip.addEventListener('touchmove', event => {
    if (drag?.type !== 'touch' || event.touches.length !== 1 || !event.cancelable) return;
    const point = event.touches[0];
    if (moveDrag(point.clientX, point.clientY)) event.preventDefault();
  }, { passive: false, signal });
  function moveDrag(x, y) {
    const dx = x - drag.x;
    if (!drag.active) {
      if (Math.abs(dx) < Math.max(7, Math.abs(y - drag.y) * 1.2)) return false;
      drag.active = true;
      if (drag.type !== 'touch') strip.setPointerCapture(drag.id);
      strip.setAttribute('data-dragging', '');
    }
    offset = drag.start + dx;
    paint();
    return true;
  }
  function release(event) {
    if (drag?.id !== event.pointerId) return;
    suppressClick = drag.active;
    drag = undefined;
    strip.removeAttribute('data-dragging');
  }
  window.addEventListener('pointerup', release, { signal });
  window.addEventListener('pointercancel', release, { signal });
  strip.addEventListener('lostpointercapture', event => { if (event.target === strip) release(event); }, { signal });
  strip.addEventListener('click', event => {
    if (suppressClick && event.detail) event.preventDefault();
    suppressClick = false;
  }, { capture: true, signal });

  return () => {
    resize.disconnect();
  };
}

// 英文标题保留原先的打字节拍，中文导语在句点出现时依次入场。
const TITLE_FULL = "Hello, I'm Belate";

function buildTitlePlan() {
  const plan = [];
  const add = (wait, op, value) => plan.push({ wait, op, value });
  const waits = [160, 72, 56, 64, 82, 96, 215, 96, 56, 72, 205];
  [..."Hello, I'm "].forEach((ch, i) => add(waits[i] ?? 80, 'char', ch));
  // 大小写没切回来：先打出小写 be，停顿一下发现不对，删掉重打 B。
  add(90, 'char', 'b');
  add(108, 'char', 'e');
  add(560, 'wait');
  add(145, 'back');
  add(175, 'back');
  add(285, 'wait');
  add(118, 'char', 'B');
  [...'elate'].forEach((ch, i) => add([70, 56, 80, 72, 92][i], 'char', ch));
  return plan;
}

function mountIntroTyping(root, reduced, signal) {
  const title = root.querySelector('.about-type-title');
  const titleText = root.querySelector('.about-type-text');
  const dot = root.querySelector('.about-title-dot');
  const lead = root.querySelector('.about-lead');
  if (!title || !titleText || !dot || !lead || reduced.matches) return () => {};

  let text = '';
  let index = 0;
  let timer = 0;
  let stopped = false;
  const plan = [
    { wait: 430, op: 'wait' },
    ...buildTitlePlan(),
    { wait: 230, op: 'dot' },
    { wait: 680, op: 'title-done' },
  ];

  function stop() {
    stopped = true;
    clearTimeout(timer);
  }

  function settle() {
    stop();
    titleText.textContent = TITLE_FULL;
    dot.hidden = false;
    title.classList.replace('is-typing', 'is-done');
    lead.classList.remove('about-lead--pending');
  }

  function step() {
    if (stopped || index >= plan.length) return;
    const { wait, op, value } = plan[index++];
    timer = setTimeout(() => {
      if (stopped) return;
      switch (op) {
        case 'char': text += value; titleText.textContent = text; break;
        case 'back': text = text.slice(0, -1); titleText.textContent = text; break;
        case 'dot': dot.hidden = false; lead.classList.remove('about-lead--pending'); break;
        case 'title-done': title.classList.replace('is-typing', 'is-done'); break;
      }
      step();
    }, wait);
  }

  dot.hidden = true;
  title.classList.add('is-typing');
  titleText.textContent = '';
  lead.classList.add('about-lead--pending');
  step();
  reduced.addEventListener('change', () => { if (reduced.matches) settle(); }, { signal });
  return stop;
}

export function mountAbout(root, reduced, { replayIntro = true } = {}) {
  const listeners = new AbortController();
  const { signal } = listeners;
  mountAboutHero(root, reduced, signal);
  const agents = root.querySelector('.about-agents');
  const stopTyping = replayIntro ? mountIntroTyping(root, reduced, signal) : null;
  const stopStrip = mountAgentStrip(agents, reduced, signal);
  const zone = root.querySelector('.about-social-zone');
  const card = zone.querySelector('.about-social');
  const qr = card.querySelector('.about-qr');
  const hint = root.querySelector('.social-hint');

  // 社交卡悬浮压感倾斜：指针在表面内移动 → 卡片跟着转出微角度 + 高光跟随（仅社交卡保留此反馈）。
  function mountTilt(surface, target, blocked = () => false) {
    let tiltFrame;
    const settle = () => {
      cancelAnimationFrame(tiltFrame);
      for (const name of ['--social-rotate-x', '--social-rotate-y', '--social-light-x', '--social-light-y']) {
        target.style.removeProperty(name);
      }
    };
    surface.addEventListener('pointermove', event => {
      if (reduced.matches || event.pointerType !== 'mouse') return;
      cancelAnimationFrame(tiltFrame);
      tiltFrame = requestAnimationFrame(() => {
        if (blocked()) return;
        const box = surface.getBoundingClientRect();
        const x = Math.max(-1, Math.min(1, 2 * (event.clientX - box.left) / box.width - 1));
        const y = Math.max(-1, Math.min(1, 2 * (event.clientY - box.top) / box.height - 1));
        target.style.setProperty('--social-rotate-x', `${y * -5.5}deg`);
        target.style.setProperty('--social-rotate-y', `${x * 5}deg`);
        target.style.setProperty('--social-light-x', `${50 + x * 43}%`);
        target.style.setProperty('--social-light-y', `${40 + y * 35}%`);
      });
    }, { passive: true, signal });
    surface.addEventListener('pointerleave', () => { if (!blocked()) settle(); }, { signal });
    return settle;
  }
  const settleCard = mountTilt(zone, card, () => qr.getAttribute('aria-expanded') === 'true');
  document.getElementById('image-dialog')?.addEventListener('close', () => {
    if (!zone.matches(':hover')) settleCard();
  }, { signal });
  reduced.addEventListener('change', settleCard, { signal });

  // 社交卡彩蛋：点击在指针处冒一个随机“属性+1”，连点 20 次挂出“好运+999”，
  // 同点放一小簇烟花并让全页卡片震一下。烟花画在 360px 的局部画布上，不铺全屏。
  const SOCIAL_WORDS = ['魅力', '颜值', '才华', '勇敢', '果断', '余额', '自由'];
  const FIREWORK_COLORS = ['#0b5c43', '#c4542a', '#b8860b', '#2f6f80', '#9c3f38', '#fff1cf'];
  const quakeCards = [...root.querySelectorAll('.about-social, .hobby-post, .glass-card')];
  const floats = document.createElement('div');
  floats.className = 'social-float-layer';
  floats.setAttribute('aria-hidden', 'true');
  document.body.append(floats);
  let clicks = 0;
  let clickTimer = 0;

  function floatWord(x, y, text, jackpot) {
    const span = document.createElement('span');
    span.className = `social-plus${jackpot ? ' social-plus--jackpot' : ''}`;
    span.textContent = text;
    span.style.left = `${x}px`;
    span.style.top = `${y}px`;
    floats.append(span);
    const drift = Math.random() * 26 - 13;
    const rise = jackpot ? 86 : 48;
    const duration = jackpot ? 2600 : 920;
    // 位移与透明度分开走：位移吃缓出曲线，透明度走线性，免得整段缓动把“完全可见”的区间压到开头几十毫秒。
    const fade = span.animate(
      [{ opacity: .06 }, { opacity: 1, offset: .08 }, { opacity: 1, offset: .72 }, { opacity: 0 }],
      { duration, easing: 'linear' },
    );
    const done = [fade.finished];
    if (!reduced.matches) {
      const motion = span.animate([
        { transform: 'translate(-50%, -50%) scale(.72)' },
        { transform: `translate(calc(-50% + ${drift * .35}px), calc(-50% - ${rise * .35}px)) scale(1.04)`, offset: .22 },
        { transform: `translate(calc(-50% + ${drift * .7}px), calc(-50% - ${rise * .7}px)) scale(1)`, offset: .68 },
        { transform: `translate(calc(-50% + ${drift}px), calc(-50% - ${rise}px)) scale(.98)` },
      ], { duration, easing: 'cubic-bezier(.16,1,.3,1)' });
      done.push(motion.finished);
    }
    Promise.all(done).then(() => span.remove(), () => span.remove());
  }

  function firework(x, y) {
    if (reduced.matches) return;
    const size = Math.min(680, Math.max(400, Math.round(Math.min(innerWidth, innerHeight) * .85)));
    const scale = size / 360;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const canvas = document.createElement('canvas');
    canvas.className = 'social-fireworks';
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    canvas.style.cssText = `left:${x - size / 2}px;top:${y - size / 2}px;width:${size}px;height:${size}px`;
    floats.append(canvas);
    const ctx = canvas.getContext('2d');
    if (!ctx) { canvas.remove(); return; }
    ctx.scale(dpr, dpr);
    const bursts = [
      { start: 0, ox: 0, oy: -38 * scale, count: 68, power: 3.2 * scale, color: '#c99a2e' },
      { start: 140, ox: -62 * scale, oy: 8 * scale, count: 50, power: 2.6 * scale, color: '#c4542a' },
      { start: 290, ox: 58 * scale, oy: -6 * scale, count: 54, power: 2.8 * scale, color: '#2f6f80' },
      { start: 430, ox: -6 * scale, oy: 16 * scale, count: 38, power: 2.3 * scale, color: '#9c3f38' },
    ];
    const sparks = [];
    const started = performance.now();
    let last = started;
    let next = 0;
    function spawn(burst) {
      for (let i = 0; i < burst.count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = burst.power * (.45 + Math.random() * .75);
        sparks.push({
          x: size / 2 + burst.ox, y: size / 2 + burst.oy,
          vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
          life: 0, max: 900 + Math.random() * 560,
          color: FIREWORK_COLORS[(Math.random() * FIREWORK_COLORS.length) | 0],
          width: (1.5 + Math.random() * 1.5) * Math.sqrt(scale),
        });
      }
    }
    function frame(now) {
      if (!canvas.isConnected) return;
      const dt = Math.min(34, now - last);
      last = now;
      const step = dt / 16.67;
      const elapsed = now - started;
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = 'rgba(0,0,0,.14)';
      ctx.fillRect(0, 0, size, size);
      ctx.globalCompositeOperation = 'source-over';
      ctx.lineCap = 'round';
      while (next < bursts.length && elapsed >= bursts[next].start) spawn(bursts[next++]);
      for (const burst of bursts) {
        const age = elapsed - burst.start;
        if (age >= 0 && age < 260) {
          const k = 1 - age / 260;
          ctx.globalAlpha = k * .45;
          ctx.fillStyle = '#fff2c9';
          ctx.beginPath();
          ctx.arc(size / 2 + burst.ox, size / 2 + burst.oy, (7 + 26 * (1 - k)) * scale, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = k * .4;
          ctx.strokeStyle = burst.color;
          ctx.lineWidth = 1.4 * Math.sqrt(scale);
          ctx.beginPath();
          ctx.arc(size / 2 + burst.ox, size / 2 + burst.oy, (18 + 72 * (1 - k)) * scale, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      for (const spark of sparks) {
        if (spark.life >= spark.max) continue;
        const px = spark.x;
        const py = spark.y;
        spark.x += spark.vx * step;
        spark.y += spark.vy * step;
        spark.vx *= .985 ** step;
        spark.vy = spark.vy * .985 ** step + .055 * scale * step;
        spark.life += dt;
        const alpha = Math.max(0, 1 - spark.life / spark.max);
        ctx.strokeStyle = spark.color;
        ctx.globalAlpha = alpha * .2;
        ctx.lineWidth = spark.width * alpha * 3.2 + 1;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(spark.x, spark.y);
        ctx.stroke();
        ctx.globalAlpha = alpha * .95;
        ctx.lineWidth = spark.width * alpha + .5;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(spark.x, spark.y);
        ctx.stroke();
        ctx.fillStyle = spark.color;
        ctx.globalAlpha = alpha * .85;
        ctx.beginPath();
        ctx.arc(spark.x, spark.y, Math.max(.6, spark.width * .85 * alpha), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (elapsed < 2600) requestAnimationFrame(frame);
      else canvas.remove();
    }
    requestAnimationFrame(frame);
  }

  function emitCardBounce(element, { clientX, clientY, strength = 1, isQuake = false } = {}) {
    document.dispatchEvent(new CustomEvent('belate:card-bounce', {
      detail: { element, clientX, clientY, strength, quake: isQuake },
    }));
  }

  function quake() {
    if (reduced.matches) return;
    for (const target of quakeCards) {
      target.classList.remove('card-quake');
      void target.offsetWidth;
      target.classList.add('card-quake');
      const animation = target.getAnimations().find(item => item.animationName === 'card-quake');
      animation?.finished.then(() => target.classList.remove('card-quake'), () => {});
      emitCardBounce(target, { strength: 1.4, isQuake: true });
    }
  }

  function reactToSocialClick(event) {
    const box = event.currentTarget.getBoundingClientRect();
    const x = event.detail ? event.clientX : box.left + box.width / 2;
    const y = event.detail ? event.clientY : box.top + box.height / 2;
    const cardBox = card.getBoundingClientRect();
    const impactX = event.currentTarget === card && event.detail
      ? event.clientX
      : cardBox.left + cardBox.width * (0.24 + Math.random() * 0.52);
    clearTimeout(clickTimer);
    clickTimer = setTimeout(() => { clicks = 0; }, 1600);
    if (++clicks >= 20) {
      clicks = 0;
      clearTimeout(clickTimer);
      floatWord(x, y, '好运+999', true);
      firework(x, y - 34);
      quake();
      return;
    }
    floatWord(x, y, `${SOCIAL_WORDS[(Math.random() * SOCIAL_WORDS.length) | 0]}+1`, false);
    emitCardBounce(card, { clientX: impactX, clientY: y, strength: 1.0, isQuake: false });
  }
  card.addEventListener('click', event => {
    if (!event.target.closest('a, button')) reactToSocialClick(event);
  }, { signal });
  hint.addEventListener('click', reactToSocialClick, { signal });

  // 爱好图组：原比例两端对齐——逐行定高、行内宽=比例×行高（横图行自然少放几张），间隙 8px 配平。
  // 项=裸 img（游戏/烹饪）或 figure（追剧等带名图块），宽都落在项上。
  function layoutShots(panel) {
    const width = panel.clientWidth;
    if (!width) return;
    const gap = parseFloat(getComputedStyle(panel).columnGap);
    const target = width < 520 ? 116 : 168;
    let row = [];
    let ratioSum = 0;
    const rows = [];
    for (const item of panel.children) {
      const img = item.matches('img') ? item : item.querySelector('img');
      if (!img) continue;
      const ratio = Number(img.getAttribute('width')) / Number(img.getAttribute('height')) || 1;
      row.push({ item, img, ratio });
      ratioSum += ratio;
      if (ratioSum * target + gap * (row.length - 1) >= width) {
        rows.push({ items: row, ratio: ratioSum });
        row = [];
        ratioSum = 0;
      }
    }
    if (row.length) rows.push({ items: row, ratio: ratioSum });
    rows.forEach((r, index) => {
      const last = index === rows.length - 1;
      const h = last
        ? Math.min(target, (width - gap * (r.items.length - 1)) / r.ratio)
        : (width - gap * (r.items.length - 1)) / r.ratio;
      for (const { item, img, ratio } of r.items) {
        const w = Math.max(1, ratio * h - .3);
        item.style.width = `${w.toFixed(2)}px`;
        if (item === img) img.style.height = `${h.toFixed(2)}px`;
      }
    });
  }

  const refreshFolds = [...root.querySelectorAll('.hobby-fold')].map(details => {
    const summary = details.firstElementChild;
    const reveal = details.querySelector('.hobby-reveal');
    const shots = reveal.firstElementChild;
    let animation;

    function setIntent(open) {
      summary.setAttribute('aria-expanded', String(open));
      reveal.inert = !open;
    }
    const wantsOpen = () => summary.getAttribute('aria-expanded') === 'true';

    function playFold(open) {
      const from = details.open ? reveal.getBoundingClientRect().height : 0;
      const opacity = details.open ? Number(getComputedStyle(reveal).opacity) : .72;
      animation?.cancel();
      animation = null;
      setIntent(open);
      if (open && !details.open) {
        details.open = true;
        layoutShots(shots);
      }
      const height = shots.offsetHeight;
      const to = open ? height : 0;
      const distance = Math.abs(to - from);
      if (reduced.matches || distance < 1) {
        details.open = open;
        document.dispatchEvent(new Event('belate:layout'));
        return;
      }

      // 翻转时从正在显示的高度与透明度接着走，收起完成后才关闭 details。
      const motion = reveal.animate([
        { height: from + 'px', opacity },
        { height: to + 'px', opacity: open ? 1 : .72 },
      ], {
        duration: 120 + (open ? 260 : 200) * distance / Math.max(from, height, 1),
        easing: 'cubic-bezier(.25,.79,.26,1)',
        fill: 'both',
      });
      animation = motion;
      motion.onfinish = () => {
        if (motion !== animation) return;
        details.open = open;
        animation = null;
        motion.cancel();
        document.dispatchEvent(new Event('belate:layout'));
      };
    }

    function syncNative() {
      if (animation && details.open) return;
      animation?.cancel();
      animation = null;
      setIntent(details.open);
      if (details.open) layoutShots(shots);
    }
    syncNative();
    details.addEventListener('toggle', syncNative, { signal });
    summary.addEventListener('click', event => {
      event.preventDefault();
      playFold(!wantsOpen());
    }, { signal });
    reduced.addEventListener('change', () => {
      if (reduced.matches && animation) playFold(wantsOpen());
    }, { signal });
    signal.addEventListener('abort', () => animation?.cancel(), { once: true });
    return () => {
      if (!details.open) return;
      layoutShots(shots);
      if (animation && wantsOpen()) playFold(true);
    };
  });
  window.addEventListener('resize', () => refreshFolds.forEach(refresh => refresh()), { passive: true, signal });

  return () => {
    settleCard();
    listeners.abort();
    stopStrip();
    stopTyping?.();
    clearTimeout(clickTimer);
    floats.remove();
  };
}
