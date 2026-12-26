// ClaudePet 实时交互展台：纯前端还原桌宠物理拖拽、贴边偷看、12 套精选衣橱、
// 投喂特效、漫画气泡、快捷工具与多 Agent 后台派单（首页展台与详情页共用）。

export const CP_OUTFITS = [
  { id: 'classic', name: '经典原版', desc: '纯粹珊瑚小人', badge: '默认', anim: 'hop', fx: ['✦', '🧡', '·'] },
  { id: 'gentleman', name: '绅士礼帽', desc: '礼帽+领结+白手套', badge: '免费', anim: 'groove', fx: ['♪', '♫', '✦'] },
  { id: 'neko', name: '软萌猫耳', desc: '猫耳+肉垫白爪+鱼干', badge: '90分', anim: 'blush', fx: ['♥', '🐾', '🐟'] },
  { id: 'cyber', name: '极客潮人', desc: '耳机+墨镜+潮鞋', badge: '45分', anim: 'groove', fx: ['♪', '⚡', '✦'] },
  { id: 'wizard', name: '星辰法师', desc: '星帽+晶球法杖+星阵', badge: '160分', anim: 'spin', fx: ['✦', '★', '✧'] },
  { id: 'mecha', name: '传说高达', desc: '双光翼+光剑+喷焰核', badge: '380分', anim: 'mecha', fx: ['⚡', '✦', '🔷'] },
];

export const CP_FOODS = [
  { id: 'onigiri', emoji: '🍙', name: '三角饭团', hunger: 22, mood: 6, fxLabel: '经典充饥', anim: 'hop', fx: ['🍙', '✦', '♥'] },
  { id: 'berry', emoji: '🍓', name: '甜心草莓', hunger: 14, mood: 12, fxLabel: '脸红冒爱心', anim: 'blush', fx: ['♥', '🍓', '♥'] },
  { id: 'boba', emoji: '🧋', name: '波霸奶茶', hunger: 16, mood: 14, fxLabel: '吨吨摇摆', anim: 'groove', fx: ['🧋', '♪', '♥'] },
  { id: 'chili', emoji: '🌶️', name: '魔鬼辣椒', hunger: 10, mood: 15, fxLabel: '喷火狂蹦', anim: 'spicy', fx: ['🔥', '⚡', '🌶️'] },
];

export const CP_WATCH_MODES = [
  { id: 'smart', label: '智能陪伴', icon: '👀', diff: '32×18 差分 · 0 Token 跳过', reply: '切回「智能陪伴」啦！我会按当前窗口自动调看屏节拍，画面没变绝不白花 Token。' },
  { id: 'work', label: '工作学习', icon: '💻', diff: '工作模式 · 每 90s 轻巡检', reply: '进入「工作学习」模式：少打扰、多帮忙，有报错或想查资料直接戳我就行。' },
  { id: 'game', label: '游戏观战', icon: '🎮', diff: '游戏模式 · 高频捕捉名场面', reply: '切换「游戏观战」！这把稳住，精彩操作我负责在气泡里给你捧场。' },
  { id: 'dnd', label: '会议勿扰', icon: '🔕', diff: '会议 / PPT · 自动静音免打扰', reply: '已开启「会议勿扰」，我将收起主动冒泡与语音播报，安心开会吧。' },
];

const POKE_LINES = [
  '嘿嘿，再戳我我可要给你派三个后台 Agent 干活啦。',
  '刚看了眼屏幕，节奏不错！写累了记得歇两分钟。',
  '拖拽我到左右边缘松手，我会偷偷扒着边框瞄你一眼哦～',
  '我现在和终端共享同一个 claude 会话，点气泡上的 >_ 就能无缝接力。',
  '悄悄告诉你：把衣服换成「传说高达」，我的双光翼和光剑会亮起来！',
  '当前画面像素差分 < 1.2%，本地看门已跳过，这波 0 Token。',
];

const QUICK_TOOL_RESULTS = {
  translate: {
    status: '快捷工具 · 读取剪贴板 → 中英互译',
    text: '译文：ClaudePet 是一款面向 Claude Code 的 Windows 桌面伙伴，集实时看屏、漫画气泡、语音与多 Agent 调度于一体。',
  },
  summarize: {
    status: '快捷工具 · 提炼当前屏幕要点',
    text: '要点提炼：① 纯 PowerShell 5.1 + WPF 零编译运行；② 本地 32×18 差分零 Token 过滤；③ 后台并行 2–4 个独立 Agent。',
  },
  check: {
    status: '快捷工具 · 排查代码与表达',
    text: '查错完成：未发现语法异常；建议在异步回调里校验 `signal.aborted`，防止组件销毁后残留写入。',
  },
  pomodoro: {
    status: '番茄钟已启动 · 25:00 专注计时',
    text: '25 分钟番茄钟开始！专注期间我会保持安静，倒计时结束再冒泡叫你起身活动。',
  },
};

export function renderPetSvg({ outfit = 'classic', expression = 'normal', blush = false } = {}) {
  const isMecha = outfit === 'mecha';
  const isCyber = outfit === 'cyber';
  const isGentleman = outfit === 'gentleman';
  const isNeko = outfit === 'neko';
  const isWizard = outfit === 'wizard';

  const bodyFill = '#D77757';
  const bodyTop = '#E7967A';
  const bodyShade = '#B85A3C';
  const eyeFill = isMecha ? '#45F3FF' : '#1E1816';

  const backLayer = [
    isMecha ? `
      <g class="cp-mecha-wings">
        <rect x="2" y="21" width="16" height="22" rx="4" fill="#6CF0FF" fill-opacity="0.72" stroke="#42D7EE" stroke-width="1.4"/>
        <rect x="82" y="21" width="16" height="22" rx="4" fill="#6CF0FF" fill-opacity="0.72" stroke="#42D7EE" stroke-width="1.4"/>
        <rect x="85" y="12" width="5.5" height="31" rx="2.7" fill="#FF6B9E" stroke="#FFC0D6" stroke-width="1.2"/>
      </g>` : '',
    isWizard ? `
      <g class="cp-wizard-staff">
        <line x1="88" y1="30" x2="88" y2="66" stroke="#805337" stroke-width="3.2" stroke-linecap="round"/>
        <circle cx="88" cy="26" r="5.8" fill="#8B6CFF" stroke="#E5DBFF" stroke-width="1.4"/>
        <circle cx="86.5" cy="24.5" r="1.8" fill="#FFFFFF" fill-opacity="0.85"/>
      </g>` : '',
  ].join('');

  const topLayer = [
    isGentleman ? `
      <g class="cp-hat-gentleman">
        <rect x="24" y="23.5" width="52" height="5" rx="2.5" fill="#232530"/>
        <rect x="33" y="8" width="34" height="17" rx="3" fill="#232530"/>
        <rect x="33" y="20" width="34" height="3.8" fill="#E8B84B"/>
        <rect x="37" y="10.5" width="6" height="8" rx="1.5" fill="#3C4054"/>
      </g>` : '',
    isNeko ? `
      <g class="cp-hat-neko">
        <path d="M26 27 L31 12 L42 26 Z" fill="#D77757" stroke="#B85A3C" stroke-width="1.2" stroke-linejoin="round"/>
        <path d="M29.5 25 L32 16.5 L38.5 24.5 Z" fill="#FFB3C6"/>
        <path d="M74 27 L69 12 L58 26 Z" fill="#D77757" stroke="#B85A3C" stroke-width="1.2" stroke-linejoin="round"/>
        <path d="M70.5 25 L68 16.5 L61.5 24.5 Z" fill="#FFB3C6"/>
      </g>` : '',
    isCyber ? `
      <g class="cp-hat-cyber">
        <path d="M20 42 C20 15 80 15 80 42" fill="none" stroke="#252936" stroke-width="4.5" stroke-linecap="round"/>
        <rect x="13" y="37" width="8.5" height="15" rx="3.5" fill="#252936"/>
        <rect x="15" y="40" width="3" height="9" rx="1.5" fill="#46E5D0"/>
        <rect x="78.5" y="37" width="8.5" height="15" rx="3.5" fill="#252936"/>
        <rect x="82" y="40" width="3" height="9" rx="1.5" fill="#46E5D0"/>
      </g>` : '',
    isWizard ? `
      <g class="cp-hat-wizard">
        <ellipse cx="50" cy="26.5" rx="30" ry="4.5" fill="#4A357A"/>
        <path d="M31 26 L52 4 L68 26 Z" fill="#5A4093"/>
        <rect x="34" y="21.5" width="32" height="3.2" rx="1.4" fill="#F0C55A"/>
        <circle cx="51" cy="14" r="2.2" fill="#FFE680"/>
      </g>` : '',
    isMecha ? `
      <g class="cp-hat-mecha">
        <rect x="27" y="20" width="46" height="7" rx="2.5" fill="#EEF2F6" stroke="#C5D0DB" stroke-width="1"/>
        <rect x="45.5" y="16" width="9" height="9" rx="2" fill="#E34B54"/>
        <circle cx="50" cy="20.5" r="2.2" fill="#5EF6FF"/>
        <path d="M28 16 L47 18 L47 13 L30 10 Z" fill="#F5C443"/>
        <path d="M72 16 L53 18 L53 13 L70 10 Z" fill="#F5C443"/>
      </g>` : '',
  ].join('');

  let eyesMarkup = '';
  if (isCyber && expression !== 'sleep') {
    eyesMarkup = `
      <g class="cp-eyes cp-eyes--cyber">
        <rect x="28" y="37.5" width="18.5" height="10.5" rx="3.2" fill="#181C26" stroke="#46E5D0" stroke-width="1.3"/>
        <rect x="53.5" y="37.5" width="18.5" height="10.5" rx="3.2" fill="#181C26" stroke="#46E5D0" stroke-width="1.3"/>
        <rect x="46.5" y="40.5" width="7" height="2.4" fill="#181C26"/>
        <line x1="31" y1="40" x2="36" y2="45" stroke="#8EF9EC" stroke-width="1.4" stroke-linecap="round" opacity="0.8"/>
        <line x1="56.5" y1="40" x2="61.5" y2="45" stroke="#8EF9EC" stroke-width="1.4" stroke-linecap="round" opacity="0.8"/>
      </g>`;
  } else if (isMecha && expression !== 'sleep') {
    eyesMarkup = `
      <g class="cp-eyes cp-eyes--mecha">
        <rect x="27" y="36.5" width="46" height="11.5" rx="3" fill="#18202A"/>
        <rect class="cp-eye-l" x="31" y="39" width="14" height="6.2" rx="2" fill="${eyeFill}"/>
        <rect class="cp-eye-r" x="55" y="39" width="14" height="6.2" rx="2" fill="${eyeFill}"/>
      </g>`;
  } else if (expression === 'happy') {
    eyesMarkup = `
      <g class="cp-eyes cp-eyes--happy" fill="none" stroke="#1E1816" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
        <path d="M33 45 L38 39.5 L43 45"/>
        <path d="M57 45 L62 39.5 L67 45"/>
      </g>`;
  } else if (expression === 'sleep') {
    eyesMarkup = `
      <g class="cp-eyes cp-eyes--sleep" fill="#1E1816">
        <rect x="33" y="42.5" width="10" height="3" rx="1.5"/>
        <rect x="57" y="42.5" width="10" height="3" rx="1.5"/>
      </g>`;
  } else if (expression === 'blink') {
    eyesMarkup = `
      <g class="cp-eyes cp-eyes--blink" fill="#1E1816">
        <rect x="34" y="43" width="8.5" height="2.6" rx="1.3"/>
        <rect x="57.5" y="43" width="8.5" height="2.6" rx="1.3"/>
      </g>`;
  } else {
    eyesMarkup = `
      <g class="cp-eyes cp-eyes--normal">
        <rect x="34.5" y="37" width="7.2" height="11.2" rx="3" fill="${eyeFill}"/>
        <rect x="58.3" y="37" width="7.2" height="11.2" rx="3" fill="${eyeFill}"/>
        <circle cx="37" cy="40" r="1.4" fill="#FFFDF9"/>
        <circle cx="60.8" cy="40" r="1.4" fill="#FFFDF9"/>
      </g>`;
  }

  const blushMarkup = (blush || expression === 'happy' || isNeko) ? `
    <g class="cp-blush" opacity="${expression === 'happy' || blush ? '0.68' : '0.42'}">
      <ellipse cx="29" cy="49.5" rx="4.2" ry="2.2" fill="#FF7C8B"/>
      <ellipse cx="71" cy="49.5" rx="4.2" ry="2.2" fill="#FF7C8B"/>
    </g>` : '';

  const chestDetail = [
    isGentleman ? `
      <g class="cp-bowtie">
        <rect x="41.5" y="54.5" width="7.5" height="6" rx="2.2" fill="#C93342"/>
        <rect x="51" y="54.5" width="7.5" height="6" rx="2.2" fill="#C93342"/>
        <rect x="47.8" y="55.5" width="4.4" height="4.4" rx="1.5" fill="#9E212E"/>
      </g>` : '',
    isMecha ? `
      <g class="cp-mecha-core">
        <rect x="38" y="53" width="24" height="7" rx="2.6" fill="#2A5CD6"/>
        <rect x="45.5" y="54.5" width="9" height="4" rx="1.6" fill="#59F6FF"/>
        <circle cx="41.5" cy="56.5" r="1.4" fill="#F8C846"/>
        <circle cx="58.5" cy="56.5" r="1.4" fill="#F8C846"/>
      </g>` : '',
    isNeko ? `
      <g class="cp-neko-fish" transform="translate(65 50) rotate(-14)">
        <ellipse cx="0" cy="0" rx="5.5" ry="3" fill="#F4C97A" stroke="#C0893B" stroke-width="0.9"/>
        <path d="M5 0 L9 -3 L9 3 Z" fill="#F4C97A" stroke="#C0893B" stroke-width="0.9" stroke-linejoin="round"/>
        <circle cx="-2.5" cy="-0.4" r="0.8" fill="#5A3D1D"/>
      </g>` : '',
  ].join('');

  const leftArmFill = isGentleman || isNeko ? '#F7F8FA' : isMecha ? '#E8EDF2' : bodyFill;
  const rightArmFill = isGentleman || isNeko ? '#F7F8FA' : isMecha ? '#E8EDF2' : bodyFill;
  const shoeTop = isGentleman ? '#232530' : isMecha ? '#2B57D4' : isCyber ? '#252936' : bodyFill;
  const shoeSole = isGentleman ? '#E8B84B' : isMecha ? '#56F2FF' : isCyber ? '#46E5D0' : null;

  const legXs = [29, 39.5, 53.5, 64];
  const legsMarkup = legXs.map((x, idx) => `
    <g class="cp-leg cp-leg--${idx}">
      <rect x="${x}" y="61" width="7.2" height="11.5" rx="2.6" fill="${bodyFill}"/>
      ${shoeSole ? `<rect x="${x - 0.8}" y="66.5" width="8.8" height="4.8" rx="2" fill="${shoeTop}"/><rect x="${x - 0.8}" y="70.2" width="8.8" height="2.6" rx="1.3" fill="${shoeSole}"/>` : ''}
    </g>`).join('');

  return `<svg class="cp-pet-svg" viewBox="0 0 100 84" width="100" height="84" aria-hidden="true">
    <ellipse class="cp-ground-shadow" cx="50" cy="76.5" rx="26" ry="4.6" fill="#1E1816" fill-opacity="0.14"/>
    ${backLayer}
    <g class="cp-pet-body-group">
      ${legsMarkup}
      <rect class="cp-arm cp-arm--l" x="14.5" y="40.5" width="11" height="11.5" rx="3.5" fill="${leftArmFill}"/>
      <rect class="cp-arm cp-arm--r" x="74.5" y="40.5" width="11" height="11.5" rx="3.5" fill="${rightArmFill}"/>
      ${isGentleman ? '<rect x="22.8" y="40.5" width="2.4" height="11.5" fill="#232530"/><rect x="74.8" y="40.5" width="2.4" height="11.5" fill="#232530"/>' : ''}
      ${isNeko ? '<circle cx="19" cy="46.2" r="2.1" fill="#FFB3C6"/><circle cx="81" cy="46.2" r="2.1" fill="#FFB3C6"/>' : ''}
      <rect x="23" y="26" width="54" height="36" rx="6.5" fill="${bodyFill}"/>
      <rect x="26.5" y="28.2" width="47" height="4.2" rx="2.1" fill="${bodyTop}" opacity="0.65"/>
      <rect x="23" y="56.5" width="54" height="5.5" rx="2.8" fill="${bodyShade}" opacity="0.42"/>
      ${blushMarkup}
      ${eyesMarkup}
      ${chestDetail}
      ${topLayer}
    </g>
  </svg>`;
}

export function claudePetMarkup() {
  return `<div class="cp-stage-layout" data-cp-root>
    <div class="cp-desktop" data-cp-desktop data-cp-interactive>
      <div class="cp-top-bar">
        <button type="button" class="cp-watch-pill" data-cp-watch aria-label="切换实时看屏模式">
          <span class="cp-watch-dot" aria-hidden="true"></span>
          <span data-cp-watch-icon>👀</span>
          <strong data-cp-watch-label>智能陪伴</strong>
          <small data-cp-watch-diff>32×18 差分 · 0 Token 跳过</small>
        </button>
        <div class="cp-telemetry-group" aria-label="桌宠状态与上下文遥测">
          <span class="cp-stat-chip" data-cp-stats>♥ 88 · 🍙 78 · ⏱ 118分</span>
          <span class="cp-stat-chip cp-stat-chip--ctx" data-cp-ctx>ctx 5% · ¥2.41</span>
        </div>
      </div>

      <div class="cp-agent-pill" data-cp-agent-pill hidden role="status" aria-live="polite">
        <span class="cp-agent-pulse" aria-hidden="true"></span>
        <div class="cp-agent-meta">
          <strong data-cp-agent-title>⚡ 子 Agent #1 · 检索项目目录</strong>
          <div class="cp-agent-bar"><i data-cp-agent-fill style="width:0%"></i></div>
        </div>
        <span class="cp-agent-pct" data-cp-agent-pct>0%</span>
      </div>

      <div class="cp-pomo-pill" data-cp-pomo hidden aria-live="off">
        <span>🍅</span>
        <strong data-cp-pomo-time>25:00</strong>
        <button type="button" data-cp-pomo-stop aria-label="停止番茄钟">×</button>
      </div>

      <div class="cp-stage-arena" data-cp-arena>
        <div class="cp-fx-layer" data-cp-fx aria-hidden="true"></div>

        <div class="cp-bubble" data-cp-bubble role="status" aria-live="polite">
          <div class="cp-bubble-thinking" data-cp-thinking hidden>
            <span class="cp-think-dot" aria-hidden="true"></span>
            <span data-cp-thinking-text>正在看屏幕…</span>
          </div>
          <p class="cp-bubble-text" data-cp-bubble-text>哈喽！我是 ClaudePet。戳我卖萌、拖我到屏幕边缘偷看，或者换套「传说高达」试试？</p>
          <div class="cp-bubble-actions">
            <button type="button" class="cp-bubble-btn" data-cp-handoff title="交回 Claude Code 终端继续">&gt;_ 接力终端</button>
            <button type="button" class="cp-bubble-close" data-cp-bubble-close aria-label="收起气泡">×</button>
          </div>
        </div>

        <div class="cp-pet-wrap" data-cp-pet data-cp-interactive role="button" tabindex="0" aria-label="ClaudePet 桌宠：点击卖萌，拖拽移动或贴边偷看">
          <div class="cp-pet-visual" data-cp-pet-visual>${renderPetSvg({ outfit: 'gentleman' })}</div>
          <span class="cp-pet-hint" data-cp-hint>点我互动 · 拖拽可贴边偷看</span>
        </div>
      </div>

      <div class="cp-handoff-toast" data-cp-toast hidden role="status"></div>
    </div>

    <aside class="cp-panel" data-cp-interactive aria-label="ClaudePet 互动面板">
      <div class="cp-panel-tabs" role="tablist" aria-label="选择体验模块">
        <button type="button" role="tab" data-cp-tab="chat" aria-selected="true">互动对话</button>
        <button type="button" role="tab" data-cp-tab="wardrobe" aria-selected="false">衣橱换装</button>
        <button type="button" role="tab" data-cp-tab="feed" aria-selected="false">投喂与工具</button>
      </div>

      <div class="cp-panel-body" data-cp-pane="chat">
        <div class="cp-quick-chips">
          <button type="button" data-cp-quick="look">👀 看一眼屏幕</button>
          <button type="button" data-cp-quick="agent">⚡ 派个子 Agent</button>
          <button type="button" data-cp-quick="nap">🌙 歇会儿打盹</button>
          <button type="button" data-cp-quick="peek">🫣 贴边偷看</button>
        </div>
        <form class="cp-chat-form" data-cp-chat-form>
          <input type="text" maxlength="80" placeholder="给桌宠发句话（如：换猫耳 / 帮我查错）" aria-label="给 ClaudePet 发消息" data-cp-chat-input>
          <button type="submit" class="cp-send-btn">发送</button>
        </form>
        <div class="cp-activity-box" aria-label="实时运行动态">
          <div class="cp-activity-head"><span>运行动态</span><small>纯本地前端模拟</small></div>
          <ul class="cp-activity-list" data-cp-log>
            <li><span>看门</span><p>本地 32×18 像素差分已就绪（0 Token 跳过未变化画面）</p></li>
            <li><span>会话</span><p>已连接桌面暖色气泡 · 支持一键 &gt;_ 交回终端</p></li>
          </ul>
        </div>
        <p class="cp-panel-tip">与桌面版一致：主聊天秒回不阻塞，复杂任务自动派给后台独立 Agent，点 <code>&gt;_</code> 无缝交回终端。</p>
      </div>

      <div class="cp-panel-body" data-cp-pane="wardrobe" hidden>
        <div class="cp-wardrobe-banner">
          <span>⏱ 可用时光分</span>
          <strong data-cp-points-badge>118 分</strong>
          <small>每在线陪伴 1 分钟 +1 分 · 体验台支持免费试穿</small>
        </div>
        <div class="cp-wardrobe-grid">
          ${CP_OUTFITS.map(item => `
            <button type="button" class="cp-outfit-card" data-cp-outfit="${item.id}" aria-pressed="${item.id === 'gentleman'}">
              <span class="cp-outfit-thumb">${renderPetSvg({ outfit: item.id })}</span>
              <span class="cp-outfit-info">
                <strong>${item.name}</strong>
                <small>${item.desc}</small>
              </span>
              <span class="cp-outfit-tag">${item.id === 'gentleman' ? '穿戴中' : item.badge}</span>
            </button>`).join('')}
        </div>
      </div>

      <div class="cp-panel-body" data-cp-pane="feed" hidden>
        <div class="cp-food-grid">
          ${CP_FOODS.map(food => `
            <button type="button" class="cp-food-card" data-cp-food="${food.id}">
              <span class="cp-food-emoji" aria-hidden="true">${food.emoji}</span>
              <span class="cp-food-meta">
                <strong>${food.name}</strong>
                <small>饱+${food.hunger} 情+${food.mood}</small>
              </span>
            </button>`).join('')}
        </div>
        <div class="cp-tools-row" aria-label="快捷效率工具">
          <button type="button" data-cp-tool="translate">🌐 翻译</button>
          <button type="button" data-cp-tool="summarize">📝 总结</button>
          <button type="button" data-cp-tool="check">🔍 查错</button>
          <button type="button" data-cp-tool="pomodoro">🍅 25m番茄</button>
        </div>
      </div>
    </aside>
  </div>`;
}

export function mountClaudePet(root, { signal, enabled = () => true } = {}) {
  const arena = root.querySelector('[data-cp-arena]');
  const petEl = root.querySelector('[data-cp-pet]');
  const petVisual = root.querySelector('[data-cp-pet-visual]');
  const fxLayer = root.querySelector('[data-cp-fx]');
  const bubbleEl = root.querySelector('[data-cp-bubble]');
  const bubbleText = root.querySelector('[data-cp-bubble-text]');
  const thinkingEl = root.querySelector('[data-cp-thinking]');
  const thinkingText = root.querySelector('[data-cp-thinking-text]');
  const statsEl = root.querySelector('[data-cp-stats]');
  const ctxEl = root.querySelector('[data-cp-ctx]');
  const hintEl = root.querySelector('[data-cp-hint]');
  const toastEl = root.querySelector('[data-cp-toast]');
  const watchIcon = root.querySelector('[data-cp-watch-icon]');
  const watchLabel = root.querySelector('[data-cp-watch-label]');
  const watchDiff = root.querySelector('[data-cp-watch-diff]');
  const agentPill = root.querySelector('[data-cp-agent-pill]');
  const agentTitle = root.querySelector('[data-cp-agent-title]');
  const agentFill = root.querySelector('[data-cp-agent-fill]');
  const agentPct = root.querySelector('[data-cp-agent-pct]');
  const pomoPill = root.querySelector('[data-cp-pomo]');
  const pomoTime = root.querySelector('[data-cp-pomo-time]');
  const chatForm = root.querySelector('[data-cp-chat-form]');
  const chatInput = root.querySelector('[data-cp-chat-input]');
  const logList = root.querySelector('[data-cp-log]');
  const pointsBadge = root.querySelector('[data-cp-points-badge]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  const state = {
    outfit: 'gentleman',
    expression: 'normal',
    blush: false,
    sleeping: false,
    peek: null, // null | 'left' | 'right'
    mood: 88,
    hunger: 78,
    points: 118,
    ctx: 5,
    cost: 2.41,
    watchIndex: 0,
    pokeIndex: 0,
    x: 0.5, // normalized 0..1 inside arena
    y: 0.72,
    vx: 0,
    vy: 0,
    tilt: 0,
    dragging: false,
    dragMoved: false,
    pointerId: null,
    dragOffsetX: 0,
    dragOffsetY: 0,
    lastPx: 0,
    lastPy: 0,
    animTimer: 0,
    blinkTimer: 0,
    replyTimer: 0,
    toastTimer: 0,
    agentTimer: 0,
    agentRunId: 0,
    pomoInterval: 0,
    pomoLeft: 25 * 60,
    zInterval: 0,
  };

  function updateTelemetry() {
    statsEl.textContent = `♥ ${Math.round(state.mood)} · 🍙 ${Math.round(state.hunger)} · ⏱ ${state.points}分`;
    ctxEl.textContent = `ctx ${state.ctx}% · ¥${state.cost.toFixed(2)}`;
    if (pointsBadge) pointsBadge.textContent = `${state.points} 分`;
  }

  function pushLog(tag, message) {
    if (!logList) return;
    const li = document.createElement('li');
    const badge = document.createElement('span');
    badge.textContent = tag;
    const text = document.createElement('p');
    text.textContent = message;
    li.append(badge, text);
    logList.prepend(li);
    while (logList.children.length > 3) logList.lastElementChild.remove();
  }

  function paintPet() {
    const expr = state.sleeping ? 'sleep' : state.expression;
    petVisual.innerHTML = renderPetSvg({ outfit: state.outfit, expression: expr, blush: state.blush });
    petEl.dataset.outfit = state.outfit;
    petEl.dataset.sleeping = String(state.sleeping);
    if (state.peek) petEl.dataset.peek = state.peek;
    else delete petEl.dataset.peek;
  }

  function layoutPet() {
    const rect = arena.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const petW = petEl.offsetWidth || 96;
    const petH = petEl.offsetHeight || 84;
    let left;
    let top;
    if (state.peek === 'left') {
      left = -petW * 0.42;
      top = Math.max(46, Math.min(rect.height - petH - 14, state.y * rect.height - petH / 2));
    } else if (state.peek === 'right') {
      left = rect.width - petW * 0.58;
      top = Math.max(46, Math.min(rect.height - petH - 14, state.y * rect.height - petH / 2));
    } else {
      left = Math.max(10, Math.min(rect.width - petW - 10, state.x * rect.width - petW / 2));
      top = Math.max(52, Math.min(rect.height - petH - 12, state.y * rect.height - petH / 2));
    }
    petEl.style.left = `${left}px`;
    petEl.style.top = `${top}px`;
    const rotate = state.peek === 'left' ? 14 : state.peek === 'right' ? -14 : state.tilt;
    petEl.style.setProperty('--cp-tilt', `${rotate.toFixed(1)}deg`);

    // Position comic bubble right above the pet while keeping clear of top badges & arena edges.
    if (!bubbleEl.hidden) {
      const bw = Math.min(rect.width - 20, bubbleEl.offsetWidth || 280);
      const bh = bubbleEl.offsetHeight || 96;
      const center = left + petW / 2;
      const bLeft = Math.max(10, Math.min(rect.width - bw - 10, center - bw / 2));
      const minTop = (!agentPill.hidden || !pomoPill.hidden) ? 58 : 14;
      const idealTop = top - bh - 16;
      const bTop = Math.max(minTop, Math.min(rect.height - bh - 10, idealTop));
      bubbleEl.style.left = `${bLeft}px`;
      bubbleEl.style.top = `${bTop}px`;
      const tailPct = Math.max(14, Math.min(86, ((center - bLeft) / Math.max(1, bw)) * 100));
      bubbleEl.style.setProperty('--cp-tail-x', `${tailPct.toFixed(1)}%`);
    }
  }

  function spawnFx(symbols, count = 6) {
    if (reduced.matches || !fxLayer) return;
    const rect = arena.getBoundingClientRect();
    const pRect = petEl.getBoundingClientRect();
    const ox = pRect.left - rect.left + pRect.width / 2;
    const oy = pRect.top - rect.top + pRect.height * 0.28;
    for (let i = 0; i < count; i++) {
      const node = document.createElement('span');
      node.className = 'cp-fx-particle';
      node.textContent = symbols[i % symbols.length];
      const angle = (-Math.PI * 0.88) + (Math.PI * 0.76) * (i / Math.max(1, count - 1)) + (Math.random() - 0.5) * 0.25;
      const dist = 34 + Math.random() * 38;
      node.style.left = `${ox}px`;
      node.style.top = `${oy}px`;
      node.style.setProperty('--dx', `${(Math.cos(angle) * dist).toFixed(1)}px`);
      node.style.setProperty('--dy', `${(Math.sin(angle) * dist - 14).toFixed(1)}px`);
      node.style.animationDelay = `${(i * 45)}ms`;
      fxLayer.append(node);
      node.addEventListener('animationend', () => node.remove(), { once: true });
    }
  }

  function triggerAnim(anim, duration = 1250) {
    clearTimeout(state.animTimer);
    petEl.dataset.anim = '';
    void petEl.offsetWidth;
    petEl.dataset.anim = anim;
    state.expression = anim === 'blush' || anim === 'groove' || anim === 'hop' || anim === 'mecha' ? 'happy' : 'normal';
    state.blush = anim === 'blush' || anim === 'spicy';
    paintPet();
    state.animTimer = setTimeout(() => {
      if (signal.aborted) return;
      petEl.dataset.anim = '';
      state.expression = 'normal';
      state.blush = false;
      paintPet();
    }, duration);
  }

  function showBubble(text, { thinking = '', delay = 0 } = {}) {
    clearTimeout(state.replyTimer);
    bubbleEl.hidden = false;
    bubbleEl.classList.remove('is-pop');
    void bubbleEl.offsetWidth;
    bubbleEl.classList.add('is-pop');
    if (thinking && delay > 0 && !reduced.matches) {
      thinkingEl.hidden = false;
      thinkingText.textContent = thinking;
      bubbleText.textContent = '…';
      layoutPet();
      state.replyTimer = setTimeout(() => {
        if (signal.aborted) return;
        thinkingEl.hidden = true;
        bubbleText.textContent = text;
        layoutPet();
      }, delay);
    } else {
      thinkingEl.hidden = true;
      bubbleText.textContent = text;
      layoutPet();
    }
  }

  function showToast(text) {
    clearTimeout(state.toastTimer);
    toastEl.textContent = text;
    toastEl.hidden = false;
    state.toastTimer = setTimeout(() => { if (!signal.aborted) toastEl.hidden = true; }, 3200);
  }

  function wakeUp() {
    if (!state.sleeping) return;
    state.sleeping = false;
    clearInterval(state.zInterval);
    state.zInterval = 0;
    paintPet();
  }

  function toggleNap(force) {
    const next = force === undefined ? !state.sleeping : force;
    state.sleeping = next;
    state.peek = null;
    clearInterval(state.zInterval);
    state.zInterval = 0;
    if (next) {
      state.expression = 'sleep';
      paintPet();
      layoutPet();
      showBubble('好困呀…我先趴桌面打个盹，有事随时戳醒我。zZz');
      spawnFx(['z', 'Z'], 3);
      state.zInterval = setInterval(() => {
        if (!signal.aborted && state.sleeping && enabled()) spawnFx(['z', 'Z'], 2);
      }, 2200);
    } else {
      paintPet();
      triggerAnim('hop', 900);
      showBubble('伸个懒腰醒来啦！刚才休息充好电了，继续并肩作战～');
    }
  }

  function selectOutfit(id, announce = true) {
    const item = CP_OUTFITS.find(o => o.id === id);
    if (!item) return;
    wakeUp();
    state.peek = null;
    state.outfit = id;
    root.querySelectorAll('[data-cp-outfit]').forEach(btn => {
      const active = btn.dataset.cpOutfit === id;
      btn.setAttribute('aria-pressed', String(active));
      const tag = btn.querySelector('.cp-outfit-tag');
      const meta = CP_OUTFITS.find(o => o.id === btn.dataset.cpOutfit);
      if (tag && meta) tag.textContent = active ? '穿戴中' : meta.badge;
    });
    paintPet();
    layoutPet();
    triggerAnim(item.anim, 1300);
    spawnFx(item.fx, 7);
    if (announce) {
      pushLog('换装', `已试穿「${item.name}」（${item.desc}）`);
      showBubble(`已换上「${item.name}」（${item.desc}）！怎么样，是不是桌面最靓的仔？`);
    }
  }

  function feedSnack(id) {
    const food = CP_FOODS.find(f => f.id === id);
    if (!food) return;
    wakeUp();
    state.peek = null;
    state.hunger = Math.min(100, state.hunger + food.hunger);
    state.mood = Math.min(100, state.mood + food.mood);
    state.points += 1;
    updateTelemetry();
    layoutPet();
    triggerAnim(food.anim, 1350);
    spawnFx(food.fx, 8);
    pushLog('投喂', `${food.emoji} ${food.name} · 饱+${food.hunger} 情+${food.mood}`);
    showBubble(`炫了一口${food.emoji}${food.name}（${food.fxLabel}）！饱食度 ${Math.round(state.hunger)}、心情 ${Math.round(state.mood)}，幸福感拉满～`);
  }

  function dispatchAgent(taskName = '检索项目结构并跑单测') {
    wakeUp();
    clearInterval(state.agentTimer);
    const runId = ++state.agentRunId;
    agentPill.hidden = false;
    agentPill.dataset.done = 'false';
    const phases = [
      [14, `⚡ 子 Agent #${runId} · 扫描工作区文件`],
      [42, `⚡ 子 Agent #${runId} · ${taskName}`],
      [76, `⚡ 子 Agent #${runId} · 核对变更与边界用例`],
      [100, `✓ 子 Agent #${runId} · 执行完毕`],
    ];
    let step = 0;
    const applyStep = ([pct, title]) => {
      agentTitle.textContent = title;
      agentFill.style.width = `${pct}%`;
      agentPct.textContent = `${pct}%`;
    };
    applyStep(phases[0]);
    pushLog('派单', `子 Agent #${runId} 开始后台并行执行`);
    showBubble(`已把「${taskName}」派给后台独立 Agent #${runId} 并行执行！主聊天不受阻塞，咱们照常聊。`, {
      thinking: '调度 agent-worker.ps1 · 分配独立目录锁…',
      delay: 420,
    });
    spawnFx(['⚡', '✦'], 5);
    state.agentTimer = setInterval(() => {
      if (signal.aborted) { clearInterval(state.agentTimer); return; }
      step++;
      if (step < phases.length) {
        applyStep(phases[step]);
        if (step === phases.length - 1) {
          clearInterval(state.agentTimer);
          agentPill.dataset.done = 'true';
          state.ctx = Math.min(96, state.ctx + 2);
          state.cost = +(state.cost + 0.08).toFixed(2);
          state.points += 3;
          updateTelemetry();
          triggerAnim('hop', 1000);
          spawnFx(['✓', '✦', '⚡'], 6);
          pushLog('完成', `子 Agent #${runId} 全部检查通过，可随时 >_ 接管`);
          showBubble(`后台 Agent #${runId} 跑完啦：全部检查通过、零冲突。点 >_ 可以直接跳进终端看完整改动。`);
        }
      }
    }, reduced.matches ? 200 : 1050);
  }

  function startPomodoro() {
    clearInterval(state.pomoInterval);
    state.pomoLeft = 25 * 60;
    pomoPill.hidden = false;
    const paintTime = () => {
      const m = String(Math.floor(state.pomoLeft / 60)).padStart(2, '0');
      const s = String(state.pomoLeft % 60).padStart(2, '0');
      pomoTime.textContent = `${m}:${s}`;
    };
    paintTime();
    state.pomoInterval = setInterval(() => {
      if (signal.aborted) { clearInterval(state.pomoInterval); return; }
      state.pomoLeft = Math.max(0, state.pomoLeft - 1);
      paintTime();
      if (state.pomoLeft === 0) {
        clearInterval(state.pomoInterval);
        pomoPill.hidden = true;
        showBubble('🍅 25 分钟番茄钟到啦！起来喝口水、远眺一会儿吧～');
      }
    }, 1000);
  }

  function handleUserMessage(raw) {
    const text = raw.trim();
    if (!text) return;
    wakeUp();
    state.peek = null;
    state.ctx = Math.min(96, state.ctx + 1);
    state.cost = +(state.cost + 0.03).toFixed(2);
    state.mood = Math.min(100, state.mood + 2);
    updateTelemetry();
    layoutPet();

    const lower = text.toLowerCase();
    if (/高达|mecha|机甲/.test(lower)) { selectOutfit('mecha'); return; }
    if (/猫耳|猫|neko/.test(lower)) { selectOutfit('neko'); return; }
    if (/礼帽|绅士/.test(lower)) { selectOutfit('gentleman'); return; }
    if (/法师|星辰/.test(lower)) { selectOutfit('wizard'); return; }
    if (/潮人|耳机|墨镜/.test(lower)) { selectOutfit('cyber'); return; }
    if (/原版|脱掉/.test(lower)) { selectOutfit('classic'); return; }
    if (/睡|困|打盹|休息/.test(lower)) { toggleNap(true); return; }
    if (/吃|饿|饭团|奶茶|草莓|辣椒|喂/.test(lower)) {
      feedSnack(/奶茶/.test(lower) ? 'boba' : /草莓/.test(lower) ? 'berry' : /辣椒/.test(lower) ? 'chili' : 'onigiri');
      return;
    }
    if (/agent|派单|后台|并行|任务/.test(lower)) { dispatchAgent(text.slice(0, 18)); return; }
    if (/番茄|专注|pomodoro/.test(lower)) { startPomodoro(); showBubble(QUICK_TOOL_RESULTS.pomodoro.text, { thinking: QUICK_TOOL_RESULTS.pomodoro.status, delay: 380 }); return; }
    if (/翻译|英文|translate/.test(lower)) { showBubble(QUICK_TOOL_RESULTS.translate.text, { thinking: QUICK_TOOL_RESULTS.translate.status, delay: 460 }); return; }
    if (/查错|bug|报错/.test(lower)) { showBubble(QUICK_TOOL_RESULTS.check.text, { thinking: QUICK_TOOL_RESULTS.check.status, delay: 480 }); return; }

    triggerAnim('hop', 950);
    spawnFx(['💬', '✦'], 4);
    const reply = /你好|hi|hello|在吗/.test(lower)
      ? '在呢在呢！我现在就蹲在你桌面上，看屏、聊天、换装、派后台 Agent 都随叫随到～'
      : `收到「${text.slice(0, 24)}」！在真实桌面版里，我会结合当前屏幕截图和你的工作区上下文，在同一个 claude 会话里直接给出可执行答复。`;
    showBubble(reply, { thinking: 'ClaudePet · 读取上下文与当前窗口…', delay: 520 });
  }

  function pokePet() {
    if (hintEl) hintEl.hidden = true;
    if (state.sleeping) { toggleNap(false); return; }
    if (state.peek) {
      state.peek = null;
      state.x = 0.5;
      layoutPet();
      triggerAnim('hop', 1000);
      spawnFx(['✦', '♥'], 5);
      showBubble('被你发现我在边缘偷看啦！好吧好吧，乖乖出来陪你～');
      return;
    }
    const anims = ['hop', 'groove', 'blush', 'spin'];
    const anim = anims[state.pokeIndex % anims.length];
    const line = POKE_LINES[state.pokeIndex % POKE_LINES.length];
    state.pokeIndex++;
    state.mood = Math.min(100, state.mood + 2);
    state.points += 1;
    updateTelemetry();
    triggerAnim(anim, 1150);
    spawnFx(anim === 'groove' ? ['♪', '♫', '✦'] : anim === 'blush' ? ['♥', '✦', '♥'] : ['✦', '🧡', '·'], 6);
    showBubble(line);
  }

  // Pointer dragging with physics lift, velocity tilt, and magnetic screen-edge peek.
  petEl.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button > 0 || !enabled()) return;
    event.stopPropagation();
    const pRect = petEl.getBoundingClientRect();
    state.dragging = true;
    state.dragMoved = false;
    state.pointerId = event.pointerId;
    state.dragOffsetX = event.clientX - (pRect.left + pRect.width / 2);
    state.dragOffsetY = event.clientY - (pRect.top + pRect.height / 2);
    state.lastPx = event.clientX;
    state.lastPy = event.clientY;
    petEl.classList.add('is-dragging');
    petEl.setPointerCapture?.(event.pointerId);
    if (hintEl) hintEl.hidden = true;
  }, { signal });

  petEl.addEventListener('pointermove', event => {
    if (!state.dragging || event.pointerId !== state.pointerId) return;
    event.stopPropagation();
    const dx = event.clientX - state.lastPx;
    const dy = event.clientY - state.lastPy;
    if (!state.dragMoved && Math.hypot(dx, dy) > 4) {
      state.dragMoved = true;
      wakeUp();
      state.peek = null;
    }
    if (!state.dragMoved) return;
    const rect = arena.getBoundingClientRect();
    const cx = event.clientX - state.dragOffsetX - rect.left;
    const cy = event.clientY - state.dragOffsetY - rect.top;
    state.x = Math.max(0.05, Math.min(0.95, cx / Math.max(1, rect.width)));
    state.y = Math.max(0.28, Math.min(0.86, cy / Math.max(1, rect.height)));
    state.tilt = Math.max(-16, Math.min(16, dx * 0.9));
    state.lastPx = event.clientX;
    state.lastPy = event.clientY;
    layoutPet();
  }, { signal });

  function endDrag(event) {
    if (!state.dragging || event.pointerId !== state.pointerId) return;
    event.stopPropagation();
    const moved = state.dragMoved;
    state.dragging = false;
    state.pointerId = null;
    state.tilt = 0;
    petEl.classList.remove('is-dragging');
    if (!moved) {
      pokePet();
      return;
    }
    if (state.x <= 0.11) {
      state.peek = 'left';
      paintPet();
      layoutPet();
      showBubble('贴在左边缘偷偷看你写代码，不占桌面空间哦 👀');
    } else if (state.x >= 0.89) {
      state.peek = 'right';
      paintPet();
      layoutPet();
      showBubble('贴在右边缘暗中观察中…点我一下就跳出来！👀');
    } else {
      layoutPet();
      triggerAnim('hop', 700);
    }
  }
  petEl.addEventListener('pointerup', endDrag, { signal });
  petEl.addEventListener('pointercancel', endDrag, { signal });
  petEl.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      pokePet();
    }
  }, { signal });

  // Natural blinking timer
  function scheduleBlink() {
    clearTimeout(state.blinkTimer);
    state.blinkTimer = setTimeout(() => {
      if (signal.aborted) return;
      if (!state.sleeping && state.expression === 'normal' && enabled()) {
        state.expression = 'blink';
        paintPet();
        setTimeout(() => {
          if (signal.aborted) return;
          if (state.expression === 'blink') {
            state.expression = 'normal';
            paintPet();
          }
        }, 130);
      }
      scheduleBlink();
    }, 2800 + Math.random() * 2600);
  }
  scheduleBlink();

  // Click delegation for controls
  root.addEventListener('click', event => {
    const btn = event.target.closest('button');
    if (!btn || !root.contains(btn)) return;

    if (btn.matches('[data-cp-tab]')) {
      const target = btn.dataset.cpTab;
      root.querySelectorAll('[data-cp-tab]').forEach(tab => tab.setAttribute('aria-selected', String(tab === btn)));
      root.querySelectorAll('[data-cp-pane]').forEach(pane => { pane.hidden = pane.dataset.cpPane !== target; });
      return;
    }
    if (btn.matches('[data-cp-watch]')) {
      state.watchIndex = (state.watchIndex + 1) % CP_WATCH_MODES.length;
      const mode = CP_WATCH_MODES[state.watchIndex];
      watchIcon.textContent = mode.icon;
      watchLabel.textContent = mode.label;
      watchDiff.textContent = mode.diff;
      btn.dataset.mode = mode.id;
      showBubble(mode.reply);
      if (mode.id === 'game') triggerAnim('groove', 900);
      return;
    }
    if (btn.matches('[data-cp-outfit]')) {
      selectOutfit(btn.dataset.cpOutfit);
      return;
    }
    if (btn.matches('[data-cp-food]')) {
      feedSnack(btn.dataset.cpFood);
      return;
    }
    if (btn.matches('[data-cp-tool]')) {
      const key = btn.dataset.cpTool;
      const res = QUICK_TOOL_RESULTS[key];
      if (!res) return;
      wakeUp();
      if (key === 'pomodoro') startPomodoro();
      triggerAnim('hop', 900);
      showBubble(res.text, { thinking: res.status, delay: 440 });
      return;
    }
    if (btn.matches('[data-cp-quick]')) {
      const act = btn.dataset.cpQuick;
      if (act === 'look') {
        wakeUp();
        state.peek = null;
        layoutPet();
        triggerAnim('hop', 900);
        showBubble('刚扫了眼当前页面：排版很清爽，像素差分正常；如果想让我帮改一段代码，直接发话就行！', {
          thinking: 'capture.ps1 · 截取当前画面并比对 32×18 灰度差分…',
          delay: 560,
        });
      } else if (act === 'agent') {
        dispatchAgent();
      } else if (act === 'nap') {
        toggleNap();
      } else if (act === 'peek') {
        wakeUp();
        state.peek = state.peek === 'right' ? 'left' : 'right';
        state.y = 0.62;
        paintPet();
        layoutPet();
        showBubble('嗖——贴边隐身偷看中！再点一下我或拖出来就能回到桌中央。');
      }
      return;
    }
    if (btn.matches('[data-cp-handoff]')) {
      showToast('已执行 /handoff · 当前会话已同步交回终端（claude --resume）');
      spawnFx(['>_', '✦'], 4);
      return;
    }
    if (btn.matches('[data-cp-bubble-close]')) {
      bubbleEl.hidden = true;
      return;
    }
    if (btn.matches('[data-cp-pomo-stop]')) {
      clearInterval(state.pomoInterval);
      pomoPill.hidden = true;
      showBubble('番茄钟已收起，随时可以重新开始专注。');
    }
  }, { signal });

  chatForm.addEventListener('submit', event => {
    event.preventDefault();
    handleUserMessage(chatInput.value);
    chatInput.value = '';
  }, { signal });

  const resizeObserver = new ResizeObserver(() => layoutPet());
  resizeObserver.observe(arena);
  signal.addEventListener('abort', () => {
    clearTimeout(state.animTimer);
    clearTimeout(state.blinkTimer);
    clearTimeout(state.replyTimer);
    clearTimeout(state.toastTimer);
    clearInterval(state.agentTimer);
    clearInterval(state.pomoInterval);
    clearInterval(state.zInterval);
    resizeObserver.disconnect();
  }, { once: true });

  paintPet();
  updateTelemetry();
  requestAnimationFrame(layoutPet);
  return { layoutPet };
}
