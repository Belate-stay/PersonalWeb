import { renderPetSvg } from './claudepet-demo.js';

const visionDemo = {
  title: '实时看屏',
  theme: 'claudepet',
  follow: false,
  beats: [900, 2150, 3450, 5150, 6800],
  markup: () => `
    <div class="demo-cp demo-cp--vision" data-scene="idle">
      <div class="demo-cp-screen">
        <div class="demo-cp-screen-bar">
          <span class="demo-cp-dots" aria-hidden="true"><i></i><i></i><i></i></span>
          <strong data-cp-win>VS Code · PersonalWeb</strong>
          <span class="demo-cp-badge" data-cp-diff-badge>差分 0.4% · 0 Token 跳过</span>
        </div>
        <div class="demo-cp-screen-body">
          <div class="demo-cp-code-lines" data-cp-screen-content>
            <span></span><span></span><span></span>
          </div>
          <div class="demo-cp-scanline" aria-hidden="true"></div>
        </div>
      </div>
      <div class="demo-cp-stage-row">
        <div class="demo-cp-mini-pet" data-cp-demo-pet>${renderPetSvg({ outfit: 'gentleman' })}</div>
        <div class="demo-cp-comic" data-cp-demo-bubble>
          <small data-cp-demo-meta>本地看门 · 32×18 灰度像素差分</small>
          <p data-cp-demo-text>画面几乎没变，本地差分已直接跳过——这波不花一分钱 Token。</p>
        </div>
      </div>
    </div>`,
  prepare(view) {
    const root = view.querySelector('.demo-cp--vision');
    const win = root.querySelector('[data-cp-win]');
    const badge = root.querySelector('[data-cp-diff-badge]');
    const pet = root.querySelector('[data-cp-demo-pet]');
    const meta = root.querySelector('[data-cp-demo-meta]');
    const text = root.querySelector('[data-cp-demo-text]');
    const frames = [
      ['idle', 'VS Code · PersonalWeb', '差分 0.4% · 0 Token 跳过', 'normal', '本地看门 · 32×18 灰度像素差分', '画面几乎没变，本地差分已直接跳过——这波不花一分钱 Token。'],
      ['diff', 'VS Code · runtime/bubble.ps1 (23:41)', '差分 18.6% · 触发看屏', 'normal', '正在分析当前画面…', '检测到你还在深夜改 ClaudePet 的动效细节…'],
      ['reply', 'VS Code · runtime/bubble.ps1 (23:41)', '智能陪伴 · 气泡已送达', 'happy', '漫画气泡 · 悬停自动保持', '是啊，都 23:41 了。ClaudePet 的改动明天接着弄也不迟，早点歇着吧。'],
      ['reply', 'VS Code · runtime/bubble.ps1 (23:41)', '智能陪伴 · 气泡已送达', 'happy', '漫画气泡 · 悬停自动保持', '是啊，都 23:41 了。ClaudePet 的改动明天接着弄也不迟，早点歇着吧。'],
      ['dnd', '腾讯会议 · 屏幕共享中', '🔕 会议勿扰 · 自动静音', 'sleep', '自动识别会议 / PPT 场景', '检测到会议窗口，已自动切入勿扰待机，不弹窗、不播报语音。'],
      ['dnd', '腾讯会议 · 屏幕共享中', '🔕 会议勿扰 · 自动静音', 'sleep', '自动识别会议 / PPT 场景', '检测到会议窗口，已自动切入勿扰待机，不弹窗、不播报语音。'],
    ];
    let prev = -1;
    return (_elapsed, stage) => {
      const idx = Math.min(stage, frames.length - 1);
      if (idx === prev) return;
      prev = idx;
      const [scene, winLabel, diffLabel, expr, metaLabel, msg] = frames[idx];
      root.dataset.scene = scene;
      win.textContent = winLabel;
      badge.textContent = diffLabel;
      pet.innerHTML = renderPetSvg({ outfit: 'gentleman', expression: expr, blush: expr === 'happy' });
      meta.textContent = metaLabel;
      text.textContent = msg;
    };
  },
};

const handoffDemo = {
  title: '气泡与终端接力',
  theme: 'claudepet',
  follow: false,
  beats: [850, 1950, 3300, 4700, 6100],
  markup: () => `
    <div class="demo-cp demo-cp--handoff">
      <div class="demo-cp-chat-row" data-demo-in="0">
        <span class="demo-cp-user-pill">你：帮我看看刚才那个 CSS 溢出是怎么回事</span>
      </div>
      <div class="demo-cp-tool-row" data-demo-in="1">
        <span class="demo-cp-tool-dot" aria-hidden="true"></span>
        <span>内联思考 · <code>Read project-showcases.css</code> → 定位到移动端按钮宽度</span>
      </div>
      <div class="demo-cp-stage-row" data-demo-in="2">
        <div class="demo-cp-mini-pet">${renderPetSvg({ outfit: 'classic', expression: 'happy' })}</div>
        <div class="demo-cp-comic">
          <small>漫画气泡 · ctx 11% · ¥2.44</small>
          <p>找到啦！390px 下按钮固定宽度略宽，改用 <code>minmax(0, 1fr)</code> 就齐平了。需要直接改文件吗？</p>
        </div>
      </div>
      <div class="demo-cp-handoff-bar" data-demo-in="3" data-demo-press="3">
        <span>点击气泡右上角 <code>&gt;_ /handoff</code></span>
        <strong>一键交回终端 →</strong>
      </div>
      <div class="demo-cp-terminal" data-demo-in="4">
        <div class="demo-cp-term-head"><span>PowerShell · claude --resume</span><span>同一会话已衔接</span></div>
        <pre><code>&gt; claude --resume session_cp_0232
✓ 已载入桌宠气泡上下文（11% ctx），继续修改样式文件…</code></pre>
      </div>
    </div>`,
};

const toolsDemo = {
  title: '语音与快捷工具',
  theme: 'claudepet',
  follow: false,
  beats: [900, 2100, 3400, 4800, 6100],
  markup: () => `
    <div class="demo-cp demo-cp--tools">
      <div class="demo-cp-voice-bar" data-demo-in="0">
        <span class="demo-cp-hotkey">右 Ctrl</span>
        <span class="demo-cp-wave" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></span>
        <span class="demo-cp-voice-text" data-cp-voice-text>按住热键离线中文识别中…</span>
      </div>
      <div class="demo-cp-tool-grid" data-demo-in="1">
        <span data-cp-tool-tile="0">🌐 翻译</span>
        <span data-cp-tool-tile="1">📝 总结</span>
        <span data-cp-tool-tile="2">💡 解释</span>
        <span data-cp-tool-tile="3">✨ 润色</span>
        <span data-cp-tool-tile="4">🔍 查错</span>
        <span data-cp-tool-tile="5">📋 提取</span>
      </div>
      <div class="demo-cp-stage-row" data-demo-in="3">
        <div class="demo-cp-mini-pet">${renderPetSvg({ outfit: 'cyber', expression: 'happy' })}</div>
        <div class="demo-cp-comic">
          <small>🔊 Windows 原生 TTS（瑶瑶）· 播报自动防回声</small>
          <p>润色完毕：把口语改成了更利落的英文说明，并附带复制按钮——直接 Ctrl+V 就能贴进 README。</p>
        </div>
      </div>
    </div>`,
  prepare(view) {
    const voiceText = view.querySelector('[data-cp-voice-text]');
    const tiles = [...view.querySelectorAll('[data-cp-tool-tile]')];
    let prev = -1;
    return (_elapsed, stage) => {
      if (stage === prev) return;
      prev = stage;
      voiceText.textContent = stage >= 1 ? '“帮我把剪贴板这段更新说明润色成英文”' : '按住热键离线中文识别中…';
      tiles.forEach((tile, i) => tile.toggleAttribute('data-active', stage >= 2 && (i === 0 || i === 3)));
    };
  },
};

const agentsDemo = {
  title: '后台并行调度',
  theme: 'claudepet',
  follow: false,
  beats: [700, 1700, 2900, 4200, 5600, 6800],
  markup: () => `
    <div class="demo-cp demo-cp--agents">
      <div class="demo-cp-agent-head">
        <strong>⚡ 多 Agent 管家</strong>
        <span>自动调度 · 并行上限 3 个 · 静默后台不弹窗</span>
      </div>
      <ul class="demo-cp-agent-list" aria-label="后台并行 Agent 列表">
        <li data-cp-worker="0">
          <div><strong>#1 研究 Agent</strong><small data-cp-wmsg="0">待命</small></div>
          <div class="demo-cp-wbar"><i data-cp-wfill="0" style="width:0%"></i></div>
          <span class="demo-mono" data-cp-wpct="0">0%</span>
        </li>
        <li data-cp-worker="1">
          <div><strong>#2 编码 Agent</strong><small data-cp-wmsg="1">待命</small></div>
          <div class="demo-cp-wbar"><i data-cp-wfill="1" style="width:0%"></i></div>
          <span class="demo-mono" data-cp-wpct="1">0%</span>
        </li>
        <li data-cp-worker="2">
          <div><strong>#3 校验 Agent</strong><small data-cp-wmsg="2">待命</small></div>
          <div class="demo-cp-wbar"><i data-cp-wfill="2" style="width:0%"></i></div>
          <span class="demo-mono" data-cp-wpct="2">0%</span>
        </li>
      </ul>
      <div class="demo-cp-stage-row demo-cp-agent-footer">
        <div class="demo-cp-mini-pet" data-cp-agent-pet>${renderPetSvg({ outfit: 'mecha', expression: 'normal' })}</div>
        <div class="demo-cp-comic">
          <small data-cp-agent-status>主聊天秒回不阻塞 · 目录锁已启用</small>
          <p data-cp-agent-reply>已拆成 3 个独立任务丢进后台并行跑，你继续逛网页，做完我第一时间冒泡叫你。</p>
        </div>
      </div>
    </div>`,
  prepare(view) {
    const workers = [0, 1, 2].map(i => ({
      row: view.querySelector(`[data-cp-worker="${i}"]`),
      msg: view.querySelector(`[data-cp-wmsg="${i}"]`),
      fill: view.querySelector(`[data-cp-wfill="${i}"]`),
      pct: view.querySelector(`[data-cp-wpct="${i}"]`),
    }));
    const pet = view.querySelector('[data-cp-agent-pet]');
    const status = view.querySelector('[data-cp-agent-status]');
    const reply = view.querySelector('[data-cp-agent-reply]');
    const targets = [
      { start: 200, dur: 2700, labels: ['扫描 runtime/ 与插件清单', '整理文件依赖', '✓ 扫描完成'] },
      { start: 650, dur: 3600, labels: ['应用样式与动画修改', '目录锁防冲突写入', '✓ 改动已落盘'] },
      { start: 1300, dur: 3900, labels: ['等待改动落盘', '执行语法与回归自检', '✓ 全部通过'] },
    ];
    let doneShown = false;
    return (elapsed, _stage, instant) => {
      let allDone = true;
      targets.forEach((cfg, i) => {
        const raw = instant ? 1 : Math.max(0, Math.min(1, (elapsed - cfg.start) / cfg.dur));
        const eased = 1 - (1 - raw) ** 2.4;
        const pct = Math.round(eased * 100);
        if (pct < 100) allDone = false;
        const w = workers[i];
        w.fill.style.width = `${pct}%`;
        w.pct.textContent = `${pct}%`;
        w.row.toggleAttribute('data-done', pct === 100);
        w.row.toggleAttribute('data-active', pct > 0 && pct < 100);
        w.msg.textContent = pct === 0 ? '排队中…' : pct < 55 ? cfg.labels[0] : pct < 100 ? cfg.labels[1] : cfg.labels[2];
      });
      if (allDone !== doneShown) {
        doneShown = allDone;
        pet.innerHTML = renderPetSvg({ outfit: 'mecha', expression: allDone ? 'happy' : 'normal', blush: allDone });
        status.textContent = allDone ? '3 / 3 后台任务全部完工 · 可点 >_ 接管' : '主聊天秒回不阻塞 · 目录锁已启用';
        reply.textContent = allDone
          ? '三个子 Agent 全部跑完啦！代码零冲突、自检全通过，点 >_ 就能跳进终端查看汇总。'
          : '已拆成 3 个独立任务丢进后台并行跑，你继续逛网页，做完我第一时间冒泡叫你。';
      }
    };
  },
};

const wardrobeDemo = {
  title: '12 套衣橱试穿',
  theme: 'claudepet',
  follow: false,
  beats: [1100, 2400, 3800, 5300, 6600],
  markup: () => `
    <div class="demo-cp demo-cp--wardrobe">
      <div class="demo-cp-wardrobe-stage">
        <div class="demo-cp-showcase-pet" data-cp-wpet>${renderPetSvg({ outfit: 'classic' })}</div>
        <div class="demo-cp-wardrobe-meta">
          <span class="demo-cp-time-pill">⏱ 可用 118 分 · 每在线 1 分钟 +1 分</span>
          <strong data-cp-wname>经典原版</strong>
          <p data-cp-wdesc>纯粹珊瑚小人 · 12 套多部位装扮均可实时试穿</p>
        </div>
      </div>
      <div class="demo-cp-wardrobe-cards">
        <div class="demo-cp-wcard" data-cp-wcard="0"><strong>绅士礼帽</strong><small>礼帽+领结+白手套</small></div>
        <div class="demo-cp-wcard" data-cp-wcard="1"><strong>软萌猫耳</strong><small>猫耳+肉垫白爪+鱼干</small></div>
        <div class="demo-cp-wcard" data-cp-wcard="2"><strong>星辰法师</strong><small>星帽+晶球法杖+星阵</small></div>
        <div class="demo-cp-wcard" data-cp-wcard="3"><strong>传说高达</strong><small>双光翼+光剑+喷焰核</small></div>
      </div>
    </div>`,
  prepare(view) {
    const pet = view.querySelector('[data-cp-wpet]');
    const name = view.querySelector('[data-cp-wname]');
    const desc = view.querySelector('[data-cp-wdesc]');
    const cards = [...view.querySelectorAll('[data-cp-wcard]')];
    const sequence = [
      ['classic', '经典原版', '纯粹珊瑚小人 · 12 套多部位装扮均可实时试穿', -1, 'normal'],
      ['gentleman', '绅士礼帽 · 穿戴中', '黑金礼帽 + 红领结 + 白手套，零门槛默认解锁', 0, 'happy'],
      ['neko', '软萌猫耳 · 试穿中', '粉白猫耳 + 肉垫白爪 + 小鱼干（90 时光分兑换）', 1, 'happy'],
      ['wizard', '星辰法师 · 试穿中', '星月尖帽 + 晶球法杖，自带旋转星辉特效（160 分）', 2, 'happy'],
      ['mecha', '传说高达 · 试穿中', '青色双光翼 + 发光光剑 + 胸口推进喷焰核（380 分）', 3, 'happy'],
      ['mecha', '传说高达 · 试穿中', '青色双光翼 + 发光光剑 + 胸口推进喷焰核（380 分）', 3, 'happy'],
    ];
    let prev = -1;
    return (_elapsed, stage) => {
      const idx = Math.min(stage, sequence.length - 1);
      if (idx === prev) return;
      prev = idx;
      const [outfit, title, detail, activeCard, expr] = sequence[idx];
      pet.innerHTML = renderPetSvg({ outfit, expression: expr, blush: outfit === 'neko' });
      pet.dataset.outfit = outfit;
      name.textContent = title;
      desc.textContent = detail;
      cards.forEach((c, i) => c.toggleAttribute('data-active', i === activeCard));
    };
  },
};

const careDemo = {
  title: '投喂与深夜打盹',
  theme: 'claudepet',
  follow: false,
  beats: [1100, 2500, 4100, 5800],
  markup: () => `
    <div class="demo-cp demo-cp--care">
      <div class="demo-cp-care-meters">
        <div><span>♥ 心情</span><div class="demo-cp-wbar"><i data-cp-mood-bar style="width:72%"></i></div><strong class="demo-mono" data-cp-mood-val>72</strong></div>
        <div><span>🍙 饱食</span><div class="demo-cp-wbar"><i data-cp-hunger-bar style="width:64%"></i></div><strong class="demo-mono" data-cp-hunger-val>64</strong></div>
      </div>
      <div class="demo-cp-stage-row">
        <div class="demo-cp-mini-pet" data-cp-cpet>${renderPetSvg({ outfit: 'neko', expression: 'normal' })}</div>
        <div class="demo-cp-comic">
          <small data-cp-cmeta>桌宠养成 · 12 种美食自带专属动画特效</small>
          <p data-cp-ctext>肚子有点咕噜响啦，投喂点小零食能涨饱食度和心情哦～</p>
        </div>
      </div>
      <div class="demo-cp-snack-strip">
        <span data-cp-snack="0">🍓 甜心草莓</span>
        <span data-cp-snack="1">🧋 波霸奶茶</span>
        <span data-cp-snack="2">🌶️ 魔鬼辣椒</span>
        <span data-cp-snack="3">🌙 深夜打盹</span>
      </div>
    </div>`,
  prepare(view) {
    const moodBar = view.querySelector('[data-cp-mood-bar]');
    const moodVal = view.querySelector('[data-cp-mood-val]');
    const hungerBar = view.querySelector('[data-cp-hunger-bar]');
    const hungerVal = view.querySelector('[data-cp-hunger-val]');
    const pet = view.querySelector('[data-cp-cpet]');
    const meta = view.querySelector('[data-cp-cmeta]');
    const text = view.querySelector('[data-cp-ctext]');
    const snacks = [...view.querySelectorAll('[data-cp-snack]')];
    const frames = [
      [72, 64, 'normal', false, -1, '桌宠养成 · 12 种美食自带专属动画特效', '肚子有点咕噜响啦，投喂点小零食能涨饱食度和心情哦～'],
      [84, 78, 'happy', true, 0, '投喂 🍓 甜心草莓 · 脸红冒爱心', '哇是甜心草莓！心情 +12、饱食度 +14，脸都吃红啦 ♥'],
      [98, 94, 'happy', false, 1, '投喂 🧋 波霸奶茶 · 吨吨摇摆', '再来一杯波霸奶茶吨吨吨！心情满格 98，写代码干劲十足 ♪'],
      [100, 100, 'happy', true, 2, '投喂 🌶️ 魔鬼辣椒 · 喷火狂蹦', '嘶哈好辣但好过瘾！！全属性 100 达成～'],
      [100, 96, 'sleep', false, 3, '🌙 深夜自动打盹 · 伴你收尾', '夜深了，我先在屏幕右下角眯一会儿 zZz，随时戳我就能醒来。'],
    ];
    let prev = -1;
    return (_elapsed, stage) => {
      const idx = Math.min(stage, frames.length - 1);
      if (idx === prev) return;
      prev = idx;
      const [mood, hunger, expr, blush, active, metaText, msg] = frames[idx];
      moodBar.style.width = `${mood}%`;
      moodVal.textContent = String(mood);
      hungerBar.style.width = `${hunger}%`;
      hungerVal.textContent = String(hunger);
      pet.innerHTML = renderPetSvg({ outfit: 'neko', expression: expr, blush });
      meta.textContent = metaText;
      text.textContent = msg;
      snacks.forEach((s, i) => s.toggleAttribute('data-active', i === active));
    };
  },
};

export const claudePetDemos = [
  [visionDemo, handoffDemo, toolsDemo],
  [agentsDemo],
  [wardrobeDemo, careDemo],
];
