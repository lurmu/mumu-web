/* ============ 模块3：识字量测试 ============ */
const Exam = { qs: [], i: 0, items: [], locked: false, count: 20, grade: 'all' };

VIEW_INIT.exam = examHome;

async function examHome() {
  const h = await apiGet('/api/exam/history');
  const recs = h.records || [];
  $('#examCard').innerHTML = '';
  $('#examCard').appendChild(el(`
    <div>
      <div class="card-head"><h2>🏅 识字量测试</h2><span style="color:var(--ink-soft)">随时可测，看看认识多少字</span></div>
      <div class="form-row"><label>测试范围</label>
        <select class="input" id="exGrade">
          <option value="all">全部年级</option>
          <option value="1">一年级</option><option value="2">二年级</option>
          <option value="3">三年级</option><option value="4">四年级</option>
          <option value="5">五年级</option><option value="6">六年级</option>
        </select>
        <label style="min-width:60px">题量</label>
        <select class="input" id="exCount">
          <option value="10">10 题（快速）</option>
          <option value="20" selected>20 题（推荐）</option>
          <option value="30">30 题</option>
          <option value="50">50 题（精准）</option>
        </select>
        <button class="btn btn-primary" id="btnExamStart">开始测试 →</button>
      </div>
      <div style="background:var(--yellow-l);border:2px solid var(--yellow);border-radius:18px;padding:14px 20px;font-size:16px;color:var(--ink-soft)">
        💡 测试采用<b>随机抽样</b>：从词库里随机抽题，按各年级正确率推算总识字量，题量越大越准。
      </div>
      ${recs.length ? `
      <div style="margin-top:26px">
        <div class="card-head"><h2 style="font-size:22px">📈 识字量成长曲线</h2><span style="color:var(--ink-soft)">共 ${recs.length} 次测试</span></div>
        <canvas class="chart" id="growthChart"></canvas>
        <div class="legend"><span><i style="background:#FF8FAE"></i>估算识字量</span><span><i style="background:#78BFE6"></i>正确率(%)</span></div>
        <div class="table-wrap" style="margin-top:16px;max-height:260px">
          <table class="wtable">
            <thead><tr><th>日期</th><th>题量</th><th>答对</th><th>正确率</th><th>估算识字量</th><th>薄弱字</th></tr></thead>
            <tbody>${recs.map(r => `<tr>
              <td>${esc(r.date)}</td><td>${r.total_words}</td><td>${r.correct_words}</td>
              <td>${r.total_words ? Math.round(r.correct_words / r.total_words * 100) : 0}%</td>
              <td><b>${r.estimated_vocab}</b> 字</td>
              <td style="font-family:var(--kai);font-size:19px">${esc((r.weak_chars || '').slice(0, 14))}</td>
            </tr>`).join('')}</tbody>
          </table>
        </div>
      </div>` : ''}
    </div>`));

  $('#btnExamStart').onclick = () => {
    Exam.count = +$('#exCount').value;
    Exam.grade = $('#exGrade').value;
    startExam();
  };

  if (recs.length) {
    const asc = recs.slice().reverse();
    setTimeout(() => drawLineChart($('#growthChart'),
      asc.map(r => r.date.slice(5)),
      [
        { data: asc.map(r => r.estimated_vocab), color: '#FF8FAE', fill: 'rgba(255,179,199,.25)' },
        { data: asc.map(r => r.total_words ? Math.round(r.correct_words / r.total_words * 100) : 0), color: '#78BFE6' }
      ]), 50);
  }
}

async function startExam() {
  $('#examCard').innerHTML = '<div class="card-loading">正在出题…</div>';
  const d = await apiGet('/api/exam/quiz', { count: Exam.count, grade: Exam.grade, weak: 1 });
  Exam.qs = d.questions || [];
  Exam.i = 0; Exam.items = [];
  if (!Exam.qs.length) { $('#examCard').innerHTML = '<div class="card-loading">词库为空，请先在「词库」里导入字表</div>'; return; }
  renderExam();
}

function renderExam() {
  if (Exam.i >= Exam.qs.length) return submitExam();
  const q = Exam.qs[Exam.i];
  Exam.locked = false;
  const box = $('#examCard');
  box.innerHTML = '';
  box.appendChild(el(`
    <div>
      <div class="quiz-bar">
        <span>第 ${Exam.i + 1} / ${Exam.qs.length} 题 · ${q.grade}年级</span>
        <span><button class="btn btn-mini btn-ghost" id="btnQuit">退出测试</button></span>
      </div>
      <div class="progress-bar" style="height:14px;margin-bottom:22px">
        <div class="progress-fill" style="width:${Exam.i / Exam.qs.length * 100}%"></div>
      </div>
      <div class="quiz-stem">
        <div class="quiz-hint">${esc(q.hint)}</div>
        <div class="${q.type === 'pinyin2char' ? 'quiz-pinyin' : 'quiz-char'}">${q.type !== 'pinyin2char' ? `<span class="stem-emo">${charEmoji(q.char)}</span>` : ''}${esc(q.stem)}</div>
      </div>
      <div class="opt-grid" id="opts">
        ${q.options.map(o => `<div class="opt" data-v="${esc(o)}">${esc(o)}<span class="opt-spk" title="读一读">🔊</span></div>`).join('')}
      </div>
      <div style="text-align:center;margin-top:18px">
        <button class="btn btn-ghost btn-mini" id="btnSkip">不认识，跳过 →</button>
      </div>
    </div>`));
  $('#btnQuit', box).onclick = examHome;
  $('#btnSkip', box).onclick = () => pickExam(null, q, false);
  $$('.opt', box).forEach(o => {
    o.onclick = () => pickExam(o, q, o.dataset.v === q.answer);
    const spk = o.querySelector('.opt-spk');
    if (spk) spk.onclick = (e) => { e.stopPropagation(); speak(o.dataset.v); };
  });
  // 朗读题干（问题 + 内容），统一用豆包童声（菜单进入时自动抑制，仅读菜单名）
  entrySpeak(q.hint + ' ' + q.stem);
}

function pickExam(node, q, ok) {
  if (Exam.locked) return;
  stopAllSpeech();   // 选中答案立即打断上一句朗读
  Exam.locked = true;
  if (node) node.classList.add(ok ? 'right' : 'wrong');
  Exam.items.push({ word_id: q.word_id, correct: ok });
  setTimeout(() => { Exam.i++; renderExam(); }, node ? 380 : 120);
}

async function submitExam() {
  $('#examCard').innerHTML = '<div class="card-loading">正在生成报告…</div>';
  const r = await apiPost('/api/exam/submit', { items: Exam.items });
  checkMedals();
  const emo = r.rate >= 90 ? '🏆' : r.rate >= 70 ? '🌟' : r.rate >= 50 ? '😊' : '💪';
  const gd = Object.entries(r.grade_detail || {}).sort((a, b) => a[0] - b[0]);
  $('#examCard').innerHTML = `
    <div class="result-big">
      <div class="result-emoji">${emo}</div>
      <div class="result-title">测试报告</div>
      <div class="result-nums">
        <div class="result-num"><b style="color:#FF8FAE">${r.estimated_vocab}</b><span>估算识字量(字)</span></div>
        <div class="result-num"><b>${r.total}</b><span>测试题量</span></div>
        <div class="result-num"><b style="color:#5FBF85">${r.correct}</b><span>答对</span></div>
        <div class="result-num"><b>${r.rate}%</b><span>正确率</span></div>
      </div>
    </div>
    <div style="margin-top:10px">
      <h3 style="font-size:22px;margin-bottom:12px">各年级掌握度</h3>
      ${gd.map(([g, v]) => `
        <div class="bar-row">
          <span class="bl">${esc(v.name)}</span>
          <span class="bar-track"><span class="bar-in" style="width:${v.rate}%"></span></span>
          <span class="bv">${v.correct}/${v.total} · ${v.rate}%</span>
        </div>`).join('')}
    </div>
    ${r.weak_chars.length ? `<div style="margin-top:18px">
      <h3 style="font-size:22px;margin-bottom:10px">需要加强的字（已加入薄弱库）</h3>
      <div class="chip-list" style="justify-content:flex-start">
        ${r.weak_chars.map(c => `<span class="mini-char bad">${esc(c)}</span>`).join('')}</div>
    </div>` : ''}
    <div style="margin-top:24px;display:flex;gap:12px;justify-content:center;flex-wrap:wrap">
      <button class="btn btn-yellow" onclick="go('learn')">💪 立刻练薄弱字</button>
      <button class="btn btn-blue" onclick="examHome()">📈 查看成长曲线</button>
    </div>`;
  if (r.rate >= 80) confetti(80);
  speak(`你的识字量大约是 ${r.estimated_vocab} 个字`);
  refreshHome();
}
