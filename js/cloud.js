/* ============ 木木识字 · 云端同步层（Cloudflare Workers + D1） ============
   让「同一个家长邮箱账号」在电脑 / 手机 / 平板之间自动同步学习进度。

   架构（2026-08-05 起，替代原 Supabase 方案）：
   - 后端就是本站自己的 Cloudflare Worker，接口在同源 /api/*，零跨域、零第三方配置。
   - 家长用「邮箱 + 密码」注册登录；登录令牌（Bearer token）存本机 IndexedDB。
   - 每个小朋友在云端 children 表占一行；本地 sql.js 整库经 gzip + base64 上传。
   - 本地优先：离线 / 出错 / 后端未就绪时全部降级为本地，App 照常可用。
*/
const Cloud = (function () {
  const DB_PREFIX = 'mumu_db_v1_';
  const TOKEN_KEY = 'mumu_cloud_token';
  let base = '';           // API 根地址，'' = 同源
  let token = '';
  let user = null;         // { id, email }
  let ready = false;       // 后端是否可用（/api/health 通过且 D1 已绑定）
  let setupNote = '';      // '' | 'no_db' | 'offline'
  let _pushTimer = null;

  /* ---------- 基础请求 ---------- */
  function apiUrl(p) { return (base || '') + p; }
  async function req(path, { method = 'GET', body, auth = true } = {}) {
    const headers = { 'Content-Type': 'application/json' };
    if (auth && token) headers['Authorization'] = 'Bearer ' + token;
    let resp;
    try {
      resp = await fetch(apiUrl(path), {
        method, headers,
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch (e) { throw new Error('网络连接失败，已使用本地数据'); }
    let data = null;
    try { data = await resp.json(); } catch (e) { data = null; }
    if (!resp.ok) {
      const err = new Error((data && (data.message || data.error)) || ('请求失败 ' + resp.status));
      err.code = (data && data.error) || String(resp.status);
      throw err;
    }
    return data || {};
  }

  /* ---------- 初始化 ---------- */
  async function init() {
    const cfg = window.__CLOUD_CONFIG || {};
    base = (cfg.base || '').replace(/\/+$/, '');
    try { token = (await Db.idbGet(TOKEN_KEY)) || ''; } catch (e) { token = ''; }

    // 探测后端
    try {
      const h = await req('/api/health', { auth: false });
      ready = !!(h && h.ok);
      setupNote = h && h.db === false ? 'no_db' : '';
      if (h && h.db === false) ready = false;
    } catch (e) { ready = false; setupNote = 'offline'; }

    if (ready && token) {
      try { const me = await req('/api/auth/me'); user = me.user || null; }
      catch (e) { user = null; token = ''; try { await Db.idbDel(TOKEN_KEY); } catch (_e) {} }
    }
    bindHooks();
    return ready;
  }

  const active = () => ready;
  const loggedIn = () => !!user;
  const email = () => (user ? user.email : null);
  const status = () => ({ active: ready, loggedIn: !!user, email: user ? user.email : null });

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

  /* ---------- gzip 压缩（整库通常能压到 1/5 左右，省流量也避开云端单条上限） ---------- */
  async function packBlob(u8) {
    if (!u8 || !u8.length) return { enc: 'raw', db: '' };
    if (typeof CompressionStream === 'function') {
      try {
        const stream = new Blob([u8]).stream().pipeThrough(new CompressionStream('gzip'));
        const buf = new Uint8Array(await new Response(stream).arrayBuffer());
        return { enc: 'gzip', db: u8ToB64(buf) };
      } catch (e) { /* 不支持则回退 */ }
    }
    return { enc: 'raw', db: u8ToB64(u8) };
  }
  async function unpackBlob(b64, enc) {
    if (!b64) return null;
    const u8 = b64ToU8(b64);
    if (enc !== 'gzip') return u8;
    if (typeof DecompressionStream !== 'function') throw new Error('当前浏览器不支持解压');
    const stream = new Blob([u8]).stream().pipeThrough(new DecompressionStream('gzip'));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }

  /* ---------- 认证 ---------- */
  async function saveToken(t) {
    token = t || '';
    try { if (token) await Db.idbPut(TOKEN_KEY, token); else await Db.idbDel(TOKEN_KEY); } catch (e) {}
  }
  async function signIn(em, pw) {
    if (!ready) throw new Error('云端暂时连不上，已使用本地模式');
    const d = await req('/api/auth/login', { method: 'POST', auth: false, body: { email: em, password: pw } });
    await saveToken(d.token); user = d.user || null;
    await syncAccounts();
    return user;
  }
  async function signUp(em, pw) {
    if (!ready) throw new Error('云端暂时连不上，已使用本地模式');
    const d = await req('/api/auth/register', { method: 'POST', auth: false, body: { email: em, password: pw } });
    await saveToken(d.token); user = d.user || null;
    if (user) await syncAccounts();
    return user;
  }
  function signOut() { user = null; saveToken(''); }
  async function changePassword(oldPw, newPw) {
    return req('/api/auth/password', { method: 'POST', body: { old_password: oldPw, new_password: newPw } });
  }

  /* ---------- 云端读写 ---------- */
  async function listChildren() {
    if (!user) return [];
    const d = await req('/api/children');
    return d.children || [];
  }
  async function rawCreate(meta, blob) {
    const packed = await packBlob(blob);
    const d = await req('/api/children', {
      method: 'POST',
      body: { name: meta.name, avatar: meta.avatar, pin: meta.pin || '', enc: packed.enc, db: packed.db },
    });
    return d.id;
  }
  async function pushBlob(cloudId, blob, meta) {
    if (!user || !ready) return false;
    const packed = await packBlob(blob);
    await req('/api/children/' + encodeURIComponent(cloudId), {
      method: 'PUT',
      body: { name: meta.name, avatar: meta.avatar, pin: meta.pin || '', enc: packed.enc, db: packed.db },
    });
    return true;
  }
  async function pullMeta(cloudId) {
    try { return await req('/api/children/' + encodeURIComponent(cloudId)); }
    catch (e) { return null; }
  }
  // 进入某账号前，若云端有更新的整库则拉取覆盖本地
  async function pullBeforeEnter(acc) {
    if (!user || !ready || !acc || !acc.cloud_id) return false;
    const meta = await pullMeta(acc.cloud_id);
    if (!meta || !meta.db) return false;
    const localSync = acc.last_synced_at || '';
    if (meta.updated_at && localSync && meta.updated_at <= localSync) return false; // 本地已最新
    try {
      const u8 = await unpackBlob(meta.db, meta.enc);
      if (!u8 || !u8.length) return false;
      await Db.idbPut(DB_PREFIX + acc.cloud_id, u8);
      acc.last_synced_at = meta.updated_at; Account.touch(acc);
      return true;
    } catch (e) { return false; }
  }
  async function pushNow(acc) {
    if (!user || !ready) throw new Error('未登录云端账号');
    if (!acc || !acc.cloud_id) throw new Error('该小朋友还没有云端档案');
    const blob = Db.getDb() ? Db.getDb().export() : null;
    if (!blob) throw new Error('本地数据未就绪');
    await pushBlob(acc.cloud_id, blob, { name: acc.name, avatar: acc.avatar, pin: acc.pin || '' });
    acc.last_synced_at = new Date().toISOString(); Account.touch(acc);
    return true;
  }

  /* ---------- 登录后：把本地账号与云端 children 合并并 remap id ----------
     规则：本地账号的 id 统一改为云端 id（cloud_id），整库 key 一并迁移；
           云端独有者补到本地；本地独享者上传到云端。 */
  async function syncAccounts() {
    const cloud = await listChildren();
    const local = Account.list().slice();
    const taken = new Set();
    for (const a of local) {
      if (a.cloud_id) {
        taken.add(a.cloud_id);
        // 本地已有 cloud_id 但云端查不到（例如从旧后端迁移、或换了云端账号）：
        // 用同一个 id 把本地整库补传上去，保证进度不丢、多端 id 对齐。
        if (!cloud.find(c => c.id === a.cloud_id)) {
          try {
            const blob = (await Db.idbGet(DB_PREFIX + a.cloud_id)) || new Uint8Array(0);
            if (blob.length) {
              await pushBlob(a.cloud_id, blob, { name: a.name, avatar: a.avatar, pin: a.pin || '' });
              a.last_synced_at = new Date().toISOString();
            }
          } catch (e) { console.warn('迁移本地档案到云端失败：', e); }
        }
        continue;
      }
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
      local.push({
        id: c.id, cloud_id: c.id, name: c.name, avatar: c.avatar, pin: c.pin || '',
        created_at: (c.updated_at || '').slice(0, 10), last_synced_at: ''   // 留空 → 进入时必定拉取云端进度
      });
    }
    await Account.replaceList(local);
    return local;
  }

  /* ---------- 全局钩子（由 db/account 在合适时机调用） ---------- */
  function bindHooks() {
    window.__cloudPersist = function () {
      if (!user || !ready) return;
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
      if (!user || !ready) return acc;
      const oldId = acc.id;
      const blob = Db.getDb() ? Db.getDb().export() : new Uint8Array(0);
      const cid = await rawCreate({ name: acc.name, avatar: acc.avatar, pin: acc.pin || '' }, blob);
      acc.cloud_id = cid; acc.id = cid;
      try { const b = await Db.idbGet(DB_PREFIX + oldId); if (b) { await Db.idbPut(DB_PREFIX + cid, b); await Db.idbDel(DB_PREFIX + oldId); } } catch (e) {}
      await Account.replaceList(Account.list());
      return acc;
    };
    window.__cloudRemove = async function (id) {
      if (!user || !ready) return;
      try { await req('/api/children/' + encodeURIComponent(id), { method: 'DELETE' }); } catch (e) {}
    };
  }

  return {
    init, active, loggedIn, email, status,
    signIn, signUp, signOut, changePassword,
    pullBeforeEnter, pushNow, syncAccounts, listChildren,
    u8ToB64, b64ToU8, setupNote: () => setupNote,
    // 兼容旧调用（Supabase 时代的手填配置，现已内置后端，保留空实现避免报错）
    loadCfg: async () => ({}), saveCfg: async () => ({}),
  };
})();
