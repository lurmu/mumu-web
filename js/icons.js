/* ============ 木木识字 · 卡通简笔画图标集 ============
   全部采用圆头圆角的「简笔画」线条风格（stroke-linecap/join: round），
   颜色继承 currentColor，方便主题色随状态变化。
   用法：
     svgIcon('home', 26)                 -> 返回一个 <svg> 字符串
     mountIcons()                        -> 自动把页面里 .tic[data-ic] 等占位符换成对应图标
*/
const ICONS = {
  /* —— 导航 / 通用（卡通简笔画：圆头圆角、统一 48 网格、stroke 4，关键处用 currentColor 填充增加童趣） —— */
  home: `<path d="M24 10 L9 23 H13 V39 H35 V23 H39 Z"/><path d="M19 39 V29 H29 V39"/><rect x="22" y="31" width="4" height="8" rx="1.5" fill="currentColor" stroke="none"/>`,
  book: `<path d="M24 12 C16 7 9 10 9 10 V37 C9 37 16 34 24 39 C32 34 39 37 39 37 V10 C39 10 32 7 24 12 Z"/><path d="M24 12 V39"/>`,
  review: `<path d="M14 23 A12 12 0 0 1 37 20"/><path d="M37 12 V20 H29"/><path d="M34 25 A12 12 0 0 1 11 28"/><path d="M11 36 V28 H19"/>`,
  medal: `<circle cx="24" cy="30" r="9"/><path d="M17 13 L24 25 L31 13"/><path d="M15 13 H33"/>`,
  honor: `<rect x="10" y="13" width="28" height="26" rx="3"/><path d="M24 13 V9 M19 9 H29 V12 H19 Z"/><path d="M24 19 l2.6 5.4 5.8.4 -4.4 3.9 1.4 5.7 -5.4 -3.2 -5.4 3.2 1.4 -5.7 -4.4 -3.9 5.8 -.4 z" fill="currentColor" stroke="none" opacity=".85"/>`,
  user: `<circle cx="24" cy="18" r="8"/><path d="M11 40 C11 30 37 30 37 40"/>`,
  game: `<rect x="9" y="17" width="30" height="15" rx="7.5"/><circle cx="16" cy="24.5" r="2.3"/><circle cx="22" cy="24.5" r="2.3"/><path d="M31 21 V28 M27.5 24.5 H34.5"/>`,
  pinyin: `<path d="M10 16 H28 A6 6 0 0 1 34 22 V27 A6 6 0 0 1 28 33 H19 L13 39 V33 H10 A6 6 0 0 1 4 27 V22 A6 6 0 0 1 10 16 Z"/><path d="M13 24 H27"/>`,
  stack: `<path d="M24 10 L39 18 L24 26 L9 18 Z"/><path d="M9 24 L24 32 L39 24"/><path d="M9 30 L24 38 L39 30"/>`,
  gear: `<circle cx="24" cy="24" r="7"/><path d="M24 7 V14 M24 34 V41 M7 24 H14 M34 24 H41 M12 12 L17 17 M31 31 L36 36 M36 12 L31 17 M17 31 L12 36"/>`,
  mascot: `<circle cx="24" cy="26" r="15" fill="#9AD9AE" stroke="#4FA876" stroke-width="3"/><path d="M24 11 V6" stroke="#6B4A2B" stroke-width="3" stroke-linecap="round"/><path d="M24 9 C20 6 15 7 14 11 C19 12 23 11 24 9 Z" fill="#6FCB87" stroke="#3F9E5C" stroke-width="1.5"/><path d="M24 9 C28 6 33 7 34 11 C29 12 25 11 24 9 Z" fill="#6FCB87" stroke="#3F9E5C" stroke-width="1.5"/><circle cx="19" cy="25" r="2.4" fill="#3A322C"/><circle cx="29" cy="25" r="2.4" fill="#3A322C"/><circle cx="15.5" cy="29" r="2.2" fill="#FFB3C7" opacity=".85"/><circle cx="32.5" cy="29" r="2.2" fill="#FFB3C7" opacity=".85"/><path d="M20 30 C22 33 26 33 28 30" stroke="#3A322C" stroke-width="2.2" fill="none" stroke-linecap="round"/>`,
  study: `<path d="M24 13 C16 8 9 11 9 11 V37 C9 37 16 34 24 39 C32 34 39 37 39 37 V11 C39 11 32 8 24 13 Z"/><path d="M24 13 V39"/><path d="M30 17 l1.6 3.8 4 1.6 -4 1.6 -1.6 3.8 -1.6 -3.8 -4 -1.6 4 -1.6 z" fill="currentColor" stroke="none"/>`,
  exam: `<rect x="14" y="11" width="20" height="28" rx="3"/><path d="M20 11 V9 H28 V11"/><path d="M18 23 L22 27 L30 18"/>`,

  /* —— 操作 —— */
  play: `<circle cx="24" cy="24" r="17"/><path d="M20 16 L34 24 L20 32 Z" fill="currentColor" stroke="none"/>`,
  sound: `<path d="M10 19 H16 L24 13 V35 L16 29 H10 Z"/><path d="M30 18 A8 8 0 0 1 30 30 M34 14 A14 14 0 0 1 34 34"/>`,
  slow: `<path d="M33 30 C33 25 28 25 25 27 L13 27 C9 28 9 33 13 33 L33 33 C36 33 36 30 33 30 Z"/><circle cx="21" cy="20" r="8"/><path d="M21 20 a3.5 3.5 0 1 1 -2.5 1.2" fill="none"/><path d="M37 24 l3 -2 M37 27 l3 2"/>`,
  pen: `<path d="M31 9 L39 17 L21 35 L13 37 L15 29 Z"/><path d="M29 11 L37 19"/>`,
  trash: `<path d="M14 16 H34 M18 16 V12 H30 V16 M16 16 L18 38 H30 L32 16"/><path d="M21 21 V32 M27 21 V32"/>`,
  mic: `<rect x="18" y="11" width="12" height="20" rx="6"/><path d="M14 24 A10 10 0 0 0 34 24"/><path d="M24 34 V40 M19 40 H29"/>`,
  star: `<path d="M24 9 L28.8 20.4 L41 21 L31.5 29.6 L34.8 41 L24 34 L13.2 41 L16.5 29.6 L7 21 L19.2 20.4 Z"/>`,
  candy: `<circle cx="24" cy="24" r="8.5"/><path d="M24 15 V33 M15 24 H33"/><path d="M15 24 L8 18 M15 24 L8 30 M33 24 L40 18 M33 24 L40 30"/>`,
  trophy: `<path d="M16 11 H32 V20 A8 8 0 0 1 16 20 Z"/><path d="M16 14 H10 V18 A6 6 0 0 0 16 22 M32 14 H38 V18 A6 6 0 0 1 32 22"/><path d="M24 28 V34 M18 38 H30 V34 H18 Z"/>`,
  heart: `<path d="M24 34 C10 25 11 14 18 14 C21.5 14 24 17 24 17 C24 17 26.5 14 30 14 C37 14 38 25 24 34 Z"/>`,
  check: `<path d="M13 25 L21 33 L36 15"/>`,
  close: `<path d="M15 15 L33 33 M33 15 L15 33"/>`,
  arrow: `<path d="M22 12 L34 24 L22 36"/><path d="M14 24 H34"/>`,
  back: `<path d="M26 12 L14 24 L26 36"/><path d="M14 24 H34"/>`,
  plus: `<path d="M24 14 V34 M14 24 H34"/>`,
  download: `<path d="M24 13 V31 M16 25 L24 33 L32 25 M13 38 H35"/>`,
  edit: `<path d="M31 9 L39 17 L21 35 L13 37 L15 29 Z"/><path d="M29 11 L37 19"/>`,
  spark: `<path d="M24 8 L27 20 L39 23 L27 26 L24 40 L21 26 L9 23 L21 20 Z"/>`,
  sun: `<circle cx="24" cy="24" r="9"/><path d="M24 5 V11 M24 37 V43 M5 24 H11 M37 24 H43 M11 11 L15 15 M37 11 L33 15 M11 37 L15 33 M37 37 L33 33"/>`,
  cloud: `<path d="M14 33 A8 8 0 0 1 14 17 A10 10 0 0 1 33 19 A7 7 0 0 1 32 33 Z"/>`,
  tree: `<path d="M24 9 L33 26 H15 Z"/><path d="M27 20 L37 38 H17 Z"/><path d="M24 38 V43 M19 43 H29"/>`,
  book2: `<path d="M9 13 H30 A5 5 0 0 1 35 18 V35 A5 5 0 0 1 30 30 H9 Z"/><path d="M9 13 V35 M30 13 V30"/>`,
  sprout: `<path d="M24 38 V22"/><path d="M24 26 C24 18 16 16 12 18 C12 26 20 28 24 26 Z"/><path d="M24 24 C24 17 32 15 36 18 C36 25 28 27 24 24 Z"/><path d="M21 38 H27"/>`,
  brain: `<path d="M19 14 A7 7 0 0 0 12 22 A7 7 0 0 0 14 33 A6 6 0 0 0 24 34 V14 A5 5 0 0 0 19 14 Z"/><path d="M29 14 A7 7 0 0 1 36 22 A7 7 0 0 1 34 33 A6 6 0 0 1 24 34"/>`,
  chart: `<path d="M10 38 V12 M10 38 H40"/><path d="M16 32 V24 M24 32 V18 M32 32 V27"/>`,
  shield: `<path d="M24 8 L37 13 V23 C37 32 31 38 24 41 C17 38 11 32 11 23 V13 Z"/>`,
  flag: `<path d="M14 9 V39 M14 11 H33 L28 17 L33 23 H14"/>`,
  robot: `<rect x="13" y="15" width="22" height="18" rx="5"/><circle cx="20" cy="24" r="2.2" fill="currentColor" stroke="none"/><circle cx="28" cy="24" r="2.2" fill="currentColor" stroke="none"/><path d="M24 9 V15 M18 9 H30"/><path d="M17 33 V37 M31 33 V37"/>`,
  key: `<circle cx="18" cy="20" r="7"/><path d="M23 25 L38 40 M32 34 L36 30 M28 30 L32 26"/>`,
};

function svgIcon(name, size = 28, cls = '') {
  const inner = ICONS[name] || '';
  return `<svg class="ic ${cls}" width="${size}" height="${size}" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
}

/* 把页面中的占位符替换为图标。占位符约定：
   .tic[data-ic]  -> 导航/普通图标位
   .brand-icon    -> 品牌吉祥物
*/
function mountIcons() {
  document.querySelectorAll('.tic').forEach(s => {
    const n = s.dataset.ic;
    if (n) s.innerHTML = svgIcon(n, parseInt(s.dataset.size || '26', 10));
  });
  const b = document.querySelector('.brand-icon');
  if (b) b.innerHTML = svgIcon('mascot', 40);
}

/* 首页 hero 卡通插画场景（太阳 / 云 / 山丘 / 树 / 书 / 小芽） */
function sceneHero() {
  return `<svg class="hero-scene" viewBox="0 0 320 200" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <circle cx="262" cy="44" r="26" fill="#FFE29A" stroke="#FFD166" stroke-width="3"/>
    <g stroke="#FFD166" stroke-width="3" stroke-linecap="round">
      <path d="M262 6 V14 M262 74 V82 M224 44 H232 M292 44 H300 M236 18 L242 24 M288 18 L282 24 M236 70 L242 64 M288 70 L282 64"/>
    </g>
    <path d="M40 56 A14 14 0 0 1 40 28 A18 18 0 0 1 76 32 A12 12 0 0 1 74 56 Z" fill="#fff" stroke="#CFE6F5" stroke-width="3"/>
    <path d="M120 50 A12 12 0 0 1 120 26 A15 15 0 0 1 150 30 A10 10 0 0 1 148 50 Z" fill="#fff" stroke="#CFE6F5" stroke-width="3"/>
    <path d="M0 168 Q60 138 120 160 T240 156 T320 168 V200 H0 Z" fill="#B5E6C4" stroke="#84D6A0" stroke-width="3"/>
    <path d="M0 184 Q70 162 150 180 T320 182 V200 H0 Z" fill="#D8F0E0"/>
    <g transform="translate(60 92)">
      <path d="M24 90 V58" stroke="#84A56B" stroke-width="6" stroke-linecap="round"/>
      <path d="M24 66 C24 50 10 46 4 50 C4 64 18 68 24 66 Z" fill="#B5E6C4" stroke="#84D6A0" stroke-width="3"/>
      <path d="M24 62 C24 48 38 44 44 49 C44 62 30 66 24 62 Z" fill="#B5E6C4" stroke="#84D6A0" stroke-width="3"/>
    </g>
    <g transform="translate(150 70)">
      <path d="M9 19 H30 A5 5 0 0 1 35 24 V41 A5 5 0 0 1 30 36 H9 Z" fill="#fff" stroke="#FF8FAE" stroke-width="3"/>
      <path d="M9 19 V41 M30 19 V36" stroke="#FF8FAE" stroke-width="3"/>
      <path d="M42 19 H63 A5 5 0 0 1 68 24 V41 A5 5 0 0 1 63 36 H42 Z" fill="#FFEAF0" stroke="#FFB3C7" stroke-width="3"/>
      <path d="M42 19 V41 M63 19 V36" stroke="#FFB3C7" stroke-width="3"/>
    </g>
    <g transform="translate(232 96)">
      <path d="M24 92 V52" stroke="#84A56B" stroke-width="6" stroke-linecap="round"/>
      <path d="M24 60 C24 46 12 42 6 47 C6 64 22 68 24 60 Z" fill="#B5E6C4" stroke="#84D6A0" stroke-width="3"/>
      <path d="M24 56 C24 43 38 39 45 45 C45 60 30 64 24 56 Z" fill="#B5E6C4" stroke="#84D6A0" stroke-width="3"/>
      <circle cx="20" cy="22" r="2" fill="#4A4038"/><circle cx="30" cy="22" r="2" fill="#4A4038"/>
      <path d="M20 30 C23 33 27 33 30 30" stroke="#4A4038" stroke-width="2.4" stroke-linecap="round"/>
    </g>
  </svg>`;
}
