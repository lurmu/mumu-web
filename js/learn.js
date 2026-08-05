/* ============ 模块1：今日学习（学习前先复习 = 合并「智能复习 + 每日练习 + 今日学习」） ============ */
const Learn = {
  words: [], idx: 0, step: 0, doneIds: new Set(), wrong: 0, goal: 8, note: '',
  phase: 'learn',                       // 'review' | 'learn'
  mode: 'hanzi',                         // 'hanzi' | 'pinyin'（今日学习内二选一）
  aiToday: false,                       // 由「AI 推荐今日计划」置位，本次进入生效
  reviewQs: [], reviewIdx: 0, reviewRight: 0, reviewWrong: 0, reviewWrongChars: [], locked: false,
  mastery: null,                         // 当前字掌握度采集：{ recog, read, word, trace }（0~满分）
};

/* 可选：在线时加载 hanzi-writer 获得真实笔顺动画，离线自动降级为描红 */
let HW_READY = false;
(function loadHanziWriter() {
  const s = document.createElement('script');
  s.src = 'https://cdn.jsdelivr.net/npm/hanzi-writer@3.5.0/dist/hanzi-writer.min.js';
  s.async = true;
  s.onload = () => { HW_READY = true; };
  s.onerror = () => { HW_READY = false; };
  document.head.appendChild(s);
})();

/* 卡通完成勋章 SVG（带闪烁闪光） */
function cartoonMedal() {
  return `<svg class="medal-pop" viewBox="0 0 100 130" xmlns="http://www.w3.org/2000/svg" aria-label="完成勋章">
    <path d="M30 6 L47 54 L34 51 L20 10 Z" fill="#FF8FAE"/>
    <path d="M70 6 L53 54 L66 51 L80 10 Z" fill="#7EC8F0"/>
    <circle cx="50" cy="80" r="30" fill="#FFD45E" stroke="#E8A93A" stroke-width="4"/>
    <circle cx="50" cy="80" r="22" fill="#FFE9A8" stroke="#E8A93A" stroke-width="2"/>
    <path d="M50 63 L54.5 75 L67 75.5 L57 83.5 L61 96 L50 88.5 L39 96 L43 83.5 L33 75.5 L45.5 75 Z" fill="#E8A93A"/>
    <path class="spark" d="M80 56 l2.4 7 7 2.4 -7 2.4 -2.4 7 -2.4 -7 -7 -2.4 7 -2.4 z" fill="#FFF3C4"/>
    <path class="spark" d="M18 70 l1.8 5.4 5.4 1.8 -5.4 1.8 -1.8 5.4 -1.8 -5.4 -5.4 -1.8 5.4 -1.8 z" fill="#FFF3C4" style="animation-delay:.45s"/>
  </svg>`;
}

VIEW_INIT.learn = loadLearn;

/* 入口：先复习（到期字），再学习（今日新字）；今日学习内可切「汉字 / 拼音 / 故事」 */
async function loadLearn() {
  bindLearnMode();
  // 拼音学习模式：直接渲染拼音模块（与汉字学习并列，合并在「今日学习」内）
  if (Learn.mode === 'pinyin') { showPinyin(); return; }
  // 故事模式：直接渲染故事模块（三合一）
  if (Learn.mode === 'story') { showStoryPane(); return; }
  // 阶段一：学习前先复习今天该复习的字（合并自「智能复习 / 每日练习」的 quiz）
  const d = await apiGet('/api/review/due', { mode: 'due', limit: 15 }).catch(() => ({}));
  Learn.reviewQs = (d && d.questions) || [];
  Learn.reviewIdx = 0; Learn.reviewRight = 0; Learn.reviewWrong = 0; Learn.reviewWrongChars = [];
  // AI 推荐今日计划：跳过复习，直接按 AI 顺序学新字
  if (Learn.reviewQs.length && !Learn.aiToday) {
    Learn.phase = 'review';
    showLearnHead(false);
    renderReviewPhase();
    return;
  }
  Learn.phase = 'learn';
  loadLearnMain();
}

/* 绑定「汉字 / 拼音 / 故事」三选一（幂等，每次进入重绑即可） */
function bindLearnMode() {
  $$('#learnMode .lm-btn').forEach(b => {
    b.onclick = () => {
      $$('#learnMode .lm-btn').forEach(x => x.classList.toggle('active', x === b));
      const m = b.dataset.m;
      if (m === 'pinyin') { Learn.mode = 'pinyin'; showPinyin(); }
      else if (m === 'story') { Learn.mode = 'story'; showStoryPane(); }
      else { Learn.mode = 'hanzi'; showHanzi(); }
      globalSpeak(m === 'pinyin' ? '拼音学习' : m === 'story' ? '每日故事' : '汉字学习');
    };
  });
}
/* 切到拼音学习：隐藏汉字/故事面板，显示拼音面板并渲染 */
function showPinyin() {
  const hp = $('#hanziPane'), pb = $('#pinyinBody'), sb = $('#storyBody');
  if (hp) hp.style.display = 'none';
  if (sb) sb.style.display = 'none';
  if (pb) pb.style.display = '';
  loadPinyin();
}
/* 切到故事：隐藏汉字/拼音面板，显示故事面板并渲染 */
function showStoryPane() {
  const hp = $('#hanziPane'), pb = $('#pinyinBody'), sb = $('#storyBody');
  if (hp) hp.style.display = 'none';
  if (pb) pb.style.display = 'none';
  if (sb) sb.style.display = '';
  loadStory();
}
/* 切回汉字学习：隐藏拼音/故事面板，恢复汉字学习流程 */
function showHanzi() {
  const hp = $('#hanziPane'), pb = $('#pinyinBody'), sb = $('#storyBody');
  if (pb) pb.style.display = 'none';
  if (sb) sb.style.display = 'none';
  if (hp) hp.style.display = '';
  loadLearn();
}

async function loadLearnMain() {
  const useAI = !!Learn.aiToday;
  const d = await apiGet('/api/learn/today', useAI ? { ai: 1 } : {});
  Learn.aiToday = false;   // 用完即清，避免下次进入重复生效
  Learn.words = d.words || [];
  Learn.goal = d.goal;
  Learn.doneIds = new Set(d.done_ids || []);
  $('#learnTotal').textContent = Learn.words.length;
  // 定位到第一个没学完的字；若当日（本批）已全部学完，则 idx 指向末尾 -> 直接进入"完成"页，不重复显示已学字
  let i = Learn.words.findIndex(w => !Learn.doneIds.has(w.id));
  Learn.idx = i < 0 ? Learn.words.length : i;
  Learn.step = 0;
  // AI 已规划今日顺序时，给出小提示
  Learn.note = useAI
    ? (d.ai_engine === 'deepseek' ? '🤖 DeepSeek AI 已为你安排今日学习顺序' : '🤖 AI 已为你安排今日学习顺序')
    : '';
  showLearnHead(true);
  renderLearn();
}

/* 学习头部（步骤条 + 上一步/下一步）在「复习阶段」隐藏 */
function showLearnHead(show) {
  const h = document.querySelector('.learn-head');
  if (h) h.style.display = show ? '' : 'none';
  const note = $('#learnNote'); if (note) note.style.display = show ? '' : 'none';
  $('#btnNextStep').style.display = show ? '' : 'none';
  $('#btnPrevWord').style.display = show ? '' : 'none';
}

/* ---------- 复习阶段（学习前先复习） ---------- */
function renderReviewPhase() {
  const box = $('#learnCard');
  if (!Learn.reviewQs.length || Learn.reviewIdx >= Learn.reviewQs.length) { startLearnAfterReview(); return; }
  const q = Learn.reviewQs[Learn.reviewIdx];
  Learn.locked = false;
  const total = Learn.reviewQs.length;
  box.innerHTML = '';
  box.appendChild(el(`
    <div>
      <div class="quiz-bar">
        <span>📅 先复习 · 第 ${Learn.reviewIdx + 1} / ${total} 题</span>
        <span>✅ ${Learn.reviewRight} &nbsp; ❌ ${Learn.reviewWrong}</span>
      </div>
      <div class="progress-bar" style="height:14px;margin-bottom:20px">
        <div class="progress-fill" style="width:${Learn.reviewIdx / total * 100}%"></div>
      </div>
      <div class="quiz-hint">学习前先复习一下这几个字吧～</div>
      <div class="quiz-stem">
        <div class="quiz-hint">${esc(q.hint)}</div>
        <div class="${q.type === 'pinyin2char' ? 'quiz-pinyin' : 'quiz-char'}" id="stem">${q.type !== 'pinyin2char' ? `<span class="stem-emo">${charEmoji(q.char)}</span>` : ''}${esc(q.stem)}</div>
      </div>
      <div class="opt-grid" id="opts">
        ${q.options.map(o => `<div class="opt" data-v="${esc(o)}">${esc(o)}<span class="opt-spk" title="读一读">🔊</span></div>`).join('')}
      </div>
      <div style="margin-top:18px;text-align:center">
        <button class="btn btn-ghost btn-mini" id="skipReview">跳过复习，直接学新字 →</button>
      </div>
    </div>`));
  $('#stem', box).onclick = () => speak(q.char);
  if (q.type !== 'pinyin2char') entrySpeak(q.char); else entrySpeak(q.stem);
  $$('.opt', box).forEach(o => {
    o.onclick = () => answerReviewPhase(o, q);
    const spk = o.querySelector('.opt-spk');
    if (spk) spk.onclick = (e) => { e.stopPropagation(); speak(o.dataset.v); };
  });
  $('#skipReview', box).onclick = () => startLearnAfterReview();
}

async function answerReviewPhase(node, q) {
  if (Learn.locked) return;
  Learn.locked = true;
  const ok = node.dataset.v === q.answer;
  node.classList.add(ok ? 'right' : 'wrong');
  if (ok) { Learn.reviewRight++; speak('答对了'); }
  else {
    Learn.reviewWrong++; Learn.reviewWrongChars.push(q.char);
    $$('.opt').forEach(o => { if (o.dataset.v === q.answer) o.classList.add('right'); });
    speak(q.char + '，' + q.pinyin, 0.65);
  }
  const r = await apiPost('/api/review/answer', { word_id: q.word_id, correct: ok });
  setReward(r);
  checkMedals();
  setTimeout(() => { Learn.reviewIdx++; renderReviewPhase(); }, ok ? 620 : 1600);
}

function startLearnAfterReview() {
  if (Learn.reviewWrongChars.length) {
    toast('复习完成，' + Learn.reviewWrongChars.length + ' 个字要多练练～');
  }
  Learn.phase = 'learn';
  showLearnHead(true);
  loadLearnMain();
}

/* ---------- 学习阶段（今日新字：认字→跟读→组词→描红） ---------- */
/* 学完当日字后，自动推荐"继续往后学"：similar=智能相似推荐，random=随机推荐 */
async function appendMore(mode, n) {
  n = n || 8;
  if (mode === 'ai') toast('🤖 AI 分析中…');
  const d = await apiGet('/api/learn/more', { mode, n });
  if (!d.words || !d.words.length) { toast('暂时没有更多可推荐的字啦～'); return; }
  const start = Learn.words.length;
  Learn.words = Learn.words.concat(d.words);
  $('#learnTotal').textContent = Learn.words.length;
  Learn.idx = start; Learn.step = 0;
  Learn.note = mode === 'random'
    ? ('🎲 随机推荐 ' + d.words.length + ' 个字，接着学吧！')
    : ('🤖 ' + (d.engine === 'deepseek' ? 'DeepSeek AI ' : '智能 ') + '推荐 ' + d.words.length + ' 个相关字：和今天学的字相近');
  renderLearn();
}

function renderLearn() {
  const w = Learn.words[Learn.idx];
  const box = $('#learnCard');
  const noteEl = $('#learnNote');
  if (Learn.note) { noteEl.style.display = ''; noteEl.textContent = Learn.note; }
  else noteEl.style.display = 'none';
  if (!w) {
    noteEl.style.display = 'none';
    $('#btnNextStep').style.display = 'none';
    const dailyDone = Learn.words.length > 0 && Learn.words.every(x => Learn.doneIds.has(x.id));
    box.innerHTML = `<div class="result-big">
        <div class="result-emoji">${dailyDone ? '🎉' : '🌟'}</div>
        <div class="result-title">${dailyDone ? '今日汉字都学完啦！' : '这一批字都学完啦！'}</div>
        <p style="color:var(--ink-soft);font-size:18px">${dailyDone
          ? '今天的目标已经达成，你超棒！可以继续往后学新字，或者去游戏乐园奖励一下自己～'
          : '还想多学一点？下面是为你推荐的相似字 / 随机字～'}</p>
        <div style="margin-top:18px;display:flex;gap:14px;justify-content:center;flex-wrap:wrap">
          <button class="btn btn-primary" onclick="appendMore('ai',8)">🤖 AI 推荐新字继续学</button>
          <button class="btn btn-blue" onclick="loadLearn()">🔁 再复习一遍</button>
          <button class="btn btn-green" onclick="go('game')">🎮 玩游戏去</button>
        </div></div>`;
    return;
  }
  $('#btnNextStep').style.display = '';
  $('#learnIdx').textContent = Learn.idx + 1;
  $$('.step').forEach((s, i) => {
    s.classList.toggle('active', i === Learn.step);
    s.classList.toggle('done', i < Learn.step);
  });

  const steps = [stepRead, stepFollow, stepWords, stepTrace];
  // 每字开始学习时重置掌握度采集
  if (!Learn.mastery || Learn.mastery._wid !== w.id) {
    Learn.mastery = { _wid: w.id, recog: 0, read: 0, word: 0, trace: 0, done: {} };
  }
  box.innerHTML = '';
  steps[Learn.step](box, w);
  $('#btnNextStep').textContent = Learn.step === 3 ? '学会啦，下一个 ✓' : '下一步 →';
  $('#btnPrevWord').disabled = Learn.idx === 0 && Learn.step === 0;
}

/* --- 第1步：认字 --- */
function stepRead(box, w) {
  const emoji = charEmoji(w.char);
  box.appendChild(el(`
    <div class="learn-row">
      <div>
        <div class="big-char pop" id="bigChar">${esc(w.char)}</div>
      </div>
      <div style="text-align:center">
        <div class="pinyin-big">${esc(w.pinyin)}</div>
        <div class="char-meta">${esc(w.lesson || '')} · ${w.grade}年级</div>
        <div class="pic-slot">
          ${emoji
            ? `<div class="emo big-emo">${emoji}</div><div class="pic-cap">「${esc(w.char)}」像这样～</div>`
            : `<div class="emo">🌱</div><div class="pic-cap">配图待补充</div>`}
        </div>
        <div class="speak-hint">👆 点大字听发音</div>
      </div>
    </div>`));
  box.insertAdjacentHTML('beforeend', `
    <div class="mastery-row">
      <button class="btn btn-green btn-mastery" id="btnRecog">✅ 我认识这个字</button>
    </div>`);
  const bc = $('#bigChar', box);
  bc.onclick = () => { bc.classList.remove('pop'); void bc.offsetWidth; bc.classList.add('pop'); speak(w.char); };
  $('#btnRecog', box).onclick = () => {
    if (Learn.mastery.done.recog) return;
    Learn.mastery.done.recog = true; Learn.mastery.recog = 30;
    const b = $('#btnRecog', box); b.disabled = true; b.textContent = '✅ 认识啦 +30';
    toast('认字 ✓ +30');
  };
  entrySpeak(w.char);
}

/* --- 第2步：跟读 --- */
function stepFollow(box, w) {
  box.appendChild(el(`
    <div style="text-align:center">
      <div class="pinyin-big" style="font-size:46px">${esc(w.pinyin)}</div>
      <div class="big-char" id="bigChar2" style="margin:10px auto">${esc(w.char)}</div>
      <div style="display:flex;gap:14px;justify-content:center;margin-top:18px;flex-wrap:wrap">
        <button class="btn btn-blue" id="btnPlay1">${svgIcon('sound',20)} 听一听</button>
        <button class="btn btn-yellow" id="btnPlay3">${svgIcon('slow',20)} 慢速三遍</button>
      </div>
      <div class="speak-hint">跟着念一遍：<b>${esc(w.char)}</b>，${esc(w.pinyin)}</div>
    </div>`));
  box.insertAdjacentHTML('beforeend', `
    <div class="mastery-row">
      <button class="btn btn-green btn-mastery" id="btnReadSelf">🗣️ 我会读啦</button>
    </div>`);
  $('#bigChar2', box).onclick = () => speak(w.char);
  $('#btnPlay1', box).onclick = () => speak(w.char);
  $('#btnPlay3', box).onclick = () => {
    let n = 0;
    const t = setInterval(() => { speak(w.char, 0.6); if (++n >= 3) clearInterval(t); }, 1300);
    speak(w.char, 0.6);
  };
  $('#btnReadSelf', box).onclick = () => {
    if (Learn.mastery.done.read) return;
    Learn.mastery.done.read = true; Learn.mastery.read = 25;
    const b = $('#btnReadSelf', box); b.disabled = true; b.textContent = '🗣️ 会读啦 +25';
    toast('跟读 ✓ +25');
  };
  entrySpeak(w.char);
}

/* --- 第3步：组词 --- */
function stepWords(box, w) {
  const words = [w.word1, w.word2].filter(Boolean);
  box.appendChild(el(`
    <div style="text-align:center">
      <div class="quiz-hint">「${esc(w.char)}」可以组成这些词：</div>
      <div class="word-chips">
        ${words.map(x => `<div class="word-chip" data-w="${esc(x)}">${esc(x)}</div>`).join('')}
      </div>
      <div class="speak-hint">👆 点词语听读音，试着说一句话～</div>
      <div style="margin-top:16px"><button class="btn btn-blue" id="btnReadAll">🔊 全部读一遍</button></div>
    </div>`));
  box.insertAdjacentHTML('beforeend', `
    <div class="mastery-row">
      <button class="btn btn-green btn-mastery" id="btnWordSelf">🧩 我会组词啦</button>
    </div>`);
  $$('.word-chip', box).forEach(c => c.onclick = () => speak(c.dataset.w));
  $('#btnReadAll', box).onclick = () => {
    words.forEach((x, i) => setTimeout(() => entrySpeak(x), i * 1400));
  };
  $('#btnWordSelf', box).onclick = () => {
    if (Learn.mastery.done.word) return;
    Learn.mastery.done.word = true; Learn.mastery.word = 25;
    const b = $('#btnWordSelf', box); b.disabled = true; b.textContent = '🧩 会组词啦 +25';
    toast('组词 ✓ +25');
  };
  if (words[0]) entrySpeak(words[0]);
}

/* --- 第4步：描红 --- */
function stepTrace(box, w) {
  box.appendChild(el(`
    <div class="trace-wrap">
      <div class="trace-head">
        <span class="trace-char">${esc(w.char)}</span>
        <span class="trace-py">${esc(w.pinyin)}</span>
      </div>
      <div class="trace-box">
        <div class="trace-grid">
          <svg class="trace-diag" viewBox="0 0 100 100" preserveAspectRatio="none">
            <line x1="0" y1="0" x2="100" y2="100" stroke="#FFD9E2" stroke-width=".6" stroke-dasharray="3 2"/>
            <line x1="100" y1="0" x2="0" y2="100" stroke="#FFD9E2" stroke-width=".6" stroke-dasharray="3 2"/>
          </svg>
          <div class="trace-ghost" id="ghost">${esc(w.char)}</div>
          <div id="hwBox" style="position:absolute;inset:0;display:none"></div>
        </div>
        <canvas id="traceCanvas" width="300" height="300"></canvas>
        <div class="trace-guide" id="traceGuide">
          <svg class="trace-finger" viewBox="0 0 80 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <g fill="#FFD9A8" stroke="#E89B4A" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
              <path d="M8 40 C4 38 4 30 9 29 L40 26 C46 25 50 29 49 34 L48 44 C48 50 41 51 36 47 L20 46 C12 45 11 42 8 40 Z"/>
              <path d="M20 47 C26 52 38 53 46 49 C52 46 52 38 46 38 C44 42 39 42 36 38"/>
            </g>
          </svg>
          <div class="trace-bubble">从这里开始描～</div>
        </div>
      </div>
      <div class="trace-btns">
        <button class="btn btn-yellow btn-trace" id="btnStroke">${svgIcon('pen',18)} 笔顺演示</button>
        <button class="btn btn-ghost btn-trace" id="btnClear">${svgIcon('trash',18)} 擦干净</button>
        <button class="btn btn-blue btn-trace" id="btnSpeakT">${svgIcon('sound',18)} 读一读</button>
      </div>
    </div>`));
  box.insertAdjacentHTML('beforeend', `
    <div class="mastery-row">
      <button class="btn btn-green btn-mastery" id="btnTraceSelf">✍️ 我写完啦</button>
    </div>`);

  // 描红画布
  const cv = $('#traceCanvas', box), ctx = cv.getContext('2d');
  ctx.lineWidth = 16; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.strokeStyle = '#5B7DB1';
  let drawing = false;
  const pos = e => {
    const r = cv.getBoundingClientRect();
    const p = e.touches ? e.touches[0] : e;
    return [(p.clientX - r.left) * cv.width / r.width, (p.clientY - r.top) * cv.height / r.height];
  };
  const start = e => {
    drawing = true; ctx.beginPath(); ctx.moveTo(...pos(e)); e.preventDefault();
    const g = document.getElementById('traceGuide'); if (g) g.classList.add('hide');
  };
  const move = e => { if (!drawing) return; ctx.lineTo(...pos(e)); ctx.stroke(); e.preventDefault(); };
  const end = () => { drawing = false; };
  cv.addEventListener('mousedown', start); cv.addEventListener('mousemove', move);
  window.addEventListener('mouseup', end);
  cv.addEventListener('touchstart', start); cv.addEventListener('touchmove', move);
  cv.addEventListener('touchend', end);

  $('#btnClear', box).onclick = () => { ctx.clearRect(0, 0, cv.width, cv.height); const g = document.getElementById('traceGuide'); if (g) g.classList.remove('hide'); };
  $('#btnSpeakT', box).onclick = () => speak(w.char);
  $('#btnStroke', box).onclick = () => { playStroke(w.char); const g = document.getElementById('traceGuide'); if (g) g.classList.add('hide'); };
  $('#btnTraceSelf', box).onclick = () => {
    if (Learn.mastery.done.trace) return;
    Learn.mastery.done.trace = true; Learn.mastery.trace = 20;
    const b = $('#btnTraceSelf', box); b.disabled = true; b.textContent = '✍️ 写完啦 +20';
    toast('描红 ✓ +20');
  };
  entrySpeak('照着描一遍吧');
}

/* 笔顺演示：优先真实笔顺动画，离线降级为「从上到下渐显」示意 */
function playStroke(char) {
  const hwBox = $('#hwBox'), ghost = $('#ghost');
  if (HW_READY && window.HanziWriter) {
    ghost.style.display = 'none';
    hwBox.style.display = 'block';
    hwBox.innerHTML = '';
    const writer = HanziWriter.create(hwBox, char, {
      width: 300, height: 300, padding: 12,
      strokeColor: '#5B7DB1', radicalColor: '#FF8FAE',
      showOutline: true, strokeAnimationSpeed: 1, delayBetweenStrokes: 260,
      charDataLoader: (c, onC, onErr) => {
        fetch(`https://cdn.jsdelivr.net/npm/hanzi-writer-data@2.0.1/${encodeURIComponent(c)}.json`)
          .then(r => r.json()).then(onC).catch(onErr);
      },
      onLoadCharDataError: () => { hwBox.style.display = 'none'; ghost.style.display = 'flex'; fadeStroke(); }
    });
    writer.animateCharacter();
  } else {
    fadeStroke();
  }
  function fadeStroke() {
    ghost.style.transition = 'none';
    ghost.style.clipPath = 'inset(0 0 100% 0)';
    ghost.style.color = '#9FB8D8';
    requestAnimationFrame(() => {
      ghost.style.transition = 'clip-path 1.8s linear';
      ghost.style.clipPath = 'inset(0 0 0% 0)';
    });
    setTimeout(() => { ghost.style.color = ''; ghost.style.clipPath = ''; ghost.style.transition = ''; }, 2600);
  }
}

/* --- 步骤推进 --- */
function masteryResult() {
  const m = Learn.mastery || {};
  const score = (m.recog || 0) + (m.read || 0) + (m.word || 0) + (m.trace || 0);
  // 阈值：≥80 掌握 ✅ / 40-79 学习中 🔶 / <40 薄弱 🔴（与 api 端一致）
  const level = score >= 80 ? 'mastered' : (score >= 40 ? 'learning' : 'weak');
  return { score, level, recog: m.recog || 0, read: m.read || 0, word: m.word || 0, trace: m.trace || 0 };
}

async function nextStep() {
  stopAllSpeech();   // 点「下一步」立即打断上一句朗读
  if (Learn.step < 3) { Learn.step++; renderLearn(); return; }
  const w = Learn.words[Learn.idx];
  if (w && !Learn.doneIds.has(w.id)) {
    // 计算掌握度并传给后端（记录是否掌握/薄弱，影响后续复习排序）
    const ms = masteryResult();
    const r = await apiPost('/api/learn/finish', { word_id: w.id, wrong: 0, mastery: ms.score, level: ms.level });
    Learn.doneIds.add(w.id);
    setReward(r);
    const levelTxt = ms.level === 'mastered' ? '✅ 掌握' : (ms.level === 'learning' ? '🔶 学习中' : '🔴 需加强');
    toast(`👍 ${levelTxt}（${ms.score}分）+2分`);
    checkMedals();
  }
  if (Learn.idx >= Learn.words.length - 1) {
    const r = await apiPost('/api/learn/day-complete', {});
    setReward(r);
    confetti(90);
    speak('太棒了，今天的字全部学完');
    Learn.idx = Learn.words.length; renderLearn();
    refreshHome();
    modal(`<div class="result-big">
      ${cartoonMedal()}
      <div class="result-title">今日学习完成！</div>
      <p>你学会了 <b>${Learn.words.length}</b> 个新字，获得 ⭐1 颗星星和 🍬10 积分</p>
      <p style="color:var(--ink-soft);font-size:16px">游戏乐园已解锁，去玩 3 分钟吧～</p>
      <div class="modal-foot" style="justify-content:center">
        <button class="btn btn-primary" onclick="closeModal();appendMore('ai',8)">🤖 AI 继续往后学 →</button>
        <button class="btn btn-green" onclick="closeModal();go('game')">🎮 去玩游戏</button>
        <button class="btn btn-ghost" onclick="closeModal()">待会儿</button>
      </div></div>`);
    return;
  }
  Learn.idx++; Learn.step = 0; renderLearn(); refreshHome();
}

function prevWord() {
  stopAllSpeech();   // 点「上一个」立即打断上一句朗读
  if (Learn.step > 0) { Learn.step--; }
  else if (Learn.idx > 0) { Learn.idx--; Learn.step = 3; }
  renderLearn();
}
