import { asset, projects, articles, projectLogo } from './content.js';
import { articleBodies } from './article-bodies.js';
import { personalArticleBodies } from './personal-articles.js';
import { icon } from './icons.js';
import { photos } from './photos.js';
import { videos } from './videos.js';
import { novels, novelEntries } from './novels.js';
import { photoDetailHref, photoStory, vlogDetailHref } from './photography.js';
import { sourceGroups, licenseGroups } from './sources.js';
import { visionView } from './vision.js';
import { idolView } from './idol.js';

const normalize = text => String(text).normalize('NFKC').toLowerCase().replaceAll('-', ' ');
const compactText = normalized => normalized.replace(/\s+/g, '');
const searchTerms = normalized => normalized.trim().split(/\s+/).filter(Boolean);
const stripHtml = html => String(html || '')
  .replace(/<style[\s\S]*?<\/style>|<script[\s\S]*?<\/script>/gi, ' ')
  .replace(/<[^>]+>/g, ' ')
  .replace(/&nbsp;/gi, ' ')
  .replace(/&amp;/gi, '&')
  .replace(/&lt;/gi, '<')
  .replace(/&gt;/gi, '>')
  .replace(/&quot;/gi, '"')
  .replace(/&#39;/g, "'")
  .replace(/\s+/g, ' ')
  .trim();

const projectBody = p => [
  p.category, p.platform, p.headline, p.intro, p.caption, p.verification,
  ...(p.facts || []).flat(),
  ...(p.timeline || []).flat(),
  ...(p.sections || []).flatMap(s => [s.title, ...(s.paragraphs || []), ...(s.bullets || []), ...(s.steps || []).flat()]),
].filter(Boolean).join(' ');

const articleBodyText = id => {
  const body = articleBodies[id] ?? personalArticleBodies[id];
  return [stripHtml(body?.html), ...(body?.sections || []).map(s => s.title)].filter(Boolean).join(' ');
};

const novelChapterText = chapter => chapter.paragraphs
  .filter(text => text.trim() && text !== '[分割线]' && !chapter.illustrations?.[text])
  .join(' ');

const novelChapterEntries = novels.flatMap(book => book.chapters.map(chapter => {
  const text = novelChapterText(chapter);
  const excerpt = text.length > 72 ? `${text.slice(0, 72)}…` : text;
  return {
    title: `${book.title} · ${chapter.title}`,
    summary: excerpt || `${book.title} 正文章节`,
    category: '小说章节',
    href: `#/novel/${book.id}/${chapter.id}`,
    body: `${book.status} ${book.tags.join(' ')} ${text}`,
  };
}));

const thirdPartyBody = [
  ...sourceGroups.flatMap(g => [g.title, ...g.items.map(i => i.name)]),
  ...licenseGroups.flatMap(g => [g.title, g.note, ...g.items.map(i => `${i.name} ${i.license}`)]),
].filter(Boolean).join(' ');

const agentEntries = [
  { title: 'Codex', summary: 'OpenAI 编码智能体 · 关于页智能体传送带。', category: '智能体', href: '#/about?focus=agents', logo: 'agent-codex.webp' },
  { title: 'Claude Code', summary: 'Anthropic 终端编码智能体 · 关于页智能体传送带。', category: '智能体', href: '#/about?focus=agents', logo: 'agent-claude-code.webp' },
  { title: 'DeepSeek Harness', summary: 'DeepSeek 智能体工程框架 · 关于页智能体传送带。', category: '智能体', href: '#/about?focus=agents', logo: 'agent-deepseek-harness.webp' },
  { title: 'Pi', summary: 'Pi AI 智能体 · 关于页智能体传送带。', category: '智能体', href: '#/about?focus=agents', logo: 'agent-pi.webp' },
  { title: 'MiMo Desktop', summary: 'Xiaomi MiMo 桌面端智能体 · 关于页智能体传送带。', category: '智能体', href: '#/about?focus=agents', logo: 'agent-mimo-desktop.webp' },
  { title: 'Google Antigravity', summary: 'Google AI 智能体开发平台 · 关于页智能体传送带。', category: '智能体', href: '#/about?focus=agents', logo: 'agent-antigravity.webp' },
];

const rawPages = [
  ...Object.entries(projects).map(([id, p]) => ({ title: p.name, summary: p.summary, category: '作品', href: `#/project/${id}`, body: projectBody(p) })),
  ...articles.map(a => ({ title: a.title, summary: a.summary, category: a.category, href: `#/article/${a.id}`, body: `${a.date} ${articleBodyText(a.id)}` })),
  ...novelEntries.map(entry => {
    const book = novels.find(n => n.id === entry.id);
    const fullText = book ? book.chapters.map(novelChapterText).join(' ') : '';
    return { ...entry, body: `${book?.status || ''} ${book?.tags?.join(' ') || ''} ${fullText}` };
  }),
  ...novelChapterEntries,
  ...photos.map(photo => ({
    title: photo.title,
    filename: photo.file,
    summary: photo.place,
    category: '摄影',
    href: photoDetailHref(photo),
    body: [photo.device, photo.capturedAt, photo.shutter, photo.aperture, `ISO ${photo.iso}`, photo.focalLength, photoStory(photo.title)].filter(Boolean).join(' '),
  })),
  ...videos.map(v => ({
    title: v.title,
    filename: v.master.file,
    summary: `${v.master.height >= 2160 ? '4K' : `${v.master.height}P`} · ${v.durationLabel} · VLOG`,
    category: 'VLOG',
    href: vlogDetailHref(v),
    body: `${v.story} ${v.sources.map(s => `${s.label} ${s.file}`).join(' ')}`,
  })),
  {
    title: '关于 Belate',
    summary: '计算机专业学生，AI 协作、作品与日常影像。',
    category: '关于',
    href: '#/about',
    body: '胡勃阳 Hello, I\'m Belate 从我需要到我来做一个 AI 协作 Vibe Coding FreeChat Codex-Continue WZTI ClaudePet MerryChristmas 圣诞岛 CSDN GitHub 摄影 剪影 爱好 愿景 智能体 社交',
  },
  // 关于页的页内区块：href 的 ?focus= 由路由解析，点击后滚到对应位置（折叠图组会自动展开）。
  { title: '杨超越', summary: '个人介绍、早年经历、代表作与微博链接。', category: '爱好', href: '#/about/yang-chaoyue', body: stripHtml(idolView('yang-chaoyue')) },
  { title: '收藏图片', summary: '杨超越的收藏照片，可放大查看。', category: '爱好', href: '#/about/yang-chaoyue/photos' },
  { title: '理想型', summary: '爱好卡片与两个入口。', category: '爱好', href: '#/about?focus=hobby-idol', body: '杨超越 微博 个人介绍 收藏图片' },
  { title: '游戏', summary: '游戏截图图组。', category: '爱好', href: '#/about?focus=hobby-game' },
  { title: '烹饪', summary: '烹饪图组。', category: '爱好', href: '#/about?focus=hobby-cooking' },
  { title: '追剧', summary: '追剧图组。', category: '爱好', href: '#/about?focus=hobby-shows' },
  { title: '其他', summary: '日常记录图组。', category: '爱好', href: '#/about?focus=hobby-other' },
  { title: '愿景', summary: 'Google 与 Xiaomi 两张公司卡。', category: '关于', href: '#/about?focus=hobby-vision', body: '开源与生态最高的山 科技不再高高在上 科技必须服务于每一个人' },
  { title: 'Google', summary: '搜索、Android、Chrome、YouTube 与 Transformer。', category: '关于', href: '#/about/google', logo: 'google-logo.svg', body: stripHtml(visionView('google')) },
  { title: 'Xiaomi', summary: '从 1999 元手机到 AIoT、汽车与 MiMo。', category: '关于', href: '#/about/xiaomi', logo: 'xiaomi-logo.svg', body: stripHtml(visionView('xiaomi')) },
  { title: '小米', summary: 'HyperOS、智能全屋、小米汽车与小米社区。', category: '关于', href: '#/about/xiaomi', logo: 'xiaomi-logo.svg', body: stripHtml(visionView('xiaomi')) },
  { title: '智能体', summary: 'Codex、Claude Code、DeepSeek Harness、Pi、MiMo Desktop 与 Google Antigravity。', category: '关于', href: '#/about?focus=agents' },
  ...agentEntries,
  { title: '社交与微信二维码', summary: '扫码加 Belate 的微信，也欢迎聊聊项目与摄影。', category: '关于', href: '#/about?focus=social', body: 'FreeChat Codex-Continue WZTI ClaudePet MerryChristmas 摄影爱好者 Vibe Coding 王者 端瓦 村村月芽 微信' },
  { title: '第三方地址与开源许可', summary: '站点引用的平台、AI 工具、模型与开源许可清单。', category: '关于', href: '#/third-party', body: thirdPartyBody },
];

const pages = rawPages.map(page => {
  const _title = normalize(page.title);
  const _filename = page.filename ? normalize(page.filename) : '';
  const _summary = normalize(`${page.summary} ${page.category}`);
  const _body = normalize(page.body || '');
  const _all = `${_title} ${_filename} ${_summary} ${_body}`;
  return {
    ...page,
    _title,
    _titleCompact: compactText(_title),
    _filename,
    _summary,
    _body,
    _all,
    _allCompact: compactText(_all),
  };
});

function mapNormalized(raw) {
  let norm = '';
  const origStart = [];
  const origEnd = [];
  for (let i = 0; i < raw.length;) {
    const cp = raw.codePointAt(i);
    const step = cp > 0xffff ? 2 : 1;
    const part = normalize(raw.slice(i, i + step));
    for (let j = 0; j < part.length; j++) {
      origStart.push(i);
      origEnd.push(i + step);
    }
    norm += part;
    i += step;
  }
  return { norm, origStart, origEnd };
}

function excerptAround(text, terms) {
  if (!text) return '';
  const { norm, origStart } = mapNormalized(text);
  const firstNorm = Math.min(...terms.map(term => norm.indexOf(term)).filter(index => index >= 0));
  if (!Number.isFinite(firstNorm)) return text.length > 72 ? `${text.slice(0, 72)}…` : text;
  const first = origStart[firstNorm] ?? 0;
  const start = Math.max(0, first - 18);
  const end = Math.min(text.length, start + 76);
  return `${start > 0 ? '…' : ''}${text.slice(start, end)}${end < text.length ? '…' : ''}`;
}

function summaryExcerpt(page, terms) {
  const sumNorm = normalize(page.summary);
  if (terms.some(term => sumNorm.includes(term))) {
    return excerptAround(page.summary, terms);
  }
  if (page.body && terms.some(term => page._body.includes(term))) {
    return excerptAround(page.body, terms);
  }
  return page.summary;
}

function appendMatches(element, value, terms) {
  const { norm, origStart, origEnd } = mapNormalized(value);
  const ranges = terms.flatMap(term => {
    const matches = [];
    for (let start = norm.indexOf(term); start >= 0; start = norm.indexOf(term, start + term.length)) {
      matches.push([origStart[start], origEnd[start + term.length - 1]]);
    }
    return matches;
  }).sort((a, b) => a[0] - b[0] || b[1] - a[1]);
  let cursor = 0;
  for (const [start, end] of ranges) {
    if (start < cursor) continue;
    element.append(value.slice(cursor, start));
    const match = document.createElement('mark');
    match.textContent = value.slice(start, end);
    element.append(match);
    cursor = end;
  }
  element.append(value.slice(cursor));
}

export function searchPages(query) {
  const text = normalize(query).trim();
  if (!text) return pages.slice(0, 14);
  const terms = searchTerms(text);
  const compactQuery = compactText(text);
  const rank = page => {
    if (page._title === text || page._titleCompact === compactQuery || (page._filename && page._filename === text)) return 0;
    if (page._title.startsWith(text) || page._titleCompact.startsWith(compactQuery)) return 1;
    if (terms.every(term => page._title.includes(term)) || page._titleCompact.includes(compactQuery)) return 2;
    if (terms.every(term => page._summary.includes(term))) return 3;
    return 4;
  };
  return pages.filter(page =>
    terms.every(term => page._all.includes(term) || page._allCompact.includes(term)) ||
    page._allCompact.includes(compactQuery),
  ).sort((a, b) => rank(a) - rank(b)).slice(0, 16);
}

export function initSiteSearch() {
  const launch = document.querySelector('[data-open-search]');
  const slot = launch.parentElement;
  launch.innerHTML = icon('search');
  launch.title = '搜索全站 (Ctrl+K)';
  document.querySelector('.site-header .github-link').innerHTML = icon('mark-github');
  const search = document.createElement('div');
  search.id = 'site-search';
  search.inert = true;
  search.innerHTML = `<div class="search-head">${icon('search')}<input type="search" role="combobox" aria-label="搜索全站" aria-autocomplete="list" aria-controls="search-results" aria-expanded="false" placeholder="作品、文章、照片与关于" autocomplete="off"><button type="button" class="search-close" aria-label="关闭搜索">${icon('x')}</button></div><div class="search-dropdown" hidden><p class="search-result-count" role="status"></p><ul class="search-results" id="search-results" role="listbox" aria-label="搜索结果"></ul><p class="search-empty" hidden>没有找到相关内容，换个词试试。</p></div>`;
  slot.append(search);
  const input = search.querySelector('input');
  const list = search.querySelector('.search-results');
  const dropdown = search.querySelector('.search-dropdown');
  const viewport = window.visualViewport;
  let selected = 0;
  const isOpen = () => slot.classList.contains('is-searching');
  function fitResults() {
    if (!isOpen() || dropdown.hidden) return;
    const bottom = viewport ? viewport.height + viewport.offsetTop : window.innerHeight;
    search.style.setProperty('--search-available', `${Math.max(0, bottom - dropdown.getBoundingClientRect().top)}px`);
  }
  function select(index, scroll = false) {
    selected = index;
    const links = [...list.querySelectorAll('a')];
    links.forEach((link, i) => link.setAttribute('aria-selected', String(i === selected)));
    if (links[selected]) {
      input.setAttribute('aria-activedescendant', links[selected].id);
      if (scroll) {
        const item = links[selected].getBoundingClientRect();
        const view = list.getBoundingClientRect();
        if (item.top < view.top) list.scrollTop += item.top - view.top;
        else if (item.bottom > view.bottom) list.scrollTop += item.bottom - view.bottom;
      }
    } else input.removeAttribute('aria-activedescendant');
  }
  function update() {
    list.replaceChildren();
    const query = input.value.trim();
    const found = query ? searchPages(query) : [];
    const terms = searchTerms(normalize(query));
    dropdown.hidden = !query;
    input.setAttribute('aria-expanded', String(found.length > 0));
    found.forEach((page, index) => {
      const li = document.createElement('li');
      const link = document.createElement('a');
      link.href = page.href;
      link.setAttribute('role', 'option');
      link.dataset.searchResult = '';
      link.id = `search-result-${index}`;
      const content = document.createElement('div');
      const title = document.createElement('h3');
      appendMatches(title, page.title, terms);
      const summary = document.createElement('p');
      const filename = page.filename && terms.some(term => normalize(page.filename).includes(term)) ? page.filename : '';
      appendMatches(summary, [page.category, filename, summaryExcerpt(page, terms)].filter(Boolean).join(' · '), terms);
      content.append(title, summary);
      if (page.href.startsWith('#/project/')) link.insertAdjacentHTML('beforeend', projectLogo(page.href.split('/').at(-1)));
      if (page.filename) link.insertAdjacentHTML('beforeend', `<span class="search-photo-icon">${icon('image')}</span>`);
      if (page.logo) link.insertAdjacentHTML('beforeend', `<span class="app-icon search-brand"><img src="${asset(page.logo)}" alt="" loading="lazy" decoding="async"></span>`);
      link.append(content);
      link.insertAdjacentHTML('beforeend', icon('arrow-up-right'));
      li.append(link); list.append(li);
    });
    select(0);
    list.scrollTop = 0;
    search.querySelector('.search-result-count').textContent = `${found.length} 个结果`;
    search.querySelector('.search-empty').hidden = found.length !== 0;
    fitResults();
  }
  function open() {
    if (document.querySelector('dialog[open]') || isOpen()) return;
    slot.classList.add('is-searching');
    launch.setAttribute('aria-expanded', 'true');
    launch.tabIndex = -1;
    search.inert = false;
    input.value = '';
    update();
    input.focus({ preventScroll: true });
  }
  function close(restoreFocus = false) {
    if (!isOpen()) return;
    slot.classList.remove('is-searching');
    launch.setAttribute('aria-expanded', 'false');
    launch.tabIndex = 0;
    search.inert = true;
    if (restoreFocus) launch.focus({ preventScroll: true });
  }
  function selectResult(event) {
    if (event.isComposing || !isOpen()) return;
    if (event.key === 'Escape') { event.preventDefault(); close(true); return; }
    const links = [...list.querySelectorAll('a')];
    if (links.length && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
      event.preventDefault();
      select((selected + (event.key === 'ArrowDown' ? 1 : -1) + links.length) % links.length, true);
      if (list.contains(document.activeElement)) links[selected].focus({ preventScroll: true });
    }
    if (event.key === 'Enter' && document.activeElement === input && links[selected]) { event.preventDefault(); links[selected].click(); }
  }
  launch.addEventListener('click', open);
  input.addEventListener('input', update);
  function selectLink(event) {
    const link = event.target.closest('a[aria-selected="false"]');
    if (link) select([...list.querySelectorAll('a')].indexOf(link));
  }
  list.addEventListener('focusin', selectLink);
  list.addEventListener('pointermove', event => {
    if (event.pointerType === 'mouse') selectLink(event);
  });
  viewport?.addEventListener('resize', fitResults);
  viewport?.addEventListener('scroll', fitResults);
  search.addEventListener('keydown', selectResult);
  search.querySelector('.search-close').addEventListener('click', () => close(true));
  list.addEventListener('click', event => { if (event.target.closest('[data-search-result]')) close(true); });
  slot.addEventListener('focusout', event => { if (event.relatedTarget && !slot.contains(event.relatedTarget)) close(); });
  document.addEventListener('pointerdown', event => { if (!slot.contains(event.target)) close(); });
  document.addEventListener('belate:open-overlay', () => close());
  window.addEventListener('hashchange', () => close());
  document.addEventListener('keydown', event => {
    if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'k' || event.isComposing) return;
    event.preventDefault();
    if (isOpen()) close(true);
    else open();
  });
}
