/* ============ 模块5：游戏奖励 ============ */
const Game = { timer: null, left: 180, score: 0, sel: null, pairs: 0 };

VIEW_INIT.game = gameMenu;

function gameMenu() {
  clearInterval(Game.timer);
  const s = App.state.settings;
  const unlocked = (s.unlocked_themes || 'macaron').split(',');
  const themes = App.state.themes || {};
  $('#gameCard').innerHTML = '';
  $('#gameCard').appendChild(el(`
    <div>
      <div class="card-head"><h2>🎮 游戏乐园</h2>
        <span>⭐ ${s.stars || 0} 星星 · 🍬 ${s.points || 0} 积分</span></div>
      <div class="game-menu">
        <div class="game-tile" data-g="link">
          <div class="gi">${svgIcon('g_link', 44)}</div><h3>汉字连连看</h3>
          <p>把汉字和它的拼音配成一对，3分钟挑战</p>
        </div>
        <div class="game-tile" data-g="pair">
          <div class="gi">${svgIcon('g_pair', 44)}</div><h3>组词配对</h3>
          <p>给汉字找到正确的词语伙伴</p>
        </div>
        <div class="game-tile" data-g="lianzi">
          <div class="gi">${svgIcon('g_lianzi', 44)}</div><h3>连字成词</h3>
          <p>把打乱的字按正确顺序连起来组成词语</p>
        </div>
        <div class="game-tile" data-g="zuci">
          <div class="gi">${svgIcon('g_zuci', 44)}</div><h3>我会组词</h3>
          <p>给汉字配上一个字，凑成一个词语</p>
        </div>
        <div class="game-tile" data-g="pylisten">
          <div class="gi">${svgIcon('sound', 44)}</div><h3>听音选拼音</h3>
          <p>听云夏读，选出正确的拼音</p>
        </div>
      </div>
      <div style="margin-top:26px">
        <div class="card-head"><h2 style="font-size:22px">🎨 主题皮肤（用星星兑换）</h2></div>
        <div class="theme-grid" id="themeGrid">
          ${Object.entries(themes).map(([k, v]) => {
            const has = unlocked.includes(k);
            return `<div class="theme-item ${s.theme === k ? 'cur' : ''}" data-t="${k}">
              <div class="tp">${themePreview(k)}</div>
              <div style="font-family:var(--kai);font-size:18px">${esc(v.name)}</div>
              <div style="font-size:14px;color:var(--ink-soft)">${has ? (s.theme === k ? '使用中' : '点击使用') : '⭐ ' + v.cost}</div>
            </div>`;
          }).join('')}
        </div>
      </div>
    </div>`));
  $$('.game-tile').forEach(t => t.onclick = () => startGame(t.dataset.g));
  $$('.theme-item').forEach(t => t.onclick = async () => {
    const r = await apiPost('/api/theme/buy', { theme: t.dataset.t });
    if (!r.ok) return toast(r.msg);
    App.state.settings.theme = r.theme;
    if (r.unlocked) App.state.settings.unlocked_themes = r.unlocked.join(',');
    if (r.stars != null) setReward({ stars: r.stars });
    document.body.dataset.theme = r.theme;
    toast('皮肤已切换 ✓'); gameMenu();
  });
}

function themePreview(k) {
  const map = {
    macaron: ['#FFB3C7', '#A8D8F0', '#FFE29A', '#B5E6C4'],
    candy: ['#FFC1D9', '#C8B6FF', '#FFD6A5', '#BDE0FE'],
    forest: ['#C7E9B0', '#A0D8B3', '#F5E6AB', '#8FD9A8'],
    ocean: ['#A8E6E2', '#9AD0F5', '#CDE8F6', '#B8E1DD'],
    sunset: ['#FFC2A6', '#FFD9A0', '#FFE7B0', '#FFCFC2']
  }[k] || [];
  return map.map(c => `<i style="background:${c}"></i>`).join('');
}

async function startGame(kind) {
  if (kind === 'pylisten') { startPyListen(); return; }
  const n = (kind === 'lianzi' || kind === 'zuci') ? 12 : 6;
  const d = await apiGet('/api/game/data', { kind, n });
  const items = d.items || [];
  if (items.length < 4) { toast('先去学几个字再来玩吧～'); return; }
  if (kind === 'lianzi') return startLianzi(items);
  if (kind === 'zuci') return startZuci(items);
  Game.score = 0; Game.left = 180; Game.sel = null; Game.pairs = 0;

  const left = items.map(w => ({ id: w.id, text: w.char, kind: 'a', py: w.pinyin }));
  const right = items.map(w => ({
    id: w.id,
    text: kind === 'link' ? w.pinyin : (w.word1 || w.word2),
    kind: 'b'
  }));
  shuffle(left); shuffle(right);

  $('#gameCard').innerHTML = '';
  $('#gameCard').appendChild(el(`
    <div>
      <div class="game-bar">
        <span style="font-family:var(--kai);font-size:24px">${kind === 'link' ? svgIcon('g_link', 22) + ' 汉字连连看' : svgIcon('g_pair', 22) + ' 组词配对'}</span>
        <span>⏱ <b id="gTime">3:00</b> &nbsp;|&nbsp; 得分 <b id="gScore">0</b></span>
        <button class="btn btn-mini btn-ghost" id="gQuit">退出</button>
      </div>
      <div class="quiz-hint" style="text-align:center;margin-bottom:14px">
        点一个汉字，再点它对应的${kind === 'link' ? '拼音' : '词语'}
      </div>
      <div class="link-grid" id="gA">${left.map(c => card(c)).join('')}</div>
      <div style="height:16px"></div>
      <div class="link-grid" id="gB">${right.map(c => card(c, kind !== 'link')).join('')}</div>
    </div>`));

  function card(c, big) {
    return `<div class="lcard ${c.kind === 'b' && !big ? 'pin' : ''}" data-id="${c.id}" data-k="${c.kind}">${esc(c.text)}${c.py ? `<div class="lpy">${esc(c.py)}</div>` : ''}</div>`;
  }

  $('#gQuit').onclick = () => endGame(items.length);
  $$('.lcard').forEach(c => c.onclick = () => pickCard(c, items.length));
  startGTimer(items.length);
}

function fmtT(sec) {
  const m = Math.floor(Math.max(0, sec) / 60), s = String(Math.max(0, sec) % 60).padStart(2, '0');
  return `${m}:${s}`;
}

function startGTimer(total) {
  clearInterval(Game.timer);
  Game.left = 180;
  Game.timer = setInterval(() => {
    Game.left--;
    const t = $('#gTime'); if (t) t.textContent = fmtT(Game.left);
    if (Game.left <= 0) endGame(total);
  }, 1000);
}

/* ============ 听音选拼音（拼音 × 汉字 深度融合） ============ */
function startPyListen() {
  Game.score = 0; Game.pairs = 0;
  const pool = shuffle(PY_LESSONS.slice());
  const qs = pool.slice(0, 10).map(L => {
    const distract = shuffle(PY_LESSONS.filter(x => x.p !== L.p)).slice(0, 3).map(x => x.p);
    return { L, opts: shuffle([L.p, ...distract]) };
  });
  let idx = 0;
  function renderQ() {
    stopAllSpeech();   // 切换下一题立即打断上一句朗读
    if (idx >= qs.length) return endGame(qs.length);
    const q = qs[idx];
    $('#gameCard').innerHTML = `<div>
      <div class="game-bar">
        <span style="font-family:var(--kai);font-size:24px">${svgIcon('sound', 22)} 听音选拼音</span>
        <span>⏱ <b id="gTime">${fmtT(Game.left)}</b> &nbsp;|&nbsp; 得分 <b id="gScore">${Game.score}</b></span>
        <button class="btn btn-mini btn-ghost" id="gQuit">退出</button>
      </div>
      <div class="quiz-hint" style="text-align:center;margin:16px 0 4px">第 ${idx + 1}/${qs.length} 题 · 听云夏读，选正确的拼音 👇</div>
      <div style="text-align:center;margin-bottom:8px">
        <button class="btn btn-blue btn-xl" id="pyPlay">🔊 再听一次</button>
      </div>
      <div class="py-opt-grid">${q.opts.map(o => `<div class="py-opt" data-p="${esc(o)}">${esc(o)}</div>`).join('')}</div>
    </div>`;
    const play = () => speak(q.L.sound);
    $('#pyPlay').onclick = play;
    play();
    $$('.py-opt').forEach(o => o.onclick = () => {
      if (o.classList.contains('done')) return;
      $$('.py-opt').forEach(x => x.classList.add('done'));
      if (o.dataset.p === q.L.p) {
        o.classList.add('right'); Game.score += 10; Game.pairs++;
        $('#gScore').textContent = Game.score;
        if (q.L.ex) speak(q.L.ex); else speak(q.L.sound);
        confetti(12);
      } else {
        o.classList.add('wrong');
        $$('.py-opt').forEach(x => { if (x.dataset.p === q.L.p) x.classList.add('right'); });
        Game.score = Math.max(0, Game.score - 2);
        $('#gScore').textContent = Game.score;
      }
      setTimeout(() => { idx++; renderQ(); }, 1000);
    });
    $('#gQuit').onclick = () => endGame(qs.length);
  }
  renderQ();
  startGTimer(qs.length);
}

/* ============ 连字成词 ============ */
async function startLianzi(items) {
  const words = [...new Set(items.map(w => w.word1 || w.word2)
    .filter(x => x && x.length >= 2 && x.length <= 3 && /^[\u4e00-\u9fa5]+$/.test(x)))];
  if (words.length < 3) { toast('先去学几个字再来玩吧～'); return; }
  Game.score = 0; Game.pairs = 0;
  shuffle(words);
  let idx = 0;
  function renderWord() {
    stopAllSpeech();   // 切换下一个词立即打断上一句朗读
    if (idx >= words.length) return endGame(words.length);
    const word = words[idx];
    const chars = word.split('');
    let pool = shuffle(chars.slice());
    if (chars.length > 1 && pool.join('') === word) pool = pool.reverse();
    $('#gameCard').innerHTML = `<div>
      <div class="game-bar">
        <span style="font-family:var(--kai);font-size:24px">${svgIcon('g_lianzi', 22)} 连字成词</span>
        <span>⏱ <b id="gTime">${fmtT(Game.left)}</b> &nbsp;|&nbsp; 得分 <b id="gScore">${Game.score}</b></span>
        <button class="btn btn-mini btn-ghost" id="gQuit">退出</button>
      </div>
      <div class="quiz-hint" style="text-align:center;margin:16px 0 10px">
        第 ${idx + 1}/${words.length} 题 · 把下面的字按正确顺序连起来 👇
      </div>
      <div class="lianzi-slots" id="slots">${chars.map(() => '<div class="lz-slot"></div>').join('')}</div>
      <div class="lianzi-pool" id="pool">${pool.map((c) => `<div class="lz-tile" data-c="${esc(c)}">${esc(c)}</div>`).join('')}</div>
      <div style="text-align:center;margin-top:16px"><button class="btn btn-mini btn-ghost" id="lzReset">🔀 重排</button></div>
    </div>`;
    const slots = $$('#slots .lz-slot');
    let expected = 0;
    $$('#pool .lz-tile').forEach(t => t.onclick = () => {
      if (t.classList.contains('used')) return;
      if (t.dataset.c === chars[expected]) {
        slots[expected].textContent = t.dataset.c;
        slots[expected].classList.add('fill');
        t.classList.add('used');
        expected++;
        speak(t.dataset.c);
        if (expected >= chars.length) {
          Game.score += 10; Game.pairs++;
          $('#gScore').textContent = Game.score;
          speak(word);
          confetti(24);
          setTimeout(() => { idx++; renderWord(); }, 750);
        }
      } else {
        t.classList.add('wrong');
        setTimeout(() => t.classList.remove('wrong'), 400);
        slots.forEach(s => { s.textContent = ''; s.classList.remove('fill'); });
        expected = 0;
      }
    });
    $('#lzReset').onclick = renderWord;
    $('#gQuit').onclick = () => endGame(words.length);
  }
  renderWord();
  startGTimer(words.length);
}

/* ============ 我会组词 ============ */
async function startZuci(items) {
  const words = [...new Set(items.map(w => w.word1 || w.word2)
    .filter(x => x && x.length === 2 && /^[\u4e00-\u9fa5]+$/.test(x)))];
  const wordSet = new Set(words);
  const tails = [...new Set(words.map(w => w[1]))];
  const qs = [];
  words.forEach(word => {
    // 干扰字：不能和题干字组成别的真词，避免出现多个正确答案
    const wrongs = shuffle(tails.filter(c => c !== word[1] && !wordSet.has(word[0] + c))).slice(0, 3);
    if (wrongs.length < 3) return;
    qs.push({ head: word[0], tail: word[1], word, wrongs });
  });
  if (qs.length < 3) { toast('先去学几个字再来玩吧～'); return; }
  Game.score = 0; Game.pairs = 0;
  shuffle(qs);
  let idx = 0;
  function renderQ() {
    stopAllSpeech();   // 切换下一题立即打断上一句朗读
    if (idx >= qs.length) return endGame(qs.length);
    const q = qs[idx];
    const opts = shuffle([q.tail, ...q.wrongs]);
    $('#gameCard').innerHTML = `<div>
      <div class="game-bar">
        <span style="font-family:var(--kai);font-size:24px">${svgIcon('g_zuci', 22)} 我会组词</span>
        <span>⏱ <b id="gTime">${fmtT(Game.left)}</b> &nbsp;|&nbsp; 得分 <b id="gScore">${Game.score}</b></span>
        <button class="btn btn-mini btn-ghost" id="gQuit">退出</button>
      </div>
      <div class="quiz-hint" style="text-align:center;margin:14px 0 4px">
        第 ${idx + 1}/${qs.length} 题 · 选一个字，和它组成词语
      </div>
      <div class="zuci-eq">
        <span class="zc-head">${esc(q.head)}</span>
        <span class="zc-op">+</span>
        <span class="zc-blank" id="zcBlank">?</span>
      </div>
      <div class="opt-grid zuci-opts">${opts.map(o => `<div class="opt zc" data-w="${esc(o)}">${esc(o)}</div>`).join('')}</div>
    </div>`;
    $$('.opt').forEach(o => o.onclick = () => {
      if (o.classList.contains('done')) return;
      $$('.opt').forEach(x => x.classList.add('done'));
      const blank = $('#zcBlank');
      if (o.dataset.w === q.tail) {
        o.classList.add('right');
        if (blank) { blank.textContent = q.tail; blank.classList.add('ok'); }
        Game.score += 10; Game.pairs++;
        $('#gScore').textContent = Game.score;
        speak(q.word);
        confetti(18);
      } else {
        o.classList.add('wrong');
        $$('.opt').forEach(x => { if (x.dataset.w === q.tail) x.classList.add('right'); });
        if (blank) { blank.textContent = q.tail; blank.classList.add('ok'); }
        Game.score = Math.max(0, Game.score - 2);
        $('#gScore').textContent = Game.score;
        speak(q.word);
      }
      setTimeout(() => { idx++; renderQ(); }, 1000);
    });
    $('#gQuit').onclick = () => endGame(qs.length);
  }
  renderQ();
  startGTimer(qs.length);
}

function pickCard(node, total) {
  stopAllSpeech();   // 选卡立即打断上一句朗读
  if (node.classList.contains('gone')) return;
  if (!Game.sel) {
    $$('.lcard').forEach(c => c.classList.remove('sel'));
    node.classList.add('sel'); Game.sel = node;
    speak(node.textContent);
    return;
  }
  if (Game.sel === node) { node.classList.remove('sel'); Game.sel = null; return; }
  if (Game.sel.dataset.k === node.dataset.k) {
    $$('.lcard').forEach(c => c.classList.remove('sel'));
    node.classList.add('sel'); Game.sel = node; return;
  }
  if (Game.sel.dataset.id === node.dataset.id) {
    Game.sel.classList.add('gone'); node.classList.add('gone');
    Game.sel = null; Game.score += 10; Game.pairs++;
    $('#gScore').textContent = Game.score;
    speak('对啦');
    if (Game.pairs >= total) setTimeout(() => endGame(total), 400);
  } else {
    node.classList.add('wrong');
    setTimeout(() => node.classList.remove('wrong'), 400);
    Game.sel.classList.remove('sel'); Game.sel = null;
    Game.score = Math.max(0, Game.score - 2);
    $('#gScore').textContent = Game.score;
  }
}

async function endGame(total) {
  stopAllSpeech();   // 结束游戏立即停止朗读
  clearInterval(Game.timer);
  const r = await apiPost('/api/game/finish', { score: Game.score });
  setReward(r);
  checkMedals();
  refreshHome();   // 玩游戏后即时刷新首页「今日进度」
  const perfect = Game.pairs >= total;
  if (perfect) confetti(70);
  $('#gameCard').innerHTML = `<div class="result-big">
      <div class="result-emoji">${perfect ? '🎉' : '⏰'}</div>
      <div class="result-title">${perfect ? '全部配对成功！' : '时间到啦'}</div>
      <div class="result-nums">
        <div class="result-num"><b>${Game.pairs}/${total}</b><span>配对</span></div>
        <div class="result-num"><b style="color:#FF8FAE">${Game.score}</b><span>得分</span></div>
      </div>
      <p style="color:var(--ink-soft)">积分已到账，明天继续学习可以解锁更多游戏时间哦～</p>
      <div style="margin-top:20px;display:flex;gap:12px;justify-content:center">
        <button class="btn btn-green" onclick="gameMenu()">← 返回游戏厅</button>
      </div></div>`;
}

function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; }
