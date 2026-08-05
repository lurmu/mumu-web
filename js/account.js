/* ============ 木木识字 · 本地多账号（登录 / 切换 / 进度独立） ============
   纯静态站点没有后端，用同一 IndexedDB 内不同 key 实现「每个小朋友一个独立数据库」：
     - mumu_accounts      : 账号列表 JSON [{id,name,avatar,pin,created_at}]
     - mumu_last_account  : 上次进入的账号 id
     - mumu_db_v1_<id>    : 该账号自己的 sql.js 数据库（学习进度 / 勋章 / 设置全独立）
   登录即切换账号；进度各自延续、互不干扰，满足「数据记录 + 持续性、不能中断」。
*/
const Account = (function () {
  const LIST_KEY = 'mumu_accounts';
  const LAST_KEY = 'mumu_last_account';
  const LEGACY_KEY = 'mumu_db_v1';              // 旧版单库，首次启动迁移为第一个账号
  const AVATARS = ['🌱', '🌟', '🌸', '🍎', '🐱', '🐰', '🦊', '🐻', '🐼', '🚀', '⚽', '🎈', '🌈', '🍉', '🐥', '🦄'];
  let _list = [];
  let _current = null;

  async function loadList() {
    try { const v = await Db.idbGet(LIST_KEY); if (v) _list = JSON.parse(v); } catch (e) { _list = []; }
    if (!Array.isArray(_list)) _list = [];
  }
  function saveList() { return Db.idbPut(LIST_KEY, JSON.stringify(_list)); }
  async function setLast(id) { try { await Db.idbPut(LAST_KEY, id || ''); } catch (e) {} }

  /* 启动：加载账号、迁移旧库、决定自动进入哪个账号（无账号返回 null） */
  async function init() {
    await loadList();
    if (!_list.length) {
      let legacy = null;
      try { legacy = await Db.idbGet(LEGACY_KEY); } catch (e) {}
      if (legacy) {                                   // 把旧进度保留为第一个账号，避免丢失
        _list = [{ id: 'main', name: '小朋友', avatar: '🌱', pin: '', created_at: new Date().toISOString().slice(0, 10) }];
        await saveList();
        try { await Db.idbPut('mumu_db_v1_main', legacy); } catch (e) {}
      }
    }
    if (!_list.length) return null;
    let last = null;
    try { last = await Db.idbGet(LAST_KEY); } catch (e) {}
    // 只有一个账号时自动进入（连续性）；多个账号仍自动进入上次那位，登录页可经「切换」唤出
    return _list.find(a => a.id === last) || _list[0];
  }

  function list() { return _list.slice(); }
  function current() { return _current; }
  function hideLogin() { const s = document.getElementById('loginScreen'); if (s) s.classList.remove('show'); }

  function replaceList(arr) { _list = arr || []; return saveList(); }
  function touch(acc) { const i = _list.findIndex(a => a.id === (acc && acc.id)); if (i >= 0) { _list[i] = acc; saveList(); } }

  async function setCurrent(acc) { _current = acc; if (acc) await setLast(acc.id); return acc; }
  async function reload() {
    await loadList();
    let last = null; try { last = await Db.idbGet(LAST_KEY); } catch (e) {}
    return _list.find(a => a.id === last) || _list[0] || null;
  }

  async function create(name, avatar, pin) {
    const acc = {
      id: 'a' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36),
      name: (name || '小朋友').trim(), avatar: avatar || AVATARS[0], pin: pin || '',
      created_at: new Date().toISOString().slice(0, 10)
    };
    _list.push(acc);
    await saveList();
    if (window.__cloudCreate) { try { await window.__cloudCreate(acc); } catch (e) { console.warn('云端建号失败', e); } }
    await saveList();
    return acc;
  }
  async function remove(id) {
    _list = _list.filter(a => a.id !== id);
    await saveList();
    if (window.__cloudRemove) { try { await window.__cloudRemove(id); } catch (e) {} }
    try { await Db.idbDel('mumu_db_v1_' + id); } catch (e) {}
    try { const last = await Db.idbGet(LAST_KEY); if (last === id) await Db.idbPut(LAST_KEY, _list[0] ? _list[0].id : ''); } catch (e) {}
  }

  /* ---------- 入口分发：首次进入走「注册」，否则走「选择」 ---------- */
  function showLogin(onEnter) {
    const screen = document.getElementById('loginScreen');
    if (!screen) { onEnter(_list[0]); return; }
    const cloudReady = window.Cloud && Cloud.active();
    const cloudIn = window.Cloud && Cloud.loggedIn();
    if (cloudIn || _list.length) {
      renderPicker(onEnter);        // 已有小朋友 / 已登录云端 → 选择进入
    } else if (cloudReady) {
      renderRegister(onEnter);      // 部署了后端 → 注册 / 登录一体
    } else {
      renderCreateLocal(onEnter);   // 纯本地 → 先建档案
    }
  }

  /* ---------- 选择页（已有小朋友 / 已登录云端） ---------- */
  function renderPicker(onEnter) {
    const screen = document.getElementById('loginScreen');
    const cloudIn = window.Cloud && Cloud.loggedIn();
    const cards = list().map(a => `
      <button class="acc-card" data-id="${a.id}">
        <span class="acc-avatar">${a.avatar}</span>
        <span class="acc-name">${esc(a.name)}</span>
      </button>`).join('');
    screen.innerHTML = `
      <div class="login-inner">
        ${cloudWarnHtml()}
        <div class="login-hero">${typeof sceneHero === 'function' ? sceneHero() : ''}</div>
        <h1 class="login-title">木木识字</h1>
        <p class="login-sub">${_list.length ? '今天轮到哪位小朋友来学习呀？' : '云端账号已登录，正在准备…'}</p>
        <div class="acc-grid">
          ${cards}
          <button class="acc-card acc-add" id="accAdd">
            <span class="acc-avatar acc-add-ic">＋</span>
            <span class="acc-name">添加小朋友</span>
          </button>
        </div>
        ${cloudIn ? `<button class="login-del" id="accCloudOut">退出云端账号（${esc(Cloud.email() || '')}）</button>` : ''}
        ${cloudIn ? `<p class="login-hint">💡 进度已自动同步到云端，换设备用同一邮箱登录即可继续，<b>无需重复填写资料</b>。</p>` : ''}
        ${_list.length > 1 ? `<button class="login-del" id="accDelToggle">管理小朋友</button>` : ''}
      </div>`;
    screen.classList.add('show');

    screen.querySelectorAll('.acc-card[data-id]').forEach(b => b.onclick = async () => {
      const a = list().find(x => x.id === b.dataset.id);
      if (a.pin && !(await askPin(a))) return;
      await setCurrent(a); hideLogin(); onEnter(a);
    });
    const add = document.getElementById('accAdd');
    if (add) add.onclick = () => openCreate(onEnter);
    const delT = document.getElementById('accDelToggle');
    if (delT) delT.onclick = () => openManage(onEnter);
    const out = document.getElementById('accCloudOut');
    if (out) out.onclick = async () => { Cloud.signOut(); toast('已退出云端'); showLogin(onEnter); };
  }

  /* ---------- 首次注册（已部署后端）：注册新账号 / 已有账号登录 ---------- */
  function renderRegister(onEnter) {
    const screen = document.getElementById('loginScreen');
    const avHtml = AVATARS.map((e, i) =>
      `<button class="av-opt ${i === 0 ? 'sel' : ''}" data-av="${e}">${e}</button>`).join('');
    screen.innerHTML = `
      <div class="login-inner">
        ${cloudWarnHtml()}
        <div class="login-hero">${typeof sceneHero === 'function' ? sceneHero() : ''}</div>
        <h1 class="login-title">木木识字</h1>
        <p class="login-sub">先注册一个账号，就能在电脑 / 手机 / 平板上同步学习进度啦～</p>
        <div class="login-tabs">
          <button class="login-tab sel" data-mode="reg">注册新账号</button>
          <button class="login-tab" data-mode="login">已有账号登录</button>
        </div>
        <div class="reg-box" id="regBox">
          <div class="reg-pane" data-pane="reg">
            <label class="cr-label">家长邮箱（用于云端同步）</label>
            <input class="input cr-email" id="rgEmail" type="email" placeholder="例如 parent@qq.com" />
            <label class="cr-label">密码（至少 6 位）</label>
            <input class="input cr-pw" id="rgPw" type="password" placeholder="设置登录密码" />
            <label class="cr-label">小朋友昵称</label>
            <input class="input cr-name" id="rgName" maxlength="8" placeholder="例如：小明" />
            <label class="cr-label">选个头像</label>
            <div class="av-grid" id="avGrid">${avHtml}</div>
            <label class="cr-label">密码锁（可选，4 位数字）</label>
            <input class="input cr-pin" id="rgPin" maxlength="4" inputmode="numeric" placeholder="可不填" />
            <button class="btn btn-primary btn-block" id="rgOk">注册并进入 ✨</button>
          </div>
          <div class="reg-pane" data-pane="login" style="display:none">
            <p class="reg-note">🔑 用注册时的邮箱登录，云端的小朋友档案会自动恢复到本设备，无需重新填写资料。</p>
            <label class="cr-label">家长邮箱</label>
            <input class="input cr-email" id="lgEmail" type="email" placeholder="例如 parent@qq.com" />
            <label class="cr-label">密码</label>
            <input class="input cr-pw" id="lgPw" type="password" placeholder="登录密码" />
            <button class="btn btn-primary btn-block" id="lgOk">登录并恢复进度 →</button>
          </div>
        </div>
      </div>`;
    screen.classList.add('show');

    let pick = AVATARS[0];
    document.querySelectorAll('#avGrid .av-opt').forEach(b => b.onclick = () => {
      document.querySelectorAll('#avGrid .av-opt').forEach(x => x.classList.remove('sel'));
      b.classList.add('sel'); pick = b.dataset.av;
    });
    document.querySelectorAll('.login-tab').forEach(t => t.onclick = () => {
      document.querySelectorAll('.login-tab').forEach(x => x.classList.remove('sel'));
      t.classList.add('sel');
      const m = t.dataset.mode;
      document.querySelectorAll('#regBox .reg-pane').forEach(p => p.style.display = p.dataset.pane === m ? '' : 'none');
    });
    document.getElementById('rgOk').onclick = () => registerGo(onEnter, pick);
    document.getElementById('lgOk').onclick = () => loginGo(onEnter);
  }

  /* ---------- 首次建档（纯本地，未部署后端） ---------- */
  function renderCreateLocal(onEnter) {
    const screen = document.getElementById('loginScreen');
    const avHtml = AVATARS.map((e, i) =>
      `<button class="av-opt ${i === 0 ? 'sel' : ''}" data-av="${e}">${e}</button>`).join('');
    screen.innerHTML = `
      <div class="login-inner">
        <div class="login-hero">${typeof sceneHero === 'function' ? sceneHero() : ''}</div>
        <h1 class="login-title">木木识字</h1>
        <p class="login-sub">先创建一位小朋友的档案，开始识字之旅吧～</p>
        <div class="reg-box">
          <label class="cr-label">小朋友昵称</label>
          <input class="input cr-name" id="rgName" maxlength="8" placeholder="例如：小明" />
          <label class="cr-label">选个头像</label>
          <div class="av-grid" id="avGrid">${avHtml}</div>
          <label class="cr-label">密码锁（可选，4 位数字）</label>
          <input class="input cr-pin" id="rgPin" maxlength="4" inputmode="numeric" placeholder="可不填" />
          <p class="reg-note">📌 当前为本地模式，资料仅保存在本设备。部署后端后会自动开启云端同步，<b>无需重新填写资料</b>。</p>
          <button class="btn btn-primary btn-block" id="rgOk">开始使用 ✨</button>
        </div>
      </div>`;
    screen.classList.add('show');
    let pick = AVATARS[0];
    document.querySelectorAll('#avGrid .av-opt').forEach(b => b.onclick = () => {
      document.querySelectorAll('#avGrid .av-opt').forEach(x => x.classList.remove('sel'));
      b.classList.add('sel'); pick = b.dataset.av;
    });
    document.getElementById('rgOk').onclick = () => createLocalGo(onEnter, pick);
  }

  /* 云端未就绪时的提示横幅 */
  function cloudWarnHtml() {
    const note = (window.Cloud && Cloud.setupNote && Cloud.setupNote()) || '';
    if (note === 'no_db') {
      return `<div class="cloud-warn">⚠️ 云端同步暂未开启：服务器还没绑定数据库，现在是本地模式（数据只存这台设备）。</div>`;
    }
    if (note === 'offline' && !(window.Cloud && Cloud.active())) {
      return `<div class="cloud-warn">📴 现在连不上云端，已切换为本地模式，学习一切照常；联网后重新登录即可同步。</div>`;
    }
    return '';
  }

  async function registerGo(onEnter, pick) {
    const name = (document.getElementById('rgName').value || '').trim();
    if (!name) { toast('请先填小朋友昵称哦～'); return; }
    const email = (document.getElementById('rgEmail').value || '').trim();
    const pw = (document.getElementById('rgPw').value || '');
    const pin = (document.getElementById('rgPin').value || '').trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { toast('请填写正确的邮箱'); return; }
    if (pw.length < 6) { toast('密码至少 6 位'); return; }
    // 注册云端账号（注册即登录，无需邮箱验证码）
    try {
      await Cloud.signUp(email, pw);
    } catch (e) {
      const msg = (e && e.message) || '';
      const code = (e && e.code) || '';
      if (code === 'email_taken' || /already exists|已注册/i.test(msg)) {
        // 邮箱已注册 → 当作登录：密码对则直接恢复云端档案
        try {
          await Cloud.signIn(email, pw);
          const merged = await Cloud.syncAccounts();
          const first = (merged && merged[0]) ? merged[0] : null;
          if (first) {
            await setCurrent(first); hideLogin(); onEnter(first);
            toast('该邮箱已注册，已为你登录并恢复云端进度');
            return;
          }
        } catch (e2) { toast('该邮箱已注册，但密码不对：' + ((e2 && e2.message) || e2)); return; }
      } else {
        toast('云端注册失败，已改为本地创建：' + (msg || '网络错误'));
      }
    }
    const acc = await create(name, pick, pin);   // create 内部会把档案上传到云端（已登录时）
    await setCurrent(acc); hideLogin(); onEnter(acc);
    if (Cloud.loggedIn()) toast('🎉 注册成功，进度会自动同步到云端');
    else toast('已创建本地档案，联网后在「家长中心 → 云端同步」登录即可开启同步');
  }

  async function loginGo(onEnter) {
    const email = (document.getElementById('lgEmail').value || '').trim();
    const pw = (document.getElementById('lgPw').value || '');
    if (!email || !pw) { toast('请填写邮箱和密码'); return; }
    try {
      await Cloud.signIn(email, pw);
      toast('登录成功，正在恢复云端进度…');
      const merged = await Cloud.syncAccounts();
      const first = (merged && merged[0]) ? merged[0] : (await Account.reload());
      if (first) { await setCurrent(first); hideLogin(); onEnter(first); }
      else { renderRegister(onEnter); }   // 云端还没有小朋友 → 引导建档
    } catch (e) {
      toast('登录失败：' + ((e && e.message) || e));
    }
  }

  async function createLocalGo(onEnter, pick) {
    const name = (document.getElementById('rgName').value || '').trim();
    if (!name) { toast('请先填小朋友昵称哦～'); return; }
    const pin = (document.getElementById('rgPin').value || '').trim();
    const acc = await create(name, pick, pin);
    await setCurrent(acc); hideLogin(); onEnter(acc);
    toast('🎉 欢迎来到木木识字！');
  }

  /* ---------- 创建 / 添加小朋友 ---------- */
  function openCreate(onEnter) {
    // 云端已配置但未登录：添加小朋友 = 注册/登录一体（避免「添加」和「登录」分离）
    if (window.Cloud && Cloud.active() && !Cloud.loggedIn()) {
      renderRegister(onEnter);
      return;
    }
    const avHtml = AVATARS.map((e, i) =>
      `<button class="av-opt ${i === 0 ? 'sel' : ''}" data-av="${e}">${e}</button>`).join('');
    modal(`<div class="create-box">
      <h3>➕ 添加小朋友</h3>
      <label class="cr-label">昵称</label>
      <input class="input cr-name" id="crName" maxlength="8" placeholder="例如：小明" />
      <label class="cr-label">选个头像</label>
      <div class="av-grid" id="avGrid">${avHtml}</div>
      <label class="cr-label">密码（可选，4 位数字，可留空）</label>
      <input class="input cr-pin" id="crPin" maxlength="4" inputmode="numeric" placeholder="可不填" />
      <div class="modal-foot" style="justify-content:center">
        <button class="btn btn-primary" id="crOk">创建并开始 ✨</button>
        <button class="btn btn-ghost" onclick="closeModal()">取消</button>
      </div>
    </div>`);
    let pick = AVATARS[0];
    document.querySelectorAll('#avGrid .av-opt').forEach(b => b.onclick = () => {
      document.querySelectorAll('#avGrid .av-opt').forEach(x => x.classList.remove('sel'));
      b.classList.add('sel'); pick = b.dataset.av;
    });
    document.getElementById('crOk').onclick = async () => {
      const name = document.getElementById('crName').value.trim();
      if (!name) { toast('请先填昵称哦～'); return; }
      const pin = document.getElementById('crPin').value.trim();
      const acc = await create(name, pick, pin);
      closeModal();
      await setCurrent(acc); hideLogin(); onEnter(acc);
    };
  }

  /* ---------- 管理（切换 / 删除） ---------- */
  function openManage(onEnter) {
    const cards = list().map(a => `
      <div class="mg-card">
        <span class="acc-avatar">${a.avatar}</span>
        <span class="mg-name">${esc(a.name)}</span>
        <button class="btn btn-mini btn-blue" data-enter="${a.id}">进入</button>
        <button class="btn btn-mini btn-ghost mg-del" data-del="${a.id}">删除</button>
      </div>`).join('');
    modal(`<div class="manage-box">
      <h3>👧 管理小朋友</h3>
      ${cards}
      <div class="modal-foot" style="justify-content:center">
        <button class="btn btn-green" onclick="Account.showLogin(window.__enterApp);closeModal()">＋ 添加小朋友</button>
        <button class="btn btn-ghost" onclick="closeModal()">关闭</button>
      </div>
    </div>`);
    document.querySelectorAll('.mg-card [data-enter]').forEach(b => b.onclick = async () => {
      const a = list().find(x => x.id === b.dataset.enter);
      if (a.pin && !(await askPin(a))) return;
      closeModal(); await setCurrent(a); hideLogin(); onEnter(a);
    });
    document.querySelectorAll('.mg-card [data-del]').forEach(b => b.onclick = async () => {
      const a = list().find(x => x.id === b.dataset.del);
      if (a.id === (_current && _current.id)) { toast('不能删除正在用的小朋友'); return; }
      if (!confirm('确定删除「' + a.name + '」？该小朋友的学习记录会一起清除')) return;
      await remove(a.id); openManage(onEnter);
    });
  }

  /* ---------- 密码输入（可选） ---------- */
  function askPin(acc) {
    return new Promise(resolve => {
      modal(`<div class="create-box">
        <h3>${acc.avatar} ${esc(acc.name)} 的密码</h3>
        <p style="color:var(--ink-soft);text-align:center">请输入 4 位数字密码</p>
        <input class="input cr-pin" id="pinInput" maxlength="4" inputmode="numeric" style="font-size:28px;text-align:center;letter-spacing:8px" />
        <div class="modal-foot" style="justify-content:center">
          <button class="btn btn-primary" id="pinOk">进入</button>
          <button class="btn btn-ghost" id="pinCancel">取消</button>
        </div>
      </div>`);
      setTimeout(() => { const i = document.getElementById('pinInput'); if (i) i.focus(); }, 50);
      document.getElementById('pinCancel').onclick = () => { closeModal(); resolve(false); };
      document.getElementById('pinOk').onclick = () => {
        const v = document.getElementById('pinInput').value.trim();
        if (v !== acc.pin) { toast('密码不对哦～'); return; }
        closeModal(); resolve(true);
      };
    });
  }

  return { init, showLogin, hideLogin, create, remove, current, list, setCurrent, replaceList, touch, reload };
})();
window.__enterApp = null;   // 由 main.js 注入，供管理弹窗内「添加」回调用
