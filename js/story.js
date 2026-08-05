/* ============ 木木识字 · 每日故事（国内外经典，按年龄分级） ============
   说明：
   - 内置 7 篇安徒生经典 + story-data.js 扩充 102 篇（国内外经典，3-4/5-6/7-8 三个年龄段）。
   - 支持按年龄段筛选，故事卡片排版，自由选择任意一篇朗读。
   - 朗读使用与汉字发音完全一致的「云夏 儿童音」整句音频包 + 豆包在线整句合成，
     句子整句播放自然连贯；未覆盖句子退回整词/单字。支持 暂停 / 继续 / 重读。
   - 读完后出现 3 道理解题，巩固记忆。每篇完整读完累计「阅读次数」（按账号存本地）。
*/
const STORIES = [
  {
    title: '丑小鸭',
    text: `夏天来了，乡间真美。一只母鸭坐在窝里，等着她的小鸭们破壳。
最后从蛋里钻出来的，是一只又大又灰、样子怪难看的鸭子。大家都笑他："瞧这只丑小鸭！"
他在鸭群里被啄、被推，连他的兄弟姐妹也嫌弃他。母鸡说："你连下蛋都不会！" 猫说："你连喵喵叫都不会！"
丑小鸭伤心极了，偷偷逃走了。他来到野鸭居住的沼泽，野鸭们也嘲笑他长得怪。
冬天来了，天气冷得可怕。丑小鸭在冰湖上拼命游动，才没被冻在冰里。他流浪、挨饿，受尽了苦。
春天终于到了，太阳暖暖地照着。丑小鸭拍拍翅膀，发现自己竟然飞了起来！他落在一片美丽的湖面上。
水里游来几只洁白优雅的天鹅。丑小鸭低着头，不敢靠近——他觉得自己太丑了。
可是，当他把头低向水面，却看见水里映出的，不再是那只灰扑扑的丑小鸭，而是一只雪白的天鹅！
原来，他本来就是一只天鹅，只是还没长大。
孩子们跑来喂面包屑，高兴地喊："看！新来的那只天鹅最漂亮！"
丑小鸭（现在该叫白天鹅了）害羞地低下头，心里满是快乐。`,
    questions: [
      { q: '丑小鸭最后变成了什么？', options: ['一只美丽的天鹅', '一只普通的鸭子', '一只公鸡'], answer: 0 },
      { q: '大家一开始嫌弃丑小鸭，是因为他？', options: ['长得和大家不一样', '偷了别人的东西', '不会游泳'], answer: 0 },
      { q: '这个故事告诉我们什么道理？', options: ['不要以貌取人，每个人都有自己的光芒', '长得丑就要躲起来', '别人笑你就一定要还手'], answer: 0 }
    ]
  },
  {
    title: '卖火柴的小女孩',
    text: `这是一年最后一夜——除夕。天冷极了，下着雪，又快黑了。
一个小女孩光着脚，在街上走着。她的旧围裙里兜着许多火柴，手里还拿着一把。
这一整天，谁也没向她买过一根火柴，谁也没给过她一个铜板。
她不敢回家，因为没赚到一个钱，爸爸一定会打她。而且家里和街上一样冷。
她在一座房子的墙角坐下来，缩成一团。小手几乎冻僵了。
"哧！"她擦亮一根火柴。火光里，她看见一个温暖的火炉，多么舒服啊！可火柴一灭，火炉就不见了。
"哧！"她又擦亮一根。这一次，她看见一只喷香的烤鹅，背上插着刀叉，摇摇摆摆向她走来。
"哧！"第三根。她看见一棵美丽的圣诞树，上面挂满彩色的画片，向她眨眼。
"哧！"第四根。她看见了最疼爱她的奶奶，那么温柔，那么慈祥。
"奶奶！"小女孩叫起来，"带我走吧！"她赶紧擦着一大把火柴，要把奶奶留住。
奶奶把小女孩抱起来，越飞越高，飞到一个没有寒冷、没有饥饿、也没有痛苦的地方去了。
第二天清晨，人们发现小女孩坐在墙角，小脸通红，嘴角带着微笑——她已经冻死了，手里还捏着烧过的火柴梗。`,
    questions: [
      { q: '这个故事发生在哪一天？', options: ['除夕夜', '中秋节', '大年初一'], answer: 0 },
      { q: '小女孩每次擦亮火柴，看见了什么？', options: ['温暖美好的幻想', '可怕的怪兽', '下雪的天空'], answer: 0 },
      { q: '故事的结尾，小女孩怎样了？', options: ['在寒冷中冻死了', '卖完火柴回了家', '中了大奖发财了'], answer: 0 }
    ]
  },
  {
    title: '海的女儿（小美人鱼）',
    text: `在深深的海底，住着海王和小人鱼们。海王有六个女儿，最小的那个最美丽，她的皮肤像玫瑰花瓣，眼睛像深蓝色的海水。
小美人鱼十五岁那年，第一次浮到海面上。她看见一艘大船，船上有一位英俊的王子。忽然起了风暴，船沉了，王子掉进海里。
小美人鱼拼命把王子托出水面，送到沙滩上，躲在礁石后看他醒来。
从此，小美人鱼爱上了王子。可是人鱼没有腿，不能上岸。
她去求海底的女巫。女巫给她一瓶药："喝下去，你的鱼尾会变成双腿。但每走一步，都像踩在刀尖上一样疼。而且，如果王子娶了别人，你第二天清晨就会化成海上的泡沫。"
小美人鱼用自己最美的嗓音换来了药，喝下后，真的长出了双腿。她走到王子面前，却再也说不出话。
王子很喜欢她，却以为救自己的是另一位公主，最终娶了那位公主。
婚礼的夜晚，小美人鱼的姐姐们用长发向女巫换来一把尖刀，悄悄告诉她："今晚把王子刺死，你就能变回人鱼。"
小美人鱼走进王子的新房，举起刀——可是她太爱王子了，怎么也下不了手。她把刀扔进大海，自己纵身跳进波涛。
她的身体化成了轻盈的泡沫，升向天空，成了天空的女儿，得到了不灭的灵魂。`,
    questions: [
      { q: '小美人鱼为了变成人，付出了什么？', options: ['她美妙的声音', '她的尾巴', '她的眼睛'], answer: 0 },
      { q: '小美人鱼拼死救起的是谁？', options: ['一位落水的王子', '海底的女巫', '她的姐姐'], answer: 0 },
      { q: '故事的结尾，小美人鱼变成了什么？', options: ['海上的泡沫，后升为天空的女儿', '一条普通的鱼', '城堡里的公主'], answer: 0 }
    ]
  },
  {
    title: '拇指姑娘',
    text: `从前，有一位妇人很想要一个孩子。她去问巫婆，巫婆给她一颗大麦粒。妇人种下它，开出一朵郁金香，花心里坐着一个只有拇指那么大的小女孩——大家叫她拇指姑娘。
一天夜里，一只癞蛤蟆把拇指姑娘偷走，想让她做自己儿子的媳妇。鱼们咬断睡莲的梗，让叶子载着拇指姑娘漂走，救了她。
一只金龟子把拇指姑娘叼走，可别的金龟子嫌她丑，金龟子就把她丢下了。拇指姑娘独自在森林里，用草叶做床，喝花蜜过活。
冬天来了，又冷又饿。一只田鼠收留了她，让她帮着打扫、讲故事。田鼠想让她嫁给邻居鼹鼠，拇指姑娘不喜欢住在永远见不到阳光的地洞里。
幸好，那只曾被她救过的燕子回来了。燕子用嘴衔着她，飞过山川，来到一个温暖的花之国度。
那里有一群和拇指姑娘一样小的花儿精灵。花国的国王向她求婚，拇指姑娘答应了，戴上王冠，成了花朵的王后。`,
    questions: [
      { q: '拇指姑娘是从什么里面出生的？', options: ['一朵郁金香的花心', '一个鸡蛋', '一颗石头'], answer: 0 },
      { q: '是谁在冬天带拇指姑娘飞到温暖国度的？', options: ['一只曾被她救过的燕子', '一只猫', '田鼠'], answer: 0 },
      { q: '拇指姑娘最后成了什么？', options: ['花朵王国的王后', '一位医生', '一只燕子'], answer: 0 }
    ]
  },
  {
    title: '皇帝的新装',
    text: `从前有一位皇帝，最爱穿新衣服。他每小时都要换一套，好让别人夸他漂亮。
有一天，城里来了两个骗子，说他们是织工，能织出世界上最美丽的布。"而且，"他们神神秘秘地说，"这布还有一个奇妙的用处——愚蠢、不称职的人，是看不见它的。"
皇帝给了他们许多金子，让他们赶紧织布。
骗子在空空的织机上忙来忙去，其实什么也没织出来。大臣们去看，怕被说成"愚蠢"，都假装看见了美丽的布，连声称赞。
皇帝亲自来看，心里也害怕："我什么也看不见，难道我愚蠢吗？" 他也不敢说真话，反而说："这布真美！"
新衣"做好"了，皇帝脱光衣服，穿上这身"看不见的新装"，举行游行大典。
街上的人都怕别人说自己愚蠢，于是齐声赞叹："皇帝的新装真漂亮！"
只有一个小孩突然喊起来："可是他什么也没穿呀！"
大家先是愣住，接着，一个孩子说了真话，人群里也悄悄传开了。可皇帝呢，他只好硬着头皮，把大典举行完毕。`,
    questions: [
      { q: '骗子说，这衣服谁会看不见？', options: ['愚蠢或不称职的人', '所有的小孩子', '只有皇帝'], answer: 0 },
      { q: '最后是谁说出了"他什么也没穿"的真相？', options: ['一个天真的小孩', '皇帝本人', '一位大臣'], answer: 0 },
      { q: '这个故事讽刺了什么？', options: ['爱虚荣、不敢说真话的虚伪', '勤劳勇敢', '聪明机智'], answer: 0 }
    ]
  },
  {
    title: '夜莺',
    text: `在中国，皇帝的花园里有一只夜莺，歌声美极了。路过的人都说："这是我听过最动听的声音！"
可皇帝自己从没听过。大臣们赶紧去找，终于在树林里找到了那只小小的灰色鸟儿。
夜莺被请进宫，一开口歌唱，皇帝感动得流下泪来。全城的人都爱上了它的歌声。
不久，日本天皇送来一份礼物——一只镶满钻石的机械夜莺，上紧发条就能唱同一首歌，闪闪发亮。
大家都围着头机械鸟转，真正的夜莺悄悄飞回了森林。
后来，皇帝病了，死神站在他床边。机械夜莺坏了，没人会修。就在这时，窗外的树枝上，真正的夜莺唱起了歌。
它的歌声那样温柔，死神也听入了迷，慢慢退去。皇帝得救了。
皇帝要赏赐夜莺，把它留在金笼里。夜莺说："我不能住在笼子里。我愿意每晚飞来看你，在月光下为你歌唱。" 从此，它自由地唱着，做皇帝真正的朋友。`,
    questions: [
      { q: '故事里真正的夜莺，原来住在哪里？', options: ['皇帝花园的树林里', '日本送来的礼盒里', '一个金笼子里'], answer: 0 },
      { q: '后来代替真夜莺、会唱歌的是什么？', options: ['一只机械夜莺', '一面镜子', '一只猫'], answer: 0 },
      { q: '是谁在皇帝病重时唱走了死神？', options: ['真正的夜莺', '机械夜莺', '大臣们'], answer: 0 }
    ]
  },
  {
    title: '坚定的锡兵',
    text: `从前有二十五个锡做的士兵，都是用同一把旧锡勺熔出来的。最后一个锡兵做出来时，锡不够了，所以他只有一条腿。
锡兵们排成一排，神气极了。他们望着对面桌上一个纸做的、踮着脚尖跳舞的小姑娘——她也是一条腿站着。独腿锡兵一下子爱上了她。
夜里，调皮的小孩把独腿锡兵放到窗外。他掉在街上，经历了一整夜的冒险：被纸船载着漂过下水道，又落进大鱼肚里，最后被厨师剖鱼时发现了，又回到了原来的房间。
可小姑娘还在对面桌上。
有一天，不知是谁，把独腿锡兵扔进了火炉。火焰舔着他，他的身体渐渐熔化，但他始终坚定地站着，枪扛在肩上，眼睛望着心爱的小姑娘。
风把纸做的小姑娘吹进了火炉，飞到锡兵身边。
第二天，女仆倒炉灰时，发现锡兵化成了一颗小小的、心形的锡块；而小姑娘，只剩下那颗亮晶晶的锡心。`,
    questions: [
      { q: '这个锡兵和其他锡兵有什么不一样？', options: ['他只有一条腿', '他是最高大的', '他会开口说话'], answer: 0 },
      { q: '锡兵一直默默地爱着谁？', options: ['纸做的舞蹈小姑娘', '锡做的公主', '一只小猫'], answer: 0 },
      { q: '故事表现了锡兵怎样的品质？', options: ['无论经历什么都很坚定', '懒惰怕事', '见风使舵'], answer: 0 }
    ]
  }
];

/* ---------- 阅读次数（按当前小朋友账号隔离，存本地 localStorage） ---------- */
function storyReadKey() {
  const c = (typeof Account !== 'undefined' && Account.current && Account.current());
  const id = (c && (c.id || c.name)) || 'default';
  return 'mumu_story_reads_' + id;
}
function getReads() {
  try { return JSON.parse(localStorage.getItem(storyReadKey()) || '{}'); } catch (e) { return {}; }
}
function bumpRead(idx) {
  const r = getReads();
  r[idx] = (r[idx] || 0) + 1;
  try { localStorage.setItem(storyReadKey(), JSON.stringify(r)); } catch (e) {}
  return r[idx];
}

/* 年内第几天 → 决定今天推荐哪一篇 */
function storyDayIndex() {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 0);
  return Math.floor((now - start) / 86400000) % STORIES.length;
}

/* AI 推荐今日故事：根据已学汉字，从故事库挑最贴近的一篇（本地词频匹配优先，AI 增强为补充说明）
   返回 Promise<{idx, reason}>；失败/未开启 → 默认当日篇 */
async function storyAiPick() {
  const def = { idx: storyDayIndex(), reason: '' };
  try {
    if (typeof Api === 'undefined' || !App.state.settings) return def;
    const s = App.state.settings;
    if (!(s.deepseek_on === '1' && s.deepseek_api_key)) return def;
    // 取最近学的 20 个字
    const d = await apiGet('/api/learn/today', {}).catch(() => null);
    const words = (d && d.words) || [];
    const chars = words.slice(0, 20).map(w => w.char).join('');
    if (chars.length < 3) return def;
    const titles = STORIES.map((st, i) => `${i + 1}.《${st.title}》`).join('\n');
    const prompt = `小朋友最近在学这些字：${chars}。\n可选故事：\n${titles}\n请选一篇最适合他现在读的故事（与学过的字相关、情节适合当前识字水平），只输出 JSON：{"idx":数字(1~${STORIES.length}),"reason":"简短理由(≤15字)"}，不要额外文字。`;
    const tip = await Api.deepseekChat('你是儿童阅读启蒙老师，严格只输出 JSON。', prompt, s);
    const parsed = JSON.parse(tip);
    const idx = Number(parsed.idx);
    if (idx >= 1 && idx <= STORIES.length) return { idx: idx - 1, reason: parsed.reason || '' };
    return def;
  } catch (e) { return def; }
}

function weekdayCN(d) {
  return ['日', '一', '二', '三', '四', '五', '六'][d.getDay()];
}

function loadStory() {
  const root = document.getElementById('view-story');
  // 学习页内嵌模式：优先渲染到 #storyBody（三合一），无则用独立视图 #view-story
  const host = document.getElementById('storyBody') || root;
  mergeStoryExtra();   // 兜底：若加载顺序问题导致扩充库未合并，此刻补齐
  if (!host) return;
  const now = new Date();
  const dateStr = `${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日 星期${weekdayCN(now)}`;
  const todayIdx = storyDayIndex();
  let currentIdx = todayIdx;
  let player = null;
  // 暴露给全局 stopAllSpeech：切菜单/点下一个时立即停掉故事朗读
  window.__stopStory = () => { if (player) { try { player.stop(); } catch (e) {} player = null; } };
  let aiReason = '';
  let userPicked = false;   // 用户是否手动选过故事（选过之后 AI 推荐不再覆盖）
  let curAge = 'all';   // 当前年龄段筛选：'all' | '3-4' | '5-6' | '7-8'

  // 年龄段筛选 tab（含全部）
  const AGE_TABS = [
    { k: 'all', label: '🌟 全部' },
    { k: '3-4', label: '🐣 3-4岁' },
    { k: '5-6', label: '🐥 5-6岁' },
    { k: '7-8', label: '🦅 7-8岁' },
  ];

  function ageOf(s) { return s.age || '5-6'; }   // 内置 7 篇无 age 字段，默认 5-6

  // 当前年龄段过滤后的故事列表
  function filteredList() {
    return STORIES.map((s, i) => ({ s, i }))
      .filter(x => curAge === 'all' || ageOf(x.s) === curAge);
  }

  // 渲染下拉框选项（原生 select，选项随年龄 tab 变化）
  // 关键：首项是「占位项」，且每次选完立刻把 select 复位到占位项——
  // 否则选中值与当前值相同（尤其是列表第一篇）时浏览器不会触发 change，会出现「选了没反应」。
  function renderPicker() {
    const list = filteredList();
    if (!list.length) {
      pickerEl.innerHTML = '<div class="story-empty">这个年龄段的故事还没有哦～</div>';
      return;
    }
    const rd = getReads();
    const opts = list.map(({ s, i }) =>
      `<option value="${i}">${i === currentIdx ? '📖 ' : ''}${esc(s.title)}${rd[i] ? '（已读' + rd[i] + '次）' : ''}</option>`
    ).join('');
    pickerEl.innerHTML = `<select class="story-select" id="storySelect" aria-label="选择故事">` +
      `<option value="" selected>👉 点这里选故事（共 ${list.length} 篇）</option>${opts}</select>`;
    const sel = document.getElementById('storySelect');
    const choose = () => {
      if (sel.value === '') return;
      const idx = Number(sel.value);
      if (!STORIES[idx]) return;
      sel.value = '';        // 立刻复位：下次再选同一篇仍能触发 change
      userPicked = true;     // 用户已手选 → 之后 AI 推荐不再覆盖
      currentIdx = idx;
      aiReason = '';
      collapsePicker();      // 选择成功 → 折叠下拉区
      renderReader(idx);
    };
    sel.onchange = choose;
  }

  // 折叠选择区：只留「换一篇」按钮，故事正文占满
  function collapsePicker() {
    const wrap = document.getElementById('storyPickerWrap');
    const btn = document.getElementById('btnStorySwitch');
    if (wrap) wrap.style.display = 'none';
    if (btn) btn.style.display = '';
  }

  // 展开选择区：显示年龄 tab + 下拉框
  function expandPicker() {
    const wrap = document.getElementById('storyPickerWrap');
    const btn = document.getElementById('btnStorySwitch');
    if (wrap) wrap.style.display = '';
    if (btn) btn.style.display = 'none';
    const ageTabsEl = document.getElementById('storyAgeTabs');
    if (ageTabsEl) ageTabsEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  host.innerHTML = `
    <div class="card story-card-wrap">
      <div class="card-head"><h2>📖 每日故事</h2><span style="color:var(--ink-soft)">${dateStr}</span></div>
      <div class="story-picker-wrap" id="storyPickerWrap">
        <div class="story-age-tabs" id="storyAgeTabs">
          ${AGE_TABS.map(t => `<button class="age-tab${t.k === curAge ? ' active' : ''}" data-age="${t.k}">${t.label}</button>`).join('')}
        </div>
        <div class="story-picker" id="storyPicker"></div>
      </div>
      <button class="btn btn-blue btn-story-switch" id="btnStorySwitch" style="display:none">🔄 换一篇故事</button>
      <div id="storyReader"></div>
      <div class="story-quiz" id="storyQuiz" style="display:none"></div>
    </div>`;

  const readerEl = document.getElementById('storyReader');
  const quizEl = document.getElementById('storyQuiz');
  const pickerEl = document.getElementById('storyPicker');
  document.getElementById('btnStorySwitch').onclick = () => {
    renderPicker();
    expandPicker();
  };

  // 年龄段 tab 切换：重新渲染下拉框选项
  const ageTabs = document.getElementById('storyAgeTabs');
  if (ageTabs) ageTabs.addEventListener('click', e => {
    const tab = e.target.closest('.age-tab');
    if (!tab) return;
    curAge = tab.dataset.age;
    ageTabs.querySelectorAll('.age-tab').forEach(t => t.classList.toggle('active', t === tab));
    renderPicker();
  });

  renderPicker();

  // AI 推荐今日故事（异步，成功则切到推荐篇并提示理由）
  // 注意：若用户已经自己选了一篇，绝不覆盖（否则会出现「刚选的那篇被顶掉」）
  storyAiPick().then(pick => {
    if (userPicked) return;
    if (pick.idx !== currentIdx) {
      currentIdx = pick.idx;
      aiReason = pick.reason || '';
      const sel = document.getElementById('storySelect');
      if (sel) sel.value = String(pick.idx);
      collapsePicker();
      renderReader(pick.idx);
    }
  });

  function refreshChip(idx) {
    // 下拉模式：更新对应 option 文本里的已读次数
    const sel = document.getElementById('storySelect');
    if (sel) {
      const opt = sel.querySelector(`option[value="${idx}"]`);
      if (opt) {
        const base = STORIES[idx] ? STORIES[idx].title : '';
        const n = getReads()[idx];
        opt.textContent = `${idx === currentIdx ? '📖 ' : ''}${base}${n ? '（已读' + n + '次）' : ''}`;
      }
    }
  }

  function renderReader(idx) {
    const s = STORIES[idx];
    const paras = s.text.split('\n').map(p => p.trim()).filter(Boolean).map(p => `<p>${esc(p)}</p>`).join('');
    quizEl.style.display = 'none';
    quizEl.innerHTML = '';
    if (player) { player.stop(); player = null; }
    readerEl.innerHTML = `
      <h3 class="story-title">《${esc(s.title)}》${aiReason ? `<span class="story-ai-reason">🤖 ${esc(aiReason)}</span>` : ''}</h3>
      <div class="story-body" id="storyTextBody">${paras}</div>
      <div class="story-actions" id="storyActions">
        <button class="btn btn-primary btn-xl" id="btnPlayStory">▶ 朗读故事</button>
        <button class="btn btn-xl" id="btnPauseStory" style="display:none">⏸ 暂停</button>
        <button class="btn btn-xl" id="btnReplayStory" style="display:none">🔄 重读</button>
      </div>
      <div class="story-status" id="storyStatus"></div>`;

    const btnPlay = document.getElementById('btnPlayStory');
    const btnPause = document.getElementById('btnPauseStory');
    const btnReplay = document.getElementById('btnReplayStory');
    const status = document.getElementById('storyStatus');

    function setButtons(state) {
      if (state === 'idle') {
        btnPlay.textContent = '▶ 朗读故事'; btnPlay.style.display = '';
        btnPause.style.display = 'none'; btnReplay.style.display = 'none';
      } else if (state === 'playing') {
        btnPlay.style.display = 'none'; btnPause.style.display = ''; btnPause.textContent = '⏸ 暂停'; btnReplay.style.display = '';
      } else if (state === 'paused') {
        btnPause.textContent = '▶ 继续'; btnPlay.style.display = 'none'; btnReplay.style.display = '';
      } else if (state === 'done') {
        btnPlay.style.display = ''; btnPlay.textContent = '▶ 再听一遍'; btnPause.style.display = 'none'; btnReplay.style.display = '';
      }
    }

    async function ensureAudio() {
      if (!AUDIO_MAP) await loadAudioMap();
      if (!STORY_SENTENCE_MAP) await loadStorySentences();
      return AUDIO_MAP && Object.keys(AUDIO_MAP).length > 0;
    }

    function newPlayer() {
      if (player) player.stop();
      setButtons('playing');
      status.textContent = '🔊 正在用儿童音朗读…';
      player = makeStoryPlayer(s.text, () => {
        setButtons('done');
        const n = bumpRead(idx);
        refreshChip(idx);
        status.textContent = `✅ 读完啦，这是你第 ${n} 次读《${s.title}》～`;
        revealQuiz(s);
      });
      player.start();
    }

    btnPlay.onclick = async () => {
      if (App.state.settings && App.state.settings.voice_on === '0') { toast('语音已关闭，无法朗读'); return; }
      if (!(await ensureAudio())) { toast('音频包未加载，请刷新页面重试'); return; }
      newPlayer();
    };
    btnPause.onclick = () => {
      if (!player) return;
      if (player.isPlaying) { player.pause(); setButtons('paused'); status.textContent = '⏸ 已暂停'; }
      else if (player.isPaused) { player.resume(); setButtons('playing'); status.textContent = '🔊 继续朗读…'; }
    };
    btnReplay.onclick = async () => {
      if (App.state.settings && App.state.settings.voice_on === '0') { toast('语音已关闭，无法朗读'); return; }
      if (!(await ensureAudio())) { toast('音频包未加载，请刷新页面重试'); return; }
      newPlayer();
    };
  }

  // 点击切换故事（事件委托，切换时停止当前朗读并刷新阅读区）
  // 下拉框已由 renderPicker 绑定 onchange，无需事件委托

  renderReader(currentIdx);
  // 首屏保持选择区展开：默认展示今日推荐篇，孩子可先选别的再看
  expandPicker();
}

function revealQuiz(s) {
  const qbox = document.getElementById('storyQuiz');
  if (!qbox) return;
  qbox.style.display = 'block';
  qbox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  qbox.innerHTML = `<div class="quiz-head">🌟 故事读完了，来回答 3 个小问题，看看你记住了没有～</div>`;
  speak('故事读完了，来回答三个小问题，看看你记住了没有');
  let done = 0;
  s.questions.forEach((item, qi) => {
    const qel = document.createElement('div');
    qel.className = 'quiz-q';
    qel.innerHTML = `<div class="quiz-qtext">${qi + 1}. ${esc(item.q)}</div>`;
    const qt = qel.querySelector('.quiz-qtext');
    qt.style.cursor = 'pointer'; qt.title = '读一读';
    qt.onclick = () => speak(item.q);   // 点题干也可朗读
    item.options.forEach((opt, oi) => {
      const b = document.createElement('button');
      b.className = 'quiz-opt';
      b.innerHTML = `${esc(opt)}<span class="opt-spk" title="读一读">🔊</span>`;
      b.onclick = () => {
        if (qel.classList.contains('answered')) return;
        qel.classList.add('answered');
        const opts = qel.querySelectorAll('.quiz-opt');
        opts.forEach((o, i) => {
          o.disabled = true;
          if (i === item.answer) o.classList.add('correct');
          if (i === oi && oi !== item.answer) o.classList.add('wrong');
        });
        if (oi === item.answer) {
          qel.insertAdjacentHTML('beforeend', `<div class="quiz-fb ok">✅ 答对啦，真棒！</div>`);
        } else {
          qel.insertAdjacentHTML('beforeend', `<div class="quiz-fb no">❌ 正确答案是：${esc(item.options[item.answer])}</div>`);
        }
        done++;
        if (done === s.questions.length) {
          qbox.insertAdjacentHTML('beforeend', `<div class="quiz-done">🎉 全部完成！你认真听故事的样子最可爱啦～</div>`);
          if (window.confetti) confetti(50);
        }
      };
      const spk = b.querySelector('.opt-spk');
      if (spk) spk.onclick = (e) => { e.stopPropagation(); speak(opt); };
      qel.appendChild(b);
    });
    qbox.appendChild(qel);
    if (qi === 0) setTimeout(() => speak(item.q), 400);   // 自动朗读第一题题干
  });
}

VIEW_INIT.story = loadStory;

/* ---------- 合并扩充故事库（story-data.js，按 window.STORY_EXTRA 加载） ----------
   幂等：已合并则跳过；若加载顺序导致当时 STORY_EXTRA 未就绪，loadStory 入口会再补一次。 */
let _storyExtraMerged = false;
function mergeStoryExtra() {
  if (_storyExtraMerged) return;
  if (window.STORY_EXTRA && Array.isArray(window.STORY_EXTRA)) {
    STORIES.push(...window.STORY_EXTRA);
    _storyExtraMerged = true;
  }
}
mergeStoryExtra();
