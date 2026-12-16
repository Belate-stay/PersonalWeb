function feedbackTopic(route) {
  if (route.type === 'guestbook') return '/guestbook';
  if (!['article', 'project', 'novel'].includes(route.type)) return null;
  return '/' + route.type + '/' + route.id + (route.chapter ? '/' + route.chapter : '');
}

function configuredService() {
  const value = document.querySelector('meta[name="belate-feedback"]')?.content.trim();
  if (location.protocol === 'file:') return null;
  if (location.protocol === 'http:' && ['127.0.0.1', 'localhost'].includes(location.hostname)) return location.origin;
  if (!value) return null;
  try {
    const service = new URL(value);
    if (service.protocol === 'https:' && !service.username && !service.password) {
      return service.origin;
    }
  } catch {}
  return null;
}

let currentVisitor;
function visitorId() {
  if (currentVisitor) return currentVisitor;
  const key = 'belate-feedback-visitor';
  currentVisitor = crypto.randomUUID();
  try {
    const saved = localStorage.getItem(key);
    if (saved) currentVisitor = saved;
    else localStorage.setItem(key, currentVisitor);
  } catch {}
  return currentVisitor;
}

const dateFormat = new Intl.DateTimeFormat('zh-CN', { dateStyle: 'medium' });

function feedbackRow(entry) {
  const post = document.createElement('li');
  const avatar = document.createElement('span');
  const meta = document.createElement('div');
  const author = document.createElement('strong');
  const time = document.createElement('time');
  const message = document.createElement('p');
  const trimmed = String(entry.nickname || '').trim();
  avatar.className = 'feedback-avatar';
  avatar.setAttribute('aria-hidden', 'true');
  avatar.textContent = Array.from(trimmed)[0] || '·';
  meta.className = 'feedback-meta';
  author.textContent = entry.nickname;
  time.dateTime = new Date(entry.created_at).toISOString();
  time.textContent = dateFormat.format(entry.created_at);
  meta.append(author, time);
  message.textContent = entry.message;
  post.dataset.commentId = String(entry.id);
  post.append(avatar, meta, message);
  return post;
}

function feedbackIcon(path) {
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
    '<path d="' + path + '"/></svg>';
}

const heart = feedbackIcon('M20.4 5.7c-2.1-2.1-5.5-2.1-7.6 0l-.8.8-.8-.8a5.4 5.4 0 0 0-7.6 7.6l.8.8L12 21l7.6-6.9.8-.8a5.4 5.4 0 0 0 0-7.6Z');
const send = feedbackIcon('M21 3 9.5 14.5M21 3l-7.3 18-4.2-6.5L3 10.3 21 3Z');
const check = feedbackIcon('m5 12 4 4 10-10');

export function mountFeedback(root, route) {
  const topic = feedbackTopic(route);
  if (!topic) return;
  const guestbook = route.type === 'guestbook';
  const service = configuredService();
  if (!service && !guestbook) return;
  const region = document.createElement('section');
  region.className = guestbook ? 'site-feedback site-feedback--guestbook' : 'site-feedback';
  region.setAttribute('aria-label', guestbook ? '网站留言' : '评论');
  root.append(region);
  if (!service) {
    region.textContent = location.protocol === 'file:' ? '双击同目录的「打开 Belate.cmd」，即可进入本机留言页。' : '留言暂未开放。';
    return;
  }

  const name = guestbook ? '留言' : '评论';
  const sendLabel = guestbook ? '发布留言' : '发表评论';
  const moreLabel = '查看更早的' + name;
  const localNote = guestbook && service === location.origin
    ? '<p class="feedback-local-note">这里是本地预览，留言保存在这台电脑。</p>' : '';
  const likeMarkup = '<button type="button" class="feedback-like" aria-label="点赞" ' +
    'aria-describedby="feedback-like-count" aria-pressed="false" disabled>' +
    heart + '<span class="feedback-like-count" id="feedback-like-count">–</span></button>';
  const placeholder = guestbook ? '写下你想说的话，或留一句经过时的问候…' : '写下读完后的想法、补充或疑问…';
  region.innerHTML = (guestbook ? localNote : '<header class="feedback-heading"><h2>评论<span class="feedback-count" hidden></span></h2>' + likeMarkup + '</header>') +
    '<form class="feedback-form" novalidate>' +
    '<label class="feedback-nickname">昵称<input name="nickname" autocomplete="nickname" placeholder="怎么称呼你" required maxlength="32"></label>' +
    '<label class="feedback-message">' + name + '内容<textarea name="message" rows="4" placeholder="' + placeholder + '" required maxlength="2000"></textarea></label>' +
    '<div class="feedback-actions">' +
    '<div class="feedback-actions-meta">' +
    '<p class="feedback-status" id="feedback-status" role="status" data-tone="loading">正在加载' + name + '…</p>' +
    '<span class="feedback-counter" aria-hidden="true">0 / 2000</span></div>' +
    '<button class="feedback-submit" type="submit" disabled><span class="feedback-send-icon" aria-hidden="true">' +
    send + '<span class="feedback-spinner"></span>' + check + '</span>' +
    '<span class="feedback-send-label">' + sendLabel + '</span></button></div></form>' +
    '<p class="feedback-empty" hidden>还没有' + name + '。</p><ol class="feedback-list"></ol>' +
    '<button type="button" class="feedback-more" hidden>' + moreLabel + '</button>' +
    '<button type="button" class="feedback-retry" hidden>重新加载</button>';

  const form = region.querySelector('form');
  const nickname = form.elements.namedItem('nickname');
  const message = form.elements.namedItem('message');
  const submit = form.querySelector('button');
  const sendCaption = submit.querySelector('.feedback-send-label');
  const like = region.querySelector('.feedback-like');
  const count = region.querySelector('.feedback-like-count');
  const countBadge = region.querySelector('.feedback-count');
  const counter = region.querySelector('.feedback-counter');
  const list = region.querySelector('.feedback-list');
  const empty = region.querySelector('.feedback-empty');
  const status = region.querySelector('.feedback-status');
  const more = region.querySelector('.feedback-more');
  const retry = region.querySelector('.feedback-retry');
  const buttons = [submit, like, more, retry].filter(Boolean);
  const visitor = visitorId();
  const controller = new AbortController();
  const { signal } = controller;
  let initialized = false;
  let busy = false;
  let before;
  let pending;
  let sendTimer;
  let observer;

  function syncCounter() {
    if (counter) counter.textContent = `${message.value.length} / 2000`;
  }

  function setStatus(text, tone = '') {
    const changedLayout = status.dataset.tone !== tone;
    status.dataset.tone = tone;
    status.textContent = text;
    if (changedLayout) document.dispatchEvent(new Event('belate:layout'));
  }

  function setSendState(state, label = sendLabel) {
    clearTimeout(sendTimer);
    submit.dataset.state = state;
    sendCaption.textContent = label;
  }

  async function request(action, data) {
    const url = new URL('/feedback' + action, service);
    const options = { signal };
    if (data) {
      options.method = 'POST';
      options.headers = { 'Content-Type': 'application/json' };
      options.body = JSON.stringify({ ...data, topic, visitor });
    } else {
      url.searchParams.set('topic', topic);
      url.searchParams.set('visitor', visitor);
      if (before) url.searchParams.set('before', before);
    }
    const reply = await fetch(url, options);
    if (reply.status === 429) throw new Error('rate');
    if (reply.status === 403) {
      let code = 'blocked';
      try { const j = await reply.json(); if (j?.error) code = j.error; } catch {}
      throw new Error(code);
    }
    if (!reply.ok) throw new Error('unavailable');
    return reply.json();
  }

  function updateLike(data) {
    if (!like) return;
    like.setAttribute('aria-pressed', String(data.liked));
    count.textContent = String(data.likes);
  }

  function showComments(data, mode) {
    const existing = list.firstElementChild?.dataset.commentId;
    const overlap = mode === 'sent' ? data.comments.findIndex(entry => String(entry.id) === existing) : -1;
    const arrivals = overlap < 0 ? data.comments : data.comments.slice(0, overlap);
    const rows = arrivals.map(feedbackRow);
    if (mode === 'sent') rows[0]?.classList.add('feedback-arrival');
    if (overlap >= 0) {
      // Keep older pages already opened by the visitor when the new first page overlaps.
      list.prepend(...rows);
    } else {
      if (mode === 'more') list.append(...rows);
      else list.replaceChildren(...rows);
      before = data.before;
    }
    empty.hidden = Boolean(list.children.length);
    if (countBadge) {
      const total = list.children.length;
      countBadge.textContent = total ? String(total) : '';
      countBadge.hidden = !total;
    }
    more.hidden = !before;
    updateLike(data);
    initialized = true;
    document.dispatchEvent(new Event('belate:layout'));
  }

  async function run(button, action) {
    if (busy) return;
    busy = true;
    buttons.forEach(control => control.setAttribute('aria-disabled', 'true'));
    button?.setAttribute('aria-busy', 'true');
    try {
      await action();
    } catch (error) {
      if (!signal.aborted) {
        if (button === submit) setSendState('retry', '重新发送');
        if (button === like) delete like.dataset.state;
        retry.hidden = initialized;
        const text = error.message === 'rate' ? '操作太快，请稍后再试。' :
          error.message === 'disabled' ? '站长已暂时关闭留言与评论提交。' :
          error.message === 'blocked' ? '内容包含限制词汇，请修改后重试。' :
          error.message === 'banned' ? '当前无法发表内容。' :
          button === submit ? '发送失败，内容已保留。' : '连接暂时不可用，请重试。';
        setStatus(text, 'error');
      }
    } finally {
      busy = false;
      buttons.forEach(control => control.removeAttribute('aria-disabled'));
      button?.removeAttribute('aria-busy');
      submit.disabled = !initialized;
      if (like) like.disabled = !initialized;
    }
  }

  function load(append = false) {
    return run(append ? more : retry, async () => {
      setStatus('正在加载' + (append ? '更早的' : '') + name + '…', append ? '' : 'loading');
      if (append) more.textContent = '加载中…';
      else retry.textContent = '加载中…';
      try {
        const data = await request('');
        showComments(data, append ? 'more' : 'initial');
        retry.hidden = true;
        setStatus(append ? '更早的' + name + '已加载。' : '');
      } finally {
        more.textContent = moreLabel;
        retry.textContent = '重新加载';
      }
    });
  }

  form.addEventListener('input', event => {
    event.target.removeAttribute('aria-invalid');
    event.target.removeAttribute('aria-describedby');
    syncCounter();
    if (busy || !initialized) return;
    if (submit.dataset.state === 'retry' || submit.dataset.state === 'sent') setSendState('');
    setStatus('');
  }, { signal });

  message.addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault();
      form.requestSubmit();
    }
  }, { signal });

  form.addEventListener('submit', event => {
    event.preventDefault();
    if (busy || !initialized) return;
    const author = nickname.value.trim();
    const text = message.value.trim();
    if (!author || !text) {
      const field = author ? message : nickname;
      setStatus(author ? '请填写' + name + '内容。' : '请填写昵称。', 'error');
      field.setAttribute('aria-invalid', 'true');
      field.setAttribute('aria-describedby', status.id);
      field.focus();
      return;
    }
    if (pending?.nickname !== author || pending?.message !== text) {
      pending = { submission: crypto.randomUUID(), nickname: author, message: text };
    }
    run(submit, async () => {
      setSendState('sending', '发送中…');
      setStatus('正在发送' + name + '…');
      showComments(await request('/comment', pending), 'sent');
      pending = null;
      if (message.value.trim() === text && nickname.value.trim() === author) {
        message.value = '';
        syncCounter();
        setSendState('sent', '已发送');
        sendTimer = setTimeout(() => setSendState(''), 1250);
      } else {
        setSendState('');
      }
      setStatus(name + '已发布。');
    });
  }, { signal });

  like?.addEventListener('click', () => run(like, async () => {
    setStatus('');
    like.dataset.state = 'saving';
    const data = await request('/like', { liked: like.getAttribute('aria-pressed') !== 'true' });
    updateLike(data);
    like.dataset.state = data.liked ? 'liked' : 'unliked';
    setStatus(data.liked ? '已点赞。' : '已取消点赞。');
  }), { signal });
  more.addEventListener('click', () => load(true), { signal });
  retry.addEventListener('click', () => load(), { signal });

  if ('IntersectionObserver' in window && !guestbook) {
    observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      load();
    }, { rootMargin: '240px 0px' });
    observer.observe(region);
  } else load();

  return () => {
    observer?.disconnect();
    clearTimeout(sendTimer);
    controller.abort();
  };
}
