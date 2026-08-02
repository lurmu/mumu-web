/* ============ 模块2：智能复习（艾宾浩斯） ============ */
const Review = { qs: [], i: 0, right: 0, wrong: 0, mode: 'due', locked: false, wrongChars: [] };

VIEW_INIT.review = () => startReview(Review.mode);

async function startReview(mode) {
  Review.mode = mode;
  $$('.mode-btn').forEach(b => b.classList.toggle('active', b.dataset.mode === mode));
  $('#reviewCard').innerHTML = '<div class="card-loading">正在挑选要复习的字…</div>';
  const d = await apiGet('/api/review/due', { mode, limit: 15 });
  Review.qs = d.questions || [];
  Review.i = 0; Review.right = 0; Review.wrong = 0; Review.wrongChars = [];
  renderReview();
}

function renderReview() {
  const box = $('#reviewCard');
  if (!Review.qs.length) {
    const tips = {
      due: ['😴', '今天没有要复习的字', '先去「今日学习」认识新朋友吧！'],
      weak: ['💪', '薄弱库是空的', '说明你掌握得很棒，继续保持！'],
      all: ['📭', '还没有学过的字', '先去「今日学习」开个头吧～']
    }[Review.mode];
    box.innerHTML = `<div class="result-big"><div class="result-emoji">${tips[0]}</div>
      <div class="result-title">${tips[1]}</div><p style="color:var(--ink-soft)">${tips[2]}</p>
      <div style="margin-top:18px"><button class="btn btn-primary" onclick="go('learn')">📖 去学习</button></div></div>`;
    return;
  }
  if (Review.i >= Review.qs.length) return finishReview();

  const q = Review.qs[Review.i];
  Review.locked = false;
  const total = Review.qs.length;
  box.innerHTML = '';
  box.appendChild(el(`
    <div>
      <div class="quiz-bar">
        <span>第 ${Review.i + 1} / ${total} 题</span>
        <span>✅ ${Review.right} &nbsp; ❌ ${Review.wrong}</span>
      </div>
      <div class="progress-bar" style="height:14px;margin-bottom:20px">
        <div class="progress-fill" style="width:${Review.i / total * 100}%"></div>
      </div>
      <div class="quiz-stem">
        <div class="quiz-hint">${esc(q.hint)}</div>
        <div class="${q.type === 'pinyin2char' ? 'quiz-pinyin' : 'quiz-char'}" id="stem">${q.type !== 'pinyin2char' ? `<span class="stem-emo">${charEmoji(q.char)}</span>` : ''}${esc(q.stem)}</div>
      </div>
      <div class="opt-grid" id="opts">
        ${q.options.map(o => `<div class="opt" data-v="${esc(o)}">${esc(o)}<span class="opt-spk" title="读一读">🔊</span></div>`).join('')}
      </div>
    </div>`));
  $('#stem', box).onclick = () => speak(q.char);
  if (q.type !== 'pinyin2char') speak(q.char); else speak(q.stem);
  $$('.opt', box).forEach(o => {
    o.onclick = () => answerReview(o, q);
    const spk = o.querySelector('.opt-spk');
    if (spk) spk.onclick = (e) => { e.stopPropagation(); speak(o.dataset.v); };
  });
}

async function answerReview(node, q) {
  if (Review.locked) return;
  Review.locked = true;
  const ok = node.dataset.v === q.answer;
  node.classList.add(ok ? 'right' : 'wrong');
  if (ok) { Review.right++; speak('答对了'); }
  else {
    Review.wrong++; Review.wrongChars.push(q.char);
    $$('.opt').forEach(o => { if (o.dataset.v === q.answer) o.classList.add('right'); });
    speak(q.char + '，' + q.pinyin, 0.65);
  }
  const r = await apiPost('/api/review/answer', { word_id: q.word_id, correct: ok });
  setReward(r);
  checkMedals();
  setTimeout(() => { Review.i++; renderReview(); }, ok ? 620 : 1600);
}

function finishReview() {
  const total = Review.qs.length;
  const rate = Math.round(Review.right / total * 100);
  const emo = rate >= 90 ? '🌟' : rate >= 70 ? '😊' : '💪';
  $('#reviewCard').innerHTML = `
    <div class="result-big">
      <div class="result-emoji">${emo}</div>
      <div class="result-title">复习完成！</div>
      <div class="result-nums">
        <div class="result-num"><b>${total}</b><span>复习字数</span></div>
        <div class="result-num"><b style="color:#5FBF85">${Review.right}</b><span>答对</span></div>
        <div class="result-num"><b style="color:#E38080">${Review.wrong}</b><span>答错</span></div>
        <div class="result-num"><b>${rate}%</b><span>正确率</span></div>
      </div>
      ${Review.wrongChars.length ? `<div><div class="quiz-hint">这些字要多练练：</div>
        <div class="chip-list">${Review.wrongChars.map(c => `<span class="mini-char bad">${esc(c)}</span>`).join('')}</div></div>` : ''}
      <div style="margin-top:22px;display:flex;gap:12px;justify-content:center;flex-wrap:wrap">
        <button class="btn btn-blue" onclick="startReview('${Review.mode}')">🔁 再来一组</button>
        <button class="btn btn-yellow" onclick="startReview('weak')">💪 练薄弱字</button>
        <button class="btn btn-green" onclick="go('game')">🎮 玩游戏</button>
      </div>
    </div>`;
  if (rate >= 90) confetti(60);
  refreshHome();
}
