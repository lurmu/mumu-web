/* ============================================================================
 * 木木识字 · Cloudflare Worker
 * ----------------------------------------------------------------------------
 * 部署: wrangler deploy（见 wrangler.toml, main 指向本文件）
 * 路由:
 *   - /tts   → 豆包 Seed-TTS 2.0 语音代理（Key 从环境变量 DB_API_KEY 读取）
 *   - /api/* → 自建云端账号 + 跨设备同步（D1 数据库，绑定名 DB）
 *   - 其余   → 静态资产（env.ASSETS 绑定）
 *
 * 云端账号说明（替代原 Supabase 方案，零外部依赖、同源无跨域）：
 *   POST /api/auth/register  {email,password}      → {token,user}
 *   POST /api/auth/login     {email,password}      → {token,user}
 *   GET  /api/auth/me        Bearer                → {user}
 *   GET  /api/children       Bearer                → {children:[{id,name,avatar,pin,updated_at}]}
 *   POST /api/children       Bearer {name,...,db}  → {id,updated_at}
 *   GET  /api/children/:id   Bearer                → {id,...,enc,db}
 *   PUT  /api/children/:id   Bearer {name,...,db}  → {ok,updated_at}
 *   DEL  /api/children/:id   Bearer                → {ok}
 * ==========================================================================*/

const TE = new TextEncoder();
const MAX_DB_B64 = 1_900_000;          // D1 单值上限 2MB，留安全余量
const TOKEN_DAYS = 180;

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    // ============ CORS 预检 ============
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
          'Access-Control-Allow-Headers': '*',
          'Access-Control-Max-Age': '86400',
        },
      });
    }

    // ============ 云端账号 / 同步 API ============
    if (url.pathname.startsWith('/api/')) {
      try {
        return await handleApi(request, env, url);
      } catch (e) {
        return j({ error: 'server_error', message: String((e && e.message) || e) }, 500);
      }
    }

    // ============ /tts 豆包代理 ============
    if (url.pathname === '/tts' && request.method === 'GET') {
      return handleTts(request, env, url);
    }

    // ============ 静态资产 ============
    try {
      return await env.ASSETS.fetch(request);
    } catch (e) {
      return new Response('Not Found', { status: 404 });
    }
  },
};

/* ==========================================================================
 * 一、云端账号 + 同步
 * ========================================================================*/
let _schemaOk = false;

async function ensureSchema(db) {
  if (_schemaOk) return;
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY, email TEXT UNIQUE NOT NULL, salt TEXT NOT NULL,
      pass TEXT NOT NULL, created_at TEXT NOT NULL)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS children (
      id TEXT PRIMARY KEY, user_id TEXT NOT NULL, name TEXT NOT NULL,
      avatar TEXT DEFAULT '', pin TEXT DEFAULT '', enc TEXT DEFAULT 'gzip',
      db_b64 TEXT DEFAULT '', updated_at TEXT NOT NULL)`),
    db.prepare(`CREATE INDEX IF NOT EXISTS idx_children_user ON children(user_id)`),
  ]);
  _schemaOk = true;
}

async function handleApi(request, env, url) {
  const path = url.pathname.replace(/\/+$/, '');
  const db = env.DB;

  // 健康检查：前端据此判断云端是否可用
  if (path === '/api/health') {
    return j({ ok: true, db: !!db, ts: new Date().toISOString() });
  }
  if (!db) return j({ error: 'no_database', message: '云端数据库未绑定（请在 wrangler.toml 配置 D1 绑定 DB）' }, 503);
  await ensureSchema(db);

  const method = request.method;

  /* ---------- 注册 ---------- */
  if (path === '/api/auth/register' && method === 'POST') {
    const b = await readJson(request);
    const email = normEmail(b.email);
    const pw = String(b.password || '');
    if (!validEmail(email)) return j({ error: 'bad_email', message: '邮箱格式不正确' }, 400);
    if (pw.length < 6) return j({ error: 'weak_password', message: '密码至少 6 位' }, 400);

    const exist = await db.prepare('SELECT id FROM users WHERE email = ?').bind(email).first();
    if (exist) return j({ error: 'email_taken', message: '该邮箱已注册（already exists），请直接登录' }, 409);

    const id = crypto.randomUUID();
    const salt = randHex(16);
    const pass = await passHash(env, salt, email, pw);
    const now = new Date().toISOString();
    await db.prepare('INSERT INTO users (id,email,salt,pass,created_at) VALUES (?,?,?,?,?)')
      .bind(id, email, salt, pass, now).run();
    const user = { id, email };
    return j({ token: await makeToken(env, user), user });
  }

  /* ---------- 登录 ---------- */
  if (path === '/api/auth/login' && method === 'POST') {
    const b = await readJson(request);
    const email = normEmail(b.email);
    const pw = String(b.password || '');
    const row = await db.prepare('SELECT id,email,salt,pass FROM users WHERE email = ?').bind(email).first();
    if (!row) return j({ error: 'no_user', message: '该邮箱还没有注册' }, 404);
    const calc = await passHash(env, row.salt, email, pw);
    if (calc !== row.pass) return j({ error: 'bad_password', message: '密码不正确' }, 401);
    const user = { id: row.id, email: row.email };
    return j({ token: await makeToken(env, user), user });
  }

  /* ---------- 以下均需登录 ---------- */
  const auth = await authUser(request, env);
  if (path === '/api/auth/me') {
    if (!auth) return j({ error: 'unauthorized' }, 401);
    return j({ user: auth });
  }
  if (!auth) return j({ error: 'unauthorized', message: '请先登录' }, 401);

  /* ---------- 修改密码 ---------- */
  if (path === '/api/auth/password' && method === 'POST') {
    const b = await readJson(request);
    const oldPw = String(b.old_password || ''), newPw = String(b.new_password || '');
    if (newPw.length < 6) return j({ error: 'weak_password', message: '新密码至少 6 位' }, 400);
    const row = await db.prepare('SELECT salt,pass FROM users WHERE id = ?').bind(auth.id).first();
    if (!row || (await passHash(env, row.salt, auth.email, oldPw)) !== row.pass) {
      return j({ error: 'bad_password', message: '原密码不正确' }, 401);
    }
    const salt = randHex(16);
    await db.prepare('UPDATE users SET salt=?, pass=? WHERE id=?')
      .bind(salt, await passHash(env, salt, auth.email, newPw), auth.id).run();
    return j({ ok: true });
  }

  /* ---------- 小朋友列表（不含大字段） ---------- */
  if (path === '/api/children' && method === 'GET') {
    const { results } = await db.prepare(
      'SELECT id,name,avatar,pin,updated_at,length(db_b64) AS size FROM children WHERE user_id = ? ORDER BY updated_at DESC'
    ).bind(auth.id).all();
    return j({ children: results || [] });
  }

  /* ---------- 新建小朋友 ---------- */
  if (path === '/api/children' && method === 'POST') {
    const b = await readJson(request);
    const dbB64 = String(b.db || '');
    if (dbB64.length > MAX_DB_B64) return j({ error: 'too_large', message: '数据超出云端单条上限' }, 413);
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    await db.prepare('INSERT INTO children (id,user_id,name,avatar,pin,enc,db_b64,updated_at) VALUES (?,?,?,?,?,?,?,?)')
      .bind(id, auth.id, String(b.name || '小朋友').slice(0, 20), String(b.avatar || ''), String(b.pin || ''),
        String(b.enc || 'gzip'), dbB64, now).run();
    return j({ id, updated_at: now });
  }

  /* ---------- 单个小朋友：读 / 写 / 删 ---------- */
  const m = path.match(/^\/api\/children\/([A-Za-z0-9\-]+)$/);
  if (m) {
    const cid = m[1];
    if (method === 'GET') {
      const row = await db.prepare('SELECT id,name,avatar,pin,enc,db_b64,updated_at FROM children WHERE id=? AND user_id=?')
        .bind(cid, auth.id).first();
      if (!row) return j({ error: 'not_found' }, 404);
      return j({ id: row.id, name: row.name, avatar: row.avatar, pin: row.pin, enc: row.enc || 'gzip', db: row.db_b64 || '', updated_at: row.updated_at });
    }
    if (method === 'PUT') {
      const b = await readJson(request);
      const dbB64 = String(b.db || '');
      if (dbB64.length > MAX_DB_B64) return j({ error: 'too_large', message: '数据超出云端单条上限' }, 413);
      const now = new Date().toISOString();
      const own = await db.prepare('SELECT id FROM children WHERE id=? AND user_id=?').bind(cid, auth.id).first();
      if (own) {
        await db.prepare('UPDATE children SET name=?,avatar=?,pin=?,enc=?,db_b64=?,updated_at=? WHERE id=? AND user_id=?')
          .bind(String(b.name || '小朋友').slice(0, 20), String(b.avatar || ''), String(b.pin || ''),
            String(b.enc || 'gzip'), dbB64, now, cid, auth.id).run();
      } else {
        // 允许客户端指定 id 创建（多端 id 对齐）
        await db.prepare('INSERT INTO children (id,user_id,name,avatar,pin,enc,db_b64,updated_at) VALUES (?,?,?,?,?,?,?,?)')
          .bind(cid, auth.id, String(b.name || '小朋友').slice(0, 20), String(b.avatar || ''), String(b.pin || ''),
            String(b.enc || 'gzip'), dbB64, now).run();
      }
      return j({ ok: true, updated_at: now });
    }
    if (method === 'DELETE') {
      await db.prepare('DELETE FROM children WHERE id=? AND user_id=?').bind(cid, auth.id).run();
      return j({ ok: true });
    }
  }

  return j({ error: 'not_found', message: '未知接口 ' + path }, 404);
}

/* ---------- 认证工具 ---------- */
function secretOf(env) { return env.AUTH_SECRET || 'mumu-fallback-secret-please-set-AUTH_SECRET'; }

async function hmacRaw(secret, msg) {
  const key = await crypto.subtle.importKey('raw', TE.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', key, TE.encode(msg)));
}
async function passHash(env, salt, email, pw) {
  return hex(await hmacRaw(secretOf(env), `${salt}:${email}:${pw}`));
}
async function makeToken(env, user) {
  const payload = { uid: user.id, em: user.email, exp: Date.now() + TOKEN_DAYS * 86400000 };
  const body = b64url(TE.encode(JSON.stringify(payload)));
  const sig = b64url(await hmacRaw(secretOf(env), body));
  return `${body}.${sig}`;
}
async function authUser(request, env) {
  const h = request.headers.get('Authorization') || '';
  const token = h.startsWith('Bearer ') ? h.slice(7).trim() : '';
  if (!token || token.indexOf('.') < 0) return null;
  const [body, sig] = token.split('.');
  const expect = b64url(await hmacRaw(secretOf(env), body));
  if (sig !== expect) return null;
  try {
    const p = JSON.parse(new TextDecoder().decode(unb64url(body)));
    if (!p.uid || !p.exp || Date.now() > p.exp) return null;
    return { id: p.uid, email: p.em };
  } catch (e) { return null; }
}

/* ---------- 通用小工具 ---------- */
function j(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'no-store',
    },
  });
}
async function readJson(request) { try { return await request.json(); } catch (e) { return {}; } }
function normEmail(v) { return String(v || '').trim().toLowerCase(); }
function validEmail(v) { return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v); }
function hex(u8) { return Array.from(u8).map(b => b.toString(16).padStart(2, '0')).join(''); }
function randHex(n) { return hex(crypto.getRandomValues(new Uint8Array(n))); }
function b64url(u8) {
  let s = '';
  for (let i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function unb64url(str) {
  const b = str.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b + '='.repeat((4 - (b.length % 4)) % 4));
  const u8 = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  return u8;
}

/* ==========================================================================
 * 二、豆包 TTS 代理
 * ========================================================================*/
async function handleTts(request, env, url) {
  const apiKey = env.DB_API_KEY || '';
  if (!apiKey) return jsonRaw('{"error":"DB_API_KEY not configured"}', 503);
  const text = (url.searchParams.get('text') || '').trim().slice(0, 500);
  if (!text) return jsonRaw('{"error":"empty text"}', 400);
  const speaker = url.searchParams.get('speaker') || 'zh_female_tianmeixiaoyuan_uranus_bigtts';
  const speed = Math.min(2, Math.max(0.5, parseFloat(url.searchParams.get('speed')) || 1));

  const body = JSON.stringify({
    user: { uid: 'mumu_web' },
    req_params: { text, speaker, audio_params: { format: 'mp3', sample_rate: 24000, speed } },
  });

  try {
    const resp = await fetch('https://openspeech.bytedance.com/api/v3/tts/unidirectional', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Api-Key': apiKey,
        'X-Api-Resource-Id': 'volc.seedtts.default',
        'X-Api-Request-Id': `mumu_${Date.now()}_${Math.random().toString(16).slice(2)}`,
      },
      body,
    });
    if (!resp.ok) return jsonRaw(await resp.text(), resp.status);

    const contentType = resp.headers.get('content-type') || '';
    if (contentType.includes('audio/')) {
      return new Response(resp.body, {
        status: 200,
        headers: {
          'Content-Type': 'audio/mpeg',
          'Access-Control-Allow-Origin': '*',
          'Cache-Control': 'public, max-age=31536000, immutable',
        },
      });
    }

    // 流式 JSON：每行一条消息，data 字段为 base64 音频分片
    const raw = await resp.text();
    const chunks = [];
    for (const line of raw.split('\n')) {
      const t = line.trim();
      if (!t) continue;
      try { const d = JSON.parse(t); if (d.data) chunks.push(d.data); } catch (e) { /* 忽略非 JSON 行 */ }
    }
    const binary = atob(chunks.join(''));
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    return new Response(bytes, {
      status: 200,
      headers: {
        'Content-Type': 'audio/mpeg',
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'public, max-age=31536000, immutable',
        'Content-Length': String(bytes.length),
      },
    });
  } catch (e) {
    return jsonRaw(JSON.stringify({ error: String(e) }), 502);
  }
}

function jsonRaw(body, status) {
  return new Response(body, {
    status,
    headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
  });
}
