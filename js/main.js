/* ============ 入口：启动 / 首页 / 全局事件 ============ */

async function refreshHome(applySettings) {
  const d = await apiGet('/api/bootstrap');
  App.state.settings = d.settings;
  App.state.stats = d.stats;
  App.state.themes = d.themes;
  pickVoice();  // 设置就绪后按 voice_name 重新选音色
  const s = d.settings, st = d.stats;

  // 顶部
  $('#starCount').textContent = s.stars || 0;
  $('#pointCount').textContent = s.points || 0;
  document.body.dataset.theme = s.theme || 'macaron';
  document.body.dataset.font = s.font || 'kai';   // 全局字体：楷体 / 宋体 / 圆体（同尺寸只换字体）
  document.body.classList.toggle('eye-care', s.eye_care === '1');
  $('#btnEye').classList.toggle('off', s.eye_care !== '1');

  // 首页
  const who = (Account.current() && Account.current().name) || s.child_name || '小朋友';
  renderSky(who);
  const remain = Math.max(0, st.daily_goal - st.learned_today);
  $('#heroTip').innerHTML = remain
    ? `今天还有 <b>${remain}</b> 个新字宝宝在等你哦～`
    : `今天的 <b>${st.daily_goal}</b> 个字已经学完，真棒！`;
  const cloudTag = (window.Cloud && Cloud.loggedIn()) ? '☁️ 已同步 · ' : '';
  $('#brandSub').textContent = cloudTag
    + (Account.current() ? Account.current().avatar + ' ' + Account.current().name + ' · ' : '')
    + (st.streak > 0 ? `连续学习 ${st.streak} 天 🔥` : '今天也要加油鸭～');

  $('#stLearned').textContent = st.learned;
  $('#stToday').textContent = st.learned_today;
  $('#stDue').textContent = st.due;
  $('#stStreak').textContent = st.streak;

  // 「今日进度」：汇总今日所有学习活动（学 / 复习 / 测试 / 游戏），做完任何一项都会增长
  const act = st.today_act || 0;
  const pct = st.daily_goal ? Math.min(100, act / st.daily_goal * 100) : 0;
  $('#progressFill').style.width = pct + '%';
  $('#progressText').textContent = `${act} / ${st.daily_goal}`;
  const pb = $('#progressBreak');
  if (pb) pb.innerHTML = `📖 学 ${st.today_learn || 0} · 🔁 复习 ${st.today_review || 0} · 📝 测试 ${st.today_test || 0} · 🎮 玩 ${st.today_game || 0}`;

  const badge = $('#badgeReview');
  if (badge) { badge.textContent = st.due; badge.classList.toggle('show', st.due > 0); }

  if (applySettings && App.view === 'learn') loadLearn();
  // 静默写回已达成成就（老用户首次进入即点亮里程碑勋章，不弹窗）
  apiGet('/api/medals/progress').catch(() => {});
  loadAiTip();  // AI 每日一句话（本地语录兜底，不阻塞渲染）
  loadAiCarousel();  // AI 推荐轮播（数据驱动，卡片可点）
}

/* AI 每日一句话：显示在首页问候下方，点击可朗读 */
let _tipShown = false;
async function loadAiTip() {
  try {
    const d = await apiGet('/api/ai/tip').catch(() => null);
    if (!d || !d.tip) return;
    let el = $('#heroTip2');
    if (!el) {
      const hero = document.querySelector('.hero');
      if (!hero) return;
      hero.insertAdjacentHTML('beforeend', `<p class="hero-tip2" id="heroTip2" title="点我朗读">💬 ${esc(d.tip)}</p>`);
      el = $('#heroTip2');
      el.onclick = () => globalSpeak(d.tip);
    } else {
      el.innerHTML = `💬 ${esc(d.tip)}`;
    }
    if (!_tipShown) { _tipShown = true; }
  } catch (e) { /* 忽略 */ }
}

/* ---------- 全局事件绑定 ---------- */
function bindGlobal() {
  $$('.tab').forEach(t => t.onclick = () => {
    const name = t.textContent.trim();
    const view = t.dataset.view;
    go(view);
    // 每次点击只朗读一次：首页读问候语（含孩子名字），其余读功能名，避免「功能名+内容」重复朗读
    if (view === 'home') setTimeout(() => globalSpeak($('#helloText').textContent), 350);
    else globalSpeak(name);
  });
  $('.brand').onclick = () => go('home');
  $$('[data-go]').forEach(b => b.onclick = () => {
    const view = b.dataset.go;
    if (view === 'learn' && b.dataset.sub) {
      // 首页快捷入口：每日故事 → 进学习页并切到故事模式
      Learn.mode = b.dataset.sub;
    }
    go(view);
  });

  $('#btnNextStep').onclick = nextStep;
  $('#btnPrevWord').onclick = prevWord;

  $('#btnWordAdd').onclick = () => editWord(null);
  $('#btnWordImport').onclick = importWords;
  $('#btnWordExport').onclick = async () => {
    const csv = await apiGet('/api/words/export', { grade: Words.grade });
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'mumu_words' + (Words.grade !== 'all' ? '_' + Words.grade : '') + '.csv';
    document.body.appendChild(a); a.click(); a.remove();
    URL.revokeObjectURL(url);
    toast('已导出 CSV ✓');
  };
  $('#wGrade').onchange = e => { Words.grade = e.target.value; loadWords(); };
  let timer = null;
  $('#wSearch').oninput = e => {
    clearTimeout(timer);
    timer = setTimeout(() => { Words.q = e.target.value.trim(); loadWords(); }, 300);
  };

  $('#btnEye').onclick = async () => {
    const on = App.state.settings.eye_care === '1' ? '0' : '1';
    App.state.settings.eye_care = on;
    document.body.classList.toggle('eye-care', on === '1');
    $('#btnEye').classList.toggle('off', on !== '1');
    await apiPost('/api/settings/save', { eye_care: on });
    toast(on === '1' ? '🌙 护眼模式已开启' : '☀️ 已切回明亮模式');
  };

  $('#btnSwitch').onclick = () => { if (window.__enterApp) Account.showLogin(window.__enterApp); };

  // 家长/老师 身份切换（持久化到 localStorage，刷新后保持）
  const savedRole = localStorage.getItem('mumu_role') || 'child';
  $$('#roleSwitch .role').forEach(x => x.classList.toggle('active', x.dataset.role === savedRole));
  $('#roleSwitch').addEventListener('click', e => {
    const b = e.target.closest('.role'); if (!b) return;
    const role = b.dataset.role;
    localStorage.setItem('mumu_role', role);
    $$('#roleSwitch .role').forEach(x => x.classList.toggle('active', x === b));
    const who = (Account.current() && Account.current().name) || App.state.settings.child_name || '小朋友';
    renderSky(who);
    toast(role === 'adult' ? '已切换到家长 / 老师视角' : '回到小朋友视角啦');
  });

  // AI 推荐轮播左右箭头
  const aiC = $('#aiCarousel');
  if (aiC) {
    $('#aiPrev').onclick = () => aiC.scrollBy({ left: -280, behavior: 'smooth' });
    $('#aiNext').onclick = () => aiC.scrollBy({ left: 280, behavior: 'smooth' });
  }

  // 设置：长按 2 秒进入（进度环 + 提示），防小朋友误触
  const setBtn = $('#btnSettings');
  (function () {
    let timer = null;
    const start = () => {
      setBtn.classList.add('pressing');
      timer = setTimeout(() => {
        setBtn.classList.remove('pressing');
        go('parent');
        toast('🔒 已进入家长设置');
      }, 2000);
    };
    const cancel = () => {
      if (timer) { clearTimeout(timer); timer = null; }
      setBtn.classList.remove('pressing');
      void setBtn.offsetWidth;
    };
    setBtn.addEventListener('pointerdown', start);
    setBtn.addEventListener('pointerup', cancel);
    setBtn.addEventListener('pointerleave', cancel);
    setBtn.addEventListener('pointercancel', cancel);
  })();

  // 首页「AI 推荐今日计划」→ 进入今日学习并触发 AI 排序
  const aiPlan = $('#btnAiPlan');
  if (aiPlan) aiPlan.onclick = () => { Learn.aiToday = true; go('learn'); };

  // 键盘快捷键：Enter 下一步
  document.addEventListener('keydown', e => {
    if (e.key === 'Enter' && App.view === 'learn') nextStep();
    if (e.key === 'Escape') closeModal();
  });
}

/* ============================================================
   时间问候 + 太阳 / 月亮（随当前时间变化）
   ============================================================ */
const SUN_SVG = `<svg viewBox="0 0 64 64" width="56" height="56"><defs><radialGradient id="sunG"><stop offset="0" stop-color="#fff3b0"/><stop offset="1" stop-color="#F9E076"/></radialGradient></defs><g stroke="#F9E076" stroke-width="4" stroke-linecap="round"><path d="M32 6 V14"/><path d="M32 50 V58"/><path d="M6 32 H14"/><path d="M50 32 H58"/><path d="M13 13 L19 19"/><path d="M45 45 L51 51"/><path d="M51 13 L45 19"/><path d="M19 45 L13 51"/></g><circle cx="32" cy="32" r="16" fill="url(#sunG)"/><circle cx="27" cy="30" r="2" fill="#7a4b1e"/><circle cx="37" cy="30" r="2" fill="#7a4b1e"/><path d="M27 36 Q32 41 37 36" stroke="#7a4b1e" stroke-width="2.5" fill="none" stroke-linecap="round"/></svg>`;
const MOON_SVG = `<svg viewBox="0 0 64 64" width="56" height="56"><defs><radialGradient id="moonG"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#7EC8E3"/></radialGradient></defs><circle cx="34" cy="30" r="18" fill="url(#moonG)"/><circle cx="27" cy="28" r="14" fill="#FFFCF5"/><circle cx="46" cy="20" r="2" fill="#FFB88C"/><circle cx="50" cy="34" r="1.6" fill="#7BD3B6"/><circle cx="44" cy="44" r="1.4" fill="#F9E076"/></svg>`;

function timeGreeting(role, who) {
  const h = new Date().getHours();
  if (role === 'adult') return { greet: '家长 / 老师，您好！', isDay: h >= 6 && h < 18 };
  let g;
  if (h < 6) g = '夜深啦';
  else if (h < 11) g = '早上好';
  else if (h < 14) g = '中午好';
  else if (h < 18) g = '下午好';
  else if (h < 22) g = '晚上好';
  else g = '夜深啦';
  return { greet: `${g}，${who}！`, isDay: h >= 6 && h < 18 };
}
function renderSky(who) {
  const role = localStorage.getItem('mumu_role') || 'child';
  const { greet, isDay } = timeGreeting(role, who);
  const ht = $('#helloText'); if (ht) ht.textContent = greet;
  const sky = $('#skyIcon'); if (!sky) return;
  sky.innerHTML = isDay ? SUN_SVG : MOON_SVG;
}

/* ============================================================
   友好空状态：小云朵拿画笔（不显示 Error）
   ============================================================ */
function emptyState(title, tip) {
  return `<div class="empty-state">
    <svg viewBox="0 0 160 130"><ellipse cx="70" cy="60" rx="42" ry="26" fill="#fff"/><ellipse cx="48" cy="64" rx="20" ry="16" fill="#fff"/><ellipse cx="96" cy="64" rx="20" ry="16" fill="#fff"/><circle cx="62" cy="56" r="3" fill="#5b5147"/><circle cx="78" cy="56" r="3" fill="#5b5147"/><path d="M64 64 Q70 70 76 64" stroke="#5b5147" stroke-width="2.5" fill="none" stroke-linecap="round"/><g transform="rotate(35 110 80)"><rect x="104" y="70" width="10" height="34" rx="4" fill="#7BD3B6"/><rect x="104" y="62" width="10" height="10" rx="3" fill="#FFB88C"/><path d="M104 62 l5 -12 l5 12Z" fill="#7EC8E3"/></g><circle cx="110" cy="40" r="3" fill="#F9E076"/><circle cx="124" cy="54" r="2.5" fill="#FFB88C"/></svg>
    <div class="tip">${esc(title)}<br>${esc(tip)}</div>
  </div>`;
}

/* ============================================================
   AI 智能推荐轮播（火花徽章 + 热度小苗 + 呼吸箭头 + 空状态）
   ============================================================ */
function aiIllu(kind) {
  if (kind === 'learn') return `<svg viewBox="0 0 120 90"><rect x="20" y="30" width="80" height="48" rx="10" fill="#fff" stroke="#7BD3B6" stroke-width="3"/><path d="M60 30 V18" stroke="#7BD3B6" stroke-width="3"/><circle cx="48" cy="54" r="3" fill="#5b5147"/><circle cx="72" cy="54" r="3" fill="#5b5147"/><path d="M52 64 Q60 70 68 64" stroke="#5b5147" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M40 44 l4 8 8 1 -6 6 2 9 -8-5 -8 5 2-9 -6-6 8-1Z" fill="#F9E076" stroke="#d9b43e" stroke-width="1.5"/></svg>`;
  if (kind === 'review') return `<svg viewBox="0 0 120 90"><circle cx="50" cy="44" r="22" fill="none" stroke="#7EC8E3" stroke-width="6"/><line x1="66" y1="60" x2="86" y2="80" stroke="#7EC8E3" stroke-width="8" stroke-linecap="round"/><text x="50" y="54" font-size="30" text-anchor="middle" fill="#5b5147" font-family="Nunito">木</text></svg>`;
  if (kind === 'story') return `<svg viewBox="0 0 120 90"><path d="M30 24 Q60 16 60 24 L60 70 Q60 62 30 70 Z" fill="#fff" stroke="#e09a63" stroke-width="2"/><path d="M90 24 Q60 16 60 24 L60 70 Q60 62 90 70 Z" fill="#FFB88C" stroke="#e09a63" stroke-width="2"/><path d="M60 24 V70" stroke="#e09a63" stroke-width="2"/><path d="M60 70 L64 80 L68 70Z" fill="#7BD3B6"/></svg>`;
  return '';
}
function heatHTML(heat) {
  let s = '<div class="ai-heat">';
  for (let i = 0; i < 3; i++) {
    const cls = i < heat ? 'h3' : (i === heat ? 'h2' : 'h1');
    s += `<span class="sprout ${cls}"></span>`;
  }
  return s + '</div>';
}
function aiCard(c) {
  return `<div class="ai-course ${c.cls}" data-go="${c.go}" ${c.sub ? `data-sub="${c.sub}"` : ''}>
    <div class="ai-sparkle"><svg viewBox="0 0 24 24" fill="#fff"><path d="M12 2 l2 7 7 2 -7 2 -2 7 -2-7 -7-2 7-2Z"/></svg>AI 智能推荐</div>
    <div class="ai-illu">${c.illu}</div>
    <div class="ai-title">${esc(c.title)}</div>
    <div class="ai-desc">${esc(c.desc)}</div>
    ${heatHTML(c.heat)}
  </div>`;
}
async function loadAiCarousel() {
  const wrap = $('#aiCarousel'); if (!wrap) return;
  const st = App.state.stats || {}, s = App.state.settings || {};
  const who = (Account.current() && Account.current().name) || s.child_name || '小朋友';
  const remain = Math.max(0, (st.daily_goal || 0) - (st.learned_today || 0));
  const cards = [];
  if (st.due > 0) cards.push({ cls: 'c3', title: `复习 ${st.due} 个老字宝宝`, desc: '快要忘记啦，复习一下记得更牢', heat: 3, go: 'learn', sub: null, illu: aiIllu('review') });
  if (remain > 0) cards.push({ cls: 'c1', title: `学习新字 ${remain} 个`, desc: '今天的新字宝宝在等你认识', heat: remain >= 4 ? 3 : 2, go: 'learn', sub: null, illu: aiIllu('learn') });
  cards.push({ cls: 'c2', title: '今日故事时间', desc: '听一篇温柔的童话，培养专注与想象', heat: 2, go: 'learn', sub: 'story', illu: aiIllu('story') });
  if (!cards.length) { wrap.innerHTML = emptyState('暂时没有推荐内容～', '小云朵正在用画笔为你准备惊喜呢！'); return; }
  wrap.innerHTML = cards.map(aiCard).join('');
  $$('#aiCarousel .ai-course').forEach(card => {
    card.onclick = () => {
      const g = card.dataset.go;
      if (g === 'learn' && card.dataset.sub) Learn.mode = card.dataset.sub;
      if (g === 'learn') Learn.aiToday = true;
      go(g);
    };
  });
}

/* ---------- 启动 ---------- */
/* 进入某个账号：加载其独立数据库 + 刷新首页 */
async function enterApp(account) {
  App.account = account;
  document.body.dataset.account = account.id;
  // 进入前先从云端拉取该账号最新整库（跨设备同步的关键一步）
  if (window.Cloud && Cloud.active() && Cloud.loggedIn() && account.cloud_id) {
    try { await Cloud.pullBeforeEnter(account); } catch (e) { console.warn('云端拉取失败，使用本地数据', e); }
  }
  await Db.init(account.id);
  if (account.name) {
    try {
      const cur = (await apiGet('/api/settings')).settings.child_name || '';
      if (!cur || cur === '小朋友') await apiPost('/api/settings/save', { child_name: account.name });
    } catch (e) {}
  }
  const hs = document.getElementById('heroScene'); if (hs) hs.innerHTML = sceneHero();
  await refreshHome();
  startUsageTracker();     // 进入后启动「今日使用时间」累计（按真实可见时长）
  loadAudioMap();          // 预加载微软·云夏离线音频清单，首个发音零等待
  loadSentenceMap();       // 预加载 Piper 自然整句语音包
  go('home');
}

/* 今日使用时间：累计当天真实在页面的秒数，节流落库并向看板实时同步 */
function todayStr() { return new Date().toISOString().slice(0, 10); }
function startUsageTracker() {
  if (window.__usageStarted) return;
  window.__usageStarted = true;
  let last = Date.now(), day = todayStr();
  setInterval(() => {
    if (document.visibilityState !== 'visible') { last = Date.now(); return; }
    const now = Date.now(), dt = Math.floor((now - last) / 1000); last = now;
    if (dt <= 0) return;
    const cur = todayStr();
    if (cur !== day) { day = cur; if (App.state.stats) App.state.stats.today_usage_sec = 0; }  // 跨日归零
    const sec = ((App.state.stats && App.state.stats.today_usage_sec) || 0) + dt;
    if (App.state.stats) App.state.stats.today_usage_sec = sec;
    const u = document.getElementById('dashUsage');
    if (u) u.textContent = Math.floor(sec / 60) + ' 分钟';
    apiPost('/api/usage', { sec }).catch(() => {});
  }, 5000);
}

(async function boot() {
  mountIcons();                       // 注入卡通简笔画图标
  loadAudioMap();                    // 预加载离线音频清单，确保首个发音同步、不被自动播放策略拦截
  loadSentenceMap();                 // 预加载 Piper 自然整句语音包
  detectAudioMode().then(() => { if (AUDIO_MODE === 'zip') ensureAudioReady(); }); // 探测部署形态，zip 形态后台解压
  bindGlobal();
  if (window.Cloud) { try { await Cloud.init(); } catch (e) {} }  // 初始化云端（未配置则自动降级）
  const acc = await Account.init();  // 读取账号信息（不再自动进入，需先登录再使用）
  window.__enterApp = enterApp;
  Account.showLogin(enterApp);       // 先登录 / 选择小朋友，再进入应用
  console.log('%c🌰 木木识字 已启动', 'font-size:16px;color:#FF8FAE');
})();
