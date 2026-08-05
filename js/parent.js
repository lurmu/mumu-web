/* ============ 模块6：家长后台（二级菜单版） ============ */
VIEW_INIT.parent = loadParent;

async function loadParent() {
  const [rep, st] = await Promise.all([apiGet('/api/report', { days: 14 }), apiGet('/api/settings')]);
  const s = st.settings;
  const totalLearned = App.state.stats.learned || 0;
  const todayRows = rep.today_words || [];

  /* ---- 可展开列表：基础设置 / AI 模型 / 学习报告 / 云端同步（词库在主菜单） ---- */
  $('#parentBody').innerHTML = `
    <div class="setlist" id="parentAcc">

      <div class="setitem open" data-sec="base">
        <button class="sethead">${svgIcon('gear',22)}<span class="settitle">基础设置</span><span class="setarr">›</span></button>
        <div class="setbody">
      <!-- 基础设置 -->
      <div class="ps-sec-v">
      <div class="card">
        <div class="card-head"><h2>👨‍👩‍👧 学习概览</h2><span style="color:var(--ink-soft)">数据全部保存在本机，不上传</span></div>
        <div class="stat-grid">
          <div class="stat-card pink"><div class="stat-num">${totalLearned}</div><div class="stat-label">累计识字量</div></div>
          <div class="stat-card blue"><div class="stat-num">${todayRows.length}</div><div class="stat-label">今日练习字数</div></div>
          <div class="stat-card yellow"><div class="stat-num">${(rep.weak || []).length}</div><div class="stat-label">薄弱字</div></div>
          <div class="stat-card green"><div class="stat-num">${App.state.stats.streak || 0}</div><div class="stat-label">连续学习天数</div></div>
        </div>
      </div>

      <div class="card">
        <div class="card-head"><h2>⚙️ 学习设置</h2><span style="color:var(--ink-soft)">昵称与头像在登录页设置</span></div>
        <div class="form-row"><label>同步年级</label>
          <select class="input" id="pGrade">${[1,2,3,4,5,6].map(g=>`<option value="${g}" ${g==s.grade?'selected':''}>${g}年级</option>`).join('')}</select>
        </div>
        <div class="form-row"><label>每日新字</label>
          <select class="input" id="pGoal">${[5,6,8,10,12,15].map(g=>`<option value="${g}" ${g==s.daily_goal?'selected':''}>${g} 个字</option>`).join('')}</select>
        </div>
        <div class="form-row"><label>每日时长</label>
          <select class="input" id="pMin">${[10,15,20,25,30].map(g=>`<option value="${g}" ${g==s.daily_minutes?'selected':''}>${g} 分钟</option>`).join('')}</select>
        </div>
        <div class="form-row"><label>语音朗读</label>
          <select class="input" id="pVoice"><option value="1" ${s.voice_on==='1'?'selected':''}>开启</option><option value="0" ${s.voice_on==='0'?'selected':''}>关闭</option></select>
        </div>
        <div class="form-row" style="align-items:flex-start"><label>语音包</label>
          <div style="flex:1">
            <select class="input" id="pVpkg">
              <option value="online" ${(s.voice_pkg||'online')!=='offline'&&(s.voice_pkg||'online')!=='system'?'selected':''}>🌐 在线童声·甜美小源（推荐）</option>
              <option value="offline" ${s.voice_pkg==='offline'?'selected':''}>📦 离线童声·云夏（无需网络）</option>
              <option value="system" ${s.voice_pkg==='system'?'selected':''}>📱 本机系统童声</option>
            </select>
            <div id="pSysVoices" class="voice-pick" style="margin-top:10px;display:none"></div>
            <div id="pVoiceTip" style="font-size:15px;color:var(--ink-soft);line-height:1.5;margin-top:8px"></div>
          </div>
        </div>
        <div class="form-row"><label>童声程度</label>
          <input type="range" class="input" id="pPitch" min="0.8" max="1.35" step="0.05"
            value="${s.voice_pitch||1}" style="padding:0;accent-color:var(--pink)">
          <span id="pPitchV" style="min-width:74px;text-align:right;color:var(--ink-soft)">${(+(s.voice_pitch||1)).toFixed(2)}×</span>
        </div>
        <div class="form-row"><label>正文字体</label>
          <select class="input" id="pFont">
            <option value="kai" ${s.font!=='song'&&s.font!=='round'?'selected':''}>楷书 · 楷体</option>
            <option value="song" ${s.font==='song'?'selected':''}>宋体 · 宋体</option>
            <option value="round" ${s.font==='round'?'selected':''}>圆体 · 默认卡通字</option>
          </select>
          <span style="color:var(--ink-soft);font-size:14px">只换字体，字号不变</span>
        </div>
      </div>

      <div class="card">
        <div class="card-head"><h2>💾 数据管理</h2></div>
        <p style="color:var(--ink-soft);margin-bottom:14px">学习记录保存在本机浏览器（IndexedDB + SQLite），可随时清空重来，词库会保留。</p>
        <div class="form-row"><label></label>
          <button class="btn btn-primary btn-mini" id="pSave">保存设置</button>
          <button class="btn btn-mini btn-ghost" id="pReset" style="color:#D07070">清空学习记录</button>
        </div>
      </div>
      </div>
    </div>
    </div>

    <!-- AI 模型 -->
    <div class="setitem" data-sec="ai">
      <button class="sethead">${svgIcon('robot',22)}<span class="settitle">AI 模型</span><span class="setarr">›</span></button>
      <div class="setbody">
      <div class="ps-sec-v">
      <div class="card">
        <div class="card-head"><h2>🤖 AI 推荐模型（DeepSeek）</h2><span style="color:var(--ink-soft)">配置后由大模型分析每日相似字</span></div>
        <div class="form-row"><label>启用 AI 推荐</label>
          <select class="input" id="pDeepOn"><option value="1" ${s.deepseek_on==='1'?'selected':''}>开启</option><option value="0" ${s.deepseek_on!=='1'?'selected':''}>关闭</option></select>
        </div>
        <div class="form-row"><label>API Key</label><input class="input" id="pDeepKey" type="password" placeholder="sk-..." value="${esc(s.deepseek_api_key||'')}"></div>
        <div class="form-row"><label>模型</label><input class="input" id="pDeepModel" placeholder="deepseek-chat" value="${esc(s.deepseek_model||'deepseek-chat')}"></div>
        <div class="form-row"><label>接口地址</label><input class="input" id="pDeepBase" placeholder="https://api.deepseek.com" value="${esc(s.deepseek_base||'https://api.deepseek.com')}"></div>
        <div class="form-row"><label></label><span style="font-size:15px;color:var(--ink-soft);line-height:1.5">⚠️ 浏览器直连 DeepSeek 可能受跨域(CORS)限制；若提示连接失败，可在"接口地址"填入你自己的 CORS 代理地址。</span></div>
        <div class="form-row"><label></label>
          <button class="btn btn-mini btn-primary" id="pDeepSave">保存 AI 模型</button>
          <span id="pDeepTestR" style="font-size:15px;color:var(--ink-soft)"></span>
        </div>
      </div>
      </div>
    </div>
    </div>

    <!-- 学习报告 -->
    <div class="setitem" data-sec="report">
      <button class="sethead">${svgIcon('chart',22)}<span class="settitle">学习报告</span><span class="setarr">›</span></button>
      <div class="setbody">
      <div class="ps-sec-v">
      <div class="parent-grid">
        <div class="card">
          <div class="card-head"><h2 style="font-size:22px">📊 近14天练习量</h2></div>
          <canvas class="chart" id="chartDaily"></canvas>
          <div class="legend"><span><i style="background:#78BFE6"></i>练习字数</span><span><i style="background:#84D6A0"></i>正确率(%)</span></div>
        </div>
        <div class="card">
          <div class="card-head"><h2 style="font-size:22px">📈 识字量增长</h2></div>
          <canvas class="chart" id="chartGrowth"></canvas>
          <div class="legend"><span><i style="background:#FF8FAE"></i>累计识字量</span></div>
        </div>
      </div>

      <div class="card">
        <div class="card-head"><h2 style="font-size:22px">📅 今日学习报告</h2><span style="color:var(--ink-soft)">${new Date().toLocaleDateString('zh-CN')}</span></div>
        ${todayRows.length?`<div class="chip-list" style="justify-content:flex-start">
          ${todayRows.map(w=>{const bad=(w.w2||0)>0;return `<span class="mini-char ${bad?'bad':''}" title="对${w.c||0}次 / 错${w.w2||0}次">${esc(w.char)}<span style="font-size:12px;font-family:var(--ui);color:var(--ink-soft)"> ${w.c||0}✓${w.w2?' '+w.w2+'✗':''}</span></span>`;}).join('')}</div>`
        :'<p style="color:var(--ink-soft)">今天还没有练习记录～</p>'}
      </div>

      <div class="card">
        <div class="card-head"><h2 style="font-size:22px">📚 各年级掌握进度</h2></div>
        ${(rep.grade_stat||[]).map(g=>`
          <div class="bar-row">
            <span class="bl">${esc(g.name||g.grade+'年级')}</span>
            <span class="bar-track"><span class="bar-in" style="width:${g.total?g.learned/g.total*100:0}%"></span></span>
            <span class="bv">${g.learned}/${g.total}</span>
          </div>`).join('')}
      </div>

      <div class="card">
        <div class="card-head"><h2 style="font-size:22px">💪 薄弱字库（错2次以上）</h2><span>${(rep.weak||[]).length} 字</span></div>
        ${(rep.weak||[]).length?`<div class="chip-list" style="justify-content:flex-start">
          ${rep.weak.map(w=>`<span class="mini-char bad" title="错 ${w.total_wrong} 次">${esc(w.char)}<span style="font-size:12px;font-family:var(--ui)"> ${w.total_wrong}✗</span></span>`).join('')}
        </div>
        <div style="margin-top:16px"><button class="btn btn-yellow btn-mini" onclick="go('learn')">带孩子练习 →</button></div>`
        :'<p style="color:var(--ink-soft)">暂无薄弱字，掌握得不错 👍</p>'}
      </div>
      </div>
    </div>
    </div>

    <!-- 云端同步 -->
    <div class="setitem" data-sec="cloud">
      <button class="sethead">${svgIcon('cloud',22)}<span class="settitle">云端同步</span><span class="setarr">›</span></button>
      <div class="setbody">
      <div class="ps-sec-v">
      <div id="cloudBody"><div class="card"><div class="card-loading">加载中…</div></div></div>
      </div>
      </div>
    </div>
    </div>`;

  /* ---- 设置项手风琴：点击展开次级内容 ---- */
  const acc = $('#parentAcc');
  let chartsDrawn = false;
  function drawCharts() {
    if (chartsDrawn) return;
    drawLineChart($('#chartDaily'),
      rep.series.map(x => x.date.slice(5)),
      [
        { data: rep.series.map(x => x.count), color: '#78BFE6', fill: 'rgba(168,216,240,.3)' },
        { data: rep.series.map(x => x.rate), color: '#84D6A0' }
      ], { max: 100 });
    const g = rep.growth.length ? rep.growth : [{ date: new Date().toISOString().slice(0,10), total: 0 }];
    drawLineChart($('#chartGrowth'), g.map(x => x.date.slice(5)),
      [{ data: g.map(x => x.total), color: '#FF8FAE', fill: 'rgba(255,179,199,.3)' }]);
    chartsDrawn = true;
  }
  acc.onclick = (e) => {
    const head = e.target.closest('.sethead'); if (!head) return;
    const item = head.closest('.setitem');
    const sec = item.dataset.sec;
    const willOpen = !item.classList.contains('open');
    $$('.setitem', acc).forEach(it => it.classList.toggle('open', it === item && willOpen));
    if (sec === 'report' && willOpen) drawCharts();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  /* ---- 语音包选择：在线童声 / 离线云夏 / 本机系统童声（系统档可挑设备音色并试听） ---- */
  function renderVoicePkg() {
    const sel = $('#pVpkg'); if (!sel) return;
    const sysBox = $('#pSysVoices');
    const tip = $('#pVoiceTip');
    const pkg = sel.value;
    App.state.settings.voice_pkg = pkg;
    if (pkg === 'system') {
      if (sysBox) {
        sysBox.style.display = '';
        const vs = allVoicesRanked();
        if (!vs.length) {
          sysBox.innerHTML = '<div style="color:var(--ink-soft);font-size:15px">本设备暂无可用的中文语音；iPhone 可在「设置 → 辅助功能 → 语音」中开启「中文（普通话）」。</div>';
        } else {
          const cur = App.state.settings.voice_name || (vs[0].v.name);
          sysBox.innerHTML = `<select class="input" id="pSysVoice">${vs.map(r => `<option value="${esc(r.v.name)}"${r.v.name === cur ? ' selected' : ''}>${esc(r.r.tag)} · ${esc(r.v.name)}</option>`).join('')}</select><button class="btn btn-mini" id="pSysTry" style="margin-top:8px">🔊 试听选中音色</button>`;
          const sv = $('#pSysVoice');
          sv.onchange = () => { App.state.settings.voice_name = sv.value; pickVoice(); };
          $('#pSysTry').onclick = () => { App.state.settings.voice_name = sv.value; pickVoice(); speak('小朋友你好，今天我们来学新字啦'); };
        }
      }
    } else if (sysBox) sysBox.style.display = 'none';

    if (tip) {
      if (pkg === 'online') tip.innerHTML = '🌐 在线童声·甜美小源：整句自然朗读、语速统一，最推荐；断网时自动退回云夏离线音。';
      else if (pkg === 'offline') tip.innerHTML = '📦 离线童声·云夏：完全本地音频包，最适合 iPhone 无网场景；个别未收录的词会退回系统童声。';
      else tip.innerHTML = '📱 本机系统童声：使用你设备自带的中文语音（可在上方选择具体音色）。';
    }
  }
  $('#pVpkg').onchange = renderVoicePkg;
  renderVoicePkg();
  if (window.speechSynthesis) speechSynthesis.onvoiceschanged = () => { pickVoice(); renderVoicePkg(); };

  renderCloud();

  $('#pPitch').oninput = () => {
    const v = $('#pPitch').value;
    $('#pPitchV').textContent = (+v).toFixed(2) + '×';
    App.state.settings.voice_pitch = v;
  };
  $('#pPitch').onchange = () => speak('小朋友，我们一起学写字');
  $('#pFont').onchange = () => { document.body.dataset.font = $('#pFont').value; };

  async function saveSettings() {
    await apiPost('/api/settings/save', {
      grade: $('#pGrade').value,
      daily_goal: $('#pGoal').value,
      daily_minutes: $('#pMin').value,
      voice_on: $('#pVoice').value,
      voice_name: ($('#pSysVoice') ? $('#pSysVoice').value : (App.state.settings.voice_name || '')),
      voice_pkg: ($('#pVpkg') ? $('#pVpkg').value : 'online'),
      voice_pitch: $('#pPitch').value,
      font: ($('#pFont') ? $('#pFont').value : 'kai'),
      deepseek_on: $('#pDeepOn').value,
      deepseek_api_key: ($('#pDeepKey').value || '').trim(),
      deepseek_model: ($('#pDeepModel').value || 'deepseek-chat').trim(),
      deepseek_base: ($('#pDeepBase').value || 'https://api.deepseek.com').trim()
    });
    pickVoice();
    await refreshHome(true);
  }

  $('#pSave').onclick = async () => {
    await saveSettings();
    toast('设置已保存 ✓');
  };

  const deepSave = $('#pDeepSave');
  if (deepSave) deepSave.onclick = async () => {
    const r = $('#pDeepTestR'); r.style.color = 'var(--ink-soft)'; r.textContent = '保存中…';
    try {
      await saveSettings();
      r.style.color = '#2E9E5B'; r.textContent = '✅ AI 模型已保存';
    } catch (e) { r.style.color = '#D07070'; r.textContent = '❌ ' + (e.message || e); }
  };

  $('#pReset').onclick = () => {
    modal(`<h3>⚠️ 清空所有学习记录？</h3>
      <p style="font-size:18px">将删除全部学习记录、复习进度、测试历史和积分星星（<b>词库会保留</b>），不可恢复。</p>
      <div class="modal-foot">
        <button class="btn btn-ghost btn-mini" onclick="closeModal()">取消</button>
        <button class="btn btn-mini" style="background:#FFD5D5;border-color:#FF9A9A" id="rOk">确认清空</button>
      </div>`);
    $('#rOk').onclick = async () => {
      await apiPost('/api/reset', { confirm: 'YES' });
      closeModal(); toast('已清空'); refreshHome(true); loadParent();
    };
  };
}

/* ============ 云端同步设置区 ============ */
async function renderCloud() {
  const box = document.getElementById('cloudBody');
  if (!box) return;
  const st = (window.Cloud ? Cloud.status() : { active: false, loggedIn: false });

  // ① 后端连不上（断网 / Worker 未部署 / D1 未绑定）
  if (!st.active) {
    const note = (window.Cloud && Cloud.setupNote && Cloud.setupNote()) || 'offline';
    box.innerHTML = `
      <div class="card">
        <div class="card-head"><h2>☁️ 云端同步（跨设备）</h2><span style="color:#D07070">暂不可用</span></div>
        <p style="color:var(--ink-soft);line-height:1.6;margin-bottom:14px">
          ${note === 'no_db'
            ? '云端数据库还没准备好（Worker 已上线，但没有绑定 D1 数据库）。请在项目里执行一次：<br><code>npx wrangler d1 create mumu-cloud</code> 并把 <b>database_id</b> 填进 <b>wrangler.toml</b>，然后 <code>npx wrangler deploy</code>。'
            : '现在连不上云端（可能是断网，或本站还没部署到 Cloudflare Workers）。当前为<b>本机离线模式</b>，学习数据都存在这台设备上，一切功能照常使用。'}
        </p>
        <div class="form-row"><label></label>
          <button class="btn btn-primary btn-mini" id="clRetry">重新连接</button>
          <span id="clMsg" style="font-size:14px;color:var(--ink-soft)"></span>
        </div>
      </div>`;
    document.getElementById('clRetry').onclick = async () => {
      document.getElementById('clMsg').textContent = '连接中…';
      await Cloud.init();
      renderCloud();
    };
    return;
  }

  // ② 已连上后端，但还没登录家长账号
  if (!st.loggedIn) {
    box.innerHTML = `
      <div class="card">
        <div class="card-head"><h2>☁️ 登录云端账号</h2><span style="color:#2E9E5B">云端已就绪 ✓</span></div>
        <p style="color:var(--ink-soft);line-height:1.6;margin-bottom:14px">
          用<b>家长邮箱 + 密码</b>注册一个账号（不需要收验证码，填完立刻可用）。
          登录后，本机每个小朋友的学习进度会自动同步到云端；
          在手机 / 平板 / 另一台电脑上打开本站，用<b>同一个邮箱</b>登录即可继续学习。</p>
        <div class="form-row"><label>邮箱</label><input class="input" id="clEmail" type="email" placeholder="parent@qq.com"></div>
        <div class="form-row"><label>密码</label><input class="input" id="clPw" type="password" placeholder="至少 6 位"></div>
        <div class="form-row"><label></label>
          <button class="btn btn-primary btn-mini" id="clLogin">登录</button>
          <button class="btn btn-mini btn-ghost" id="clReg">注册新账号</button>
          <span id="clMsg" style="font-size:14px;color:var(--ink-soft)"></span>
        </div>
      </div>`;
    document.getElementById('clLogin').onclick = () => doCloudAuth('login');
    document.getElementById('clReg').onclick = () => doCloudAuth('register');
    return;
  }

  // ③ 已登录
  const acc = Account.current();
  let cloudKids = [];
  try { cloudKids = await Cloud.listChildren(); } catch (e) {}
  box.innerHTML = `
    <div class="card">
      <div class="card-head"><h2>☁️ 云端已同步</h2><span style="color:#2E9E5B">✓ 在线</span></div>
      <p style="color:var(--ink-soft);margin-bottom:6px">已登录：<b>${esc(st.email)}</b>　云端小朋友：<b>${cloudKids.length}</b> 位</p>
      <p style="color:var(--ink-soft);margin-bottom:14px">当前小朋友「${esc(acc ? acc.name : '—')}」的学习进度会在每次操作后自动同步到云端；换设备打开本站，用同一邮箱登录即可继续。</p>
      <div class="form-row"><label></label>
        <button class="btn btn-primary btn-mini" id="clSync">立即同步当前进度</button>
        <button class="btn btn-mini btn-ghost" id="clPwd">修改密码</button>
        <button class="btn btn-mini btn-ghost" id="clLogout" style="color:#999">退出登录</button>
        <span id="clMsg" style="font-size:14px;color:var(--ink-soft)"></span>
      </div>
    </div>`;
  document.getElementById('clPwd').onclick = () => {
    modal(`<div class="create-box">
      <h3>🔑 修改云端密码</h3>
      <label class="cr-label">原密码</label><input class="input" id="pwOld" type="password">
      <label class="cr-label">新密码（至少 6 位）</label><input class="input" id="pwNew" type="password">
      <div class="modal-foot" style="justify-content:center"><button class="btn btn-primary" id="pwOk">确定</button></div>
    </div>`);
    document.getElementById('pwOk').onclick = async () => {
      try {
        await Cloud.changePassword(document.getElementById('pwOld').value, document.getElementById('pwNew').value);
        closeModal(); toast('✅ 密码已修改');
      } catch (e) { toast('❌ ' + (e.message || e)); }
    };
  };
  document.getElementById('clSync').onclick = async () => {
    if (!acc) { toast('先选择一个小朋友'); return; }
    try { await Cloud.pushNow(acc); document.getElementById('clMsg').textContent = '✅ 已同步到云端'; document.getElementById('clMsg').style.color = '#2E9E5B'; }
    catch (e) { document.getElementById('clMsg').textContent = '❌ ' + e.message; document.getElementById('clMsg').style.color = '#D07070'; }
  };
  document.getElementById('clLogout').onclick = () => { Cloud.signOut(); refreshHome(); renderCloud(); toast('已退出云端'); };
}

async function doCloudAuth(kind) {
  const email = document.getElementById('clEmail').value.trim();
  const pw = document.getElementById('clPw').value;
  const m = document.getElementById('clMsg');
  if (!email || !pw) { m.textContent = '请填邮箱和密码'; m.style.color = '#D07070'; return; }
  m.textContent = kind === 'login' ? '登录中…' : '注册中…'; m.style.color = 'var(--ink-soft)';
  try {
    if (kind === 'login') await Cloud.signIn(email, pw);
    else await Cloud.signUp(email, pw);
    toast('云端登录成功，正在同步小朋友…');
    const acc = await Account.reload();
    if (acc) enterApp(acc); else { renderCloud(); refreshHome(); }
  } catch (e) {
    m.textContent = '❌ ' + (e.message || e);
    m.style.color = '#D07070';
  }
}
