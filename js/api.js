/* ============ 木木识字 · 前端 API（移植自 server/handlers.py） ============
 * 全部接口在浏览器内用 sql.js 执行与原后端相同的 SQL，返回结构保持一致，
 * 前端各模块无需改动，仍通过 apiGet/apiPost('/api/...') 调用。
 */
const Api = (function () {
  const GRADE_NAMES = { 1: '一年级', 2: '二年级', 3: '三年级', 4: '四年级', 5: '五年级', 6: '六年级' };
  const THEMES = {
    macaron: { name: '马卡龙', cost: 0 }, candy: { name: '糖果屋', cost: 20 },
    forest: { name: '森林绿', cost: 40 }, ocean: { name: '海洋蓝', cost: 60 },
    sunset: { name: '黄昏橙', cost: 80 }
  };
  const EBBINGHAUS = [0, 1, 2, 4, 7, 15, 30, 60, 120];

  /* ============ 成就勋章目录（多类型里程碑，不再"每字一枚"） ============
     每个勋章 = 一个里程碑；metric 取自 medalStats() 的统计值；goal 为阈值。
     共约 30 枚，覆盖 识字/坚持/复习/测试/游戏/拼音/认真/综合 八类。 */
  const MEDAL_CATALOG = [
    // —— 识字里程碑 ——
    { key: 'learn5',   type: '识字', name: '小萌芽',     desc: '学完 5 个字',     emoji: '🌱', color: '#8FD19E', metric: 'learned', goal: 5 },
    { key: 'learn10',  type: '识字', name: '小苗苗',     desc: '学完 10 个字',    emoji: '🌿', color: '#7AC88C', metric: 'learned', goal: 10 },
    { key: 'learn50',  type: '识字', name: '小树苗',     desc: '学完 50 个字',    emoji: '🌳', color: '#5FB87A', metric: 'learned', goal: 50 },
    { key: 'learn100', type: '识字', name: '小森林',     desc: '学完 100 个字',   emoji: '🌲', color: '#3FA866', metric: 'learned', goal: 100 },
    { key: 'learn300', type: '识字', name: '小山峰',     desc: '学完 300 个字',   emoji: '🏔️', color: '#5BA8D0', metric: 'learned', goal: 300 },
    { key: 'learn600', type: '识字', name: '山河小将',   desc: '学完 600 个字',   emoji: '🏞️', color: '#3E8FC0', metric: 'learned', goal: 600 },
    { key: 'learn1000',type: '识字', name: '千字小博士', desc: '学完 1000 个字',  emoji: '🌟', color: '#E8B84B', metric: 'learned', goal: 1000 },
    { key: 'learn2000',type: '识字', name: '识字小状元', desc: '学完 2000 个字',  emoji: '🏆', color: '#E59A3C', metric: 'learned', goal: 2000 },
    { key: 'learn3000',type: '识字', name: '汉字大王',   desc: '学完整本字库',   emoji: '👑', color: '#D98AD9', metric: 'learned', goal: 3000 },
    // —— 坚持打卡 ——
    { key: 'streak1',  type: '坚持', name: '第一天',     desc: '连续学习 1 天',   emoji: '📅', color: '#9AD0E8', metric: 'streak', goal: 1 },
    { key: 'streak3',  type: '坚持', name: '小坚持',     desc: '连续学习 3 天',   emoji: '🔥', color: '#F2915B', metric: 'streak', goal: 3 },
    { key: 'streak7',  type: '坚持', name: '一周达人',   desc: '连续学习 7 天',   emoji: '⚡', color: '#F2B03C', metric: 'streak', goal: 7 },
    { key: 'streak30', type: '坚持', name: '月度之星',   desc: '连续学习 30 天',  emoji: '💎', color: '#6FB7C9', metric: 'streak', goal: 30 },
    { key: 'streak100',type: '坚持', name: '百天英雄',   desc: '连续学习 100 天', emoji: '👑', color: '#C77FD6', metric: 'streak', goal: 100 },
    // —— 复习用心 ——
    { key: 'rev50',    type: '复习', name: '复习小能手', desc: '复习 50 次',      emoji: '🔁', color: '#7FB4E0', metric: 'review', goal: 50 },
    { key: 'rev200',   type: '复习', name: '温故知新',   desc: '复习 200 次',     emoji: '📚', color: '#5E97C9', metric: 'review', goal: 200 },
    { key: 'rev1000',  type: '复习', name: '记忆大师',   desc: '复习 1000 次',    emoji: '🧠', color: '#4A7FB5', metric: 'review', goal: 1000 },
    // —— 测试达人 ——
    { key: 'exam1',    type: '测试', name: '小考生',     desc: '完成第 1 次测试', emoji: '📝', color: '#F0A6C0', metric: 'examSessions', goal: 1 },
    { key: 'examFull', type: '测试', name: '满分学霸',   desc: '测试一次满分',   emoji: '💯', color: '#E87FA8', metric: 'examFull', goal: 1 },
    { key: 'examC100', type: '测试', name: '答对百题',   desc: '累计答对 100 题', emoji: '✅', color: '#7BC88F', metric: 'examCorrect', goal: 100 },
    { key: 'examC500', type: '测试', name: '答题高手',   desc: '累计答对 500 题', emoji: '🎯', color: '#3FA866', metric: 'examCorrect', goal: 500 },
    // —— 游戏高手 ——
    { key: 'game1',    type: '游戏', name: '游戏新星',   desc: '玩第 1 次游戏',   emoji: '🎮', color: '#F2B6A0', metric: 'gameSessions', goal: 1 },
    { key: 'gameB500', type: '游戏', name: '游戏高手',   desc: '单局游戏 500 分', emoji: '🏓', color: '#E8916E', metric: 'gameBest', goal: 500 },
    { key: 'gameT2000',type: '游戏', name: '游戏大师',   desc: '累计游戏 2000 分',emoji: '🕹️', color: '#D97A6E', metric: 'gameTotal', goal: 2000 },
    // —— 拼音小能手 ——
    { key: 'py10',     type: '拼音', name: '拼音起步',   desc: '学会 10 个拼音',   emoji: '🔤', color: '#9AD0E8', metric: 'pinyin', goal: 10 },
    { key: 'pyAll',    type: '拼音', name: '拼音大王',   desc: '拼音全部学完',   emoji: '🔡', color: '#5BA8D0', metric: 'pinyin', goal: 'PY_ALL' },
    // —— 认真（错题） ——
    { key: 'wrong5',   type: '认真', name: '不怕错',     desc: '累计做错 5 次',   emoji: '💪', color: '#C9A0E0', metric: 'wrong', goal: 5 },
    { key: 'wrong50',  type: '认真', name: '越挫越勇',   desc: '累计做错 50 次',  emoji: '🛡️', color: '#A77FD0', metric: 'wrong', goal: 50 },
    // —— 综合荣耀 ——
    { key: 'pts100',   type: '综合', name: '积分小达人', desc: '积分达到 100',    emoji: '⭐', color: '#F2C94C', metric: 'points', goal: 100 },
    { key: 'star10',   type: '综合', name: '闪亮星星',   desc: '收集 10 颗星星',  emoji: '🌟', color: '#E8B84B', metric: 'stars', goal: 10 }
  ];
  // 供前端（honor.js / checkMedals）读取
  window.MEDAL_CATALOG = MEDAL_CATALOG;

  // ---- 工具 ----
  function int(v, d = 0) { const n = parseInt(v, 10); return isNaN(n) ? d : n; }
  function today() { return new Date().toISOString().slice(0, 10); }
  function daysLater(n) {
    const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10);
  }
  // 拼音解析（去声调）：用于"相似字推荐小模型"
  const INITIALS = ['zh', 'ch', 'sh', 'b', 'p', 'm', 'f', 'd', 't', 'n', 'l', 'g', 'k', 'h', 'j', 'q', 'x', 'r', 'z', 'c', 's', 'y', 'w'];
  function normPy(p) {
    return (p || '').toLowerCase()
      .replace(/[āáǎà]/g, 'a').replace(/[ēéěè]/g, 'e').replace(/[īíǐì]/g, 'i')
      .replace(/[ōóǒò]/g, 'o').replace(/[ūúǔù]/g, 'u').replace(/ǖ|ǘ|ǚ|ǜ|ü/g, 'v').replace(/[ɑ]/g, 'a');
  }
  function pyInitial(p) { const s = normPy(p); for (const i of INITIALS) if (s.startsWith(i)) return i; return ''; }
  function pyFinal(p) { const s = normPy(p); for (const i of INITIALS) if (s.startsWith(i)) return s.slice(i.length); return s; }
  const Q = Db.query, RUN = Db.run;

  function getSettings() {
    const rows = Q('SELECT key, value FROM user_settings');
    const d = Object.assign({}, Db.DEFAULT_SETTINGS);
    rows.forEach(r => d[r.key] = r.value);
    return d;
  }
  function setSetting(k, v) {
    RUN('INSERT INTO user_settings(key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value', [k, String(v)]);
  }
  function addPoints(points = 0, stars = 0) {
    const s = getSettings();
    const p = int(s.points, 0) + points, st = int(s.stars, 0) + stars;
    setSetting('points', p); setSetting('stars', st);
    return { points: p, stars: st };
  }

  // ============ 首页 / 概览 ============
  function bootstrap() {
    const total = Q('SELECT COUNT(*) c FROM words')[0].c;
    const learned = Q('SELECT COUNT(*) c FROM review_state')[0].c;
    const weak = Q('SELECT COUNT(*) c FROM review_state WHERE is_weak=1')[0].c;
    const due = Q('SELECT COUNT(*) c FROM review_state WHERE next_review<=?', [today()])[0].c;
    const learnedToday = Q('SELECT COUNT(*) c FROM review_state WHERE first_learned=?', [today()])[0].c;
    const streak = calcStreak();
    const s = getSettings();
    // 今日各类活动量（学习 / 复习 / 测试 / 游戏），用于首页「今日进度」汇总
    const tLearn = Q('SELECT COUNT(*) c FROM learning_record WHERE date=? AND source=?', [today(), 'learn'])[0].c;
    const tReview = Q('SELECT COUNT(*) c FROM learning_record WHERE date=? AND source=?', [today(), 'review'])[0].c;
    const tTest = Q('SELECT COUNT(*) c FROM learning_record WHERE date=? AND source=?', [today(), 'test'])[0].c;
    const tGame = Q('SELECT COUNT(*) c FROM learning_record WHERE date=? AND source=?', [today(), 'game'])[0].c;
    const tAct = tLearn + tReview + tTest + tGame;
    return {
      settings: s, themes: THEMES,
      stats: { total_words: total, learned, weak, due, learned_today: learnedToday,
        daily_goal: int(s.daily_goal, 8), streak,
        today_learn: tLearn, today_review: tReview, today_test: tTest, today_game: tGame, today_act: tAct,
        today_usage_sec: int(getSettings()['usage_' + today()], 0) }
    };
  }
  function calcStreak() {
    const rows = Q('SELECT DISTINCT date FROM learning_record ORDER BY date DESC LIMIT 400');
    const dates = new Set(rows.map(r => r.date));
    let n = 0; let d = new Date();
    let ds = d.toISOString().slice(0, 10);
    if (!dates.has(ds)) { d.setDate(d.getDate() - 1); ds = d.toISOString().slice(0, 10); }
    while (dates.has(ds)) {
      n++;
      d.setDate(d.getDate() - 1); ds = d.toISOString().slice(0, 10);
    }
    return n;
  }

  // 已学会的拼音数量（按 pinyin_progress.level 中 >=1 的课数统计）
  function pinyinDoneCount() {
    try {
      const prog = JSON.parse((getSettings().pinyin_progress || 'null'));
      if (prog && prog.level) {
        const total = (typeof PY_LESSONS !== 'undefined') ? PY_LESSONS.length : 47;
        let c = 0; for (const k in prog.level) if (prog.level[k] >= 1) c++;
        return { done: c, total };
      }
    } catch (e) {}
    return { done: 0, total: (typeof PY_LESSONS !== 'undefined') ? PY_LESSONS.length : 47 };
  }

  // 计算成就勋章所需的各类实时统计
  function medalStats() {
    const learned = Q('SELECT COUNT(*) c FROM review_state')[0].c;
    const streak = calcStreak();
    const review = Q("SELECT COUNT(*) c FROM learning_record WHERE source='review'")[0].c;
    const exam = Q('SELECT COUNT(*) c, COALESCE(SUM(correct_words),0) cor, COALESCE(SUM(CASE WHEN correct_words=total_words AND total_words>0 THEN 1 ELSE 0 END),0) fullmk FROM test_record')[0];
    const game = Q("SELECT COUNT(*) c, COALESCE(SUM(correct_count),0) tot, COALESCE(MAX(correct_count),0) best FROM learning_record WHERE source='game'")[0];
    const py = pinyinDoneCount();
    const s = getSettings();
    const points = int(s.points, 0), stars = int(s.stars, 0);
    const wrong = Q('SELECT COALESCE(SUM(wrong_count),0) w FROM learning_record')[0].w;
    return {
      learned, streak, review,
      examSessions: exam.c, examCorrect: exam.cor, examFull: exam.fullmk,
      gameSessions: game.c, gameTotal: game.tot, gameBest: game.best,
      pinyin: py.done, pinyinTotal: py.total,
      points, stars, wrong
    };
  }

  // 计算已达成勋章，并把"新达成"写入 achievements 表（幂等）；返回统计 + 已得 + 本次新解锁
  function medalProgress() {
    const st = medalStats();
    const earnedSet = new Set();
    for (const m of MEDAL_CATALOG) {
      const goal = (m.goal === 'PY_ALL') ? st.pinyinTotal : m.goal;
      if ((st[m.metric] || 0) >= goal) earnedSet.add(m.key);
    }
    const newly = [];
    for (const key of earnedSet) {
      const ex = Q('SELECT 1 FROM achievements WHERE key=?', [key]).length > 0;
      if (!ex) { RUN('INSERT OR IGNORE INTO achievements(key,earned_at) VALUES (?,?)', [key, today()]); newly.push(key); }
    }
    const earnedKeys = Q('SELECT key FROM achievements').map(r => r.key);
    return { stats: st, catalog: MEDAL_CATALOG, earned: earnedKeys, newly };
  }

  // ============ 模块1：每日学习 ============
  async function learnToday(q) {
    const s = getSettings();
    const grade = int(q.get('grade', [s.grade])[0], 1);
    const goal = int(s.daily_goal, 8);
    let picked = Q(
      `SELECT w.* FROM words w JOIN review_state r ON r.word_id=w.id WHERE r.first_learned=? ORDER BY w.id`,
      [today()]);
    let need = goal - picked.length;
    if (need > 0) {
      let fresh = Q('SELECT * FROM words WHERE grade=? AND id NOT IN (SELECT word_id FROM review_state) ORDER BY id LIMIT ?', [grade, need]);
      if (!fresh.length)
        fresh = Q('SELECT * FROM words WHERE id NOT IN (SELECT word_id FROM review_state) ORDER BY grade, id LIMIT ?', [need]);
      picked = picked.concat(fresh);
    }
    const doneRows = Q('SELECT DISTINCT word_id FROM learning_record WHERE date=? AND source=?', [today(), 'learn']);
    const doneIds = doneRows.map(r => r.word_id);
    // AI 规划今日学习顺序（需配置 DeepSeek 且开启；失败则本地相似度兜底）
    let aiEngine = false;
    if (q.get('ai', ['0'])[0] === '1' && picked.length >= 2) {
      try {
        const ord = await deepseekOrderToday(picked, s);
        if (ord && ord.length === picked.length) { picked = ord; aiEngine = 'deepseek'; }
      } catch (e) { /* 回退本地 */ }
      if (!aiEngine) { picked = localOrder(picked); aiEngine = 'local'; }
    }
    return { date: today(), goal, grade, words: picked, done_ids: doneIds,
             ai: aiEngine ? true : false, ai_engine: aiEngine };
  }
  function learnFinish(body) {
    const wid = int(body.word_id);
    const wrong = int(body.wrong, 0);
    const mastery = int(body.mastery, -1);     // -1 = 旧版未传
    const level = body.level || (mastery >= 80 ? 'mastered' : (mastery >= 40 ? 'learning' : 'weak'));
    const exist = Q('SELECT * FROM review_state WHERE word_id=?', [wid])[0];
    if (!exist) {
      // 新学：根据掌握度决定初始 stage 与薄弱标记（掌握 → 2 天后再复习，薄弱 → 明天且 is_weak）
      const mStage = level === 'mastered' ? 2 : 1;
      const mWeak = (level === 'weak' || wrong >= 2) ? 1 : 0;
      const mNext = level === 'mastered' ? daysLater(EBBINGHAUS[2]) : daysLater(1);
      RUN('INSERT INTO review_state(word_id,stage,next_review,wrong_streak,total_correct,total_wrong,is_weak,first_learned,last_review,mastery) VALUES (?,?,?,?,?,?,?,?,?,?)',
        [wid, mStage, mNext, 0, 1, wrong, mWeak, today(), today(), mastery >= 0 ? mastery : null]);
    } else {
      // 已存在（复习过）的字：掌握度只影响薄弱标记，不重复累加 stage
      if (mastery >= 0) {
        RUN('UPDATE review_state SET mastery=?, is_weak=? WHERE word_id=?',
          [mastery, (level === 'weak') ? 1 : exist.is_weak, wid]);
      }
    }
    RUN('INSERT INTO learning_record(word_id,date,correct_count,wrong_count,source) VALUES (?,?,?,?,?)',
      [wid, today(), 1, wrong, 'learn']);
    const left = Q('SELECT COUNT(*) c FROM review_state WHERE first_learned=?', [today()])[0].c;
    const reward = addPoints(2, 0);
    return { ok: true, learned_today: left, ...reward };
  }
  function learnDayComplete() {
    const r = addPoints(10, 1);
    setSetting('game_unlocked_date', today());
    return { ok: true, ...r };
  }
  // 学完当日字后，自动推荐"继续往后学"的字：随机 / 本地相似 / DeepSeek AI
  async function learnMore(q) {
    const mode = q.get('mode', ['similar'])[0];
    const n = int(q.get('n', [8])[0], 8);
    const learned = Q('SELECT DISTINCT w.char,w.pinyin,w.word1,w.word2,w.grade FROM words w JOIN review_state r ON r.word_id=w.id WHERE r.first_learned=?', [today()]);
    const pool = Q('SELECT * FROM words WHERE id NOT IN (SELECT word_id FROM review_state)');
    // 本地相似评分（也用于 AI 结果不足时补足）
    const scored = pool.map(w => {
      let score = 0, reason = '';
      for (const lw of learned) {
        const li = pyInitial(lw.pinyin), wi = pyInitial(w.pinyin);
        if (li && wi && li === wi) { score += 3; if (!reason) reason = '同声母 ' + li; }
        const lf = pyFinal(lw.pinyin), wf = pyFinal(w.pinyin);
        if (lf && wf && lf === wf) { score += 2; if (!reason) reason = '同韵母 ' + wf; }
        const related = (lw.word1 && w.word1 && (lw.word1.indexOf(w.char) >= 0 || w.word1.indexOf(lw.char) >= 0)) ||
          (lw.word2 && w.word2 && (lw.word2.indexOf(w.char) >= 0 || w.word2.indexOf(lw.char) >= 0));
        if (related) { score += 5; if (!reason) reason = '和「' + lw.char + '」组词相关'; }
        if (lw.grade === w.grade) score += 1;
      }
      return { w, score, reason };
    }).filter(x => x.score > 0).sort((a, b) => b.score - a.score);
    const localWords = scored.map(x => x.w), localReasons = scored.map(x => x.reason);

    if (mode === 'random') {
      const rows = Q('SELECT * FROM words WHERE id NOT IN (SELECT word_id FROM review_state) ORDER BY RANDOM() LIMIT ?', [n]);
      return { words: rows, mode, reasons: rows.map(() => '随机推荐'), engine: 'random' };
    }

    // DeepSeek AI 模式：配置了密钥且开启时调用，失败则回退本地
    const s = getSettings();
    if (mode === 'ai' && s.deepseek_on === '1' && s.deepseek_api_key) {
      try {
        const recs = await deepseekRecommend(learned.map(w => ({ char: w.char, pinyin: w.pinyin })), n, s);
        if (recs && recs.length) {
          const byChar = {}; pool.forEach(r => byChar[r.char] = r);
          const words = [], reasons = [], used = new Set();
          recs.forEach(r => { const w = byChar[r.char]; if (w && !used.has(w.char)) { used.add(w.char); words.push(w); reasons.push(r.reason || 'AI 推荐'); } });
          for (const x of scored) { if (words.length >= n) break; if (!used.has(x.w.char)) { used.add(x.w.char); words.push(x.w); reasons.push('本地相似补充'); } }
          if (words.length) return { words, mode: 'ai', reasons, engine: 'deepseek' };
        }
      } catch (e) { /* 回退本地 */ }
    }
    return { words: localWords.slice(0, n), mode: 'similar', reasons: localReasons.slice(0, n), engine: 'local' };
  }
  // 调用 DeepSeek 分析今日已学字，从"未学字库"中推荐相似字
  async function deepseekRecommend(learned, n, s) {
    const base = (s.deepseek_base || 'https://api.deepseek.com').replace(/\/+$/, '');
    const model = s.deepseek_model || 'deepseek-chat';
    // 词库有 3000 字，全量塞进提示词会超长：优先本年级、其次相邻年级，最多 400 字
    const g = int(s.grade || '1', 1);
    let pool = Q(`SELECT char,pinyin FROM words WHERE id NOT IN (SELECT word_id FROM review_state)
                  ORDER BY ABS(grade - ?), id LIMIT 400`, [g]);
    if (!pool.length) pool = Q('SELECT char,pinyin FROM words WHERE id NOT IN (SELECT word_id FROM review_state) LIMIT 400');
    const learnedStr = learned.map(w => w.char + '(' + w.pinyin + ')').join('、');
    const poolStr = pool.map(w => w.char + '(' + w.pinyin + ')').join('、');
    const prompt = `你是儿童识字启蒙课程设计师。今天孩子学了这些汉字：${learnedStr}。\n候选字库（都还没学过）：${poolStr}。\n请从中挑选 ${n} 个与已学字在"读音(声母/韵母)、字形结构、字义或常见组词"上最相近、最适合接下来学的汉字，帮助孩子举一反三、巩固迁移。\n只输出 JSON：{"recommend":[{"char":"汉字","pinyin":"拼音","reason":"简短中文理由(≤20字)"}]}，不要额外文字。`;
    const resp = await fetch(base + '/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + s.deepseek_api_key },
      body: JSON.stringify({
        model, temperature: 0.3, response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: '你是儿童识字课程设计师，严格只输出 JSON。' },
          { role: 'user', content: prompt }
        ]
      })
    });
    if (!resp.ok) throw new Error('HTTP ' + resp.status);
    const data = await resp.json();
    const content = (data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) || '';
    const parsed = JSON.parse(content);
    return (parsed.recommend || []).slice(0, n);
  }
  // 调用 DeepSeek 为「今日已选字」重排学习顺序（从易到难 / 形近音近相邻），返回重排后的字数组
  async function deepseekOrderToday(words, s) {
    if (!words || words.length < 2) return words;
    if (!(s.deepseek_on === '1' && s.deepseek_api_key)) return null;
    const base = (s.deepseek_base || 'https://api.deepseek.com').replace(/\/+$/, '');
    const model = s.deepseek_model || 'deepseek-chat';
    const list = words.map(w => w.char + '(' + w.pinyin + ')').join('、');
    const prompt = `今天是小朋友的识字课，请给这 ${words.length} 个汉字排一个更合理的学习顺序，让孩子从易到难、形近或音近的字循序渐进地学。\n字表：${list}\n只输出 JSON：{"order":["汉字1","汉字2",...]}（必须包含且仅包含上述所有字，顺序不限，不要额外文字）。`;
    const resp = await fetch(base + '/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + s.deepseek_api_key },
      body: JSON.stringify({
        model, temperature: 0.3, response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: '你是儿童识字课程设计师，严格只输出 JSON。' },
          { role: 'user', content: prompt }
        ]
      })
    });
    if (!resp.ok) throw new Error('HTTP ' + resp.status);
    const data = await resp.json();
    const content = (data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) || '';
    const parsed = JSON.parse(content);
    const order = parsed.order || [];
    const byChar = {}; words.forEach(w => byChar[w.char] = w);
    const out = [], seen = new Set();
    order.forEach(c => { const w = byChar[c]; if (w && !seen.has(c)) { seen.add(c); out.push(w); } });
    words.forEach(w => { if (!seen.has(w.char)) out.push(w); });   // 补全遗漏
    return out.length === words.length ? out : words;
  }
  /* 本地相似度排序兜底：按拼音（去声调）聚类，相近读音的字相邻，便于迁移记忆 */
  function localOrder(words) {
    return words.slice().sort((a, b) => {
      const pa = normPy(a.pinyin), pb = normPy(b.pinyin);
      if (pa !== pb) return pa < pb ? -1 : 1;
      return a.char < b.char ? -1 : 1;
    });
  }
  // 通用 DeepSeek 对话调用（供「学习报告 AI 分析」等复用）
  // 入参：system 提示词、user 提示词、含 deepseek_* 字段的设置对象；返回模型文本内容
  async function deepseekChat(systemContent, userContent, s) {
    const base = (s.deepseek_base || 'https://api.deepseek.com').replace(/\/+$/, '');
    const model = s.deepseek_model || 'deepseek-chat';
    const resp = await fetch(base + '/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + s.deepseek_api_key },
      body: JSON.stringify({
        model, temperature: 0.4,
        messages: [
          { role: 'system', content: systemContent },
          { role: 'user', content: userContent }
        ]
      })
    });
    if (!resp.ok) throw new Error('HTTP ' + resp.status);
    const data = await resp.json();
    return (data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) || '';
  }

  // ============ 模块2：智能复习 ============
  function reviewDue(q) {
    const limit = int(q.get('limit', [20])[0], 20);
    const mode = q.get('mode', ['due'])[0];
    let rows;
    if (mode === 'weak') {
      rows = Q(`SELECT w.*, r.stage, r.total_wrong, r.is_weak FROM words w JOIN review_state r ON r.word_id=w.id WHERE r.is_weak=1 ORDER BY r.total_wrong DESC LIMIT ?`, [limit]);
    } else if (mode === 'all') {
      rows = Q(`SELECT w.*, r.stage, r.total_wrong, r.is_weak FROM words w JOIN review_state r ON r.word_id=w.id ORDER BY RANDOM() LIMIT ?`, [limit]);
    } else {
      rows = Q(`SELECT w.*, r.stage, r.total_wrong, r.is_weak FROM words w JOIN review_state r ON r.word_id=w.id WHERE r.next_review<=? ORDER BY r.is_weak DESC, r.next_review LIMIT ?`, [today(), limit]);
    }
    const questions = rows.map((w, i) => makeQuestion(w, i));
    return { questions, count: questions.length, mode };
  }
  function reviewAnswer(body) {
    const wid = int(body.word_id);
    const correct = !!body.correct;
    let r = Q('SELECT * FROM review_state WHERE word_id=?', [wid])[0];
    if (!r) {
      RUN('INSERT INTO review_state(word_id,stage,next_review,first_learned) VALUES (?,?,?,?)', [wid, 1, daysLater(1), today()]);
      r = Q('SELECT * FROM review_state WHERE word_id=?', [wid])[0];
    }
    let stage = r.stage, tc = r.total_correct, tw = r.total_wrong, weak = r.is_weak, streak = r.wrong_streak;
    let next;
    if (correct) {
      stage = Math.min(stage + 1, EBBINGHAUS.length - 1);
      tc += 1; streak = 0;
      next = daysLater(EBBINGHAUS[stage]);
      if (weak && tc >= tw + 2) weak = 0;
    } else {
      tw += 1; streak += 1; stage = Math.max(1, stage - 1);
      next = today();
      if (tw >= 2) weak = 1;
    }
    RUN('UPDATE review_state SET stage=?,next_review=?,wrong_streak=?,total_correct=?,total_wrong=?,is_weak=?,last_review=? WHERE word_id=?',
      [stage, next, streak, tc, tw, weak, today(), wid]);
    RUN('INSERT INTO learning_record(word_id,date,correct_count,wrong_count,source) VALUES (?,?,?,?,?)',
      [wid, today(), correct ? 1 : 0, correct ? 0 : 1, 'review']);
    const reward = addPoints(correct ? 1 : 0);
    return { ok: true, is_weak: weak, next_review: next, stage, ...reward };
  }

  // ============ 模块3：识字量测试 ============
  function examQuiz(q) {
    const count = int(q.get('count', [20])[0], 20);
    const grade = q.get('grade', ['all'])[0];
    const weakFirst = q.get('weak', ['1'])[0] === '1';
    const weakCount = Math.min(count, Math.ceil(count * 0.4));   // 40% 给薄弱字（个性化巩固）
    let rows = [];
    // 优先取薄弱/错过多的字（个性化出题：针对孩子易错的字）
    if (weakFirst && weakCount >= 2) {
      if (grade === 'all') rows = Q('SELECT w.* FROM words w JOIN review_state r ON r.word_id=w.id WHERE r.is_weak=1 OR r.total_wrong>0 ORDER BY r.total_wrong DESC LIMIT ?', [weakCount]);
      else rows = Q('SELECT w.* FROM words w JOIN review_state r ON r.word_id=w.id WHERE (r.is_weak=1 OR r.total_wrong>0) AND w.grade=? ORDER BY r.total_wrong DESC LIMIT ?', [int(grade, 1), weakCount]);
    }
    const have = rows.length;
    const need = count - have;
    if (need > 0) {
      const used = rows.map(w => w.id);
      const ph = used.length ? used.map(() => '?').join(',') : '';
      let fresh;
      if (grade === 'all') fresh = ph ? Q(`SELECT * FROM words WHERE id NOT IN (${ph}) ORDER BY RANDOM() LIMIT ?`, [...used, need]) : Q('SELECT * FROM words ORDER BY RANDOM() LIMIT ?', [need]);
      else fresh = ph ? Q(`SELECT * FROM words WHERE grade=? AND id NOT IN (${ph}) ORDER BY RANDOM() LIMIT ?`, [int(grade, 1), ...used, need]) : Q('SELECT * FROM words WHERE grade=? ORDER BY RANDOM() LIMIT ?', [int(grade, 1), need]);
      rows = rows.concat(fresh);
    }
    // 不足 count 时补充（可能词库量少）
    if (rows.length < count) {
      const haveIds = rows.map(w => w.id);
      const ph = haveIds.length ? haveIds.map(() => '?').join(',') : '';
      const more = ph ? Q(`SELECT * FROM words WHERE id NOT IN (${ph}) ORDER BY RANDOM() LIMIT ?`, [...haveIds, count - rows.length]) : Q('SELECT * FROM words ORDER BY RANDOM() LIMIT ?', [count - rows.length]);
      rows = rows.concat(more);
    }
    const questions = rows.slice(0, count).map((w, i) => makeQuestion(w, i));
    return { questions, count: questions.length, weak_first: have > 0 };
  }
  function examSubmit(body) {
    const items = body.items || [];
    const total = items.length;
    const correct = items.filter(i => i.correct).length;
    const perGrade = {}; const weakChars = [];
    for (const it of items) {
      const w = Q('SELECT char, grade FROM words WHERE id=?', [int(it.word_id)])[0];
      if (!w) continue;
      const g = String(w.grade);
      perGrade[g] = perGrade[g] || { total: 0, correct: 0 };
      perGrade[g].total += 1;
      if (it.correct) perGrade[g].correct += 1;
      else { weakChars.push(w.char); examMarkWrong(int(it.word_id)); }
      RUN('INSERT INTO learning_record(word_id,date,correct_count,wrong_count,source) VALUES (?,?,?,?,?)',
        [int(it.word_id), today(), it.correct ? 1 : 0, it.correct ? 0 : 1, 'test']);
    }
    let estimated = 0; const detail = {};
    for (const g in perGrade) {
      const pool = Q('SELECT COUNT(*) c FROM words WHERE grade=?', [int(g)])[0].c;
      const acc = perGrade[g].total ? perGrade[g].correct / perGrade[g].total : 0;
      estimated += Math.round(pool * acc);
      detail[g] = { name: GRADE_NAMES[int(g)] || (g + '年级'), total: perGrade[g].total,
        correct: perGrade[g].correct, rate: Math.round(acc * 100), pool, estimated: Math.round(pool * acc) };
    }
    RUN('INSERT INTO test_record(date,total_words,correct_words,grade_distribution,estimated_vocab,weak_chars) VALUES (?,?,?,?,?,?)',
      [today(), total, correct, JSON.stringify(detail), estimated, weakChars.join('')]);
    const reward = addPoints(5, (total && correct / total >= 0.8) ? 1 : 0);
    return { total, correct, rate: total ? Math.round(correct / total * 100) : 0,
      estimated_vocab: estimated, grade_detail: detail, weak_chars: weakChars, ...reward };
  }
  function examMarkWrong(wid) {
    const r = Q('SELECT * FROM review_state WHERE word_id=?', [wid])[0];
    if (r) {
      const tw = r.total_wrong + 1;
      RUN('UPDATE review_state SET total_wrong=?, is_weak=?, next_review=? WHERE word_id=?',
        [tw, tw >= 2 ? 1 : r.is_weak, today(), wid]);
    } else {
      RUN('INSERT INTO review_state(word_id,stage,next_review,total_wrong,is_weak,first_learned) VALUES (?,?,?,?,?,?)',
        [wid, 1, today(), 1, 0, today()]);
    }
  }
  function examHistory() {
    const rows = Q('SELECT * FROM test_record ORDER BY id DESC LIMIT 50');
    return { records: rows.map(r => { try { r.grade_distribution = JSON.parse(r.grade_distribution); } catch (e) { r.grade_distribution = {}; } return r; }) };
  }

  // ============ 出题引擎 ============
  function makeQuestion(w, seed = 0) {
    const types = ['char2pinyin', 'pinyin2char', 'char2word'];
    const qtype = types[Math.floor(Math.random() * types.length)];
    let stem, answer, hint, options;
    if (qtype === 'char2pinyin') {
      const distract = Q('SELECT pinyin FROM words WHERE id!=? AND pinyin!="" GROUP BY pinyin ORDER BY RANDOM() LIMIT 3', [w.id]).map(r => r.pinyin);
      options = [w.pinyin].concat(distract); stem = w.char; answer = w.pinyin; hint = '这个字读什么？';
    } else if (qtype === 'pinyin2char') {
      const distract = Q('SELECT char FROM words WHERE id!=? ORDER BY RANDOM() LIMIT 3', [w.id]).map(r => r.char);
      options = [w.char].concat(distract); stem = w.pinyin; answer = w.char; hint = '哪个字是这个读音？';
    } else {
      const target = w.word1 || w.word2;
      const distract = Q('SELECT word1 FROM words WHERE id!=? AND word1!="" AND word1 NOT LIKE ? ORDER BY RANDOM() LIMIT 3', [w.id, '%' + w.char + '%']).map(r => r.word1);
      options = [target].concat(distract); stem = w.char; answer = target; hint = '哪个词里有这个字？';
    }
    options = options.filter(Boolean);
    const seen = new Set(); const uniq = [];
    options.forEach(o => { if (!seen.has(o)) { seen.add(o); uniq.push(o); } });
    options = uniq;
    while (options.length < 4) options.push('—');
    // 洗牌
    for (let i = options.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[options[i], options[j]] = [options[j], options[i]]; }
    return { word_id: w.id, type: qtype, stem, hint, answer, options: options.slice(0, 4),
      char: w.char, pinyin: w.pinyin, word1: w.word1, word2: w.word2, grade: w.grade };
  }

  // ============ 模块4：词库管理 ============
  function wordsList(q) {
    const grade = q.get('grade', ['all'])[0];
    const kw = (q.get('q', [''])[0] || '').trim();
    const limit = int(q.get('limit', [500])[0], 500);
    const offset = int(q.get('offset', [0])[0], 0);
    const where = [], args = [];
    if (grade !== 'all') { where.push('w.grade=?'); args.push(int(grade, 1)); }
    if (kw) { where.push('(w.char LIKE ? OR w.pinyin LIKE ? OR w.word1 LIKE ? OR w.word2 LIKE ? OR w.lesson LIKE ?)'); args.push('%' + kw + '%', '%' + kw + '%', '%' + kw + '%', '%' + kw + '%', '%' + kw + '%'); }
    const ws = where.length ? 'WHERE ' + where.join(' AND ') : '';
    const total = Q(`SELECT COUNT(*) c FROM words w ${ws}`, args)[0].c;
    const rows = Q(`SELECT w.*, r.stage, r.is_weak, r.next_review FROM words w LEFT JOIN review_state r ON r.word_id=w.id ${ws} ORDER BY w.grade, w.id LIMIT ? OFFSET ?`, args.concat([limit, offset]));
    const grades = Q('SELECT grade, COUNT(*) c FROM words GROUP BY grade ORDER BY grade');
    return { total, words: rows, grades: grades.map(g => ({ grade: g.grade, count: g.c })) };
  }
  function wordsSave(body) {
    const wid = body.id;
    const char = (body.char || '').trim(), pinyin = (body.pinyin || '').trim(),
      w1 = (body.word1 || '').trim(), w2 = (body.word2 || '').trim(),
      grade = int(body.grade, 1), lesson = (body.lesson || '').trim();
    if (!char) return { ok: false, msg: '汉字不能为空' };
    try {
      if (wid) RUN('UPDATE words SET char=?,pinyin=?,word1=?,word2=?,grade=?,lesson=? WHERE id=?', [char, pinyin, w1, w2, grade, lesson, int(wid)]);
      else RUN('INSERT INTO words(char,pinyin,word1,word2,grade,lesson) VALUES (?,?,?,?,?,?)', [char, pinyin, w1, w2, grade, lesson]);
    } catch (e) { return { ok: false, msg: '保存失败：' + e.message + '（汉字可能已存在）' }; }
    return { ok: true };
  }
  function wordsDelete(body) {
    const ids = body.ids || [body.id];
    for (const i of ids) {
      RUN('DELETE FROM review_state WHERE word_id=?', [int(i)]);
      RUN('DELETE FROM learning_record WHERE word_id=?', [int(i)]);
      RUN('DELETE FROM words WHERE id=?', [int(i)]);
    }
    return { ok: true, deleted: ids.length };
  }
  function wordsImport(body) {
    const text = (body.text || '').replace(/^﻿/, '');
    let mode = body.mode || 'skip';
    let added = 0, updated = 0, skipped = 0;
    const lines = text.split(/\r?\n/);
    for (let line of lines) {
      line = line.trim();
      if (!line) continue;
      let cells = line.split(',').map(c => c.trim());
      if (cells.length === 1 && line.includes('|')) cells = line.split('|').map(c => c.trim());
      if (!cells.length || !cells[0]) continue;
      if (['汉字', '字', 'char'].includes(cells[0])) continue;
      const char = cells[0][0];
      if (!(char >= '一' && char <= '鿿')) continue;
      const pinyin = cells[1] || '';
      const w1 = cells[2] || '', w2 = cells[3] || '';
      let grade = 1; try { grade = cells[4] ? int(cells[4]) : 1; } catch (e) { grade = 1; }
      const lesson = cells[5] || '';
      const exist = Q('SELECT id FROM words WHERE char=?', [char])[0];
      if (exist) {
        if (mode === 'update') { RUN('UPDATE words SET pinyin=?,word1=?,word2=?,grade=?,lesson=? WHERE id=?', [pinyin, w1, w2, grade, lesson, exist.id]); updated++; }
        else skipped++;
        continue;
      }
      RUN('INSERT INTO words(char,pinyin,word1,word2,grade,lesson) VALUES (?,?,?,?,?,?)', [char, pinyin, w1, w2, grade, lesson]);
      added++;
    }
    return { ok: true, added, updated, skipped };
  }
  function wordsExportCsv(q) {
    const grade = q.get('grade', ['all'])[0];
    let rows;
    if (grade === 'all') rows = Q('SELECT * FROM words ORDER BY grade,id');
    else rows = Q('SELECT * FROM words WHERE grade=? ORDER BY id', [int(grade, 1)]);
    let out = '﻿汉字,拼音,组词1,组词2,年级,课文\n';
    rows.forEach(r => { out += [r.char, r.pinyin, r.word1, r.word2, r.grade, r.lesson].join(',') + '\n'; });
    return out;
  }

  // ============ 模块5：游戏 ============
  function gameData(q) {
    const kind = q.get('kind', ['match'])[0];
    const n = int(q.get('n', [6])[0], 6);
    let rows = Q('SELECT w.* FROM words w JOIN review_state r ON r.word_id=w.id ORDER BY RANDOM() LIMIT ?', [n]);
    if (rows.length < n) rows = Q('SELECT * FROM words ORDER BY RANDOM() LIMIT ?', [n]);
    return { kind, items: rows };
  }
  function gameFinish(body) {
    const score = int(body.score, 0);
    // 记录一次游戏活动（word_id=0 为游戏哨兵值，不影响按 source 区分的查询），用于首页「今日进度」汇总与连续天数
    RUN('INSERT INTO learning_record(word_id,date,correct_count,wrong_count,source) VALUES (?,?,?,?,?)',
      [0, today(), score, 0, 'game']);
    const r = addPoints(score, score >= 50 ? 1 : 0);
    return { ok: true, ...r };
  }
  function themeBuy(body) {
    const theme = body.theme;
    const s = getSettings();
    let unlocked = (s.unlocked_themes || 'macaron').split(',');
    if (unlocked.includes(theme)) { setSetting('theme', theme); return { ok: true, theme, unlocked }; }
    const cost = (THEMES[theme] || {}).cost || 9999;
    const stars = int(s.stars, 0);
    if (stars < cost) return { ok: false, msg: `还差 ${cost - stars} 颗星星哦～` };
    setSetting('stars', stars - cost);
    unlocked.push(theme); setSetting('unlocked_themes', unlocked.join(','));
    setSetting('theme', theme);
    return { ok: true, theme, unlocked, stars: stars - cost };
  }

  // ============ 模块6：家长后台 ============
  function medals() {
    const total_words = Q('SELECT COUNT(*) c FROM words')[0].c;
    const medal_count = Q('SELECT COUNT(*) c FROM medals')[0].c;
    const byGrade = Q(`SELECT w.grade g, COUNT(*) total,
        SUM(CASE WHEN m.word_id IS NOT NULL THEN 1 ELSE 0 END) earned
      FROM words w LEFT JOIN medals m ON m.word_id=w.id GROUP BY w.grade ORDER BY w.grade`);
    const rows = Q(`SELECT m.word_id, w.char, w.pinyin, m.grade, m.earned_at
      FROM medals m JOIN words w ON w.id=m.word_id ORDER BY m.earned_at, m.word_id`);
    return {
      total_words, medal_count,
      by_grade: byGrade.map(g => ({ grade: g.g, name: GRADE_NAMES[g.g] || (g.g + '年级'), total: g.total, earned: g.earned })),
      medals: rows.map(r => ({ word_id: r.word_id, char: r.char, pinyin: r.pinyin, grade: r.grade, earned_at: r.earned_at }))
    };
  }
  function report(q) {
    const days = int(q.get('days', [14])[0], 14);
    const start = daysLater(-(days - 1));
    const rows = Q('SELECT date, SUM(correct_count) c, SUM(wrong_count) w, COUNT(*) n, COUNT(DISTINCT word_id) uniq FROM learning_record WHERE date>=? GROUP BY date ORDER BY date', [start]);
    const byDate = {}; rows.forEach(r => byDate[r.date] = r);
    const series = [];
    for (let i = 0; i < days; i++) {
      const d = daysLater(-(days - 1 - i));
      const v = byDate[d] || { c: 0, w: 0, n: 0, uniq: 0 };
      const tot = (v.c || 0) + (v.w || 0);
      series.push({ date: d, count: v.uniq || 0, correct: v.c || 0, wrong: v.w || 0, rate: tot ? Math.round((v.c || 0) / tot * 100) : 0 });
    }
    const growth = Q('SELECT first_learned d, COUNT(*) c FROM review_state GROUP BY first_learned ORDER BY first_learned');
    let acc = 0; const cum = growth.map(g => { acc += g.c; return { date: g.d, total: acc }; });
    const todayWords = Q('SELECT w.char, w.pinyin, SUM(l.correct_count) c, SUM(l.wrong_count) w2 FROM learning_record l JOIN words w ON w.id=l.word_id WHERE l.date=? GROUP BY w.id', [today()]);
    const weak = Q('SELECT w.char, w.pinyin, w.word1, r.total_wrong FROM words w JOIN review_state r ON r.word_id=w.id WHERE r.is_weak=1 ORDER BY r.total_wrong DESC LIMIT 60');
    const gradeStat = Q('SELECT w.grade, COUNT(*) total, SUM(CASE WHEN r.word_id IS NULL THEN 0 ELSE 1 END) learned FROM words w LEFT JOIN review_state r ON r.word_id=w.id GROUP BY w.grade ORDER BY w.grade');
    return {
      series, growth: cum, today_words: todayWords, weak,
      grade_stat: gradeStat.map(g => ({ grade: g.grade, name: GRADE_NAMES[g.grade] || '', total: g.total, learned: g.learned || 0 }))
    };
  }
  function settingsGet() { return { settings: getSettings() }; }
  function settingsSave(body) {
    const src = body.settings || body;
    for (const k in src) { if (k === 'settings') continue; setSetting(k, src[k]); }
    return { ok: true, settings: getSettings() };
  }
  /* AI 每日一句话：根据今日学习进度生成一句简短鼓励（失败回退本地语录） */
  const LOCAL_TIPS = [
    '今天也是认真学习的一天，你真棒！',
    '多认识一个字，就多打开一扇窗！',
    '坚持就是胜利，你已经很厉害了！',
    '每天进步一点点，聚沙成塔！',
    '爱读书的小朋友，运气不会差！',
    '识字是打开知识大门的钥匙！',
    '小树苗每天喝水才能长大，你每天学字也会越来越棒！',
    '聪明在于勤奋，天才在于积累！'
  ];
  async function aiTip(q) {
    const s = getSettings();
    const st = (function () {
      const learned = Q('SELECT COUNT(*) c FROM review_state')[0].c;
      const todayLearned = Q("SELECT COUNT(*) c FROM learning_record WHERE date=? AND source='learn'", [today()])[0].c;
      const due = Q('SELECT COUNT(*) c FROM review_state WHERE next_review<=?', [today()])[0].c;
      const weak = Q('SELECT COUNT(*) c FROM review_state WHERE is_weak=1')[0].c;
      const streak = (function () {
        let n = 0; const d = new Date();
        while (true) {
          const ds = d.toISOString().slice(0, 10);
          const c = Q("SELECT COUNT(*) c FROM learning_record WHERE date=?", [ds])[0].c;
          if (!c) break;
          n++; d.setDate(d.getDate() - 1);
        }
        return n;
      })();
      return { learned, todayLearned, due, weak, streak };
    })();
    const child = s.child_name || '小朋友';
    // 仅当开启 AI 且配置了 key 时调用模型
    if (s.deepseek_on === '1' && s.deepseek_api_key) {
      try {
        const system = '你是儿童识字启蒙的暖心小老师。根据孩子的学习数据，用一句话（不超过25字）鼓励小朋友继续学习。语气亲切、口语化、充满童趣，直接输出那句话，不要任何前缀符号引号。';
        const user = `孩子叫${child}，已学${st.learned}字，今天学了${st.todayLearned}个，还有${st.due}个待复习，薄弱字${st.weak}个，连续学习${st.streak}天。请给一句鼓励的话。`;
        const tip = (await deepseekChat(system, user, s)).trim();
        if (tip && tip.length <= 40) return { tip, ai: true };
      } catch (e) { /* 回退本地 */ }
    }
    const tip = LOCAL_TIPS[Math.floor(Math.random() * LOCAL_TIPS.length)];
    return { tip, ai: false };
  }
  function resetProgress(body) {
    if (body.confirm !== 'YES') return { ok: false, msg: '需要确认' };
    RUN('DELETE FROM review_state'); RUN('DELETE FROM learning_record'); RUN('DELETE FROM test_record');
    setSetting('points', 0); setSetting('stars', 0);
    return { ok: true };
  }
  /* 今日使用时间：前端按真实可见时长累计，节流上报当日秒数 */
  function usageSet(body) {
    setSetting('usage_' + today(), int(body.sec, 0));
    return { ok: true };
  }

  // ============ 路由 ============
  const GET = {
    '/api/bootstrap': bootstrap, '/api/learn/today': learnToday, '/api/learn/more': learnMore, '/api/review/due': reviewDue,
    '/api/exam/quiz': examQuiz, '/api/exam/history': examHistory, '/api/words': wordsList,
    '/api/game/data': gameData, '/api/report': report, '/api/settings': settingsGet,
    '/api/medals': medalProgress, '/api/medals/progress': medalProgress,
    '/api/ai/tip': aiTip,
    '/api/words/export': wordsExportCsv
  };
  const POST = {
    '/api/learn/finish': learnFinish, '/api/learn/day-complete': learnDayComplete,
    '/api/review/answer': reviewAnswer, '/api/exam/submit': examSubmit, '/api/words/save': wordsSave,
    '/api/words/delete': wordsDelete, '/api/words/import': wordsImport, '/api/game/finish': gameFinish,
    '/api/theme/buy': themeBuy, '/api/settings/save': settingsSave, '/api/reset': resetProgress,
    '/api/usage': usageSet
  };

  async function handle(path, params, body) {
    await Db.ready();
    if (POST[path]) return POST[path](body || {});
    if (GET[path]) {
      const q = { get(k, d) { const v = params ? params[k] : undefined; return v === undefined ? d : [v]; } };
      return GET[path](q);
    }
    return { ok: false, msg: '未知接口: ' + path };
  }

  return { handle, deepseekChat };
})();
