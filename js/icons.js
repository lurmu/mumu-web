/* ============ 木木识字 · 粘土 3D 矢量图标集 ============
   风格：软糖/粘土质感 —— 实心填充 + 左上方白色高光 + 圆润无锐角。
   主色取自新设计系统：薄荷绿#7BD3B6 / 蜜桃橙#FFB88C / 天空蓝#7EC8E3 / 柠檬黄#F9E076 / 珊瑚粉#FF9EB5 / 薰衣草紫#B8A6F0。
   用法：
     svgIcon('home', 26)          -> 返回一个 <svg> 字符串
     mountIcons()                 -> 自动把页面里 .tic[data-ic] 占位符换成图标
   说明：粘土图标用 <g stroke="none"> 包裹以屏蔽外层描边；线描图标沿用 currentColor 描边。
*/
const ICONS = {
  /* —— 导航 / 通用（粘土实心风，viewBox 0 0 48 48）—— */
  home: `<g stroke="none">
    <path d="M24 7 L41 24 H37 V40 H11 V24 H7 Z" fill="#FFB88C"/>
    <rect x="13" y="24" width="22" height="17" rx="5" fill="#7BD3B6"/>
    <rect x="19" y="29" width="10" height="12" rx="3" fill="#fff"/>
    <circle cx="24" cy="35" r="2.1" fill="#5b5147"/>
    <path d="M21.5 34 a1.5 1.5 0 1 1 2.4.6" stroke="#5b5147" stroke-width="1.5" fill="none" stroke-linecap="round"/>
    <path d="M25.1 34 a1.5 1.5 0 1 1 2.4.6" stroke="#5b5147" stroke-width="1.5" fill="none" stroke-linecap="round"/>
    <path d="M22 37.5 Q24 39.5 26 37.5" stroke="#5b5147" stroke-width="1.5" fill="none" stroke-linecap="round"/>
    <ellipse cx="20" cy="13" rx="5" ry="3" fill="#fff" opacity=".4"/>
  </g>`,
  book: `<g stroke="none">
    <path d="M24 11 C16 7 9 10 9 10 V38 C9 38 16 35 24 40 C32 35 39 38 39 38 V10 C39 10 32 7 24 11 Z" fill="#FFB88C"/>
    <path d="M24 11 V40" stroke="#fff" stroke-opacity=".6" stroke-width="2"/>
    <path d="M24 18 l1.6 3.8 4 1.6 -4 1.6 -1.6 3.8 -1.6 -3.8 -4 -1.6 4 -1.6 z" fill="#F9E076"/>
    <ellipse cx="18" cy="16" rx="5" ry="3" fill="#fff" opacity=".4"/>
  </g>`,
  study: `<g stroke="none">
    <path d="M24 12 C16 8 9 11 9 11 V37 C9 37 16 34 24 39 C32 34 39 37 39 37 V11 C39 11 32 8 24 12 Z" fill="#7BD3B6"/>
    <path d="M24 12 V39" stroke="#fff" stroke-opacity=".6" stroke-width="2"/>
    <path d="M30 17 l1.7 4 4.3 1.7 -4.3 1.7 -1.7 4.3 -1.7-4.3 -4.3-1.7 4.3-1.7z" fill="#F9E076"/>
    <ellipse cx="18" cy="16" rx="5" ry="3" fill="#fff" opacity=".4"/>
  </g>`,
  book2: `<g stroke="none">
    <path d="M9 13 H30 A5 5 0 0 1 35 18 V35 A5 5 0 0 1 30 30 H9 Z" fill="#FFB88C"/>
    <path d="M9 13 V35 M30 13 V30" stroke="#fff" stroke-opacity=".6" stroke-width="2"/>
    <circle cx="18" cy="22" r="3" fill="#fff"/>
    <ellipse cx="15" cy="18" rx="5" ry="3" fill="#fff" opacity=".4"/>
  </g>`,
  game: `<g stroke="none">
    <rect x="9" y="17" width="30" height="15" rx="7.5" fill="#7EC8E3"/>
    <circle cx="16" cy="24.5" r="2.6" fill="#fff"/>
    <circle cx="22" cy="24.5" r="2.6" fill="#fff"/>
    <circle cx="31" cy="21" r="2.4" fill="#FFB88C"/>
    <rect x="26" y="25" width="9" height="3" rx="1.5" fill="#FF9A6B"/>
    <ellipse cx="15" cy="20" rx="4" ry="2" fill="#fff" opacity=".5"/>
  </g>`,
  gear: `<g stroke="none" fill="#9B85E6">
    <rect x="21" y="3" width="6" height="7" rx="2"/>
    <rect x="21" y="3" width="6" height="7" rx="2" transform="rotate(45 24 24)"/>
    <rect x="21" y="3" width="6" height="7" rx="2" transform="rotate(90 24 24)"/>
    <rect x="21" y="3" width="6" height="7" rx="2" transform="rotate(135 24 24)"/>
    <rect x="21" y="3" width="6" height="7" rx="2" transform="rotate(180 24 24)"/>
    <rect x="21" y="3" width="6" height="7" rx="2" transform="rotate(225 24 24)"/>
    <rect x="21" y="3" width="6" height="7" rx="2" transform="rotate(270 24 24)"/>
    <rect x="21" y="3" width="6" height="7" rx="2" transform="rotate(315 24 24)"/>
    <circle cx="24" cy="24" r="13" fill="#B8A6F0"/>
    <circle cx="24" cy="24" r="5" fill="#fff"/>
    <ellipse cx="20" cy="20" rx="4" ry="2.5" fill="#fff" opacity=".4"/>
  </g>`,
  user: `<g stroke="none">
    <circle cx="24" cy="18" r="8" fill="#FFB88C"/>
    <path d="M11 40 C11 30 37 30 37 40 Z" fill="#7EC8E3"/>
    <ellipse cx="20" cy="15" rx="3" ry="2" fill="#fff" opacity=".4"/>
  </g>`,
  pinyin: `<g stroke="none">
    <path d="M10 16 H28 A6 6 0 0 1 34 22 V27 A6 6 0 0 1 28 33 H19 L13 39 V33 H10 A6 6 0 0 1 4 27 V22 A6 6 0 0 1 10 16 Z" fill="#7EC8E3"/>
    <rect x="12" y="22" width="16" height="2.6" rx="1.3" fill="#fff"/>
    <rect x="12" y="27" width="11" height="2.6" rx="1.3" fill="#fff" opacity=".8"/>
    <ellipse cx="15" cy="21" rx="4" ry="2" fill="#fff" opacity=".4"/>
  </g>`,
  exam: `<g stroke="none">
    <rect x="14" y="11" width="20" height="28" rx="4" fill="#FFB88C"/>
    <path d="M20 11 V9 H28 V11" fill="#FF9A6B"/>
    <path d="M18 23 L22 27 L30 18" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <ellipse cx="20" cy="16" rx="4" ry="2" fill="#fff" opacity=".4"/>
  </g>`,
  honor: `<g stroke="none">
    <path d="M17 12 L24 22 L31 12" stroke="#9B85E6" stroke-width="4" fill="none" stroke-linecap="round"/>
    <circle cx="24" cy="30" r="10" fill="#F9E076"/>
    <circle cx="24" cy="30" r="6" fill="#fff"/>
    <path d="M24 27 l1.4 3 3.2.3 -2.4 2.2 1 3.2 -2.8-1.8 -2.8 1.8 1-3.2 -2.4-2.2 3.2-.3z" fill="#FFB88C"/>
    <ellipse cx="21" cy="27" rx="3" ry="2" fill="#fff" opacity=".5"/>
  </g>`,
  medal: `<g stroke="none">
    <circle cx="24" cy="30" r="9" fill="#F9E076"/>
    <path d="M17 13 L24 25 L31 13" stroke="#FF9A6B" stroke-width="4" fill="none" stroke-linecap="round"/>
    <circle cx="24" cy="30" r="4.5" fill="#fff"/>
    <ellipse cx="21" cy="27" rx="3" ry="2" fill="#fff" opacity=".5"/>
  </g>`,
  chart: `<g stroke="none">
    <rect x="9" y="11" width="30" height="28" rx="5" fill="#7EC8E3"/>
    <rect x="14" y="24" width="5" height="9" rx="2" fill="#7BD3B6"/>
    <rect x="22" y="18" width="5" height="15" rx="2" fill="#FFB88C"/>
    <rect x="30" y="21" width="5" height="12" rx="2" fill="#F9E076"/>
    <ellipse cx="15" cy="16" rx="4" ry="2" fill="#fff" opacity=".4"/>
  </g>`,
  pen: `<g stroke="none">
    <path d="M31 9 L39 17 L21 35 L13 37 L15 29 Z" fill="#7EC8E3"/>
    <path d="M29 11 L37 19" stroke="#fff" stroke-opacity=".6" stroke-width="2"/>
    <path d="M13 37 L15 29 L21 35 Z" fill="#FFB88C"/>
    <ellipse cx="33" cy="13" rx="2.5" ry="1.5" fill="#fff" opacity=".5"/>
  </g>`,
  star: `<g stroke="none">
    <path d="M24 8 L28.8 20.4 L41 21 L31.5 29.6 L34.8 41 L24 34 L13.2 41 L16.5 29.6 L7 21 L19.2 20.4 Z" fill="#F9E076"/>
    <ellipse cx="20" cy="16" rx="4" ry="2" fill="#fff" opacity=".5"/>
  </g>`,
  candy: `<g stroke="none">
    <circle cx="24" cy="24" r="9" fill="#FF9EB5"/>
    <path d="M24 15 V33 M15 24 H33" stroke="#fff" stroke-width="2.5" opacity=".7"/>
    <path d="M15 24 L8 18 M15 24 L8 30 M33 24 L40 18 M33 24 L40 30" stroke="#FF9EB5" stroke-width="4" stroke-linecap="round"/>
    <ellipse cx="21" cy="21" rx="3" ry="2" fill="#fff" opacity=".5"/>
  </g>`,
  robot: `<g stroke="none">
    <rect x="13" y="15" width="22" height="18" rx="6" fill="#7EC8E3"/>
    <circle cx="20" cy="24" r="3" fill="#fff"/><circle cx="28" cy="24" r="3" fill="#fff"/>
    <circle cx="20" cy="24" r="1.4" fill="#5b5147"/><circle cx="28" cy="24" r="1.4" fill="#5b5147"/>
    <rect x="21" y="9" width="6" height="6" rx="2" fill="#FFB88C"/>
    <path d="M17 33 V37 M31 33 V37" stroke="#9B85E6" stroke-width="3" stroke-linecap="round"/>
    <ellipse cx="18" cy="20" rx="3" ry="2" fill="#fff" opacity=".5"/>
  </g>`,
  spark: `<g stroke="none">
    <path d="M24 8 L27 20 L39 23 L27 26 L24 40 L21 26 L9 23 L21 20 Z" fill="#F9E076"/>
    <ellipse cx="20" cy="16" rx="3" ry="1.6" fill="#fff" opacity=".5"/>
  </g>`,
  moon: `<g stroke="none">
    <path d="M30 38 A18 18 0 1 1 38 16 A14 14 0 0 0 30 38 Z" fill="#9B85E6"/>
    <circle cx="33" cy="20" r="2" fill="#fff" opacity=".7"/>
    <circle cx="38" cy="30" r="1.6" fill="#fff" opacity=".7"/>
  </g>`,
  check: `<g stroke="none">
    <circle cx="24" cy="24" r="16" fill="#7BD3B6"/>
    <path d="M16 24 L22 30 L33 17" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <ellipse cx="19" cy="20" rx="4" ry="2" fill="#fff" opacity=".4"/>
  </g>`,
  close: `<g stroke="none">
    <circle cx="24" cy="24" r="16" fill="#FF9EB5"/>
    <path d="M17 17 L31 31 M31 17 L17 31" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/>
  </g>`,
  plus: `<g stroke="none">
    <circle cx="24" cy="24" r="16" fill="#7EC8E3"/>
    <path d="M24 16 V32 M16 24 H32" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/>
  </g>`,
  arrow: `<g stroke="none">
    <circle cx="24" cy="24" r="16" fill="#F9E076"/>
    <path d="M20 16 L31 24 L20 32 M17 24 H31" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
  </g>`,
  back: `<g stroke="none">
    <circle cx="24" cy="24" r="16" fill="#F9E076"/>
    <path d="M28 16 L17 24 L28 32 M31 24 H17" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
  </g>`,
  download: `<g stroke="none">
    <circle cx="24" cy="24" r="16" fill="#7BD3B6"/>
    <path d="M24 15 V27 M19 22 L24 28 L29 22 M16 32 H32" stroke="#fff" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
  </g>`,
  edit: `<g stroke="none">
    <path d="M31 9 L39 17 L21 35 L13 37 L15 29 Z" fill="#FFB88C"/>
    <path d="M29 11 L37 19" stroke="#fff" stroke-opacity=".6" stroke-width="2"/>
    <path d="M13 37 L15 29 L21 35 Z" fill="#7EC8E3"/>
    <ellipse cx="33" cy="13" rx="2.5" ry="1.5" fill="#fff" opacity=".5"/>
  </g>`,
  trash: `<g stroke="none">
    <path d="M15 16 H33 L31 39 H17 Z" fill="#FF9EB5"/>
    <rect x="18" y="12" width="12" height="5" rx="2" fill="#FF7A9A"/>
    <rect x="22" y="20" width="4" height="13" rx="2" fill="#fff" opacity=".7"/>
  </g>`,
  sound: `<g stroke="none">
    <path d="M10 19 H16 L24 13 V35 L16 29 H10 Z" fill="#7EC8E3"/>
    <path d="M30 18 A8 8 0 0 1 30 30 M34 14 A14 14 0 0 1 34 34" stroke="#F9E076" stroke-width="3" fill="none" stroke-linecap="round"/>
    <ellipse cx="13" cy="20" rx="2" ry="3" fill="#fff" opacity=".4"/>
  </g>`,
  play: `<g stroke="none">
    <circle cx="24" cy="24" r="17" fill="#7BD3B6"/>
    <path d="M20 16 L34 24 L20 32 Z" fill="#fff"/>
  </g>`,
  mic: `<g stroke="none">
    <rect x="18" y="11" width="12" height="20" rx="6" fill="#7EC8E3"/>
    <path d="M14 24 A10 10 0 0 0 34 24" stroke="#FFB88C" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M24 34 V39 M19 39 H29" stroke="#9B85E6" stroke-width="3" fill="none" stroke-linecap="round"/>
  </g>`,

  /* —— 以下保留线描风（由 clay.css 的「粘土芯片」包裹，统一视觉）—— */
  review: `<path d="M14 23 A12 12 0 0 1 37 20"/><path d="M37 12 V20 H29"/><path d="M34 25 A12 12 0 0 1 11 28"/><path d="M11 36 V28 H19"/>`,
  stack: `<path d="M24 10 L39 18 L24 26 L9 18 Z"/><path d="M9 24 L24 32 L39 24"/><path d="M9 30 L24 38 L39 30"/>`,
  trophy: `<path d="M16 11 H32 V20 A8 8 0 0 1 16 20 Z"/><path d="M16 14 H10 V18 A6 6 0 0 0 16 22 M32 14 H38 V18 A6 6 0 0 1 32 22"/><path d="M24 28 V34 M18 38 H30 V34 H18 Z"/>`,
  heart: `<path d="M24 34 C10 25 11 14 18 14 C21.5 14 24 17 24 17 C24 17 26.5 14 30 14 C37 14 38 25 24 34 Z"/>`,
  sun: `<circle cx="24" cy="24" r="9"/><path d="M24 5 V11 M24 37 V43 M5 24 H11 M37 24 H43 M11 11 L15 15 M37 11 L33 15 M11 37 L15 33 M37 37 L33 33"/>`,
  cloud: `<path d="M14 33 A8 8 0 0 1 14 17 A10 10 0 0 1 33 19 A7 7 0 0 1 32 33 Z"/>`,
  tree: `<path d="M24 9 L33 26 H15 Z"/><path d="M27 20 L37 38 H17 Z"/><path d="M24 38 V43 M19 43 H29"/>`,
  sprout: `<path d="M24 38 V22"/><path d="M24 26 C24 18 16 16 12 18 C12 26 20 28 24 26 Z"/><path d="M24 24 C24 17 32 15 36 18 C36 25 28 27 24 24 Z"/><path d="M21 38 H27"/>`,
  brain: `<path d="M19 14 A7 7 0 0 0 12 22 A7 7 0 0 0 14 33 A6 6 0 0 0 24 34 V14 A5 5 0 0 0 19 14 Z"/><path d="M29 14 A7 7 0 0 1 36 22 A7 7 0 0 1 34 33 A6 6 0 0 1 24 34"/>`,
  shield: `<path d="M24 8 L37 13 V23 C37 32 31 38 24 41 C17 38 11 32 11 23 V13 Z"/>`,
  flag: `<path d="M14 9 V39 M14 11 H33 L28 17 L33 23 H14"/>`,
  key: `<circle cx="18" cy="20" r="7"/><path d="M23 25 L38 40 M32 34 L36 30 M28 30 L32 26"/>`,
  slow: `<path d="M33 30 C33 25 28 25 25 27 L13 27 C9 28 9 33 13 33 L33 33 C36 33 36 30 33 30 Z"/><circle cx="21" cy="20" r="8"/><path d="M21 20 a3.5 3.5 0 1 1 -2.5 1.2" fill="none"/><path d="M37 24 l3 -2 M37 27 l3 2"/>`,

  /* —— 游戏乐园五大模式图标（粘土风） —— */
  g_link: `<g stroke="none">
    <circle cx="19" cy="24" r="9" fill="#7EC8E3"/>
    <circle cx="29" cy="24" r="9" fill="#FFB88C"/>
    <circle cx="19" cy="24" r="4" fill="#fff"/>
    <circle cx="29" cy="24" r="4" fill="#fff"/>
    <ellipse cx="16" cy="20" rx="3" ry="2" fill="#fff" opacity=".4"/>
  </g>`,
  g_pair: `<g stroke="none">
    <path d="M14 14 H24 a4 4 0 0 0 8 0 H34 V24 a4 4 0 0 1 0 8 V34 H24 a4 4 0 0 0 -8 0 H14 Z" fill="#7BD3B6"/>
    <circle cx="28" cy="14" r="3" fill="#fff"/>
    <circle cx="28" cy="34" r="3" fill="#fff"/>
    <ellipse cx="20" cy="20" rx="4" ry="2" fill="#fff" opacity=".4"/>
  </g>`,
  g_lianzi: `<g stroke="none">
    <rect x="8" y="15" width="13" height="18" rx="4" fill="#FFB88C"/>
    <rect x="27" y="15" width="13" height="18" rx="4" fill="#7EC8E3"/>
    <path d="M21 24 H27" stroke="#F9E076" stroke-width="3" stroke-linecap="round"/>
    <circle cx="24" cy="24" r="2.4" fill="#F9E076"/>
    <ellipse cx="12" cy="20" rx="3" ry="2" fill="#fff" opacity=".4"/>
  </g>`,
  g_zuci: `<g stroke="none">
    <path d="M19 13 A7 7 0 0 0 12 21 A7 7 0 0 0 14 33 A6 6 0 0 0 24 34 V13 A5 5 0 0 0 19 13 Z" fill="#B8A6F0"/>
    <path d="M29 13 A7 7 0 0 1 36 21 A7 7 0 0 1 34 33 A6 6 0 0 1 24 34" fill="#9B85E6"/>
    <ellipse cx="20" cy="19" rx="3" ry="2" fill="#fff" opacity=".4"/>
  </g>`,

  /* 吉祥物（品牌）：保留原有粘土小青蛙 */
  mascot: `<circle cx="24" cy="26" r="15" fill="#9AD9AE" stroke="#4FA876" stroke-width="3"/><path d="M24 11 V6" stroke="#6B4A2B" stroke-width="3" stroke-linecap="round"/><path d="M24 9 C20 6 15 7 14 11 C19 12 23 11 24 9 Z" fill="#6FCB87" stroke="#3F9E5C" stroke-width="1.5"/><path d="M24 9 C28 6 33 7 34 11 C29 12 25 11 24 9 Z" fill="#6FCB87" stroke="#3F9E5C" stroke-width="1.5"/><circle cx="19" cy="25" r="2.4" fill="#3A322C"/><circle cx="29" cy="25" r="2.4" fill="#3A322C"/><circle cx="15.5" cy="29" r="2.2" fill="#FFB3C7" opacity=".85"/><circle cx="32.5" cy="29" r="2.2" fill="#FFB3C7" opacity=".85"/><path d="M20 30 C22 33 26 33 28 30" stroke="#3A322C" stroke-width="2.2" fill="none" stroke-linecap="round"/>`,
};

function svgIcon(name, size = 28, cls = '') {
  const inner = ICONS[name] || '';
  return `<svg class="ic ${cls}" width="${size}" height="${size}" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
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
