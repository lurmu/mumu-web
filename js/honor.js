/* ============ 模块：荣誉墙（多类型成就勋章，不再"每字一枚"） ============ */
VIEW_INIT.honor = loadHonor;

const MEDAL_TYPES = ['识字', '坚持', '复习', '测试', '游戏', '拼音', '认真', '综合'];

/* 某个事件完成后调用：刷新勋章进度，解锁新的就飘窗祝贺 */
async function checkMedals() {
  let d;
  try { d = await apiGet('/api/medals/progress'); } catch (e) { return 0; }
  if (!d || !d.newly || !d.newly.length) return 0;
  const cat = window.MEDAL_CATALOG || [];
  const map = {}; cat.forEach(m => map[m.key] = m);
  const defs = d.newly.map(k => map[k]).filter(Boolean);
  if (!defs.length) return 0;
  if (defs.length === 1) {
    const m = defs[0];
    toast('🏅 解锁新勋章：' + m.emoji + ' ' + m.name + '（' + m.desc + '）');
    speak('恭喜解锁新勋章！' + m.name + '！' + m.desc);
  } else {
    toast('🏅 一口气解锁了 ' + defs.length + ' 枚新勋章！快去荣誉墙看看～');
    speak('恭喜你，一口气解锁了 ' + defs.length + ' 枚新勋章！');
  }
  confetti(70);
  return defs.length;
}

/* 勋章瓦片：已得=彩色，未得=灰描边 + 进度 */
function medalTile(def, earned, stats) {
  const goal = (def.goal === 'PY_ALL') ? (stats.pinyinTotal || 1) : def.goal;
  const cur = Math.min(goal, stats[def.metric] || 0);
  const pct = goal ? Math.round(cur / goal * 100) : 100;
  const cls = 'mtile' + (earned ? '' : ' locked');
  const prog = earned ? '已点亮 ✨' : (cur > 0 ? (cur + ' / ' + goal) : '还差 ' + goal);
  return `<div class="${cls}" style="--mc:${def.color}" title="${esc(def.name)} · ${esc(def.desc)}" onclick="speak('${esc(def.name)}，${esc(def.desc)}')">
      <div class="mt-ring" style="border-color:${def.color}">
        <span class="mt-emoji">${def.emoji}</span>
      </div>
      <div class="mt-name">${esc(def.name)}</div>
      <div class="mt-desc">${esc(def.desc)}</div>
      <div class="mt-prog">${prog}</div>
      ${earned ? '' : `<div class="mt-bar"><div class="mt-bar-in" style="width:${pct}%;background:${def.color}"></div></div>`}
    </div>`;
}

async function loadHonor() {
  const d = await apiGet('/api/medals/progress');
  const box = $('#honorBody');
  const cat = d.catalog || [];
  const earnedSet = new Set(d.earned || []);
  const stats = d.stats || {};
  const total = cat.length;
  const got = cat.filter(m => earnedSet.has(m.key)).length;
  const rate = total ? Math.round(got / total * 100) : 0;

  let html = `
    <div class="card honor-summary">
      <div class="honor-title">🏅 我的荣誉墙</div>
      <div class="honor-rate">已收集 <b>${got}</b> / ${total} 枚勋章（${rate}%）</div>
      <div class="progress-bar"><div class="progress-fill" style="width:${rate}%"></div></div>
      <div class="honor-tip">${got >= total && total
        ? '🎉 全部集齐啦，太厉害了！'
        : '识字、打卡、复习、测试、游戏、拼音……多方位点亮你的勋章吧！'}</div>
    </div>`;

  for (const t of MEDAL_TYPES) {
    const list = cat.filter(m => m.type === t);
    if (!list.length) continue;
    const tiles = list.map(m => medalTile(m, earnedSet.has(m.key), stats)).join('');
    const tg = list.filter(m => earnedSet.has(m.key)).length;
    html += `<div class="card mt-type"><div class="card-head"><h2>${t}勋章</h2><span class="mt-count">${tg}/${list.length}</span></div>
      <div class="mt-grid">${tiles}</div></div>`;
  }
  box.innerHTML = html;
}
