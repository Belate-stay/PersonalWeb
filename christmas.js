// Belate 圣诞限定装扮引擎：
// 1. 静态融入：顶栏暖光小灯串（带鼠标微风物理摆动与追光波浪）、Belate. 标志立体小圣诞帽、页脚松枝微光；
// 2. 动态随机：右下角 Q 版 3D 互动圣诞树（真实阻尼谐振弹簧摇树 + 4 种防连重随机事件）、高空随机航线 Q 版 3D 圣诞老人驯鹿雪橇 + 降落伞空投盲盒；
// 3. 沉浸交互：3 阶段非线性礼盒拆盒 + Canvas 2D 物理彩屑星雨 + 5 款 Pop Mart 风格 Q 版 3D 手办盲盒收藏架 + Web Audio 轻柔八音盒音效 + WebGL 雪花引擎联动。

import { asset } from './content.js';

const STORAGE_COLL = 'belate-xmas-collection-v1';
const STORAGE_PREFS = 'belate-xmas-prefs-v1';
const reducedMq = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const rand = (lo, hi) => lo + Math.random() * (hi - lo);

// 5 款盲盒 Q 版 3D 手办（按权重随机，点中飞行圣诞老人掉落的高幸运盒会提升 SSR/SR 概率）
const DOLLS = [
  {
    id: 'santa',
    name: '秘境圣诞老人',
    sub: '提着暖光风灯的冬夜派礼人',
    rarity: 'SSR',
    rarityLabel: 'SSR · 秘境限定',
    weight: 10,
    luckyWeight: 26,
    glow: 'rgb(255 196 92 / .56)',
    img: () => asset('xmas-doll-santa.webp'),
  },
  {
    id: 'reindeer',
    name: '围巾小驯鹿',
    sub: '红鼻子自带冬夜导航光环',
    rarity: 'SR',
    rarityLabel: 'SR · 冬夜珍藏',
    weight: 20,
    luckyWeight: 28,
    glow: 'rgb(236 184 86 / .48)',
    img: () => asset('xmas-doll-reindeer.webp'),
  },
  {
    id: 'snowman',
    name: '热可可雪人',
    sub: '捧着棉花糖热饮的针织帽团子',
    rarity: 'R',
    rarityLabel: 'R · 节日手办',
    weight: 24,
    luckyWeight: 16,
    glow: 'rgb(148 206 184 / .42)',
    img: () => asset('xmas-doll-snowman.webp'),
  },
  {
    id: 'ginger',
    name: '糖霜姜饼人',
    sub: '刚出炉带着拐杖糖的脆甜搭子',
    rarity: 'R',
    rarityLabel: 'R · 节日手办',
    weight: 23,
    luckyWeight: 15,
    glow: 'rgb(228 156 102 / .44)',
    img: () => asset('xmas-doll-ginger.webp'),
  },
  {
    id: 'bell',
    name: '冬青铃铛精灵',
    sub: '走一步就会叮当响的暖金小挂件',
    rarity: 'R',
    rarityLabel: 'R · 节日手办',
    weight: 23,
    luckyWeight: 15,
    glow: 'rgb(240 202 110 / .46)',
    img: () => asset('xmas-doll-bell.webp'),
  },
];

// 精选 22 条温暖不套路的圣诞/冬夜祝福签（不重复洗牌池）
const WISHES = [
  '愿你在年末的每一盏屏幕微光里，都能写下让自己心跳加速的新想法。',
  '把这一年的所有小遗憾轻轻放进雪里，明天醒来会有热可可和好运气。',
  'Merry Christmas！愿你的代码一次跑通，镜头里的光影永远温柔。',
  '冬夜很长，但手边的热茶、窗外的雪和心里那点好奇，刚好够照亮整晚。',
  '驯鹿刚从这页上空路过，替你顺手清掉了明年的所有 404 与小焦虑。',
  '祝你在 2026 的尾声，依然保有把“灵光一闪”亲手做成现实的兴致。',
  '雪落下来没有声音，但好运正在来的路上——叮当，请查收。',
  '希望这个冬天，你抬头有漫天星光，低头有热气腾腾的生活。',
  '圣诞老人说：认真记录日常的人，年底都会收到双倍的灵感补给。',
  '哪怕外面寒风呼啸，也总有一处安静的角落为你留着一盏暖灯。',
  '愿新的一年：少一点无意义的赶路，多一点让你眼睛发亮的瞬间。',
  '这份盲盒没有保质期——什么时候觉得累了，随时来摇一摇这棵小树。',
  '铃铛响起来的时候，把还没实现的小心愿也悄悄塞进圣诞袜吧。',
  '冬日的浪漫，大概就是明知雪会融化，还是愿意停下来看它落满枝头。',
  '愿你遇到的每个 Bug 都自己认错，每个深夜灵感都能顺滑落地。',
  '平安夜快乐！不管此刻你在忙什么，别忘了给自己倒一杯热饮。',
  '小雪人托我带句话：慢一点没关系，重要的是一直走在自己喜欢的路上。',
  '祝你在这个圣诞季，被温柔偏爱，也被自己亲手创造的小世界治愈。',
  '从深秋走到初雪，谢谢你路过这里——这份冬夜限定好运送给你。',
  '姜饼人刚烤好，星光刚好亮起，愿你接下来的每一周都甜而不腻。',
  '愿你心里常驻一棵永不熄灯的小圣诞树，随时都能给自己点亮一点光。',
  'Ho Ho Ho！刚刚那阵雪花，是驯鹿掠过屋檐时特意为你抖落的彩蛋。',
];

const TREE_NOTES = [
  '叮当！树梢掉下来一撮金色星尘 ✨',
  '圣诞树轻轻晃了晃，抖落一阵初雪 ❄️',
  '彩灯顺着导航栏跑了一圈～',
  '嘘，好像听见远处驯鹿的铃铛声了！',
  '今天的小幸运正在枝头蓄力中 🎄',
  '摇到好兆头：今晚思路会格外顺畅！',
];

// 洗牌袋：确保短时间内绝不连续重复同一条祝福或同一个效果
function createShuffleBag(items) {
  let bag = [];
  let last = null;
  return () => {
    if (!bag.length) {
      bag = [...items];
      for (let i = bag.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [bag[i], bag[j]] = [bag[j], bag[i]];
      }
      if (bag.length > 1 && bag[bag.length - 1] === last) {
        [bag[0], bag[bag.length - 1]] = [bag[bag.length - 1], bag[0]];
      }
    }
    last = bag.pop();
    return last;
  };
}

// ===== 轻量程序化 Web Audio 八音盒 / 铃铛合成器（零音频文件，仅在用户主动点击时轻柔发声） =====
let audioCtx = null;
function playChime(type, muted) {
  if (muted || reducedMq.matches) return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    const now = audioCtx.currentTime;
    const seqs = {
      tree: [659.25, 783.99, 1046.5],           // E5 G5 C6
      hat:  [880.0, 1174.66],                   // A5 D6
      santa: [523.25, 659.25, 783.99, 1046.5],  // C5 E5 G5 C6
      unboxR: [523.25, 659.25, 783.99],
      unboxSR: [523.25, 659.25, 783.99, 987.77, 1046.5],
      unboxSSR: [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98],
    };
    const notes = seqs[type] || seqs.tree;
    notes.forEach((freq, idx) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      const t0 = now + idx * 0.068;
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(0.048, t0 + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.42);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.44);
    });
  } catch {}
}

// ===== 高帧率 Canvas 2D 物理彩屑 / 星尘引擎（无外部依赖，惰性启停零空闲开销） =====
function createFxCanvas() {
  const canvas = document.createElement('canvas');
  canvas.className = 'xmas-fx-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.append(canvas);
  const ctx = canvas.getContext('2d');
  const particles = [];
  let raf = 0;
  let lastT = 0;
  let dpr = 1;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(innerWidth * dpr);
    canvas.height = Math.round(innerHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize, { passive: true });

  function drawStar(x, y, r, rot, color, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      ctx.lineTo(Math.cos(a + Math.PI / 4) * r * 0.36, Math.sin(a + Math.PI / 4) * r * 0.36);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function step(now) {
    const dt = lastT ? Math.min(0.05, (now - lastT) / 1000) : 0.016;
    lastT = now;
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.age += dt;
      if (p.age >= p.life) {
        particles.splice(i, 1);
        continue;
      }
      p.vx *= Math.pow(p.drag, dt * 60);
      p.vy = p.vy * Math.pow(p.drag, dt * 60) + p.gravity * dt;
      p.x += (p.vx + Math.sin(p.age * p.flutterFreq + p.phase) * p.flutterAmp) * dt;
      p.y += p.vy * dt;
      p.rot += p.vrot * dt;
      p.tilt += p.vtilt * dt;

      const t = p.age / p.life;
      const alpha = (1 - t * t) * p.alpha;
      if (p.shape === 'star') {
        drawStar(p.x, p.y, p.size * (1 - t * 0.3), p.rot, p.color, alpha);
      } else if (p.shape === 'dot') {
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else {
        // 3D 翻转彩带纸片
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.scale(1, Math.cos(p.tilt));
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size * 0.5, -p.size * 0.28, p.size, p.size * 0.56);
        ctx.restore();
      }
    }
    if (particles.length) {
      raf = requestAnimationFrame(step);
    } else {
      raf = 0;
      lastT = 0;
      ctx.clearRect(0, 0, innerWidth, innerHeight);
    }
  }

  function kick() {
    if (!raf && !reducedMq.matches) raf = requestAnimationFrame(step);
  }

  function burst(x, y, {
    count = 36,
    colors = ['#f6d276', '#d9534f', '#5ca67e', '#fff4d6', '#e8a248'],
    spread = Math.PI * 2,
    angle = -Math.PI / 2,
    speedMin = 120,
    speedMax = 420,
    gravity = 560,
    lifeMin = 0.75,
    lifeMax = 1.65,
    shapes = ['ribbon', 'star', 'dot'],
  } = {}) {
    if (reducedMq.matches) return;
    for (let i = 0; i < count; i++) {
      const a = angle + rand(-spread * 0.5, spread * 0.5);
      const spd = rand(speedMin, speedMax);
      particles.push({
        x: x + rand(-6, 6),
        y: y + rand(-6, 6),
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        gravity,
        drag: rand(0.955, 0.982),
        flutterFreq: rand(4, 9),
        flutterAmp: rand(12, 42),
        phase: rand(0, Math.PI * 2),
        size: rand(5.5, 11.5),
        rot: rand(0, Math.PI * 2),
        vrot: rand(-7, 7),
        tilt: rand(0, Math.PI * 2),
        vtilt: rand(6, 13),
        color: colors[Math.floor(Math.random() * colors.length)],
        shape: shapes[Math.floor(Math.random() * shapes.length)],
        alpha: rand(0.82, 1),
        age: 0,
        life: rand(lifeMin, lifeMax),
      });
    }
    if (particles.length > 420) particles.splice(0, particles.length - 420);
    kick();
  }

  function trailSpark(x, y) {
    if (reducedMq.matches) return;
    particles.push({
      x: x + rand(-8, 8),
      y: y + rand(-6, 6),
      vx: rand(-26, 26),
      vy: rand(12, 44),
      gravity: 65,
      drag: 0.97,
      flutterFreq: 5,
      flutterAmp: 10,
      phase: rand(0, 6.28),
      size: rand(3.5, 7.5),
      rot: rand(0, 3.14),
      vrot: rand(-3, 3),
      tilt: 0,
      vtilt: 0,
      color: Math.random() < 0.72 ? '#ffe394' : '#fffaf0',
      shape: Math.random() < 0.55 ? 'star' : 'dot',
      alpha: rand(0.7, 0.96),
      age: 0,
      life: rand(0.55, 1.1),
    });
    kick();
  }

  return {
    burst,
    trailSpark,
    destroy() {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      canvas.remove();
    },
  };
}

// ===== 1. 顶栏暖光灯串（带鼠标轻拂微晃 & 追光波浪） =====
function mountHeaderGarland() {
  const header = document.querySelector('.site-header');
  if (!header) return { wave() {}, destroy() {} };

  const garland = document.createElement('div');
  garland.className = 'xmas-garland';
  garland.setAttribute('aria-hidden', 'true');

  const palette = [
    ['#f7d67e', 'rgb(247 214 126 / .62)'],
    ['#f0a454', 'rgb(240 164 84 / .58)'],
    ['#dd605b', 'rgb(221 96 91 / .56)'],
    ['#74c99b', 'rgb(116 201 155 / .54)'],
  ];

  let bulbs = [];
  let wireSvg = null;

  function build() {
    garland.innerHTML = '';
    bulbs = [];
    const W = Math.max(320, header.clientWidth || innerWidth);
    const count = clamp(Math.round(W / 92), 7, 17);
    const segW = W / count;

    wireSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    wireSvg.setAttribute('class', 'xmas-garland-wire');
    wireSvg.setAttribute('viewBox', `0 0 ${W} 18`);
    wireSvg.setAttribute('preserveAspectRatio', 'none');
    let d = `M 0 1`;
    for (let i = 0; i < count; i++) {
      const x1 = i * segW;
      const x2 = (i + 1) * segW;
      const xm = (x1 + x2) * 0.5;
      const sag = i % 2 === 0 ? 11.5 : 9.5;
      d += ` Q ${xm.toFixed(1)} ${sag.toFixed(1)} ${x2.toFixed(1)} 1`;

      const [color, glow] = palette[(i + Math.floor(i / 4)) % palette.length];
      const b = document.createElement('span');
      b.className = 'xmas-bulb';
      b.style.setProperty('--bx', `${((xm / W) * 100).toFixed(2)}%`);
      b.style.setProperty('--by', `${(sag * 0.52).toFixed(1)}px`);
      b.style.setProperty('--bc', color);
      b.style.setProperty('--bglow', glow);
      b.style.setProperty('--bdur', `${rand(2.7, 4.9).toFixed(2)}s`);
      b.style.setProperty('--bdel', `${rand(-4.5, 0).toFixed(2)}s`);
      b.dataset.cx = String(xm);
      garland.append(b);
      bulbs.push(b);
    }
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', d);
    wireSvg.append(path);
    garland.prepend(wireSvg);
  }

  header.append(garland);
  build();

  let resizeTimer = 0;
  const onResize = () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(build, 180);
  };
  window.addEventListener('resize', onResize, { passive: true });

  // 鼠标滑过顶栏时，附近灯泡如微风拂过般轻晃
  let lastPx = null;
  const onMove = e => {
    if (reducedMq.matches) return;
    const vx = lastPx == null ? 0 : clamp(e.clientX - lastPx, -28, 28);
    lastPx = e.clientX;
    for (const b of bulbs) {
      const dist = Math.abs(e.clientX - Number(b.dataset.cx));
      if (dist < 82) {
        const k = 1 - dist / 82;
        const deg = clamp(vx * 0.85 * k, -18, 18);
        b.style.setProperty('--sway', `${deg.toFixed(1)}deg`);
        b.classList.add('is-breeze');
        clearTimeout(b._t);
        b._t = setTimeout(() => {
          b.style.setProperty('--sway', '0deg');
          b.classList.remove('is-breeze');
        }, 360);
      }
    }
  };
  header.addEventListener('pointermove', onMove, { passive: true });

  function wave() {
    bulbs.forEach((b, idx) => {
      const delay = (bulbs.length - 1 - idx) * 42;
      setTimeout(() => {
        b.classList.add('is-wave');
        b.style.setProperty('--sway', idx % 2 === 0 ? '11deg' : '-11deg');
        setTimeout(() => {
          b.classList.remove('is-wave');
          b.style.setProperty('--sway', '0deg');
        }, 420);
      }, delay);
    });
  }

  return {
    wave,
    destroy() {
      window.removeEventListener('resize', onResize);
      header.removeEventListener('pointermove', onMove);
      garland.remove();
    },
  };
}

// ===== 2. Belate. 标志上的立体 Q 版小圣诞帽 =====
function mountWordmarkHat(fx, isMuted) {
  const wordmark = document.querySelector('.site-header .wordmark');
  if (!wordmark) return () => {};

  const hat = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  hat.setAttribute('class', 'xmas-hat');
  hat.setAttribute('viewBox', '0 0 32 28');
  hat.setAttribute('aria-hidden', 'true');
  hat.innerHTML = `
    <defs>
      <linearGradient id="xmasHatRed" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#e24a48"/>
        <stop offset="65%" stop-color="#b92a2c"/>
        <stop offset="100%" stop-color="#8b1d20"/>
      </linearGradient>
    </defs>
    <path d="M5 20 C7 8, 16 3, 25 8 C23 11, 22 15, 23 19 Z" fill="url(#xmasHatRed)"/>
    <path d="M23 7 C27 8, 29 12, 27 16" fill="none" stroke="#b92a2c" stroke-width="4.2" stroke-linecap="round"/>
    <circle cx="27.5" cy="17.5" r="3.4" fill="#fffaf2" stroke="#e4dac8" stroke-width=".6"/>
    <rect x="2.5" y="18.2" width="22.5" height="6.2" rx="3.1" fill="#fffaf2" stroke="#e4dac8" stroke-width=".6"/>
  `;
  wordmark.append(hat);

  const onClick = () => {
    wordmark.classList.remove('is-xmas-bob');
    void wordmark.offsetWidth;
    wordmark.classList.add('is-xmas-bob');
    const r = wordmark.getBoundingClientRect();
    fx.burst(r.left + 12, r.top + 8, {
      count: 14,
      colors: ['#ffe28a', '#fffaf0', '#e35652'],
      speedMin: 60,
      speedMax: 190,
      gravity: 340,
      lifeMin: 0.45,
      lifeMax: 0.9,
      shapes: ['star', 'dot'],
    });
    playChime('hat', isMuted());
  };
  wordmark.addEventListener('click', onClick);
  return () => {
    wordmark.removeEventListener('click', onClick);
    hat.remove();
  };
}

// ===== 3. 页脚冬夜松枝与微星点缀 =====
function mountFooterTrim() {
  const footer = document.querySelector('.site-footer');
  if (!footer) return () => {};
  const trim = document.createElement('div');
  trim.className = 'xmas-footer-trim';
  trim.setAttribute('aria-hidden', 'true');
  trim.innerHTML = '<i></i><span>✦ MERRY CHRISTMAS · WINTER 2026 ✦</span><i></i>';
  footer.prepend(trim);
  return () => trim.remove();
}

// ===== 4. 主入口：组装全站圣诞装扮与交互系统 =====
export function initChristmas() {
  const prefs = (() => {
    try { return JSON.parse(localStorage.getItem(STORAGE_PREFS) || '{}'); } catch { return {}; }
  })();
  let muted = Boolean(prefs.muted);
  let collapsed = Boolean(prefs.collapsed);
  const savePrefs = () => {
    try { localStorage.setItem(STORAGE_PREFS, JSON.stringify({ muted, collapsed })); } catch {}
  };

  const collection = new Set((() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_COLL) || '[]');
      return Array.isArray(saved) ? saved : [];
    } catch { return []; }
  })());
  const saveCollection = () => {
    try { localStorage.setItem(STORAGE_COLL, JSON.stringify([...collection])); } catch {}
  };

  const nextWish = createShuffleBag(WISHES);
  const nextTreeNote = createShuffleBag(TREE_NOTES);
  const fx = createFxCanvas();
  const garland = mountHeaderGarland();
  const stopHat = mountWordmarkHat(fx, () => muted);
  const stopFooter = mountFooterTrim();

  // ---- 右下角 Q 版 3D 互动圣诞树 ----
  const corner = document.createElement('aside');
  corner.className = 'xmas-corner' + (collapsed ? ' is-collapsed' : '');
  corner.setAttribute('aria-label', '圣诞限定互动');

  const bubble = document.createElement('div');
  bubble.className = 'xmas-bubble';
  bubble.setAttribute('role', 'status');
  bubble.setAttribute('aria-live', 'polite');

  const stageRow = document.createElement('div');
  stageRow.className = 'xmas-stage-row';

  const treeBtn = document.createElement('button');
  treeBtn.type = 'button';
  treeBtn.className = 'xmas-tree-btn';
  treeBtn.setAttribute('aria-label', '摇一摇圣诞树触发随机惊喜');
  treeBtn.title = '点我摇树，掉落随机圣诞惊喜';
  treeBtn.innerHTML = `
    <img class="xmas-tree-img" src="${asset('xmas-tree.webp')}" alt="" draggable="false" decoding="async">
    <span class="xmas-tree-lights" aria-hidden="true">
      <i class="star" style="--lx:50%;--ly:12%;--td:2.1s;--tl:-.4s"></i>
      <i style="--lx:39%;--ly:35%;--lc:#ffe084;--td:2.6s;--tl:-.9s"></i>
      <i style="--lx:63%;--ly:39%;--lc:#ff8a7a;--td:2.9s;--tl:-1.5s"></i>
      <i style="--lx:32%;--ly:53%;--lc:#ff8a7a;--td:2.3s;--tl:-.2s"></i>
      <i style="--lx:55%;--ly:55%;--lc:#fff2b8;--td:3.1s;--tl:-2.1s"></i>
      <i style="--lx:41%;--ly:69%;--lc:#8be3b5;--td:2.7s;--tl:-1.2s"></i>
      <i style="--lx:67%;--ly:67%;--lc:#ffe084;--td:2.5s;--tl:-.6s"></i>
    </span>
  `;

  // 树旁常驻/掉落的礼盒按钮（初始带呼吸提示，方便访客一眼发现盲盒）
  const giftBtn = document.createElement('button');
  giftBtn.type = 'button';
  giftBtn.className = 'xmas-gift-drop is-idle';
  giftBtn.setAttribute('aria-label', '拆开圣诞礼物盲盒');
  giftBtn.title = '拆开圣诞礼物盲盒';
  giftBtn.innerHTML = `<img src="${asset('xmas-gift.webp')}" alt="" draggable="false" decoding="async">`;

  stageRow.append(giftBtn, treeBtn);

  const controls = document.createElement('div');
  controls.className = 'xmas-controls';
  const muteBtn = document.createElement('button');
  muteBtn.type = 'button';
  muteBtn.className = 'xmas-mini-btn';
  const toggleBtn = document.createElement('button');
  toggleBtn.type = 'button';
  toggleBtn.className = 'xmas-mini-btn';

  function syncControlLabels() {
    muteBtn.textContent = muted ? '🔇' : '🔔';
    muteBtn.title = muted ? '开启圣诞八音盒音效' : '静音圣诞音效';
    muteBtn.setAttribute('aria-label', muteBtn.title);
    toggleBtn.textContent = collapsed ? '🎄 展开' : '收起';
    toggleBtn.title = collapsed ? '展开圣诞树与盲盒' : '暂时收起右下角圣诞树';
    corner.classList.toggle('is-collapsed', collapsed);
  }
  syncControlLabels();
  controls.append(muteBtn, toggleBtn);
  corner.append(bubble, stageRow, controls);
  document.body.append(corner);

  let bubbleTimer = 0;
  function showBubble(text, ms = 3600) {
    bubble.textContent = text;
    bubble.classList.add('is-open');
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => bubble.classList.remove('is-open'), ms);
  }

  muteBtn.addEventListener('click', () => {
    muted = !muted;
    savePrefs();
    syncControlLabels();
    if (!muted) playChime('hat', false);
  });

  toggleBtn.addEventListener('click', () => {
    collapsed = !collapsed;
    savePrefs();
    syncControlLabels();
  });

  // ---- 真实阻尼谐振弹簧摇树动画 ----
  let treeShakeRaf = 0;
  function shakeTreeSpring(intensity = 1) {
    if (reducedMq.matches) return;
    if (treeShakeRaf) cancelAnimationFrame(treeShakeRaf);
    const dir = Math.random() < 0.5 ? 1 : -1;
    const amp = rand(10.5, 15.5) * intensity * dir;
    const omega = rand(19, 24);
    const damp = 4.6;
    const t0 = performance.now();
    const tick = now => {
      const t = (now - t0) / 1000;
      const env = Math.exp(-damp * t);
      if (env < 0.015 || t > 1.4) {
        treeBtn.style.transform = '';
        treeShakeRaf = 0;
        return;
      }
      const angle = amp * env * Math.sin(omega * t);
      const squash = 1 + 0.055 * env * Math.cos(omega * t);
      treeBtn.style.transform = `rotate(${angle.toFixed(2)}deg) scale(${squash.toFixed(3)}, ${(2 - squash).toFixed(3)})`;
      treeShakeRaf = requestAnimationFrame(tick);
    };
    treeShakeRaf = requestAnimationFrame(tick);
  }

  // ---- 礼盒抛物线弹跳落地动画 ----
  let giftBounceRaf = 0;
  function bounceGiftFromTree() {
    if (reducedMq.matches) return;
    if (giftBounceRaf) cancelAnimationFrame(giftBounceRaf);
    giftBtn.classList.remove('is-idle');
    const t0 = performance.now();
    const dur = 0.78;
    const tick = now => {
      const u = clamp((now - t0) / (dur * 1000), 0, 1);
      // 从树冠向右下方抛出并经历两次阻尼弹跳
      const x = (1 - u) * 62;
      let y = 0;
      let sx = 1;
      let sy = 1;
      if (u < 0.58) {
        const k = u / 0.58;
        y = -Math.sin(k * Math.PI) * 78 - (1 - k) * 32;
      } else if (u < 0.84) {
        const k = (u - 0.58) / 0.26;
        y = -Math.sin(k * Math.PI) * 24;
        if (k < 0.2) { sx = 1.15; sy = 0.85; }
      } else {
        const k = (u - 0.84) / 0.16;
        y = -Math.sin(k * Math.PI) * 7;
        if (k < 0.3) { sx = 1.07; sy = 0.93; }
      }
      const rot = (1 - u) * -22;
      giftBtn.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${rot.toFixed(1)}deg) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;
      if (u < 1) {
        giftBounceRaf = requestAnimationFrame(tick);
      } else {
        giftBtn.style.transform = '';
        giftBtn.classList.add('is-idle');
        giftBounceRaf = 0;
      }
    };
    giftBounceRaf = requestAnimationFrame(tick);
  }

  // ---- 盲盒抽奖（加权随机 + 幸运加成 + 3阶段非线性拆盒弹窗） ----
  let activeModal = null;
  function pickDoll(lucky = false) {
    // 稍微照顾尚未收集的角色（增加 25% 权重，避免访客一直抽重复）
    const weights = DOLLS.map(d => {
      const base = lucky ? d.luckyWeight : d.weight;
      return collection.has(d.id) ? base : base * 1.28;
    });
    const total = weights.reduce((a, b) => a + b, 0);
    let r = Math.random() * total;
    for (let i = 0; i < DOLLS.length; i++) {
      r -= weights[i];
      if (r <= 0) return DOLLS[i];
    }
    return DOLLS[DOLLS.length - 1];
  }

  function closeModal() {
    if (!activeModal) return;
    const m = activeModal;
    activeModal = null;
    m.classList.remove('is-open');
    document.removeEventListener('keydown', m._onKey);
    setTimeout(() => m.remove(), 260);
  }

  function openBlindBox({ lucky = false } = {}) {
    closeModal();
    const doll = pickDoll(lucky);
    const wish = nextWish();
    const isNew = !collection.has(doll.id);

    const modal = document.createElement('div');
    modal.className = 'xmas-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', '圣诞礼物盲盒');

    const rarityClass = doll.rarity === 'SSR' ? 'ssr' : doll.rarity === 'SR' ? 'sr' : 'r';
    const shelfHtml = () => DOLLS.map(d => {
      const unlocked = collection.has(d.id);
      const isCur = d.id === doll.id;
      return `<span class="xmas-shelf-slot ${unlocked ? '' : 'is-locked'} ${isCur ? 'is-current' : ''}" title="${unlocked ? d.name : '未解锁盲盒角色'}"><img src="${d.img()}" alt=""></span>`;
    }).join('');

    modal.innerHTML = `
      <div class="xmas-modal-card" style="--rarity-glow:${doll.glow}">
        <button type="button" class="xmas-modal-close" aria-label="关闭">×</button>
        <div class="xmas-stage is-shaking">
          <div class="xmas-stage-glow" aria-hidden="true"></div>
          <img class="xmas-unbox-gift" src="${asset('xmas-gift.webp')}" alt="正在拆开礼物盒" draggable="false">
          <div class="xmas-doll-wrap" hidden>
            <img class="xmas-doll-img" src="${doll.img()}" alt="${doll.name}" draggable="false">
          </div>
        </div>
        <div class="xmas-reveal-copy" style="opacity:0;transform:translateY(10px);transition:opacity .42s ease, transform .48s cubic-bezier(.22,1.28,.36,1)">
          <span class="xmas-rarity xmas-rarity--${rarityClass}">${doll.rarityLabel}${isNew ? ' · 新解锁' : ''}</span>
          <h3 class="xmas-doll-title">${doll.name}</h3>
          <p class="xmas-doll-sub">${doll.sub}${lucky ? ' · 圣诞老人空投幸运加成' : ''}</p>
          <p class="xmas-wish-box">${wish}</p>
          <div class="xmas-shelf" aria-label="盲盒收藏进度"></div>
          <div class="xmas-modal-actions">
            <button type="button" class="xmas-btn xmas-btn--primary" data-unbox-again>再拆一个盲盒</button>
            <button type="button" class="xmas-btn" data-unbox-close>收下祝福</button>
          </div>
        </div>
      </div>
    `;

    const card = modal.querySelector('.xmas-modal-card');
    const stage = modal.querySelector('.xmas-stage');
    const giftImg = modal.querySelector('.xmas-unbox-gift');
    const dollWrap = modal.querySelector('.xmas-doll-wrap');
    const copy = modal.querySelector('.xmas-reveal-copy');
    const shelf = modal.querySelector('.xmas-shelf');

    document.body.append(modal);
    activeModal = modal;
    requestAnimationFrame(() => modal.classList.add('is-open'));

    // 卡片 3D 微微跟随指针倾斜
    const onCardMove = e => {
      if (reducedMq.matches) return;
      const r = card.getBoundingClientRect();
      const nx = clamp((e.clientX - r.left) / r.width - 0.5, -0.5, 0.5);
      const ny = clamp((e.clientY - r.top) / r.height - 0.5, -0.5, 0.5);
      card.style.transform = `perspective(900px) rotateY(${(nx * 7).toFixed(2)}deg) rotateX(${(-ny * 6).toFixed(2)}deg)`;
    };
    const onCardLeave = () => { card.style.transform = ''; };
    card.addEventListener('pointermove', onCardMove);
    card.addEventListener('pointerleave', onCardLeave);

    modal._onKey = e => { if (e.key === 'Escape') closeModal(); };
    document.addEventListener('keydown', modal._onKey);
    modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });
    modal.querySelector('.xmas-modal-close').addEventListener('click', closeModal);
    modal.querySelector('[data-unbox-close]').addEventListener('click', closeModal);
    modal.querySelector('[data-unbox-again]').addEventListener('click', () => openBlindBox({ lucky: false }));

    const reveal = () => {
      if (activeModal !== modal) return;
      collection.add(doll.id);
      saveCollection();
      shelf.innerHTML = shelfHtml();
      giftImg.hidden = true;
      dollWrap.hidden = false;
      stage.classList.remove('is-shaking');
      stage.classList.add('is-revealed');
      copy.style.opacity = '1';
      copy.style.transform = 'translateY(0)';

      // 爆裂彩屑与星雨（稀有度越高越盛大）
      const sr = stage.getBoundingClientRect();
      const cx = sr.left + sr.width * 0.5;
      const cy = sr.top + sr.height * 0.48;
      const paletteByRarity = {
        SSR: ['#ffe182', '#ff645e', '#fff8e2', '#f4a83b', '#7be3b5'],
        SR:  ['#f7d374', '#a5d8f3', '#fff7e0', '#e5a446'],
        R:   ['#f2cc6c', '#d85552', '#5ca67e', '#fff6e4'],
      };
      fx.burst(cx, cy, {
        count: doll.rarity === 'SSR' ? 88 : doll.rarity === 'SR' ? 62 : 44,
        colors: paletteByRarity[doll.rarity],
        speedMin: 140,
        speedMax: doll.rarity === 'SSR' ? 540 : 420,
        gravity: 480,
        lifeMin: 0.9,
        lifeMax: 1.9,
      });
      document.dispatchEvent(new CustomEvent('belate:xmas-burst', { detail: { x: cx, y: cy, strength: doll.rarity === 'SSR' ? 1.5 : 1.0 } }));
      playChime(doll.rarity === 'SSR' ? 'unboxSSR' : doll.rarity === 'SR' ? 'unboxSR' : 'unboxR', muted);

      if (collection.size === DOLLS.length && isNew) {
        setTimeout(() => showBubble('🎉 全套 5 款冬夜盲盒手办已集齐！圣诞快乐！', 5200), 650);
      }
    };

    if (reducedMq.matches) {
      reveal();
    } else {
      setTimeout(reveal, 510);
    }
  }

  giftBtn.addEventListener('click', () => openBlindBox({ lucky: false }));

  // ---- 随机空降：Q 版 3D 圣诞老人驯鹿雪橇 + 降落伞空投礼盒 ----
  const sky = document.createElement('div');
  sky.className = 'xmas-sky-layer';
  document.body.append(sky);

  let sleighActive = false;
  let sleighTimer = 0;

  function dropParachuteGift(startX, startY, { lucky = false } = {}) {
    if (reducedMq.matches) return;
    const drop = document.createElement('button');
    drop.type = 'button';
    drop.className = 'xmas-airdrop';
    drop.setAttribute('aria-label', '接住圣诞老人空投的礼物盲盒');
    drop.innerHTML = `
      <svg class="xmas-airdrop-chute" viewBox="0 0 60 40" aria-hidden="true">
        <path d="M6 22 C10 2, 50 2, 54 22 Z" fill="#c93a3c" stroke="#fff5e4" stroke-width="1.2"/>
        <path d="M18 22 C20 5, 40 5, 42 22 Z" fill="#fff6e6" opacity=".92"/>
        <path d="M9 22 L27 38 M20 22 L29 38 M40 22 L31 38 M51 22 L33 38" stroke="#d8c39e" stroke-width="1.1"/>
      </svg>
      <img class="xmas-airdrop-box" src="${asset('xmas-gift.webp')}" alt="" draggable="false">
      <span class="xmas-airdrop-tag">${lucky ? '★ 幸运空投' : '点我拆盒'}</span>
    `;
    sky.append(drop);

    const targetY = innerHeight - (innerWidth <= 760 ? 116 : 138);
    const xBase = clamp(startX, 46, innerWidth - 110);
    let y = startY;
    const vy = rand(56, 76);
    const swingFreq = rand(2.1, 3.0);
    const swingAmp = rand(18, 30);
    const phase = rand(0, Math.PI * 2);
    const t0 = performance.now();
    let landedAt = 0;
    let alive = true;
    let raf = 0;

    const cleanup = () => {
      alive = false;
      if (raf) cancelAnimationFrame(raf);
      drop.remove();
    };

    drop.addEventListener('click', e => {
      e.stopPropagation();
      const r = drop.getBoundingClientRect();
      fx.burst(r.left + r.width / 2, r.top + r.height / 2, { count: 24, speedMin: 90, speedMax: 280 });
      cleanup();
      openBlindBox({ lucky });
    });

    const tick = now => {
      if (!alive) return;
      const t = (now - t0) / 1000;
      if (y < targetY) {
        y = Math.min(targetY, startY + vy * t);
        const sway = Math.sin(t * swingFreq + phase);
        const x = clamp(xBase + sway * swingAmp, 16, innerWidth - 76);
        drop.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${(-sway * 11).toFixed(1)}deg)`;
      } else {
        if (!landedAt) {
          landedAt = now;
          drop.querySelector('.xmas-airdrop-chute')?.remove();
        }
        const idleT = (now - landedAt) / 1000;
        const bob = Math.sin(idleT * 3.2) * 3;
        drop.style.transform = `translate(${xBase.toFixed(1)}px, ${(targetY + bob).toFixed(1)}px)`;
        if (idleT > 24) {
          drop.style.transition = 'opacity .6s ease';
          drop.style.opacity = '0';
          setTimeout(cleanup, 620);
          return;
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  }

  function launchSantaFlyby({ manual = false } = {}) {
    if (sleighActive || reducedMq.matches || document.hidden || document.querySelector('dialog[open]')) return false;
    sleighActive = true;

    const dir = Math.random() < 0.5 ? 1 : -1; // 1: 左→右, -1: 右→左
    const W = innerWidth;
    const H = innerHeight;
    const baseY = H * rand(0.09, 0.21);
    const waveAmp = rand(18, 34);
    const waveCycles = rand(1.4, 2.3);
    const phase = rand(0, Math.PI * 2);
    const duration = rand(7.8, 10.6); // 悠闲丝滑不匆忙
    const startX = dir === 1 ? -210 : W + 40;
    const endX = dir === 1 ? W + 40 : -210;
    const willAirdrop = manual || Math.random() < 0.58;
    const airdropAt = rand(0.28, 0.72);
    let dropped = false;
    let boosted = false;

    const sleigh = document.createElement('button');
    sleigh.type = 'button';
    sleigh.className = 'xmas-sleigh';
    sleigh.setAttribute('aria-label', '点击飞行中的圣诞老人领取幸运盲盒');
    sleigh.title = '点我接住圣诞老人的幸运礼物！';
    sleigh.innerHTML = `<img src="${asset('xmas-sleigh.webp')}" alt="圣诞老人驯鹿雪橇" draggable="false">`;
    sky.append(sleigh);

    const t0 = performance.now();
    let lastSpark = 0;

    sleigh.addEventListener('click', e => {
      e.stopPropagation();
      if (boosted) return;
      boosted = true;
      const r = sleigh.getBoundingClientRect();
      const cx = r.left + r.width * 0.5;
      const cy = r.top + r.height * 0.55;
      fx.burst(cx, cy, { count: 34, colors: ['#ffe38d', '#ff6d66', '#fffaf0', '#79d9a4'], speedMin: 110, speedMax: 340 });
      document.dispatchEvent(new CustomEvent('belate:xmas-burst', { detail: { x: cx, y: cy, strength: 1.25 } }));
      playChime('santa', muted);
      showBubble('Ho Ho Ho！圣诞老人为你空投了一份高幸运盲盒 ✨', 4200);
      if (!dropped) {
        dropped = true;
        dropParachuteGift(cx - 26, cy + 12, { lucky: true });
      }
    });

    const tick = now => {
      const raw = clamp((now - t0) / (duration * 1000), 0, 1);
      // 非线性缓动：起飞轻盈加速，中段优雅滑翔，离场利落提速
      const eased = raw < 0.5
        ? 0.5 * Math.pow(raw * 2, 1.18)
        : 1 - 0.5 * Math.pow((1 - raw) * 2, 1.18);
      const x = startX + (endX - startX) * eased;
      const waveArg = raw * Math.PI * 2 * waveCycles + phase;
      const y = baseY + Math.sin(waveArg) * waveAmp + (boosted ? -Math.sin(clamp((raw - 0.1) * 4, 0, Math.PI)) * 18 : 0);
      const slope = Math.cos(waveArg) * waveAmp * waveCycles * 0.045;
      const pitch = clamp(slope * dir, -11, 11);

      sleigh.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scaleX(${dir}) rotate(${pitch.toFixed(1)}deg)`;

      // 尾部金色星尘尾迹
      if (now - lastSpark > 55) {
        lastSpark = now;
        const tailX = dir === 1 ? x + 22 : x + sleigh.offsetWidth - 22;
        fx.trailSpark(tailX, y + sleigh.offsetHeight * 0.62);
      }

      if (willAirdrop && !dropped && raw >= airdropAt) {
        dropped = true;
        dropParachuteGift(x + sleigh.offsetWidth * 0.45, y + sleigh.offsetHeight * 0.72, { lucky: manual });
      }

      if (raw < 1) {
        requestAnimationFrame(tick);
      } else {
        sleigh.remove();
        sleighActive = false;
        scheduleNextSanta();
      }
    };
    requestAnimationFrame(tick);
    return true;
  }

  function scheduleNextSanta(initial = false) {
    clearTimeout(sleighTimer);
    if (reducedMq.matches) return;
    const waitMs = initial ? rand(18000, 34000) : rand(65000, 125000);
    sleighTimer = setTimeout(() => {
      if (!launchSantaFlyby({ manual: false })) scheduleNextSanta(false);
    }, waitMs);
  }
  scheduleNextSanta(true);

  // ---- 点击圣诞树：防连重随机多态交互 ----
  let lastTreeOutcome = '';
  treeBtn.addEventListener('click', () => {
    const r = treeBtn.getBoundingClientRect();
    const cx = r.left + r.width * 0.5;
    const cy = r.top + r.height * 0.42;

    shakeTreeSpring(1.1);
    document.dispatchEvent(new CustomEvent('belate:xmas-burst', { detail: { x: cx, y: cy, strength: 1.1 } }));
    playChime('tree', muted);

    // 4 种逻辑合理的随机结果，避免连续重复
    const pool = [
      { id: 'drop_gift', weight: 38 },
      { id: 'light_wave', weight: 24 },
      { id: 'snow_sparkle', weight: 20 },
      { id: 'summon_santa', weight: sleighActive ? 0 : 18 },
    ].filter(o => o.weight > 0 && o.id !== lastTreeOutcome);

    const sum = pool.reduce((s, o) => s + o.weight, 0);
    let pick = Math.random() * sum;
    let outcome = pool[0].id;
    for (const o of pool) {
      pick -= o.weight;
      if (pick <= 0) { outcome = o.id; break; }
    }
    lastTreeOutcome = outcome;

    if (outcome === 'drop_gift') {
      bounceGiftFromTree();
      fx.burst(cx, cy, { count: 22, colors: ['#ffe28a', '#d9534f', '#66b88b'], speedMin: 80, speedMax: 250 });
      showBubble('叮当～树下滚出一个新礼物盲盒，点左边礼盒拆开看看 🎁');
    } else if (outcome === 'light_wave') {
      treeBtn.classList.add('is-wave');
      garland.wave();
      setTimeout(() => treeBtn.classList.remove('is-wave'), 1200);
      fx.burst(cx, r.top + 14, { count: 18, colors: ['#fff4c4', '#ffd36b'], speedMin: 70, speedMax: 210, shapes: ['star', 'dot'] });
      showBubble(nextTreeNote());
    } else if (outcome === 'snow_sparkle') {
      fx.burst(cx, r.top + 18, {
        count: 42,
        colors: ['#ffe182', '#d9534f', '#5fb384', '#fffaf0'],
        spread: Math.PI * 1.1,
        angle: -Math.PI * 0.62,
        speedMin: 140,
        speedMax: 390,
      });
      showBubble(nextWish(), 4600);
    } else if (outcome === 'summon_santa') {
      fx.burst(cx, r.top + 12, { count: 24, colors: ['#ffe596', '#fffaf0'], speedMin: 90, speedMax: 260, shapes: ['star'] });
      if (launchSantaFlyby({ manual: true })) {
        showBubble('铃铛摇响了！抬头看，圣诞老人正驾着雪橇飞过来 🦌✨', 4400);
      } else {
        bounceGiftFromTree();
        showBubble('摇落一份冬夜礼物盲盒 🎁');
      }
    }
  });

  // 对外暴露精简调试/控制句柄（便于验证与无侵入测试）
  const api = {
    openBlindBox,
    launchSantaFlyby,
    waveLights: () => garland.wave(),
    destroy() {
      clearTimeout(sleighTimer);
      clearTimeout(bubbleTimer);
      if (treeShakeRaf) cancelAnimationFrame(treeShakeRaf);
      if (giftBounceRaf) cancelAnimationFrame(giftBounceRaf);
      closeModal();
      garland.destroy();
      stopHat();
      stopFooter();
      fx.destroy();
      corner.remove();
      sky.remove();
    },
  };
  window.__belateChristmas = api;
  return api;
}
