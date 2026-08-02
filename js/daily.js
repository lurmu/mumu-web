/* ============ 模块：每日练习（每天一组混合小测） ============
   从已学字里挑一组（优先「全部已学」，无则「今日该复习」）做听音选字 / 看字选音练习，
   复用复习题的问答 UI，独立状态不干扰智能复习。 */
const Daily = { qs: [], i: 0, right: 0, wrong: 0, locked: false, wrongChars: [] };

async function loadDaily() {
  const box = $('#view-daily');
  if (!box) return;
  box.innerHTML = '<div class="card"><div class="card-loading">正在准备今天的练习…</div></div>';
  let d = await apiGet('/api/review/due', { mode: 'all', limit: 8 }).catch(() => ({}));
  Daily.qs = (d && d.questions) || [];
  if (!Daily.qs.length) {
    d = await apiGet('/api/review/due', { mode: 'due', limit: 8 }).catch(() => ({}));
    Daily.qs = (d && d.questions) || [];
  }
  Daily.i = 0; Daily.right = 0; Daily.wrong = 0; Daily.wrongChars = []; Daily.locked = false;
  renderDaily(box);
}

function renderDaily(box) {
  if (!Daily.qs.length) {
    box.innerHTML = `<div class="result-big">
      <div class="result-emoji">🌈</div>
      <div class="result-title">今天还没有要练习的字</div>
      <p style="color:var(--ink-soft)">先去「今日学习」认识几个新字，明天就能来练习啦～</p>
      <div style="margin-top:18px"><button class="btn btn-primary" onclick="go('learn')">📖 去学习</button></div>
    </div>`;
    return;
  }
  if (Daily.i >= Daily.qs.length) return finishDaily(box);

  const q = Daily.qs[Daily.i];
  Daily.locked = false;
  const total = Daily.qs.length;
  box.innerHTML = `<div class="card" style="max-width:720px;margin:0 auto">
    <div class="quiz-bar"><span>每日练习 · 第 ${Daily.i + 1} / ${total} 题</span><span>✅ ${Daily.right} &nbsp; ❌ ${Daily.wrong}</span></div>
    <div class="progress-bar" style="height:14px;margin-bottom:18px"><div class="progress-fill" style="width:${Daily.i / total * 100}%"></div></div>
    <div class="quiz-stem">
      <div class="quiz-hint">${esc(q.hint)}</div>
      <div class="${q.type === 'pinyin2char' ? 'quiz-pinyin' : 'quiz-char'}" id="stem">${q.type !== 'pinyin2char' ? `<span class="stem-emo">${charEmoji(q.char)}</span>` : ''}${esc(q.stem)}</div>
    </div>
    <div class="opt-grid" id="opts">
      ${q.options.map(o => `<div class="opt" data-v="${esc(o)}">${esc(o)}<span class="opt-spk" title="读一读">🔊</span></div>`).join('')}
    </div>
  </div>`;
  $('#stem', box).onclick = () => speak(q.char);
  if (q.type !== 'pinyin2char') speak(q.char); else speak(q.stem);
  $$('.opt', box).forEach(o => {
    o.onclick = () => answerDaily(o, q);
    const spk = o.querySelector('.opt-spk');
    if (spk) spk.onclick = (e) => { e.stopPropagation(); speak(o.dataset.v); };
  });
}

async function answerDaily(node, q) {
  if (Daily.locked) return;
  Daily.locked = true;
  const box = $('#view-daily');
  const ok = node.dataset.v === q.answer;
  node.classList.add(ok ? 'right' : 'wrong');
  if (ok) { Daily.right++; speak('答对了'); }
  else {
    Daily.wrong++; Daily.wrongChars.push(q.char);
    $$('.opt', box).forEach(o => { if (o.dataset.v === q.answer) o.classList.add('right'); });
    speak(q.char + '，' + q.pinyin, 0.65);
  }
  const r = await apiPost('/api/review/answer', { word_id: q.word_id, correct: ok });
  setReward(r); checkMedals();
  setTimeout(() => { Daily.i++; renderDaily($('#view-daily')); }, ok ? 620 : 1600);
}

function finishDaily(box) {
  const total = Daily.qs.length;
  const rate = Math.round(Daily.right / total * 100);
  const emo = rate >= 90 ? '🌟' : rate >= 70 ? '😊' : '💪';
  box.innerHTML = `<div class="result-big">
    <div class="result-emoji">${emo}</div>
    <div class="result-title">今天的练习完成！</div>
    <div class="result-nums">
      <div class="result-num"><b>${total}</b><span>练习字数</span></div>
      <div class="result-num"><b style="color:#5FBF85">${Daily.right}</b><span>答对</span></div>
      <div class="result-num"><b style="color:#E38080">${Daily.wrong}</b><span>答错</span></div>
      <div class="result-num"><b>${rate}%</b><span>正确率</span></div>
    </div>
    ${Daily.wrongChars.length ? `<div><div class="quiz-hint">这些字要多练练：</div>
      <div class="chip-list">${Daily.wrongChars.map(c => `<span class="mini-char bad">${esc(c)}</span>`).join('')}</div></div>` : ''}
    <div style="margin-top:22px;display:flex;gap:12px;justify-content:center;flex-wrap:wrap">
      <button class="btn btn-blue" onclick="loadDaily()">🔁 再来一组</button>
      <button class="btn btn-green" onclick="go('home')">🏠 回首页</button>
    </div>
  </div>`;
  if (rate >= 90) confetti(60);
  refreshHome();
}

VIEW_INIT.daily = loadDaily;
