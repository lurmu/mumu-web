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
  document.body.classList.toggle('eye-care', s.eye_care === '1');
  $('#btnEye').classList.toggle('off', s.eye_care !== '1');

  // 首页
  const who = (Account.current() && Account.current().name) || s.child_name || '小朋友';
  $('#helloText').textContent = `你好呀，${who}！`;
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
    globalSpeak(name);
    if (view === 'home') setTimeout(() => globalSpeak($('#helloText').textContent), 350);  // 首页问候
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

  $('#btnSettings').onclick = () => go('pc');

  // 首页「AI 推荐今日计划」→ 进入今日学习并触发 AI 排序
  const aiPlan = $('#btnAiPlan');
  if (aiPlan) aiPlan.onclick = () => { Learn.aiToday = true; go('learn'); };

  // 键盘快捷键：Enter 下一步
  document.addEventListener('keydown', e => {
    if (e.key === 'Enter' && App.view === 'learn') nextStep();
    if (e.key === 'Escape') closeModal();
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
  loadAudioMap();          // 预加载微软·云夏离线音频清单，首个发音零等待
  loadSentenceMap();       // 预加载 Piper 自然整句语音包
  go('home');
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
