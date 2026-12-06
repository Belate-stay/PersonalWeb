const turn = Math.PI * 2;
const clamp = value => Math.min(1, Math.max(0, value));
const smooth = value => {
  const t = clamp(value);
  return t * t * (3 - 2 * t);
};

const pigments = [
  [56, 88, 232], [102, 64, 210], [184, 48, 148], [236, 44, 78],
  [248, 102, 34], [246, 164, 14], [245, 196, 16],
];
const palette = pigments.flatMap((color, index) => {
  const next = pigments[index + 1] ?? color;
  return Array.from({ length: 8 }, (_, step) => {
    const channels = color.map((value, i) => Math.round(value + (next[i] - value) * step / 8));
    return `rgb(${channels.join(',')})`;
  });
});

function randomFrom(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

const randomField = randomFrom(0x51b33dc9);
const field = Float32Array.from({ length: 256 }, () => randomField() * 2 - 1);
const mix = (a, b, t) => a + (b - a) * t;

function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  const u = smooth(x - i), v = smooth(y - j), w = smooth(z - k);
  const a = i + j * 19 + k * 71;
  const b = a + 19, c = a + 71, d = c + 19;
  const floor = mix(mix(field[a & 255], field[(a + 1) & 255], u),
    mix(field[b & 255], field[(b + 1) & 255], u), v);
  const ceiling = mix(mix(field[c & 255], field[(c + 1) & 255], u),
    mix(field[d & 255], field[(d + 1) & 255], u), v);
  return mix(floor, ceiling, w);
}

function makeParticles(width, height) {
  const random = randomFrom(0x3a9815b7);
  const spacing = Math.max(15, Math.sqrt(width * height / (width < 620 ? 820 : 980)));
  const points = [];
  for (let row = 0; row * spacing < height; row++) {
    for (let col = 0; col * spacing < width; col++) {
      const x = (col + .12 + random() * .76) * spacing;
      const y = (row + .12 + random() * .76) * spacing;
      points.push({ x: x / width, y: y / height, u: x / (spacing * 4.3), v: y / (spacing * 4.3),
        size: .71 + random() * .47, phase: random() * turn });
    }
  }
  return points;
}

export function mountAboutHero(page, reduced, signal) {
  const intro = page.querySelector('.about-intro');
  const canvas = intro.querySelector('.about-particles');
  const ctx = canvas.getContext('2d');
  const copy = intro.querySelector('.page-title');
  const heading = copy.querySelector('h1');
  const lead = copy.querySelector('.about-lead');
  const cue = intro.querySelector('.about-scroll-cue');
  const continuation = page.querySelector('.about-continuation');
  const reading = page.querySelector('.about-reading');
  const touch = matchMedia('(hover: none)');
  const header = document.querySelector('.site-header');
  let width = 0, height = 0, anchor = 0, pixels = 0, readingGutter = 0;
  let copyWidth = 1, copyHeight = 1, copyCenter = 0, copyShift = 0;
  let points = [], pointer = null, cursor = null, x = 0, y = 0, time = 0, lastPaint = 0;
  let visible = true, paintPending = true, scrollPending = true, progress = -1, frameId = 0;

  function updateScroll() {
    const next = reduced.matches || height === 0 ? 0 : clamp((window.scrollY - anchor) / height);
    if (next === progress) return;
    progress = next;
    paintPending = true;

    const travel = smooth(progress);
    const expand = smooth(progress / .86);
    const framed = 1 - smooth((progress - .10) / .74);
    page.style.setProperty('--about-scroll', travel);
    page.style.setProperty('--about-expand', expand);
    page.style.setProperty('--about-cue-alpha', 1 - smooth((progress - .02) / .16));
    page.style.setProperty('--about-cue-shift', `${Math.min(height * .06, 44) * smooth(progress / .22)}px`);
    cue.inert = progress >= .22;
    copy.toggleAttribute('data-scrolled', cue.inert);
    const titleShift = height * travel * .32;
    const headingOffset = -height * travel * .075;
    const leadOffset = height * travel * .055;
    const particleShift = Math.min(height * .34, 280) * travel;
    copyShift = titleShift - particleShift;
    page.style.setProperty('--about-title-shift', titleShift + 'px');
    page.style.setProperty('--about-title-alpha', 1 - smooth((progress - .18) / .50));
    page.style.setProperty('--about-title-blur', `${(smooth((progress - .20) / .52) * 3.5).toFixed(2)}px`);
    page.style.setProperty('--about-heading-offset', headingOffset + 'px');
    page.style.setProperty('--about-lead-offset', leadOffset + 'px');
    page.style.setProperty('--about-lead-alpha', 1 - smooth((progress - .10) / .44));
    page.style.setProperty('--about-particle-shift', particleShift + 'px');
    page.style.setProperty('--about-particle-alpha', 1 - smooth((progress - .04) / .68));
    page.style.setProperty('--about-photo-clip', framed > 0
      ? 'inset(0 ' + framed * readingGutter + 'px 0 round ' + framed * Math.min(readingGutter * .57, 26) + 'px)'
      : 'none');
    page.style.setProperty('--about-photo-transform', framed > 0
      ? 'translateY(' + (-framed * 7.5).toFixed(3) + '%) scale(' + (1 + framed * .15).toFixed(4) + ')'
      : 'none');
  }

  function paint(now) {
    const still = reduced.matches;
    const dt = lastPaint ? Math.min((now - lastPaint) / 1000, .045) : 0;
    lastPaint = now;
    time = still ? 0 : time + dt;

    const span = Math.min(width * (width < 620 ? .455 : .333), height * .655, 590);
    const slow = time * 1.01 + .48;
    const quick = time * 2.88 - .62;
    const scrollExpand = still ? 0 : smooth(Math.max(0, progress) / .86);
    const radius = span * (.92 + .20 * Math.sin(slow) + .118 * Math.cos(quick)) * (1 + scrollExpand * 1.15);
    const aspect = (width < 620 ? 1.085 : .98) + .051 * Math.sin(time * .67 + .47);
    const slant = .048 * Math.sin(time * .58 + .87);
    const follow = still ? 1 : 1 - Math.exp(-dt * (pointer ? 3.85 : 2.3));
    const homeX = width * .51, homeY = height * .46;
    const driftX = span * (.316 * Math.sin(time * .86 + .28) + .31 * noise(time * .71 + 17.2, 53.4, 9.6));
    const driftY = span * (.18 * Math.sin(time * .91 - .93) + .27 * noise(time * .63 + 46.6, 7.1, 16.2));
    x = mix(x, mix(homeX, pointer?.x ?? homeX, .72) + driftX, follow);
    y = mix(y, mix(homeY, pointer?.y ?? homeY, .73) + span * .072 + driftY, follow);
    const centerX = x, centerY = y;

    const softness = still ? 1 : 1 - Math.exp(-dt * 16);
    const size = Math.min(1, .74 + width / 5800);
    const warmth = .27 + .175 * noise(time * .59 + 22.5, 35.2, 11.1) + .113 * Math.sin(time * 1.18 + .48);
    ctx.clearRect(0, 0, width, height);

    for (const point of points) {
      const pointX = point.x * width, pointY = point.y * height;
      const dx = pointX - centerX, dy = pointY - centerY;
      const distance = Math.hypot(dx - slant * dy, dy / aspect) || 1;
      const wind = (dx * .72 + dy * .59) / span;
      const contour = radius * (1 + .036 * Math.sin(time * 1.57 - wind * 1.78));
      const rim = 1 - smooth(Math.abs(distance / contour - .93) / .81);

      const {u, v} = point;
      const flowX = noise(u + 11.6, v + 27.3, time * .78 + 4.1);
      const flowY = noise(u + 33.7, v + 12.7, time * .83 + 9.3);
      const eddy = noise(u * 2.4 + 53.2, v * 2.4 + 36.5, time * 1.05 + 17.8);
      const gust = Math.sin(time * 2.39 - wind * 2.20 + .56);
      const wave = Math.sin(time * 2.74 + dy / span * 3.28 - dx / span * 1.11 + .35 * gust);
      const scrollPush = span * scrollExpand * .22 * (.35 + .65 * rim);
      const push = span * rim * (.122 * Math.sin(slow - wind * .43) + .062 * gust + .046 * eddy) + scrollPush;
      const travel = span * (.041 + rim * .043);
      const px = pointX + dx * push / distance + flowX * travel + wave * rim * span * .024;
      const py = pointY + dy * push / distance + flowY * travel + wave * rim * span * .042;
      const radial = Math.hypot(px - centerX - slant * (py - centerY), (py - centerY) / aspect) / contour;

      // A broad shoulder of fine points surrounds the brighter crest.
      const skirt = smooth((radial - .18) / .80) * (1 - smooth((radial - .99) / .45));
      const crest = smooth((radial - .61) / .37) * (1 - smooth((radial - 1.01) / .28));
      const profile = .56 * skirt ** 1.28 + .64 * crest ** 1.35;
      const target = clamp(profile * (.96 + .16 * eddy + .095 * wave + .075 * Math.sin(point.phase + time * .83)));
      const energy = point.energy = mix(point.energy ?? target, target, softness);
      const centerFade = .31 + .69 * smooth(radial / .28);

      const tint = warmth + .53 * noise(u * .49 + 23, v * .49 + 4, time * .80)
        + .18 * noise(u * 1.17 + 5.4, v * 1.17 + 14.3, time * .72 + 7.7);
      let minor = (.46 + energy * 2.68) * point.size * size;
      minor *= 1 + scrollExpand * .26;
      const major = minor * (1 + energy * (.48 + .38 * Math.abs(wave)));
      const tilt = Math.atan2(py - centerY, px - centerX) + .44 * eddy + .37 * gust;
      ctx.fillStyle = palette[Math.round(clamp(tint) * (palette.length - 1))];
      const behindCopy = Math.hypot((px - width * .5) / copyWidth, (py - copyCenter - copyShift) / copyHeight);
      const copyFade = mix(.38, 1, smooth((behindCopy - .41) / .78));
      ctx.globalAlpha = clamp(.20 + energy * 1.22) * copyFade * centerFade;
      ctx.beginPath();
      ctx.ellipse(px, py, major, minor, tilt, 0, turn);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function tick(now) {
    frameId = 0;
    if (scrollPending) {
      scrollPending = false;
      updateScroll();
    }
    if (!ctx || !width || !height || !visible || document.hidden || progress >= 1) return;
    const still = reduced.matches;
    if (paintPending || (!still && now - lastPaint >= (touch.matches ? 30 : 15))) {
      paintPending = false;
      paint(now);
    }
    if (!still) queue();
  }

  function queue() {
    if (!frameId && !document.hidden && !signal.aborted) frameId = requestAnimationFrame(tick);
  }

  function resize() {
    const nextWidth = intro.clientWidth;
    const nextHeight = intro.clientHeight;
    if (!nextWidth || !nextHeight) return;
    const rect = intro.getBoundingClientRect();
    anchor = Math.max(0, rect.top + window.scrollY - header.offsetHeight);
    readingGutter = Math.max(0, reading.getBoundingClientRect().left - rect.left);
    progress = -1;
    scrollPending = true;
    if (ctx) {
      const font = getComputedStyle(heading);
      ctx.save();
      ctx.font = `${font.fontWeight} ${font.fontSize} ${font.fontFamily}`;
      copyWidth = Math.min(heading.clientWidth, ctx.measureText(heading.getAttribute('aria-label')).width) / 2 + 46;
      ctx.restore();
      const top = heading.offsetTop;
      const bottom = lead.offsetTop + lead.offsetHeight;
      copyCenter = copy.offsetTop + (top + bottom) / 2;
      copyHeight = (bottom - top) / 2 + 36;
      paintPending = true;

      const scale = Math.min(devicePixelRatio || 1, 1.8, Math.sqrt(4500000 / (nextWidth * nextHeight)));
      if (nextWidth !== width || nextHeight !== height || scale !== pixels) {
        pixels = scale;
        if (points.length) {
          x *= nextWidth / width;
          y *= nextHeight / height;
        } else {
          points = makeParticles(nextWidth, nextHeight);
          x = nextWidth * .51;
          y = nextHeight * .46;
        }
        if (pointer) pointer = { x: cursor.x - rect.left, y: cursor.y - rect.top };
        canvas.width = Math.round(nextWidth * scale);
        canvas.height = Math.round(nextHeight * scale);
        ctx.setTransform(canvas.width / nextWidth, 0, 0, canvas.height / nextHeight, 0, 0);
      }
    }
    width = nextWidth;
    height = nextHeight;
    queue();
  }

  cue.addEventListener('click', () => {
    continuation.focus({ preventScroll: true });
    const top = continuation.getBoundingClientRect().top + window.scrollY - header.offsetHeight;
    window.scrollTo({ top, behavior: reduced.matches ? 'instant' : 'smooth' });
  }, { signal });
  intro.addEventListener('pointermove', event => {
    if (reduced.matches || event.pointerType === 'touch') return;
    const next = { x: event.clientX, y: event.clientY };
    if (cursor?.x === next.x && cursor.y === next.y) return;
    cursor = next;
    const rect = intro.getBoundingClientRect();
    pointer = { x: next.x - rect.left, y: next.y - rect.top };
    queue();
  }, { passive: true, signal });
  intro.addEventListener('pointerleave', () => { pointer = null; }, { signal });
  window.addEventListener('scroll', () => {
    if (!reduced.matches && (progress < 1 || window.scrollY < anchor + height)) {
      scrollPending = true;
      queue();
    }
  }, { passive: true, signal });
  window.addEventListener('resize', resize, { passive: true, signal });
  reduced.addEventListener('change', () => {
    pointer = cursor = null;
    lastPaint = 0;
    scrollPending = paintPending = true;
    queue();
  }, { signal });
  document.addEventListener('visibilitychange', () => {
    lastPaint = 0;
    queue();
  }, { signal });

  const sizeObserver = new ResizeObserver(resize);
  sizeObserver.observe(intro);
  sizeObserver.observe(copy);
  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    lastPaint = 0;
    if (visible) queue();
  });
  intersection.observe(intro);
  resize();

  signal.addEventListener('abort', () => {
    cancelAnimationFrame(frameId);
    sizeObserver.disconnect();
    intersection.disconnect();
  }, { once: true });
}
