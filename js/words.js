/* ============ 模块4：词库管理 ============ */
const Words = { grade: 'all', q: '', list: [] };

VIEW_INIT.words = loadWords;

async function loadWords() {
  const d = await apiGet('/api/words', { grade: Words.grade, q: Words.q, limit: 2000 });
  Words.list = d.words;
  $('#wordsTotal').textContent = `共 ${d.total} 字`;

  const sel = $('#wGrade');
  if (!sel.dataset.filled) {
    sel.innerHTML = '<option value="all">全部年级</option>' +
      d.grades.map(g => `<option value="${g.grade}">${g.grade}年级（${g.count}字）</option>`).join('');
    sel.dataset.filled = '1';
    sel.value = Words.grade;
  }

  $('#wordsTable').innerHTML = `
    <thead><tr>
      <th style="width:70px">汉字</th><th style="width:110px">拼音</th>
      <th>组词1</th><th>组词2</th><th style="width:70px">年级</th>
      <th style="width:130px">课文</th><th style="width:110px">状态</th><th style="width:100px">操作</th>
    </tr></thead>
    <tbody>${d.words.map(w => `<tr>
      <td class="cchar">${esc(w.char)}</td>
      <td>${esc(w.pinyin)}</td>
      <td>${esc(w.word1)}</td>
      <td>${esc(w.word2)}</td>
      <td>${w.grade}</td>
      <td style="font-size:14px;color:var(--ink-soft)">${esc(w.lesson)}</td>
      <td>${w.is_weak ? '<span class="tag weak">薄弱</span>'
        : w.stage ? `<span class="tag">已学·${w.stage}阶</span>`
          : '<span class="tag new">未学</span>'}</td>
      <td><span class="link" data-edit="${w.id}">编辑</span>
          <span class="link del" data-del="${w.id}">删除</span></td>
    </tr>`).join('')}</tbody>`;

  $$('[data-edit]').forEach(b => b.onclick = () => editWord(+b.dataset.edit));
  $$('[data-del]').forEach(b => b.onclick = () => delWord(+b.dataset.del));
}

function editWord(id) {
  const w = id ? Words.list.find(x => x.id === id) : { char: '', pinyin: '', word1: '', word2: '', grade: 1, lesson: '' };
  modal(`<h3>${id ? '编辑汉字' : '新增汉字'}</h3>
    <div class="form-row"><label>汉字</label><input class="input" id="fChar" maxlength="1" value="${esc(w.char)}" style="width:80px;font-family:var(--kai);font-size:26px"></div>
    <div class="form-row"><label>拼音</label><input class="input" id="fPinyin" value="${esc(w.pinyin)}" placeholder="如 tiān"></div>
    <div class="form-row"><label>组词1</label><input class="input" id="fW1" value="${esc(w.word1)}"></div>
    <div class="form-row"><label>组词2</label><input class="input" id="fW2" value="${esc(w.word2)}"></div>
    <div class="form-row"><label>年级</label>
      <select class="input" id="fGrade">${[1, 2, 3, 4, 5, 6].map(g => `<option value="${g}" ${g == w.grade ? 'selected' : ''}>${g}年级</option>`).join('')}</select>
    </div>
    <div class="form-row"><label>课文编号</label><input class="input" id="fLesson" value="${esc(w.lesson)}" placeholder="如 一上·识字1"></div>
    <div class="modal-foot">
      <button class="btn btn-ghost btn-mini" onclick="closeModal()">取消</button>
      <button class="btn btn-primary btn-mini" id="fSave">保存</button>
    </div>`);
  $('#fSave').onclick = async () => {
    const r = await apiPost('/api/words/save', {
      id: id || null, char: $('#fChar').value, pinyin: $('#fPinyin').value,
      word1: $('#fW1').value, word2: $('#fW2').value,
      grade: +$('#fGrade').value, lesson: $('#fLesson').value
    });
    if (!r.ok) return toast(r.msg || '保存失败');
    closeModal(); toast('已保存 ✓'); $('#wGrade').dataset.filled = ''; loadWords();
  };
}

async function delWord(id) {
  const w = Words.list.find(x => x.id === id);
  modal(`<h3>确认删除？</h3>
    <p style="font-size:19px">将删除「<b style="font-family:var(--kai);font-size:28px">${esc(w.char)}</b>」及其学习记录，此操作不可撤销。</p>
    <div class="modal-foot">
      <button class="btn btn-ghost btn-mini" onclick="closeModal()">取消</button>
      <button class="btn btn-mini" style="background:#FFD5D5;border-color:#FF9A9A" id="dOk">确认删除</button>
    </div>`);
  $('#dOk').onclick = async () => {
    await apiPost('/api/words/delete', { id });
    closeModal(); toast('已删除'); $('#wGrade').dataset.filled = ''; loadWords();
  };
}

function importWords() {
  modal(`<h3>📥 批量导入字表</h3>
    <p style="font-size:16px;color:var(--ink-soft);margin-bottom:10px">
      CSV 格式，每行一个字：<b>汉字,拼音,组词1,组词2,年级,课文</b><br>
      可直接从 Excel 复制粘贴（导出为 CSV 后用记事本打开复制）。导入时自动按汉字去重。
    </p>
    <textarea id="impText" placeholder="天,tiān,天空,天气,1,一上·识字1&#10;地,dì,大地,土地,1,一上·识字1"></textarea>
    <div class="form-row" style="margin-top:12px">
      <label>重复字处理</label>
      <select class="input" id="impMode">
        <option value="skip">跳过（保留原有）</option>
        <option value="update">覆盖更新</option>
      </select>
      <input type="file" id="impFile" accept=".csv,.txt" class="input" style="padding:6px">
    </div>
    <div class="modal-foot">
      <button class="btn btn-ghost btn-mini" onclick="closeModal()">取消</button>
      <button class="btn btn-primary btn-mini" id="impOk">开始导入</button>
    </div>`);
  $('#impFile').onchange = e => {
    const f = e.target.files[0]; if (!f) return;
    const fr = new FileReader();
    fr.onload = () => { $('#impText').value = fr.result; toast('已读取文件，点「开始导入」'); };
    fr.readAsText(f, 'utf-8');
  };
  $('#impOk').onclick = async () => {
    const text = $('#impText').value.trim();
    if (!text) return toast('请先粘贴内容或选择文件');
    const r = await apiPost('/api/words/import', { text, mode: $('#impMode').value });
    closeModal();
    toast(`导入完成：新增 ${r.added}，更新 ${r.updated}，跳过重复 ${r.skipped}`, 3200);
    $('#wGrade').dataset.filled = ''; loadWords(); refreshHome();
  };
}
