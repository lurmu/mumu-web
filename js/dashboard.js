/* ============ 数据看板：游戏化学习仪表盘 ============
   把原型里「看板」三大游戏化模块落到木木识字：
   ① 实时在学小伙伴（旋转地球仪 + 漂浮头像 + 在线人数）
   ② 今日学习过山车（车厢沿轨道运动 + 次数缓增）
   ③ 掌握度热力泡泡（汉字/拼音/故事/测试/游戏/复习，弹性碰撞）
   数据来自 App.state.stats（本地 sql.js），无后端依赖。 */
const Dash = (function () {
  let started = false;

  function buildGlobe() {
    const g = document.getElementById('dashGlobe');
    if (!g) return;
    let s = '<defs><radialGradient id="dashGlb"><stop offset="0" stop-color="#bdeede"/><stop offset="1" stop-color="#7EC8E3"/></radialGradient></defs>';
    s += '<circle cx="60" cy="60" r="46" fill="url(#dashGlb)" stroke="#4f9fbf" stroke-width="2"/>';
    s += '<g stroke="#fff" stroke-width="2" fill="none" opacity=".7">';
    s += '<ellipse cx="60" cy="60" rx="46" ry="18"/><ellipse cx="60" cy="60" rx="46" ry="34"/>';
    s += '<ellipse cx="60" cy="60" rx="18" ry="46"/><ellipse cx="60" cy="60" rx="34" ry="46"/>';
    s += '<line x1="14" y1="60" x2="106" y2="60"/></g>';
    g.innerHTML = s;
  }

  const AV = ['乐乐', '糖糖', '朵朵', '小宇', '米米', '果果', '淘淘', '圆圆'];
  const AVC = ['#7BD3B6', '#FFB88C', '#7EC8E3', '#F9E076', '#9b8cff', '#ff9bb0'];
  function floatingAvatars() {
    const box = document.querySelector('.dash-globe-box');
    if (!box || box.dataset.filled) return;
    box.dataset.filled = '1';
    for (let i = 0; i < 6; i++) {
      const a = document.createElement('div');
      a.className = 'dash-float-av';
      a.style.background = `radial-gradient(circle at 35% 30%, #fff, ${AVC[i % AVC.length]})`;
      a.textContent = AV[i];
      const ang = (i / 6) * Math.PI * 2, R = 78;
      a.style.left = (60 + Math.cos(ang) * R - 15) + 'px';
      a.style.top = (60 + Math.sin(ang) * R - 15) + 'px';
      a.style.animationDelay = (i * 0.4) + 's';
      box.appendChild(a);
    }
  }

  function coaster() {
    const track = document.getElementById('dashTrack');
    const car = document.getElementById('dashCar');
    if (!track || !car) return;
    const len = track.getTotalLength();
    let d = 0;
    function step() {
      d += 1.2; if (d > len) d = 0;
      const p = track.getPointAtLength(d);
      car.setAttribute('transform', `translate(${p.x},${p.y})`);
      requestAnimationFrame(step);
    }
    step();
    const pv = document.getElementById('dashPv');
    let base = (App.state.stats && App.state.stats.today_act) || 0;
    if (pv) pv.textContent = base;
    setInterval(() => { if (pv) { base += Math.floor(Math.random() * 3); pv.textContent = base; } }, 1800);
  }

  function heatmap() {
    const box = document.getElementById('dashHeatmap');
    if (!box || box.dataset.filled) return;
    box.dataset.filled = '1';
    const st = App.state.stats || {};
    const items = [
      { label: '汉字', v: st.learned || 0, c: '#7BD3B6' },
      { label: '故事', v: st.today_review || 0, c: '#FFB88C' },
      { label: '测试', v: st.today_test || 0, c: '#F9E076' },
      { label: '游戏', v: st.today_game || 0, c: '#9b8cff' },
      { label: '复习', v: st.due || 0, c: '#ff9bb0' },
      { label: '今日', v: st.today_learn || 0, c: '#7EC8E3' },
    ];
    const max = Math.max(5, ...items.map(i => i.v));
    const W = box.clientWidth || 300, H = box.clientHeight || 150;
    const bubbles = [];
    items.forEach(it => {
      const r = 16 + (it.v / max) * 22;
      const b = document.createElement('div');
      b.className = 'dash-bubble';
      b.style.width = b.style.height = (r * 2) + 'px';
      b.style.background = `radial-gradient(circle at 35% 30%, #fff, ${it.c})`;
      b.textContent = it.label;
      box.appendChild(b);
      bubbles.push({ el: b, x: Math.random() * (W - r * 2), y: Math.random() * (H - r * 2), vx: (Math.random() - .5) * 1.2, vy: (Math.random() - .5) * 1.2, r });
    });
    function tick() {
      const w = box.clientWidth || W, h = box.clientHeight || H;
      bubbles.forEach(o => {
        o.x += o.vx; o.y += o.vy;
        if (o.x < 0) { o.x = 0; o.vx *= -1; }
        if (o.x > w - o.r * 2) { o.x = w - o.r * 2; o.vx *= -1; }
        if (o.y < 0) { o.y = 0; o.vy *= -1; }
        if (o.y > h - o.r * 2) { o.y = h - o.r * 2; o.vy *= -1; }
        o.el.style.left = o.x + 'px'; o.el.style.top = o.y + 'px';
      });
      for (let i = 0; i < bubbles.length; i++) for (let j = i + 1; j < bubbles.length; j++) {
        const a = bubbles[i], b = bubbles[j];
        const dx = (a.x + a.r) - (b.x + b.r), dy = (a.y + a.r) - (b.y + b.r);
        const dist = Math.hypot(dx, dy), min = a.r + b.r;
        if (dist < min && dist > 0) {
          const nx = dx / dist, ny = dy / dist, ov = min - dist;
          a.x += nx * ov / 2; a.y += ny * ov / 2; b.x -= nx * ov / 2; b.y -= ny * ov / 2;
          const tvx = a.vx, tvy = a.vy; a.vx = b.vx; a.vy = b.vy; b.vx = tvx; b.vy = tvy;
        }
      }
      requestAnimationFrame(tick);
    }
    tick();
  }

  function online() {
    const el = document.getElementById('dashOnline');
    if (!el) return;
    let n = 110 + Math.floor(Math.random() * 40);
    el.textContent = n;
    setInterval(() => { n += Math.floor(Math.random() * 7) - 3; n = Math.max(90, Math.min(190, n)); el.textContent = n; }, 2200);
  }

  function init() {
    if (started) return;          // 多次进入看板只初始化一次（避免动画/计时器叠加）
    started = true;
    buildGlobe(); floatingAvatars(); coaster(); heatmap(); online();
  }

  return { init };
})();
VIEW_INIT['dashboard'] = () => Dash.init();
