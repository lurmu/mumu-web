/* ============ 模块：姓名描红（写一写自己的名字） ============
   复用 learn.js 的描红画布与笔顺演示（playStroke），让孩子一笔一划把名字描出来。
   姓名来源：优先用设置里的 child_name，其次用账号昵称；为空则先让小朋友写下名字。 */
const NameMod = { current: '', chars: [], idx: 0 };

function nameGet() {
  const s = (App.state && App.state.settings) || {};
  return (s.child_name && s.child_name !== '小朋友') ? s.child_name
       : (Account.current() && Account.current().name) || '';
}

function loadName() {
  const box = $('#view-name');
  if (!box) return;
  const cur = nameGet();
  if (!cur) { renderNameSetup(box); return; }
  NameMod.current = cur;
  NameMod.chars = Array.from(cur).filter(c => /\S/.test(c)).slice(0, 6);
  NameMod.idx = 0;
  renderNameTrace(box);
}

function renderNameSetup(box) {
  box.innerHTML = `<div class="card" style="max-width:520px;margin:0 auto;text-align:center">
    <div class="card-head" style="justify-content:center"><h2>✏️ 姓名描红</h2></div>
    <p style="color:var(--ink-soft)">先写下你的名字，再跟着一笔一划描一描吧～</p>
    <input class="input" id="nameInput" maxlength="6" placeholder="例如：小明"
      style="font-size:26px;text-align:center;letter-spacing:6px;max-width:240px;margin:12px auto;display:block"
      value="${esc(nameGet())}" />
    <button class="btn btn-primary btn-lg" id="nameStart">开始描写 ✨</button>
  </div>`;
  const inp = $('#nameInput', box);
  setTimeout(() => inp && inp.focus(), 50);
  $('#nameStart', box).onclick = async () => {
    const v = inp.value.trim();
    if (!v) { toast('请先写一下名字哦～'); return; }
    try { await apiPost('/api/settings/save', { child_name: v }); } catch (e) {}
    App.state.settings.child_name = v;
    NameMod.current = v;
    NameMod.chars = Array.from(v).filter(c => /\S/.test(c)).slice(0, 6);
    NameMod.idx = 0;
    renderNameTrace(box);
  };
}

function renderNameTrace(box) {
  box.innerHTML = `<div class="card" style="max-width:560px;margin:0 auto">
    <div class="card-head" style="justify-content:space-between"><h2>✏️ 姓名描红</h2>
      <span id="nameStep" style="color:var(--ink-soft)"></span></div>
    <div class="name-preview" id="namePreview"></div>
    <div id="nameTraceHost"></div>
    <div class="name-nav">
      <button class="btn btn-ghost" id="namePrev">← 上一个</button>
      <button class="btn btn-primary" id="nameNext">下一个 →</button>
    </div>
  </div>`;
  $('#namePreview', box).innerHTML = NameMod.chars.map((c, i) =>
    `<span class="name-char ${i === NameMod.idx ? 'on' : ''}" id="np${i}">${esc(c)}</span>`).join('');
  $('#nameStep', box).textContent = `${NameMod.idx + 1} / ${NameMod.chars.length}`;
  $('#nameNext', box).textContent = (NameMod.idx < NameMod.chars.length - 1) ? '下一个 →' : '完成 🎉';
  renderNameChar($('#nameTraceHost', box));
  $('#namePrev', box).onclick = () => { if (NameMod.idx > 0) { NameMod.idx--; refreshNameTrace(box); } };
  $('#nameNext', box).onclick = () => {
    if (NameMod.idx < NameMod.chars.length - 1) { NameMod.idx++; refreshNameTrace(box); }
    else finishName(box);
  };
}

function refreshNameTrace(box) {
  NameMod.chars.forEach((c, i) => { const e = $('#np' + i, box); if (e) e.classList.toggle('on', i === NameMod.idx); });
  $('#nameStep', box).textContent = `${NameMod.idx + 1} / ${NameMod.chars.length}`;
  $('#nameNext', box).textContent = (NameMod.idx < NameMod.chars.length - 1) ? '下一个 →' : '完成 🎉';
  renderNameChar($('#nameTraceHost', box));
}

function renderNameChar(host) {
  const ch = NameMod.chars[NameMod.idx];
  host.innerHTML = `<div class="trace-wrap">
    <div class="trace-head"><span class="trace-char">${esc(ch)}</span></div>
    <div class="trace-box">
      <div class="trace-grid">
        <svg class="trace-diag" viewBox="0 0 100 100" preserveAspectRatio="none">
          <line x1="0" y1="0" x2="100" y2="100" stroke="#FFD9E2" stroke-width=".6" stroke-dasharray="3 2"/>
          <line x1="100" y1="0" x2="0" y2="100" stroke="#FFD9E2" stroke-width=".6" stroke-dasharray="3 2"/>
        </svg>
        <div class="trace-ghost" id="ghost">${esc(ch)}</div>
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
      <button class="btn btn-yellow btn-trace" id="btnStroke">${svgIcon('pen', 18)} 笔顺演示</button>
      <button class="btn btn-ghost btn-trace" id="btnClear">${svgIcon('trash', 18)} 擦干净</button>
      <button class="btn btn-blue btn-trace" id="btnSpeakT">${svgIcon('sound', 18)} 读一读</button>
    </div>
  </div>`;

  const cv = $('#traceCanvas', host), ctx = cv.getContext('2d');
  ctx.lineWidth = 16; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#5B7DB1';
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

  $('#btnClear', host).onclick = () => {
    ctx.clearRect(0, 0, cv.width, cv.height);
    const g = document.getElementById('traceGuide'); if (g) g.classList.remove('hide');
  };
  $('#btnSpeakT', host).onclick = () => speak(ch);
  $('#btnStroke', host).onclick = () => {
    playStroke(ch);
    const g = document.getElementById('traceGuide'); if (g) g.classList.add('hide');
  };
  speak(ch);
}

function finishName(box) {
  box.innerHTML = `<div class="result-big">
    <div class="result-emoji">🌟</div>
    <div class="result-title">${esc(NameMod.current)}，写得真棒！</div>
    <p style="color:var(--ink-soft)">你的名字写得漂漂亮亮～</p>
    <div style="margin-top:20px;display:flex;gap:12px;justify-content:center;flex-wrap:wrap">
      <button class="btn btn-yellow" onclick="NameMod.redo()">✏️ 再写一次</button>
      <button class="btn btn-green" onclick="go('home')">🏠 回首页</button>
    </div>
  </div>`;
  confetti(60);
}
NameMod.redo = () => { NameMod.idx = 0; loadName(); };

VIEW_INIT.name = loadName;
