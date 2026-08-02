/* ============ 木木识字 · 云端同步层（Supabase） ============
   让「同一个云端账号」在电脑 / 手机之间自动同步学习进度。
   - 采用 Supabase（免费）：自带邮箱密码登录 + Postgres 数据库 + 行级安全。
   - 每个「小朋友」在云端 children 表里占一行，整库(sql.js 二进制)以 base64 存于 db_base64 列。
   - 本地优先：未配置 / 离线 / 出错时全部降级为本地，App 照常可用。
   - 配置存于本机 IndexedDB 键 mumu_cloud_cfg（与账号数据隔离，属设备级）。
*/
const Cloud = (function () {
  const DB_PREFIX = 'mumu_db_v1_';
  const CFG_KEY = 'mumu_cloud_cfg';
  let client = null;
  let user = null;
  let cfg = { url: '', anon: '' };
  let _pushTimer = null;
  let setupNote = '';   // '' | 'no_table' —— 云端数据表是否就绪

  /* ---------- 配置（设备级，存在 IndexedDB） ---------- */
  async function loadCfg() {
    try { const v = await Db.idbGet(CFG_KEY); if (v && v.url && v.anon) cfg = v; else cfg = { url: '', anon: '' }; }
    catch (e) { cfg = { url: '', anon: '' }; }
    return cfg;
  }
  async function saveCfg(o) {
    cfg = { url: (o.url || '').trim(), anon: (o.anon || '').trim() };
    try { await Db.idbPut(CFG_KEY, cfg); } catch (e) {}
    return cfg;
  }

  /* ---------- 初始化 ---------- */
  async function init() {
    await loadCfg();
    // 部署时若已配置 window.__SUPABASE_CONFIG，则作为默认后端（本地手动设置优先）
    if ((!cfg.url || !cfg.anon) && window.__SUPABASE_CONFIG
        && window.__SUPABASE_CONFIG.url && window.__SUPABASE_CONFIG.anon) {
      cfg = { url: window.__SUPABASE_CONFIG.url, anon: window.__SUPABASE_CONFIG.anon };
    }
    if (!window.supabase || !cfg.url || !cfg.anon) { client = null; return false; }
    try {
      client = window.supabase.createClient(cfg.url, cfg.anon,
        { auth: { persistSession: true, autoRefreshToken: true } });
    } catch (e) { client = null; return false; }
    const { data } = await client.auth.getSession();   // 等待恢复已保存的登录态
    user = data.session ? data.session.user : null;
    client.auth.onAuthStateChange((_e, session) => { user = session ? session.user : null; });
    await probeSetup();
    bindHooks();
    return true;
  }

  const active = () => !!client;
  const loggedIn = () => !!user;
  const email = () => (user ? user.email : null);
  const status = () => ({ active: !!client, loggedIn: !!user, email: user ? user.email : null });

  /* ---------- base64 <-> Uint8Array ---------- */
  function u8ToB64(u8) {
    let s = '', chunk = 0x8000;
    for (let i = 0; i < u8.length; i += chunk) s += String.fromCharCode.apply(null, u8.subarray(i, i + chunk));
    return btoa(s);
  }
  function b64ToU8(b64) {
    const bin = atob(b64), u8 = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    return u8;
  }

  /* ---------- 认证 ---------- */
  async function signIn(em, pw) {
    if (!client) throw new Error('云端未配置');
    const { error } = await client.auth.signInWithPassword({ email: em, password: pw });
    if (error) throw error;
    const { data } = await client.auth.getSession();
    user = data.session ? data.session.user : null;
    await syncAccounts();
    return user;
  }
  async function signUp(em, pw) {
    if (!client) throw new Error('云端未配置');
    const { error } = await client.auth.signUp({ email: em, password: pw });
    if (error) throw error;
    const { data } = await client.auth.getSession();
    user = data.session ? data.session.user : null;
    if (user) await syncAccounts();
    return user;
  }
  function signOut() { if (client) client.auth.signOut(); user = null; }

  /* ---------- 部署自检：云端 children 表是否存在 ----------
     表缺失时 Supabase REST 返回 PGRST205（Could not find the table），
     用于在 UI 上明确提示用户「需运行 schema.sql」，而不是静默降级。 */
  async function probeSetup() {
    if (!client) { setupNote = ''; return; }
    try {
      const { error } = await client.from('children').select('id').limit(1);
      if (error && /PGRST205|Could not find the table/i.test(error.message || '')) setupNote = 'no_table';
      else setupNote = '';
    } catch (e) { setupNote = ''; }
  }

  /* ---------- 云端读写 ---------- */
  async function listChildren() {
    if (!user) return [];
    const { data, error } = await client.from('children').select('id,name,avatar,pin,updated_at').eq('user_id', user.id);
    if (error) throw error;
    return data || [];
  }
  async function rawCreate(meta, blob) {
    const { data, error } = await client.from('children')
      .insert({ user_id: user.id, name: meta.name, avatar: meta.avatar, pin: meta.pin || '', db_base64: u8ToB64(blob), updated_at: new Date().toISOString() })
      .select('id').single();
    if (error) throw error;
    return data.id;
  }
  async function pushBlob(cloudId, blob, meta) {
    if (!user || !client) return false;
    const { error } = await client.from('children').upsert({
      id: cloudId, user_id: user.id, name: meta.name, avatar: meta.avatar,
      pin: meta.pin || '', db_base64: u8ToB64(blob), updated_at: new Date().toISOString()
    });
    if (error) throw error;
    return true;
  }
  async function pullMeta(cloudId) {
    const { data, error } = await client.from('children').select('db_base64,updated_at').eq('id', cloudId).single();
    if (error || !data) return null;
    return data;
  }
  // 进入某账号前，若云端有更新的整库则拉取覆盖本地
  async function pullBeforeEnter(acc) {
    if (!user || !client || !acc || !acc.cloud_id) return false;
    let meta = null;
    try { meta = await pullMeta(acc.cloud_id); } catch (e) { return false; }
    if (!meta || !meta.db_base64) return false;
    const localSync = acc.last_synced_at || '';
    if (meta.updated_at && localSync && meta.updated_at <= localSync) return false; // 本地已最新
    try {
      await Db.idbPut(DB_PREFIX + acc.cloud_id, b64ToU8(meta.db_base64));
      acc.last_synced_at = meta.updated_at; Account.touch(acc);
      return true;
    } catch (e) { return false; }
  }
  async function pushNow(acc) {
    if (!user || !client || !acc || !acc.cloud_id) return false;
    const blob = Db.getDb() ? Db.getDb().export() : null;
    if (!blob) return false;
    await pushBlob(acc.cloud_id, blob, { name: acc.name, avatar: acc.avatar, pin: acc.pin || '' });
    acc.last_synced_at = new Date().toISOString(); Account.touch(acc);
    return true;
  }

  /* ---------- 登录后：把本地账号与云端 children 合并并 remap id ----------
     规则：本地账号的 id 统一改为云端 UUID（cloud_id），整库 key 一并迁移；
           云端独有者补到本地；本地独享者上传到云端。 */
  async function syncAccounts() {
    const cloud = await listChildren();
    const local = Account.list().slice();
    const taken = new Set();
    for (const a of local) {
      if (a.cloud_id) { taken.add(a.cloud_id); continue; }
      let c = cloud.find(c => !taken.has(c.id) && c.name === a.name && c.avatar === a.avatar);
      if (!c) {
        const blob = await Db.idbGet(DB_PREFIX + a.id) || new Uint8Array(0);
        const cid = await rawCreate({ name: a.name, avatar: a.avatar, pin: a.pin || '' }, blob);
        c = { id: cid };
      }
      taken.add(c.id);
      const old = await Db.idbGet(DB_PREFIX + a.id);
      if (old) { await Db.idbPut(DB_PREFIX + c.id, old); await Db.idbDel(DB_PREFIX + a.id); }
      a.id = c.id; a.cloud_id = c.id; a.last_synced_at = c.updated_at || new Date().toISOString();
    }
    for (const c of cloud) {
      if (local.find(a => a.cloud_id === c.id)) continue;
      local.push({ id: c.id, cloud_id: c.id, name: c.name, avatar: c.avatar, pin: c.pin || '', created_at: (c.updated_at || '').slice(0, 10), last_synced_at: c.updated_at });
    }
    await Account.replaceList(local);
    return local;
  }

  /* ---------- 全局钩子（由 db/account 在合适时机调用） ---------- */
  function bindHooks() {
    window.__cloudPersist = function () {
      if (!user || !client) return;
      const acc = Account.current(); if (!acc || !acc.cloud_id) return;
      const blob = Db.getDb() ? Db.getDb().export() : null; if (!blob) return;
      clearTimeout(_pushTimer);
      _pushTimer = setTimeout(() => {
        pushBlob(acc.cloud_id, blob, { name: acc.name, avatar: acc.avatar, pin: acc.pin || '' })
          .then(() => { acc.last_synced_at = new Date().toISOString(); Account.touch(acc); })
          .catch(e => console.warn('云端同步失败（已保留本地）:', e));
      }, 1500);
    };
    window.__cloudCreate = async function (acc) {
      if (!user || !client) return acc;
      const oldId = acc.id;
      const blob = Db.getDb() ? Db.getDb().export() : new Uint8Array(0);
      const cid = await rawCreate({ name: acc.name, avatar: acc.avatar, pin: acc.pin || '' }, blob);
      acc.cloud_id = cid; acc.id = cid;
      try { const b = await Db.idbGet(DB_PREFIX + oldId); if (b) { await Db.idbPut(DB_PREFIX + cid, b); await Db.idbDel(DB_PREFIX + oldId); } } catch (e) {}
      await Account.replaceList(Account.list());
      return acc;
    };
    window.__cloudRemove = async function (id) {
      if (!user || !client) return;
      try { await client.from('children').delete().eq('id', id); } catch (e) {}
    };
  }

  return { init, loadCfg, saveCfg, active, loggedIn, email, status, signIn, signUp, signOut,
    pullBeforeEnter, pushNow, syncAccounts, u8ToB64, b64ToU8, setupNote: () => setupNote };
})();
