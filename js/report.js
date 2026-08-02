/* ============ 模块：学习报告（进度可视化 + AI 智能分析） ============
   复用 /api/report 提供的结构化数据，配合 Canvas 折线图展示进度，
   并通过已配置的 DeepSeek 生成「进度总结 / 易错分析 / 改善建议」。 */
VIEW_INIT.report = loadReport;

let _reportDays = 14;

function mmdd(d) { return (d || '').slice(5); }            // YYYY-MM-DD -> MM-DD
function sum(arr, k) { return arr.reduce((a, x) => a + (x[k] || 0), 0); }

async function loadReport() {
  const box = $('#reportBody');
  box.innerHTML = `<div class="card"><div class="card-loading">读取学习数据…</div></div>`;
  try {
    const d = await apiGet('/api/report', { days: _reportDays });
    window.__lastReport = d;
    renderReport(d);
  } catch (e) {
    box.innerHTML = `<div class="card"><p style="color:var(--ink-soft)">报告加载失败：${esc(e.message || e)}</p></div>`;
  }
}

function renderReport(d) {
  const name = (App.state.settings.child_name || '小朋友');
  const learned = App.state.stats.learned || 0;
  const streak = App.state.stats.streak || 0;
  const weakN = (d.weak || []).length;
  const c = sum(d.series, 'correct'), w = sum(d.series, 'wrong');
  const acc = (c + w) ? Math.round(c / (c + w) * 100) : 0;

  const seg = `<div class="seg">
    <button class="seg-btn ${_reportDays === 7 ? 'cur' : ''}" data-d="7">近7天</button>
    <button class="seg-btn ${_reportDays === 14 ? 'cur' : ''}" data-d="14">近14天</button>
    <button class="seg-btn ${_reportDays === 30 ? 'cur' : ''}" data-d="30">近30天</button>
  </div>`;

  const stats = `<div class="stat-grid">
    <div class="stat-card pink"><div class="stat-num">${learned}</div><div class="stat-label">累计识字</div></div>
    <div class="stat-card green"><div class="stat-num">${acc}%</div><div class="stat-label">近${_reportDays}天正确率</div></div>
    <div class="stat-card yellow"><div class="stat-num">${streak}</div><div class="stat-label">连续天数</div></div>
    <div class="stat-card blue"><div class="stat-num">${weakN}</div><div class="stat-label">薄弱字</div></div>
  </div>`;

  const labels = (d.series || []).map(s => mmdd(s.date));
  const rateData = (d.series || []).map(s => s.rate);
  const actChart = `<div class="card">
    <div class="card-head"><h2>📈 每日正确率</h2><span style="color:var(--ink-soft)">绿线越高越稳</span></div>
    <div class="rp-chart"><canvas id="rpActChart"></canvas></div>
  </div>`;

  const gLabels = (d.growth || []).map(g => mmdd(g.date));
  const gData = (d.growth || []).map(g => g.total);
  const growChart = `<div class="card">
    <div class="card-head"><h2>🌱 累计识字曲线</h2><span style="color:var(--ink-soft)">每天都在进步</span></div>
    <div class="rp-chart"><canvas id="rpGrowChart"></canvas></div>
  </div>`;

  // 薄弱字
  const weakHtml = (d.weak && d.weak.length)
    ? `<div class="card">
        <div class="card-head"><h2>💡 薄弱 / 易错字</h2>
          <button class="btn btn-mini" onclick="go('review')">去复习 →</button></div>
        <div class="weak-grid">${d.weak.slice(0, 40).map(wk => `
          <div class="weak-chip"><span class="wc-char">${esc(wk.char)}</span>
            <span class="wc-py">${esc(wk.pinyin)}</span>
            <span class="wc-wrong">错${wk.total_wrong}次</span></div>`).join('')}
        </div>
      </div>`
    : `<div class="card"><p style="color:var(--green-d);text-align:center;font-family:var(--kai);font-size:19px">
        🎉 目前没有薄弱字，掌握得很扎实！</p></div>`;

  // 各年级进度
  const gradeHtml = `<div class="card">
    <div class="card-head"><h2>📚 各年级进度</h2></div>
    ${(d.grade_stat || []).map(g => {
      const r = g.total ? Math.round(g.learned / g.total * 100) : 0;
      return `<div class="bar-row"><div class="bl">${esc(g.name)}</div>
        <div class="bar-track"><div class="bar-in" style="width:${r}%"></div></div>
        <div class="bv">${g.learned}/${g.total}</div></div>`;
    }).join('') || '<p style="color:var(--ink-soft)">暂无数据</p>'}
  </div>`;

  const aiCard = `<div class="card ai-card">
    <div class="card-head"><h2>🤖 AI 学习分析</h2>
      <span style="color:var(--ink-soft)">由 DeepSeek 生成</span></div>
    <p style="color:var(--ink-soft);font-size:15px;margin:2px 0 12px">
      基于 ${name} 的真实学习数据，自动总结进度、找出易错点并给出家长可操作的改善建议。</p>
    <button class="btn btn-primary btn-xl" id="btnAiAnalyze" onclick="runAiAnalysis(window.__lastReport)">
      ✨ 生成 AI 分析报告</button>
    <div id="aiReportBody" class="ai-body"></div>
  </div>`;

  $('#reportBody').innerHTML =
    `<div class="report-top">${seg}<div class="rp-name">${esc(name)} 的学习报告</div></div>`
    + stats + actChart + growChart + weakHtml + gradeHtml + aiCard;

  // 时段切换
  $$('.seg-btn', $('#reportBody')).forEach(b => b.onclick = () => {
    _reportDays = parseInt(b.dataset.d, 10); loadReport();
  });

  // 画图
  const ac = document.getElementById('rpActChart');
  if (ac) drawLineChart(ac, labels, [{ data: rateData, color: '#3FBF6F', fill: 'rgba(63,191,111,.14)' }], { max: 100 });
  const gc = document.getElementById('rpGrowChart');
  if (gc) drawLineChart(gc, gLabels, [{ data: gData, color: '#FF8FAE', fill: 'rgba(255,143,174,.14)' }]);
}

/* ---------- AI 分析 ---------- */
async function runAiAnalysis(d) {
  const s = App.state.settings;
  const body = $('#aiReportBody');
  if (!s.deepseek_on || s.deepseek_on !== '1' || !s.deepseek_api_key) {
    body.innerHTML = `<div class="ai-empty">
      <p>还没有配置 AI 模型，无法生成分析。</p>
      <p style="color:var(--ink-soft);font-size:14px">请先在「设置 → AI 推荐模型(DeepSeek)」中填入 API Key 并开启。</p>
      <button class="btn btn-mini" onclick="go('parent')">去设置 →</button></div>`;
    return;
  }
  body.innerHTML = `<div class="ai-loading"><div class="spinner"></div> AI 正在分析 ${esc(s.child_name || '小朋友')} 的学习数据…</div>`;
  try {
    const text = await Api.deepseekChat(
      '你是一位资深的儿童识字教育顾问，擅长用温暖、鼓励的语气，结合具体数据给家长可操作的辅导建议。请使用中文，分点清晰，避免说教，不要使用英文。排版要美观易读：用 ## 作为大标题（如「学习进度总结」「薄弱环节与易错分析」「后续改善建议」），用 - 或数字 1. 列出具体条目，并用 **加粗** 标出关键数字、字与建议（如 **20%**、**木**、**每天复习3个字**）。',
      buildAiPrompt(d), s);
    body.innerHTML = renderAiText(text || '（模型未返回内容）')
      + `<p class="ai-foot">🤖 由 DeepSeek 根据 ${esc(s.child_name || '小朋友')} 的真实学习数据生成 · ${new Date().toLocaleString('zh-CN', { month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>`;
  } catch (e) {
    body.innerHTML = `<div class="ai-empty">
      <p>⚠️ AI 分析失败：${esc(e.message || '网络或接口错误')}</p>
      <p style="color:var(--ink-soft);font-size:14px">可能是 API Key 无效、额度不足，或浏览器跨域(CORS)限制。可在「设置」里填写 CORS 代理地址后重试。</p>
      <button class="btn btn-mini" onclick="runAiAnalysis(window.__lastReport)">重试</button></div>`;
  }
}

function buildAiPrompt(d) {
  const name = App.state.settings.child_name || '小朋友';
  const learned = App.state.stats.learned || 0;
  const streak = App.state.stats.streak || 0;
  const c = sum(d.series, 'correct'), w = sum(d.series, 'wrong');
  const acc = (c + w) ? Math.round(c / (c + w) * 100) : 0;
  const weakList = (d.weak || []).slice(0, 25)
    .map(wk => `${wk.char}(${wk.pinyin})错${wk.total_wrong}次`).join('、') || '无';
  const grade = (d.grade_stat || []).map(g => `${g.name}已学${g.learned}/${g.total}`).join('；');
  return `请分析 ${name} 的识字学习情况，并给家长可操作的改善建议。数据如下：
- 累计已学汉字：${learned} 个
- 连续学习天数：${streak} 天
- 近${_reportDays}天累计练习正确率：${acc}%（答对${c}次，答错${w}次）
- 薄弱 / 易错字（含拼音与累计错误次数）：${weakList}
- 各年级进度：${grade}

请严格按以下三部分输出（用 ## 标题分隔，条目用 - 开头）：
## 学习进度总结
## 薄弱环节与易错分析
## 后续改善建议
要求：语气温暖鼓励，建议具体可执行（如每天复习哪些字、用什么小游戏/方法巩固），适合家长在家辅导 ${name}。`;
}

/* 美观的 Markdown 渲染：按 ## 分节，配彩色图标卡片 + 加粗高亮，便于快速阅读 */
function renderAiText(t) {
  const SECTION_THEME = [
    { re: /总结|进度|概览|概况|表现|总体/, cls: 'blue',   icon: '📊' },
    { re: /易错|薄弱|错误|误区|问题|不足|难点|卡/, cls: 'pink',   icon: '⚠️' },
    { re: /建议|改善|提升|提高|方法|计划|下一步|行动|怎么做|如何|策略/, cls: 'green', icon: '💡' },
    { re: /鼓励|表扬|亮点|优点|闪光|进步|赞|肯定/, cls: 'yellow', icon: '🌟' },
  ];
  const themeFor = (title) => SECTION_THEME.find(s => s.re.test(title)) || { cls: 'blue', icon: '📌' };

  const lines = esc(t).replace(/\r/g, '').split('\n');
  const sections = [];
  let cur = { title: '', cls: 'plain', icon: '', parts: [] };
  sections.push(cur);
  let listType = null, listBuf = [];

  const flushList = () => {
    if (!listType) return;
    cur.parts.push(`<${listType}>` + listBuf.join('') + `</${listType}>`);
    listType = null; listBuf = [];
  };
  const inline = (s) => s.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/「(.+?)」/g, '<span class="ai-q">「$1」</span>');

  for (let raw of lines) {
    const line = raw.trimEnd();
    const trimmed = line.trim();
    if (/^##\s+/.test(trimmed)) {
      flushList();
      const title = trimmed.replace(/^##\s+/, '');
      const th = themeFor(title);
      cur = { title, cls: th.cls, icon: th.icon, parts: [] };
      sections.push(cur);
      continue;
    }
    if (/^###\s+/.test(trimmed)) {
      flushList();
      cur.parts.push('<h4>' + inline(trimmed.replace(/^###\s+/, '')) + '</h4>');
      continue;
    }
    const m = trimmed.match(/^([-*•]|\d+[.、])\s+(.*)$/);
    if (m) {
      const want = /\d/.test(m[1]) ? 'ol' : 'ul';
      if (listType && listType !== want) flushList();
      listType = want;
      listBuf.push('<li>' + inline(m[2]) + '</li>');
      continue;
    }
    if (trimmed === '') { flushList(); continue; }
    flushList();
    cur.parts.push('<p>' + inline(trimmed) + '</p>');
  }
  flushList();

  return '<div class="ai-text">' + sections.map(sec => {
    if (!sec.title) return sec.parts.join('');
    return `<section class="ai-sec ai-sec-${sec.cls}">
      <div class="ai-sec-head"><span class="ai-sec-ic">${sec.icon}</span><h3>${sec.title}</h3></div>
      <div class="ai-sec-body">${sec.parts.join('')}</div>
    </section>`;
  }).join('') + '</div>';
}
