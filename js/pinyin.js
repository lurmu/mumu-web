/* ============ 汉语拼音学习（独立菜单 · 听说读写 · 每日打卡） ============
 * 设计：
 *  - 每次只展示一个拼音（卡片式），不堆砌、不滚动；大字 + 卡通图 + 示例词（音形义结合）
 *  - 每个拼音按「听 → 说 → 读 → 写」四步过关，和学汉字一样多感官记忆
 *  - 每天限量 5~10 个（家长可切），进度存 user_settings，第二天自动复习没掌握的（艾宾浩斯式）
 */
VIEW_INIT.pinyin = loadPinyin;

/* 每个拼音一节课：cat 类别 / p 显示 / sound 发音文本（呼读音或音节） / ex 示例词（带离线音频） / emo 卡通图 */
const PY_LESSONS = [
  // —— 声母（呼读音作发音）——
  { cat: '声母', p: 'b', sound: 'bō', ex: '八月', emo: '🌙' },
  { cat: '声母', p: 'p', sound: 'pō', ex: '一片', emo: '🍂' },
  { cat: '声母', p: 'm', sound: 'mō', ex: '目光', emo: '👀' },
  { cat: '声母', p: 'f', sound: 'fó', ex: '大风', emo: '🐘' },
  { cat: '声母', p: 'd', sound: 'dé', ex: '大地', emo: '🐘' },
  { cat: '声母', p: 't', sound: 'tè', ex: '天空', emo: '🌌' },
  { cat: '声母', p: 'n', sound: 'nè', ex: '你好', emo: '🫵' },
  { cat: '声母', p: 'l', sound: 'lè', ex: '六月', emo: '🌙' },
  { cat: '声母', p: 'g', sound: 'gē', ex: '一个', emo: '🔢' },
  { cat: '声母', p: 'k', sound: 'kē', ex: '开口', emo: '👄' },
  { cat: '声母', p: 'h', sound: 'hē', ex: '火车', emo: '🔥' },
  { cat: '声母', p: 'j', sound: 'jī', ex: '九月', emo: '🌙' },
  { cat: '声母', p: 'q', sound: 'qī', ex: '七月', emo: '🌙' },
  { cat: '声母', p: 'x', sound: 'xī', ex: '下雨', emo: '⬇️' },
  { cat: '声母', p: 'zh', sound: 'zhī', ex: '站立', emo: '🧍' },
  { cat: '声母', p: 'ch', sound: 'chī', ex: '虫子', emo: '🐛' },
  { cat: '声母', p: 'sh', sound: 'shī', ex: '上学', emo: '⬆️' },
  { cat: '声母', p: 'r', sound: 'rì', ex: '人们', emo: '🧍' },
  { cat: '声母', p: 'z', sound: 'zī', ex: '足球', emo: '🦶' },
  { cat: '声母', p: 'c', sound: 'cī', ex: '', emo: '📖' },
  { cat: '声母', p: 's', sound: 'sī', ex: '三月', emo: '🌙' },
  { cat: '声母', p: 'y', sound: 'yī', ex: '一个', emo: '🔢' },
  { cat: '声母', p: 'w', sound: 'wū', ex: '我们', emo: '🙋' },
  // —— 韵母 ——
  { cat: '韵母', p: 'a', sound: 'ā', ex: '他们', emo: '🧑' },
  { cat: '韵母', p: 'o', sound: 'ō', ex: '我们', emo: '🙋' },
  { cat: '韵母', p: 'e', sound: 'ē', ex: '月亮', emo: '🌙' },
  { cat: '韵母', p: 'i', sound: 'yī', ex: '大地', emo: '🐘' },
  { cat: '韵母', p: 'u', sound: 'wū', ex: '五谷', emo: '🌾' },
  { cat: '韵母', p: 'ü', sound: 'yū', ex: '绿色', emo: '🎨' },
  { cat: '韵母', p: 'ai', sound: 'āi', ex: '白色', emo: '🎨' },
  { cat: '韵母', p: 'ei', sound: 'ēi', ex: '飞机', emo: '🕊️' },
  { cat: '韵母', p: 'ui', sound: 'uī', ex: '水果', emo: '💧' },
  { cat: '韵母', p: 'ao', sound: 'āo', ex: '小鸟', emo: '🐦' },
  { cat: '韵母', p: 'ou', sound: 'ōu', ex: '开口', emo: '👄' },
  { cat: '韵母', p: 'iu', sound: 'iū', ex: '六月', emo: '🌙' },
  { cat: '韵母', p: 'ie', sound: 'iē', ex: '写字', emo: '✍️' },
  { cat: '韵母', p: 'üe', sound: 'üē', ex: '掠过', emo: '💨' },
  { cat: '韵母', p: 'er', sound: 'ér', ex: '二月', emo: '🌙' },
  { cat: '韵母', p: 'an', sound: 'ān', ex: '天空', emo: '🌌' },
  { cat: '韵母', p: 'en', sound: 'ēn', ex: '人们', emo: '🧍' },
  { cat: '韵母', p: 'in', sound: 'īn', ex: '金子', emo: '🥇' },
  { cat: '韵母', p: 'un', sound: 'ūn', ex: '白云', emo: '☁️' },
  { cat: '韵母', p: 'ün', sound: 'yūn', ex: '白云', emo: '☁️' },
  { cat: '韵母', p: 'ang', sound: 'āng', ex: '上学', emo: '⬆️' },
  { cat: '韵母', p: 'eng', sound: 'ēng', ex: '大风', emo: '🐘' },
  { cat: '韵母', p: 'ing', sound: 'īng', ex: '星星', emo: '⭐' },
  { cat: '韵母', p: 'ong', sound: 'ōng', ex: '虫子', emo: '🐛' },
  // —— 整体认读 ——
  { cat: '整体认读', p: 'zhi', sound: 'zhī', ex: '只有', emo: '🎁' },
  { cat: '整体认读', p: 'chi', sound: 'chī', ex: '尺子', emo: '📏' },
  { cat: '整体认读', p: 'shi', sound: 'shī', ex: '石头', emo: '🪨' },
  { cat: '整体认读', p: 'ri', sound: 'rì', ex: '生日', emo: '☀️' },
  { cat: '整体认读', p: 'zi', sound: 'zī', ex: '自己', emo: '🙇' },
  { cat: '整体认读', p: 'ci', sound: 'cī', ex: '', emo: '📖' },
  { cat: '整体认读', p: 'si', sound: 'sī', ex: '四方', emo: '⬛' },
  { cat: '整体认读', p: 'yi', sound: 'yī', ex: '一个', emo: '🔢' },
  { cat: '整体认读', p: 'wu', sound: 'wū', ex: '五谷', emo: '🌾' },
  { cat: '整体认读', p: 'yu', sound: 'yū', ex: '月亮', emo: '🌙' },
  { cat: '整体认读', p: 'ye', sound: 'yē', ex: '叶子', emo: '🍃' },
  { cat: '整体认读', p: 'yue', sound: 'yuē', ex: '月亮', emo: '🌙' },
  { cat: '整体认读', p: 'yuan', sound: 'yuān', ex: '远方', emo: '🔭' },
  { cat: '整体认读', p: 'yin', sound: 'yīn', ex: '影子', emo: '👥' },
  { cat: '整体认读', p: 'yun', sound: 'yūn', ex: '白云', emo: '☁️' },
  { cat: '整体认读', p: 'ying', sound: 'yīng', ex: '影子', emo: '👥' }
];

/* 声调（特殊：展示调形与名称，听标准音）*/
const PY_TONES = [
  { p: 'ā', name: '一声', shape: '平', ex: 'mā 妈', emo: '👩' },
  { p: 'á', name: '二声', shape: '扬', ex: 'yá 牙', emo: '🦷' },
  { p: 'ǎ', name: '三声', shape: '拐弯', ex: 'mǎ 马', emo: '🐴' },
  { p: 'à', name: '四声', shape: '降', ex: 'dà 大', emo: '🐘' },
  { p: 'a', name: '轻声', shape: '轻短', ex: 'ma 吗', emo: '❓' }
];

function pyFind(p) { return PY_LESSONS.find(L => L.p === p); }

/* ---------- 进度持久化（user_settings.pinyin_progress）---------- */
function pyLoadProgress() {
  try { return JSON.parse(App.state.settings.pinyin_progress || 'null') || null; } catch (e) { return null; }
}
function pySaveProgress(p) {
  App.state.settings.pinyin_progress = JSON.stringify(p);
  apiPost('/api/settings/save', { pinyin_progress: JSON.stringify(p) });
}
function pyDailyCount() { return parseInt(App.state.settings.pinyin_daily || '6', 10) || 6; }
function pySetDaily(n) {
  App.state.settings.pinyin_daily = String(n);
  apiPost('/api/settings/save', { pinyin_daily: String(n) });
  toast('每天 ' + n + ' 个拼音 ✓');
}

/* 取今天的清单：新的一天则重新抽 N 个（优先没掌握的；AI 开启时由 DeepSeek 推荐顺序） */
function pyTodayList() {
  const prog = pyLoadProgress();
  const todayStr = new Date().toISOString().slice(0, 10);
  if (prog && prog.date === todayStr && prog.list && prog.list.length) return prog;
  const N = pyDailyCount();
  const level = (prog && prog.level) || {};
  const ranked = PY_LESSONS.map(L => ({ L, lv: level[L.p] || 0 }))
    .sort((a, b) => a.lv - b.lv || Math.random() - 0.5)
    .slice(0, N).map(x => x.L.p);
  const np = { date: todayStr, list: ranked, done: [], level };
  pySaveProgress(np);
  // AI 推荐今日拼音（异步增强：成功则重排顺序并保存，不影响当前页渲染）
  if (App.state.settings && App.state.settings.deepseek_on === '1' && App.state.settings.deepseek_api_key) {
    aiOrderToday(np);
  }
  return np;
}

/* AI 重排今日拼音顺序（相似读音相邻、已掌握的放后面），失败静默 */
async function aiOrderToday(np) {
  try {
    const done = np.done || [];
    const doneSet = new Set(done);
    const todo = np.list.filter(p => !doneSet.has(p));
    if (todo.length < 2) return;
    const prompt = `今天是小朋友的拼音课，请给这 ${todo.length} 个拼音排一个更合理的学习顺序：发音相近的相邻、从简单到复杂、已会的放后面。拼音列表：${todo.join('、')}\n只输出 JSON：{"order":["拼音1","拼音2",...]}（必须包含且仅包含上述所有拼音，顺序不限，不要额外文字）。`;
    const tip = await Api.deepseekChat(
      '你是儿童拼音启蒙课程设计师，严格只输出 JSON。',
      prompt,
      App.state.settings
    );
    const parsed = JSON.parse(tip);
    const order = parsed.order || [];
    const valid = order.filter(p => todo.includes(p));
    todo.forEach(p => { if (!valid.includes(p)) valid.push(p); });
    if (valid.length === todo.length) {
      np.list = [...done, ...valid];
      pySaveProgress(np);
    }
  } catch (e) { /* AI 失败保持原顺序 */ }
}

let pyProg = null;

/* ============ 拼音首页（打卡进度 + 入口） ============ */
function loadPinyin() {
  pyProg = pyTodayList();
  const box = $('#pinyinBody'); if (!box) return;
  renderPyHome(box);
}

function renderPyHome(box) {
  const total = pyProg.list.length;
  const done = pyProg.done.length;
  const pct = total ? Math.round(done / total * 100) : 0;
  const C = 2 * Math.PI * 34;
  const off = C * (1 - pct / 100);
  const daily = pyDailyCount();
  const chips = [5, 6, 8, 10].map(n =>
    `<button class="py-chip ${n === daily ? 'cur' : ''}" data-n="${n}">${n}</button>`).join('');
  box.innerHTML = `
    <div class="card py-home">
      <div class="card-head"><h2 style="font-size:22px">🔤 汉语拼音</h2>
        <span style="color:var(--ink-soft)">听·说·读·写，每天一点点</span></div>

      <div class="py-progress">
        <svg class="py-ring" viewBox="0 0 80 80" width="92" height="92">
          <circle cx="40" cy="40" r="34" class="py-ring-bg"/>
          <circle cx="40" cy="40" r="34" class="py-ring-fg" style="stroke-dasharray:${C};stroke-dashoffset:${off}"/>
          <text x="40" y="38" class="py-ring-num">${done}</text>
          <text x="40" y="54" class="py-ring-den">/ ${total}</text>
        </svg>
        <div class="py-progress-txt">
          <div style="font-size:18px;font-weight:700">${done >= total ? '今天完成啦 🎉' : '今天还要学 ' + (total - done) + ' 个'}</div>
          <div style="color:var(--ink-soft);font-size:14px;margin-top:4px">每天学几个，拼音就记住啦</div>
        </div>
      </div>

      <button class="btn btn-primary btn-xl py-start" id="pyStart">
        ${done >= total ? '🌟 复习一下' : (done > 0 ? '继续学习 →' : '开始学习 →')}</button>

      <div class="py-daily">
        <span>每天数量</span>${chips}
      </div>

      <div class="py-home-menu">
        <button class="py-hbtn" data-act="blend">🧩 拼读练习</button>
        <button class="py-hbtn" data-act="all">📖 拼音表（全部）</button>
        <button class="py-hbtn" data-act="tone">🎚️ 声调</button>
      </div>
    </div>`;

  $('#pyStart', box).onclick = () => pyFlash(0);
  $$('.py-chip', box).forEach(c => c.onclick = () => { pySetDaily(+c.dataset.n); renderPyHome(box); });
  $$('.py-hbtn', box).forEach(b => b.onclick = () => {
    if (b.dataset.act === 'blend') pyBlendHome(box);
    else if (b.dataset.act === 'all') pyBrowse(box, 0, PY_LESSONS.map(L => L.p), false);
    else pyBrowse(box, 0, PY_TONES.map(t => 'T:' + t.p), true);
  });
}

/* ============ 单卡学习（听·说·读·写） ============ */
function pyFlash(idx) {
  const box = $('#pinyinBody');
  // 跳到第一个没学完的
  if (idx === 0) {
    const i = pyProg.list.findIndex(p => !pyProg.done.includes(p));
    idx = i < 0 ? 0 : i;
  }
  if (idx >= pyProg.list.length) { renderPyHome(box); return; }
  const p = pyProg.list[idx];
  const L = pyFind(p);
  const total = pyProg.list.length, done = pyProg.done.length;

  box.innerHTML = `
    <div class="py-flash">
      <div class="py-flash-top">
        <button class="py-back" id="pyBack">‹</button>
        <span class="py-cat">${esc(L.cat)}</span>
        <span class="py-count">${idx + 1}/${total}</span>
      </div>

      <div class="py-stage">
        <div class="py-emoji pop" id="pyEmo">${L.emo}</div>
        <div class="py-bigpy" id="pyBig">${esc(L.p)}</div>
        ${L.ex ? `<div class="py-ex">${esc(L.ex)}<span class="py-ex-py">${esc(wordPinyin(L.ex, L))}</span></div>` : ''}
      </div>

      <div class="py-modes">
        <button class="py-mode" data-m="听">🔊<span>听</span></button>
        <button class="py-mode" data-m="说">🗣️<span>说</span></button>
        <button class="py-mode" data-m="读">📖<span>读</span></button>
        <button class="py-mode" data-m="写">✍️<span>写</span></button>
      </div>
      <div class="py-mode-tip" id="pyModeTip">点上面的按钮，跟着云夏一起学～</div>

      <div class="py-trace-wrap" id="pyTraceWrap" style="display:none">
        <div class="py-trace-box" id="pyTraceBox"><canvas id="pyTrace"></canvas></div>
        <button class="btn btn-ghost btn-mini" id="pyTraceClear">🧽 擦干净</button>
      </div>

      <button class="btn btn-primary btn-xl py-next" id="pyNext">✅ 学会啦</button>
    </div>`;

  const emo = $('#pyEmo', box);
  function popEmo() { emo.classList.remove('pop'); void emo.offsetWidth; emo.classList.add('pop'); }
  function playSound() { popEmo(); speakPinyin(L.sound); if (L.ex) setTimeout(() => speak(L.ex), 850); }

  $$('.py-mode', box).forEach(b => b.onclick = () => {
    const m = b.dataset.m;
    $$('.py-mode', box).forEach(x => x.classList.remove('cur'));
    b.classList.add('cur');
    const tip = $('#pyModeTip', box);
    if (m === '听') { playSound(); tip.textContent = '认真听：' + (L.sound) + (L.ex ? '，比如「' + L.ex + '」' : ''); }
    else if (m === '说') {
      tip.textContent = '大声跟读：' + (L.sound) + '～';
      let n = 0; const t = setInterval(() => { speakPinyin(L.sound); if (++n >= 3) clearInterval(t); }, 1200); speakPinyin(L.sound);
    }
    else if (m === '读') { tip.textContent = '看着读一读：' + (L.p) + (L.ex ? '（' + L.ex + '）' : ''); if (L.ex) speak(L.ex); else speakPinyin(L.sound); }
    else if (m === '写') {
      tip.textContent = '用手指在框里描一描 ' + (L.p) + ' 吧～';
      const wrap = $('#pyTraceWrap', box); wrap.style.display = 'block';
      pyInitTrace(L.p);
    }
  });

  $('#pyBack', box).onclick = () => renderPyHome(box);
  $('#pyNext', box).onclick = () => {
    if (!pyProg.done.includes(p)) { pyProg.done.push(p); pyProg.level[p] = (pyProg.level[p] || 0) + 1; }
    pySaveProgress(pyProg);
    if (pyProg.done.length >= pyProg.list.length) {
      confetti(60); speak('今天拼音学完啦');
      checkMedals();
      box.innerHTML = `<div class="result-big">
        <div class="result-emoji">🎉</div>
        <div class="result-title">今天的拼音学完啦！</div>
        <p style="color:var(--ink-soft)">记得明天再来，把拼音和汉字一起练熟～</p>
        <div style="margin-top:18px;display:flex;gap:12px;justify-content:center;flex-wrap:wrap">
          <button class="btn btn-blue" onclick="go('game')">🎮 玩拼音游戏</button>
          <button class="btn btn-ghost" id="pyBackHome">返回</button>
        </div></div>`;
      $('#pyBackHome', box).onclick = () => renderPyHome(box);
      return;
    }
    pyFlash(pyProg.done.length);
  };
  // 进场自动听一遍
  setTimeout(playSound, 250);
}

/* 取示例词的拼音（整体认读/声母本身无词拼音时退化为音节） */
function wordPinyin(ex, L) {
  if (!ex) return '';
  const row = (window.SEED_WORDS || []).find(w => w[0] === ex[0] || w[2] === ex || w[3] === ex);
  return row ? row[1] : '';
}

/* ---------- 描红画布（写拼音） ---------- */
let _pyTraceCtx = null;
function pyInitTrace(text) {
  const cv = $('#pyTrace'); if (!cv) return;
  const dpr = window.devicePixelRatio || 1;
  const W = cv.clientWidth || 300, H = cv.clientHeight || 150;
  cv.width = W * dpr; cv.height = H * dpr;
  const ctx = cv.getContext('2d'); ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, W, H);
  // 灰色底字（描红模板）
  ctx.fillStyle = '#E7E0D6'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = 'bold ' + Math.min(H * 0.7, 96) + 'px "Comic Sans MS", "KaiTi", sans-serif';
  ctx.fillText(text, W / 2, H / 2);
  // 叠加可书写层
  _pyTraceCtx = ctx;
  ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#5B7DB1';
  let drawing = false;
  const pos = e => {
    const r = cv.getBoundingClientRect();
    const pp = e.touches ? e.touches[0] : e;
    return [(pp.clientX - r.left) * W / r.width, (pp.clientY - r.top) * H / r.height];
  };
  const start = e => { drawing = true; ctx.globalCompositeOperation = 'source-over'; ctx.beginPath(); ctx.moveTo(...pos(e)); e.preventDefault(); };
  const move = e => { if (!drawing) return; ctx.lineTo(...pos(e)); ctx.stroke(); e.preventDefault(); };
  const end = () => { drawing = false; };
  cv.onmousedown = start; cv.onmousemove = move; window.onmouseup = end;
  cv.ontouchstart = start; cv.ontouchmove = move; cv.ontouchend = end;
  const clr = $('#pyTraceClear'); if (clr) clr.onclick = () => { ctx.clearRect(0, 0, W, H); };
}

/* ============ 拼音表 / 声调 浏览（只读） ============ */
function pyBrowse(box, idx, keys, isTone) {
  box.innerHTML = `<div class="py-flash">
    <div class="py-flash-top">
      <button class="py-back" id="pyBack">‹</button>
      <span class="py-cat">${isTone ? '声调' : '拼音表'}</span>
      <span class="py-count">${idx + 1}/${keys.length}</span>
    </div>
    <div class="py-stage" id="pyStage"></div>
    <div class="py-browse-nav">
      <button class="btn btn-ghost" id="pyPrev">‹ 上一个</button>
      <button class="btn btn-primary" id="pyPlay">🔊 听一听</button>
      <button class="btn btn-ghost" id="pyNext2">下一个 ›</button>
    </div>
  </div>`;
  const stage = $('#pyStage', box);
  const render = () => {
    const key = keys[idx];
    if (isTone) {
      const t = PY_TONES.find(x => 'T:' + x.p === key);
      stage.innerHTML = `<div class="py-emoji">${t.emo}</div>
        <div class="py-bigpy">${esc(t.p)}</div>
        <div class="py-ex">${esc(t.ex)}</div>
        <div class="py-tone-shape">${t.name} · ${t.shape}</div>`;
      stage._sound = t.p;
    } else {
      const L = pyFind(key);
      stage.innerHTML = `<div class="py-emoji">${L.emo}</div>
        <div class="py-bigpy">${esc(L.p)}</div>
        ${L.ex ? `<div class="py-ex">${esc(L.ex)}<span class="py-ex-py">${esc(wordPinyin(L.ex, L))}</span></div>` : ''}`;
      stage._sound = L.sound;
    }
    const emo = stage.querySelector('.py-emoji'); emo.classList.add('pop');
  };
  render();
  $('#pyBack', box).onclick = () => renderPyHome(box);
  $('#pyPrev', box).onclick = () => { if (idx > 0) { idx--; render(); } };
  $('#pyNext2', box).onclick = () => { if (idx < keys.length - 1) { idx++; render(); } };
  $('#pyPlay', box).onclick = () => { speakPinyin(stage._sound); };
}

/* ============ 拼读练习（汉字 + 拼音 深度融合） ============ */
function pyBlendHome(box) {
  const list = (window.SEED_WORDS || []).filter(r => r[1] && /[a-züāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜńň]/.test(r[1]));
  const w = list.length ? list[Math.floor(Math.random() * list.length)] : ['木', 'mù', '木头', '树木'];
  const [sm, yun] = splitPy(w[1]);
  box.innerHTML = `
    <div class="card">
      <div class="card-head"><h2 style="font-size:22px">🧩 拼读练习</h2><span style="color:var(--ink-soft)">汉字 + 拼音 一起练</span></div>
      <div class="blend-card">
        <div class="blend-char">${esc(w[0])}</div>
        <div class="blend-py">${esc(w[1])}</div>
        <div class="blend-split">
          <span class="blend-sm" data-s="${esc(smSound(sm))}">${esc(sm || '—')}</span>
          <span class="blend-plus">+</span>
          <span class="blend-yun" data-s="${esc(yun || w[1])}">${esc(yun || w[1])}</span>
          <span class="blend-eq">=</span>
          <span class="blend-full" data-s="${esc(w[1])}">${esc(w[1])}</span>
        </div>
        <div class="blend-btns">
          <button class="btn btn-primary btn-xl" id="pyBlendPlay">🔊 拼一拼</button>
          <button class="btn btn-ghost" id="pyBlendNext">换一个 ↻</button>
          <button class="btn btn-ghost" id="pyBlendHome">‹ 返回</button>
        </div>
        <p class="py-tip">先点声母、韵母听一听，再点「拼一拼」听全拼～</p>
      </div></div>`;
  $('#pyBlendPlay', box).onclick = () => { speakPinyin(w[1]); if (sm) setTimeout(() => speakPinyin(smSound(sm)), 700); };
  $('#pyBlendNext', box).onclick = () => pyBlendHome(box);
  $('#pyBlendHome', box).onclick = () => renderPyHome(box);
  $$('.blend-split span[data-s]', box).forEach(s => s.onclick = () => {
    s.classList.remove('pop'); void s.offsetWidth; s.classList.add('pop');
    if (s.dataset.s && s.dataset.s !== '—') speakPinyin(s.dataset.s);
  });
}

/* 把一个拼音粗略拆成 声母 + 韵母（仅用于展示拼读） */
function splitPy(py) {
  const sm = ['zh', 'ch', 'sh', 'b', 'p', 'm', 'f', 'd', 't', 'n', 'l', 'g', 'k', 'h', 'j', 'q', 'x', 'r', 'z', 'c', 's', 'y', 'w'];
  for (const s of sm) { if (py.indexOf(s) === 0) return [s, py.slice(s.length)]; }
  return ['', py];
}
/* 声母 -> 呼读音（避免读成英文字母） */
function smSound(sm) {
  const m = { b: 'bo', p: 'po', m: 'mo', f: 'fo', d: 'de', t: 'te', n: 'ne', l: 'le', g: 'ge', k: 'ke', h: 'he', j: 'ji', q: 'qi', x: 'xi', zh: 'zhi', ch: 'chi', sh: 'shi', r: 'ri', z: 'zi', c: 'ci', s: 'si', y: 'yi', w: 'wu' };
  return m[sm] || sm;
}
