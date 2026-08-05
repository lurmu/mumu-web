/* ============ 木木识字 · 浏览器内 SQLite 数据层 ============
 * 用 sql.js（SQLite 编译到 WASM）在浏览器里跑与原后端完全相同的 SQL，
 * 数据通过 IndexedDB 持久化（导出二进制存储，下次启动恢复）。
 * 首次加载需要联网拉取 sql.js（约 1MB），之后数据全在本机。
 */
const Db = (function () {
  let SQL = null;
  let _db = null;
  let _ready = null;
  let DB_KEY = 'mumu_db_v1';            // 按账号名空间化：mumu_db_v1_<accountId>
  const SQLJS = 'js/';

  const SCHEMA = `
CREATE TABLE IF NOT EXISTS words (
    id      INTEGER PRIMARY KEY AUTOINCREMENT,
    char    TEXT NOT NULL UNIQUE,
    pinyin  TEXT NOT NULL DEFAULT '',
    word1   TEXT NOT NULL DEFAULT '',
    word2   TEXT NOT NULL DEFAULT '',
    grade   INTEGER NOT NULL DEFAULT 1,
    lesson  TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS medals (
    word_id   INTEGER PRIMARY KEY,
    grade     INTEGER NOT NULL DEFAULT 1,
    pinyin    TEXT NOT NULL DEFAULT '',
    earned_at TEXT NOT NULL DEFAULT ''
);
/* 成就勋章（多类型里程碑，不再每字一枚）：key 唯一，earned_at 记录解锁时间 */
CREATE TABLE IF NOT EXISTS achievements (
    key       TEXT PRIMARY KEY,
    earned_at TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS learning_record (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    word_id       INTEGER NOT NULL,
    date          TEXT NOT NULL,
    correct_count INTEGER NOT NULL DEFAULT 0,
    wrong_count   INTEGER NOT NULL DEFAULT 0,
    source        TEXT NOT NULL DEFAULT 'learn'
);
CREATE TABLE IF NOT EXISTS test_record (
    id                 INTEGER PRIMARY KEY AUTOINCREMENT,
    date               TEXT NOT NULL,
    total_words        INTEGER NOT NULL DEFAULT 0,
    correct_words      INTEGER NOT NULL DEFAULT 0,
    grade_distribution TEXT NOT NULL DEFAULT '{}',
    estimated_vocab    INTEGER NOT NULL DEFAULT 0,
    weak_chars         TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS user_settings (
    key   TEXT PRIMARY KEY,
    value TEXT
);
CREATE TABLE IF NOT EXISTS review_state (
    word_id       INTEGER PRIMARY KEY,
    stage         INTEGER NOT NULL DEFAULT 0,
    next_review   TEXT NOT NULL,
    wrong_streak  INTEGER NOT NULL DEFAULT 0,
    total_correct INTEGER NOT NULL DEFAULT 0,
    total_wrong   INTEGER NOT NULL DEFAULT 0,
    is_weak       INTEGER NOT NULL DEFAULT 0,
    first_learned TEXT NOT NULL,
    last_review   TEXT,
    mastery       INTEGER
);
/* 兼容旧库：老库没有 mastery 列则补上（ALTER TABLE 后所有学习进度保留） */
CREATE INDEX IF NOT EXISTS idx_words_grade ON words(grade);
CREATE INDEX IF NOT EXISTS idx_lr_date ON learning_record(date);
CREATE INDEX IF NOT EXISTS idx_rs_next ON review_state(next_review);
`;

  const DEFAULT_SETTINGS = {
    child_name: '小朋友', grade: '1', daily_goal: '8', daily_minutes: '15',
    eye_care: '0', voice_on: '1', points: '0', stars: '0',
    theme: 'macaron', unlocked_themes: 'macaron',
    voice_name: '', voice_pitch: '1', voice_pkg: 'online', font: 'kai'
  };

  function loadSqlJs() {
    return new Promise((resolve, reject) => {
      if (window.initSqlJs && SQL) return resolve(SQL);
      const s = document.createElement('script');
      s.src = SQLJS + 'sql-wasm.js';
      s.onload = () => initSqlJs({ locateFile: f => SQLJS + f })
        .then(lib => { SQL = lib; resolve(lib); })
        .catch(reject);
      s.onerror = () => reject(new Error('sql.js 加载失败（首次需要联网）'));
      document.head.appendChild(s);
    });
  }

  function idb() {
    return new Promise((res, rej) => {
      const r = indexedDB.open('mumu', 1);
      r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains('kv')) r.result.createObjectStore('kv'); };
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
  }
  function idbGet(key) {
    return idb().then(db => new Promise((res, rej) => {
      const g = db.transaction('kv', 'readonly').objectStore('kv').get(key);
      g.onsuccess = () => res(g.result); g.onerror = () => rej(g.error);
    }));
  }
  function idbPut(key, val) {
    return idb().then(db => new Promise((res, rej) => {
      const tx = db.transaction('kv', 'readwrite');
      tx.objectStore('kv').put(val, key);
      tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error);
    }));
  }
  function idbDel(key) {
    return idb().then(db => new Promise((res, rej) => {
      const tx = db.transaction('kv', 'readwrite');
      tx.objectStore('kv').delete(key);
      tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error);
    }));
  }

  const CUR_SEED_VERSION = (typeof SEED_VERSION !== 'undefined') ? SEED_VERSION : 1;

  /* 兼容旧库：review_state 补 mastery 列（老库无此列，ALTER 后学习进度保留） */
  function migrateReviewMastery() {
    try {
      const cols = _db.exec('PRAGMA table_info(review_state)')[0].values.map(r => r[1]);
      if (!cols.includes('mastery')) _db.run('ALTER TABLE review_state ADD COLUMN mastery INTEGER');
    } catch (e) { /* 忽略：表不存在或已迁移 */ }
  }

  /* 词库升级：按「字」比对，新增缺字、修正拼音/组词/年级；
     words.id 不变，review_state / learning_record 里的学习进度全部保留。
     家长在词库管理里手工改过的条目（自定义组词）不覆盖。 */
  function syncSeed() {
    let ver = 0;
    try {
      const r = _db.exec("SELECT value FROM user_settings WHERE key='seed_version'");
      if (r.length && r[0].values.length) ver = parseInt(r[0].values[0][0], 10) || 0;
    } catch (e) { /* 老库没有这个键 */ }
    if (ver >= CUR_SEED_VERSION) return;

    const exist = new Map();
    try {
      const r = _db.exec('SELECT char,pinyin,word1,word2,grade,lesson FROM words');
      if (r.length) for (const v of r[0].values) exist.set(v[0], v);
    } catch (e) { return; }

    let added = 0, fixed = 0;
    _db.run('BEGIN');
    const ins = _db.prepare(
      'INSERT OR IGNORE INTO words(char,pinyin,word1,word2,grade,lesson) VALUES (?,?,?,?,?,?)');
    const upd = _db.prepare(
      'UPDATE words SET pinyin=?,word1=?,word2=?,grade=?,lesson=? WHERE char=?');
    for (const w of SEED_WORDS) {
      const cur = exist.get(w[0]);
      if (!cur) { ins.run(w); added++; continue; }
      if (ver < CUR_SEED_VERSION) {
        // 版本升级：刷新拼音（读音权威来源，修正多音字/错音）；
        // 组词/课文仅在原为空时补全，不覆盖家长在词库管理里自定义的组词
        const w1 = cur[2] || w[2];
        const w2 = cur[3] || w[3];
        const ls = cur[5] || w[5];
        if (w[1] !== cur[1] || w1 !== cur[2] || w2 !== cur[3] || ls !== cur[5]) {
          upd.run([w[1], w1, w2, cur[4], ls, w[0]]); fixed++;
        }
      } else {
        // 同版本：只在原数据为空时补全，不覆盖家长自定义的组词
        const py = cur[1] || w[1];
        const w1 = cur[2] || w[2];
        const w2 = cur[3] || w[3];
        const ls = cur[5] || w[5];
        if (py !== cur[1] || w1 !== cur[2] || w2 !== cur[3] || ls !== cur[5]) {
          upd.run([py, w1, w2, cur[4], ls, w[0]]); fixed++;
        }
      }
    }
    ins.free(); upd.free();
    _db.run('COMMIT');
    _db.run('INSERT OR REPLACE INTO user_settings(key,value) VALUES (?,?)',
      ['seed_version', String(CUR_SEED_VERSION)]);
    // 勋章回填：把「已学过但还没有勋章」的字一次性补上（老用户/迁移账号的荣誉墙不空）
    try {
      const mCnt = _db.exec('SELECT COUNT(*) c FROM medals')[0].values[0][0];
      const rCnt = _db.exec('SELECT COUNT(*) c FROM review_state')[0].values[0][0];
      if (mCnt === 0 && rCnt > 0) {
        _db.run(`INSERT OR IGNORE INTO medals(word_id,grade,pinyin,earned_at)
                 SELECT w.id,w.grade,w.pinyin,r.first_learned
                 FROM review_state r JOIN words w ON w.id=r.word_id`);
        persist();
      }
    } catch (e) { /* medals 表可能尚未创建于极旧库，忽略 */ }
    persist();
    console.log(`[词库升级 v${ver} -> v${CUR_SEED_VERSION}] 新增 ${added} 字，补全 ${fixed} 条`);
  }

  async function init(accountId) {
    if (accountId) {
      const key = 'mumu_db_v1_' + accountId;     // 各账号独立数据库，互不干扰
      if (key !== DB_KEY || !_ready) { DB_KEY = key; _ready = null; _db = null; }
    }
    if (_ready) return _ready;
    _ready = (async () => {
      const lib = await loadSqlJs();
      let buf = null;
      try { buf = await idbGet(DB_KEY); } catch (e) { /* 首次无数据 */ }
      if (buf) {
        _db = new lib.Database(new Uint8Array(buf));
        _db.run(SCHEMA);                       // 补齐可能缺失的表/索引
        migrateReviewMastery();                // 兼容旧库：补 mastery 列
        for (const [k, v] of Object.entries(DEFAULT_SETTINGS)) {
          _db.run('INSERT OR IGNORE INTO user_settings(key,value) VALUES (?,?)', [k, v]);
        }
        syncSeed();                            // 词库升级（保留学习进度）
      } else {
        _db = new lib.Database();
        _db.run(SCHEMA);
        // 默认设置
        for (const [k, v] of Object.entries(DEFAULT_SETTINGS)) {
          _db.run('INSERT OR IGNORE INTO user_settings(key,value) VALUES (?,?)', [k, v]);
        }
        // 灌词库
        const stmt = _db.prepare(
          'INSERT OR IGNORE INTO words(char,pinyin,word1,word2,grade,lesson) VALUES (?,?,?,?,?,?)');
        for (const w of SEED_WORDS) { stmt.run(w); }
        stmt.free();
        _db.run('INSERT OR REPLACE INTO user_settings(key,value) VALUES (?,?)',
          ['seed_version', String(CUR_SEED_VERSION)]);
        persist();
      }
    })();
    return _ready;
  }

  function persist() {
    if (!_db) return;
    try { idbPut(DB_KEY, _db.export()); } catch (e) { console.warn('persist 失败', e); }
    if (window.__cloudPersist) { try { window.__cloudPersist(DB_KEY); } catch (e) {} }
  }

  /* 查询：返回 [{列:值}, ...] */
  function query(sql, params = []) {
    const stmt = _db.prepare(sql);
    stmt.bind(params);
    const rows = [];
    while (stmt.step()) rows.push(stmt.getAsObject());
    stmt.free();
    return rows;
  }
  /* 写入（INSERT/UPDATE/DELETE），自动持久化 */
  function run(sql, params = []) {
    const stmt = _db.prepare(sql);
    stmt.run(params);
    stmt.free();
    persist();
  }
  function getDb() { return _db; }

  return { init, ready: init, query, run, persist, getDb, DEFAULT_SETTINGS, idbGet, idbPut, idbDel };
})();
