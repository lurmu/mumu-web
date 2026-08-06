/* ============ 木木识字 · 核心工具（静态版，API 走本地 sql.js） ============ */
const App = { state: { settings: {}, stats: {}, themes: {} }, view: 'home' };

/* ---------- 网络：改为本地 api.js ---------- */
async function apiGet(path, params) {
  const r = await Api.handle(path, params || {}, null);
  return r;
}
async function apiPost(path, body) {
  const r = await Api.handle(path, null, body || {});
  return r;
}

/* ---------- DOM ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
function el(html) { const d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstElementChild; }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

/* ---------- 语音（Web Speech API） ---------- */
/* 音色优先级：微软儿童音 > 微软少年/活泼音 > 微软通用女声 > 苹果童声系 > 任意中文
   微软 Neural 音色仅在 Edge 浏览器 / Windows 上暴露；iOS Safari、macOS 只有苹果音色，会自动降级 */
const VOICE_RANK = [
  // —— 微软儿童音（Azure Child 级）——
  { re: /xiaoshuang|晓双/i,          tag: '微软·晓双 女童', pitch: 1.0,  score: 100 },
  { re: /xiaoyou|晓悠/i,             tag: '微软·晓悠 女童', pitch: 1.0,  score: 98 },
  { re: /yunxia|云夏/i,              tag: '微软·云夏 男童', pitch: 1.0,  score: 96 },
  // —— 微软少年 / 活泼音 ——
  { re: /xiaoyi|晓伊/i,              tag: '微软·晓伊 少女', pitch: 1.08, score: 88 },
  { re: /xiaomeng|晓梦/i,            tag: '微软·晓梦',      pitch: 1.08, score: 86 },
  { re: /xiaoxiao|晓晓/i,            tag: '微软·晓晓',      pitch: 1.15, score: 80 },
  { re: /xiaochen|晓辰/i,            tag: '微软·晓辰',      pitch: 1.15, score: 76 },
  { re: /yunxi|云希/i,               tag: '微软·云希',      pitch: 1.15, score: 74 },
  { re: /^microsoft.*(huihui|yaoyao)/i, tag: '微软·经典中文', pitch: 1.2, score: 60 },
  { re: /^microsoft/i,               tag: '微软音色',        pitch: 1.18, score: 55 },
  // —— 苹果偏童声/软萌系（macOS Ventura+ / iOS）——
  { re: /^(flo|shelley|sandy)\b/i,   tag: '苹果·童声系',    pitch: 1.12, score: 45 },
  { re: /^(reed|rocko|eddy)\b/i,     tag: '苹果·活泼系',    pitch: 1.15, score: 42 },
  { re: /tingting|婷婷/i,            tag: '苹果·婷婷',      pitch: 1.22, score: 35 },
  { re: /^google/i,                  tag: 'Google 普通话',  pitch: 1.2,  score: 30 }
];

let voiceZH = null, voicePitch = 1.15, voiceTag = '默认中文';

function zhVoices() {
  if (!window.speechSynthesis) return [];
  return speechSynthesis.getVoices().filter(v => /zh|chinese|mandarin/i.test(v.lang + ' ' + v.name))
    .filter(v => !/tw|hk|yue|粤|台/i.test(v.lang));
}

function rankOf(v) {
  const key = v.name + ' ' + (v.voiceURI || '');
  for (const r of VOICE_RANK) if (r.re.test(key)) return r;
  return { tag: v.name, pitch: 1.18, score: 10 };
}

/* 音色名精简展示：去掉「(中文（中国大陆）)」「Online (Natural) - Chinese...」等冗长后缀 */
function shortVoiceName(name) {
  return String(name)
    .replace(/\s*Online\s*\(Natural\)\s*/i, ' ')
    .replace(/\s*[-–]\s*Chinese.*$/i, '')
    .replace(/\s*\([^)]*中文[^)]*\)\s*/g, '')
    .replace(/^Microsoft\s+/i, '')
    .trim() || name;
}

/* 本设备全部中文音色，按童声匹配度从高到低排序 */
function allVoicesRanked() {
  return zhVoices().map(v => ({ v, r: rankOf(v) })).sort((a, b) => b.r.score - a.r.score);
}

/* 智能挑前 n 个最像童声的音色（同 tag 只保留最高分那个，避免 3 个全是"苹果·童声系"看不出区别） */
function topVoices(n = 3) {
  const rows = allVoicesRanked();
  const out = [], seen = new Set();
  for (const row of rows) {                       // 第一轮：每种 tag 只取一个
    if (seen.has(row.r.tag)) continue;
    seen.add(row.r.tag); out.push(row);
    if (out.length >= n) return out;
  }
  for (const row of rows) {                       // 不足 n 个则放宽去重补齐
    if (out.includes(row)) continue;
    out.push(row);
    if (out.length >= n) break;
  }
  return out;
}

function pickVoice() {
  if (!window.speechSynthesis) return;
  const vs = zhVoices();
  if (!vs.length) { voiceZH = null; return; }
  // 家长手动指定优先
  const want = (App.state && App.state.settings && App.state.settings.voice_name) || '';
  if (want) {
    const hit = vs.find(v => v.name === want);
    if (hit) { voiceZH = hit; const r = rankOf(hit); voicePitch = r.pitch; voiceTag = r.tag; return; }
  }
  let best = null, bestR = null;
  vs.forEach(v => { const r = rankOf(v); if (!bestR || r.score > bestR.score) { best = v; bestR = r; } });
  voiceZH = best; voicePitch = bestR.pitch; voiceTag = bestR.tag;
}

if (window.speechSynthesis) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }

/* ---------- 微软·云夏 真·儿童音（预生成离线音频包） ----------
   浏览器原生 Web Speech API 在 iOS / macOS 上只暴露苹果 / Google 音色，
   微软 Neural 儿童音（云夏 / 晓双 / 晓悠）始终拿不到。
   解决办法：构建期用 Edge TTS 把词库里每个字 / 词预生成成 mp3，
   随静态站点一起发布，运行期直接用 <audio> 播放，零延迟、可离线、iPhone 可用。 */
const MS_VOICE = '__ms_yunxia__';          // 虚拟音色标记：选中它就用离线音频包
let AUDIO_MAP = null;                      // 文本 -> 文件名
let AUDIO_LOADING = null;                  // 加载 Promise（去重）
const _edgeAudio = (typeof Audio !== 'undefined') ? new Audio() : null;
function loadAudioMap() {
  if (AUDIO_MAP) return Promise.resolve(AUDIO_MAP);
  if (AUDIO_LOADING) return AUDIO_LOADING;
  AUDIO_LOADING = fetch('audio/manifest.json', { cache: 'no-cache' })
    .then(r => r.ok ? r.json() : ({}))
    .then(m => { AUDIO_MAP = m || {}; return AUDIO_MAP; })
    .catch(() => { AUDIO_MAP = {}; return AUDIO_MAP; });
  return AUDIO_LOADING;
}
/* 整句自然语音包：构建期用开源 Piper 本地合成（zh_CN-huayan，MIT，无外部 API），
   覆盖常见整句（夸奖 / 导航 / UI 提示）。运行期优先用此包，避免逐字拼读的机械感。 */
let SENTENCE_MAP = null;
let SENTENCE_LOADING = null;
function loadSentenceMap() {
  if (SENTENCE_MAP) return Promise.resolve(SENTENCE_MAP);
  if (SENTENCE_LOADING) return SENTENCE_LOADING;
  SENTENCE_LOADING = fetch('audio/sentences/sentences.json', { cache: 'no-cache' })
    .then(r => r.ok ? r.json() : ({}))
    .then(m => { SENTENCE_MAP = m || {}; return SENTENCE_MAP; })
    .catch(() => { SENTENCE_MAP = {}; return SENTENCE_MAP; });
  return SENTENCE_LOADING;
}
/* 把整包语音 audio.zip 解压进内存（Map）与 Cache Storage，规避 Cloudflare Pages
   直接上传的 ~1000 文件上限。boot 时触发一次 ensureAudioReady()，之后播放优先用
   解压后的本地 Blob（同步赋值 src，保持在用户手势内，声音不丢）。
   解压未完成 / 失败：本次播放在本用户手势内同步退回系统童声 TTS，保证一定有声音。 */
let _audioBlobs = null;        // Map<'audio/xxx.mp3', Blob>
let _audioExtracting = false;
let _audioExtracted = false;
let _audioFailed = false;
let AUDIO_MODE = 'raw';        // 'raw' 直接播源文件；'zip' 源文件不存在，需解压 audio.zip
const AUDIO_CACHE = 'mumu-audio-v1';
/* 探测当前部署形态：git 部署（含散 mp3）→ 'raw'；zip 打包部署（无散 mp3）→ 'zip'。
   用 manifest 中首个文件的 HEAD 请求判定，HEAD 很快，页面加载后即可定。 */
async function detectAudioMode() {
  try {
    await loadAudioMap();
    const firstFile = AUDIO_MAP && Object.values(AUDIO_MAP)[0];
    if (!firstFile) return;
    const r = await fetch('audio/' + firstFile, { method: 'HEAD' });
    AUDIO_MODE = r.ok ? 'raw' : 'zip';
  } catch (e) { AUDIO_MODE = 'raw'; }
}
async function ensureAudioReady() {
  if (AUDIO_MODE !== 'zip') return;                 // 仅 zip 部署需要解压
  if (_audioExtracted || _audioExtracting || _audioFailed) return;
  if (typeof JSZip === 'undefined') { _audioFailed = true; return; }   // 未加载则不再重试，走 TTS
  _audioExtracting = true;
  try {
    const cache = await caches.open(AUDIO_CACHE);
    // 先复用上次解压结果（Cache Storage 持久化，刷新不重复解压）
    if (!_audioBlobs) {
      const keys = await cache.keys();
      if (keys.length > 500) {
        const m = new Map();
        await Promise.all(keys.map(async req => {
          const res = await cache.match(req);
          if (res) m.set(req.url.replace(location.origin + '/', ''), await res.blob());
        }));
        _audioBlobs = m;
        _audioExtracted = true;   // 关键：从缓存恢复也要标记为已就绪
      }
    }
    if (!_audioBlobs) {
      const resp = await fetch('audio.zip');
      if (!resp.ok) throw new Error('audio.zip HTTP ' + resp.status);
      const zip = await JSZip.loadAsync(await resp.arrayBuffer());
      const files = Object.values(zip.files).filter(f => !f.dir);
      const entries = await Promise.all(files.map(async f => ({
        rel: 'audio/' + f.name,
        blob: await f.async('blob')
      })));
      const m = new Map();
      entries.forEach(e => m.set(e.rel, e.blob));
      _audioBlobs = m;                 // 先放进内存，确保本次会话一定能发声
      _audioExtracted = true;
      // 持久化到 Cache Storage（尽力而为，失败不影响本次播放）
      Promise.all(entries.map(e => cache.put(e.rel, new Response(e.blob)).catch(() => {}))).catch(() => {});
    }
  } catch (e) {
    console.warn('[audio] zip 解压失败，改用语音合成:', e);
    _audioFailed = true;
    _audioBlobs = null;
  } finally {
    _audioExtracting = false;
  }
}

/* 命中离线包则播放并返回 true；否则在本次用户手势内同步退回 onFail（TTS），保证一定有声音。 */
function playEdgeVoice(text, onFail) {
  text = String(text == null ? '' : text).trim();
  if (!_edgeAudio || !AUDIO_MAP || !AUDIO_MAP[text]) return false;
  const rel = 'audio/' + AUDIO_MAP[text];
  const fail = () => { if (onFail) onFail(); };
  // 已解压且本地有该音频 → 用 Blob（同步赋值 src，保持在用户手势内，声音不丢）
  if (_audioBlobs && _audioBlobs.has(rel)) {
    const blobUrl = URL.createObjectURL(_audioBlobs.get(rel));
    _edgeAudio.onended = () => URL.revokeObjectURL(blobUrl);
    _edgeAudio.onerror = () => { URL.revokeObjectURL(blobUrl); fail(); };
    _edgeAudio.onstalled = null;
    try { _edgeAudio.src = blobUrl; } catch (e) { URL.revokeObjectURL(blobUrl); fail(); return true; }
    const p = _edgeAudio.play();
    if (p && p.catch) p.catch(() => { URL.revokeObjectURL(blobUrl); fail(); });
    return true;
  }
  // 本地 / git 部署均含散 mp3 → 直接播源文件（好听音色，零延迟）
  if (AUDIO_MODE === 'raw') {
    _edgeAudio.onended = null;
    _edgeAudio.onerror = () => fail();
    _edgeAudio.onstalled = null;
    try { _edgeAudio.src = rel; } catch (e) { fail(); return true; }
    const p = _edgeAudio.play();
    if (p && p.catch) p.catch(() => fail());
    return true;
  }
  // zip 部署（无散 mp3）：本次在用户手势内同步退回 TTS 保证有声音，并后台解压
  if (!_audioExtracted && !_audioExtracting && !_audioFailed) ensureAudioReady();
  fail();
  return true;
}

/* ============ 仅用「微软·云夏 儿童音」离线包发声 ============
   整句/整词命中音频包 → 直接播；否则按单字逐个播放。
   全程只用这一种云夏童声，绝不退回系统语音合成（避免机器音 / 多种音色混用）。 */

/* 播放音频包中的单个词条，返回 Promise（播完 resolve）。
   优先用已解压的本地 Blob，否则 git/本地部署下直接播 audio/<file> 源文件。 */
function playPkg(key) {
  return new Promise(resolve => {
    if (!AUDIO_MAP || !AUDIO_MAP[key]) { resolve(false); return; }
    const rel = 'audio/' + AUDIO_MAP[key];
    const a = new Audio();
    _currentAudio = a;
    let url = null;
    const done = (ok) => { if (url) { try { URL.revokeObjectURL(url); } catch (e) {} } resolve(ok); };
    if (_audioBlobs && _audioBlobs.has(rel)) {
      url = URL.createObjectURL(_audioBlobs.get(rel));
      a.onended = () => done(true);
      a.onerror = () => done(false);
      a.src = url;
    } else if (AUDIO_MODE === 'raw') {
      a.onended = () => done(true);
      a.onerror = () => done(false);
      a.src = rel;
    } else {
      resolve(false); return;
    }
    const p = a.play();
    if (p && p.catch) p.catch(() => done(false));
  });
}

/* 播放整句自然语音包（Piper 开源合成，audio/sentences/*.mp3）；返回 Promise。 */
function playSentence(text) {
  return new Promise(resolve => {
    const file = SENTENCE_MAP && SENTENCE_MAP[text];
    if (!file) { resolve(false); return; }
    const rel = 'audio/sentences/' + file;
    const a = new Audio();
    let url = null;
    const done = (ok) => { if (url) { try { URL.revokeObjectURL(url); } catch (e) {} } resolve(ok); };
    if (_audioBlobs && _audioBlobs.has(rel)) {
      url = URL.createObjectURL(_audioBlobs.get(rel));
      a.onended = () => done(true); a.onerror = () => done(false); a.src = url;
    } else {
      a.onended = () => done(true); a.onerror = () => done(false); a.src = rel;
    }
    const p = a.play();
    if (p && p.catch) p.catch(() => done(false));
  });
}

/* ============ 全局统一朗读（豆包在线为主，云夏离线兜底） ============
   全站只有一种童声：在线优先用豆包「甜美小源」（经 /tts 同源代理，Key 在服务端），
   失败/断网则回退云夏离线包（单字/整词/整句），绝不混入系统或 Edge 等其它音色。
   rate：可选语速（0.5~2，默认 1 常速）。场景约定：汉字/拼音学习 0.9，故事听读 0.85，测试/奖励 1.0。 */
function globalSpeak(text, rate) {
  if (App.state.settings.voice_on === '0') return;
  text = String(text == null ? '' : text).trim();
  if (!text) return;
  const sp = (rate && rate > 0 && rate !== 1) ? rate : undefined;
  const pkg = (App.state.settings.voice_pkg) || 'online';
  // 在线童声（豆包）优先：整句自然、跨文章语速一致
  if (pkg !== 'system' && pkg !== 'offline' && window.OnlineTTS && OnlineTTS.enabled) {
    OnlineTTS.play(text, sp).then(ok => { if (!ok) fallbackOffline(text, sp); }).catch(() => fallbackOffline(text, sp));
    return;
  }
  // 离线包：优先云夏离线音频，未覆盖再退回系统童声兜底（保证有声音）
  if (pkg === 'offline') {
    if (AUDIO_MAP && AUDIO_MAP[text]) { playPkg(text); return; }
    speakSystem(text, sp); return;
  }
  // 本机系统童声：完全走系统语音（用户可自行选择设备音色）
  speakSystem(text, sp);
}
/* 离线兜底：云夏儿童音离线包（整词/单字），保证零网络也有纯童声 */
function fallbackOffline(text, rate) {
  if (AUDIO_MAP && AUDIO_MAP[text]) { playPkg(text); return; }
  speakDecompose(text);
}
/* 对外朗读入口（rate 为语速，历史调用 speak(text) 不受影响） */
function speak(text, rate) { globalSpeak(text, rate); }
window.globalSpeak = globalSpeak;

/* ---------- 朗读统一停止 / 进入视图抑制 ---------- */
let _currentAudio = null;          // 当前正在播放的离线/在线音频元素（用于立即停止）
let ENTERING_VIEW = false;        // 是否处于「菜单导航刚进入视图」阶段（此阶段不自动朗读页面内容）
/* 立即停止所有正在进行的朗读：系统语音 + 在线/离线音频 + 故事播放器（点下一个/切菜单时调用） */
function stopAllSpeech() {
  try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) {}
  if (_currentAudio) { try { _currentAudio.pause(); _currentAudio.currentTime = 0; } catch (e) {} _currentAudio = null; }
  try { if (window.OnlineTTS && OnlineTTS._cur) { OnlineTTS._cur.pause(); OnlineTTS._cur = null; } } catch (e) {}
  try { if (window.__stopStory) window.__stopStory(); } catch (e) {}
}
/* 进入视图时的「内容自动朗读」：菜单导航进入时抑制（只让菜单名发音），用户主动操作（下一步/点读）正常发音 */
function entrySpeak(text, rate) { if (ENTERING_VIEW) return; globalSpeak(text, rate); }
function entrySpeakPinyin(syl) { if (ENTERING_VIEW) return; speakPinyin(syl); }
window.stopAllSpeech = stopAllSpeech;
window.entrySpeak = entrySpeak;
window.entrySpeakPinyin = entrySpeakPinyin;

/* 长文本朗读（用于每日故事）：使用与汉字发音完全一致的「微软·云夏 儿童音」离线包逐字播放，
   支持 暂停 / 继续 / 重读，绝不退回系统机器音（保证全站只有这一种童声）。
   返回控制器：{ start, pause, resume, restart, stop, isPlaying, isPaused, isDone } */
/* ---------- 每日故事：整句音频包（edge-tts 云夏音色，与词库发音一致） ---------- */
let STORY_SENTENCE_MAP = null;              // 句子 -> 文件名（audio/stories/）
let STORY_SENTENCE_LOADING = null;
const STORY_RATE = 0.9;                     // 故事整句统一朗读语速（所有文章一致）
function loadStorySentences() {
  if (STORY_SENTENCE_MAP) return Promise.resolve(STORY_SENTENCE_MAP);
  if (STORY_SENTENCE_LOADING) return STORY_SENTENCE_LOADING;
  STORY_SENTENCE_LOADING = fetch('audio/stories/manifest.json', { cache: 'no-cache' })
    .then(r => r.ok ? r.json() : ({}))
    .then(m => { STORY_SENTENCE_MAP = m || {}; return STORY_SENTENCE_MAP; })
    .catch(() => { STORY_SENTENCE_MAP = {}; return STORY_SENTENCE_MAP; });
  return STORY_SENTENCE_LOADING;
}

/* 故事整句音频单元：按当前语音包路由——
   online：豆包在线整句合成优先（统一童声，整句自然连贯）；
   offline：仅用云夏离线包（整句/整词/单字）；
   system：仅用本机系统童声。
   找不到音频文件时返回 null，由调用方用系统整句朗读兜底，保证任何文章都能整句自然读出。 */
async function audioForUnit(ch) {
  const pkg = (App.state && App.state.settings && App.state.settings.voice_pkg) || 'online';
  if (pkg !== 'offline' && pkg !== 'system' && window.OnlineTTS && OnlineTTS.enabled) {
    const url = await OnlineTTS.synthURL(ch, STORY_RATE).catch(() => null);
    if (url) {
      const a = new Audio(); a.src = url; a._objUrl = url; a._aSrc = 'online';
      /* 在线豆包音频自带 0.3~0.6s 句末静音 → 解码检测有效语音时长，播放到该点即切下一句 */
      trimOnlineTail(a, ch);
      return a;
    }
  }
  if (pkg !== 'system') {
    let rel = null;
    if (STORY_SENTENCE_MAP && STORY_SENTENCE_MAP[ch]) rel = 'audio/stories/' + STORY_SENTENCE_MAP[ch];
    else if (AUDIO_MAP && AUDIO_MAP[ch]) rel = 'audio/' + AUDIO_MAP[ch];
    if (rel) {
      const a = new Audio();
      a._aSrc = 'offline';
      if (_audioBlobs && _audioBlobs.has(rel)) {
        const u = URL.createObjectURL(_audioBlobs.get(rel)); a.src = u; a._objUrl = u;
      } else if (AUDIO_MODE === 'raw') { a.src = rel; }
      else return null;
      return a;
    }
  }
  return null;
}

/* ---------- 在线音频尾部静音裁剪 ----------
   豆包 TTS 每句结尾都带 0.3~0.6s 静音，播放端等自然 ended 会造成"句号后停顿很久"。
   这里用 Web Audio 解码拿到最后一个有效声音样本的位置，把音频播放截到该处，
   句末空白直接跳过，句间衔接就干净利落。失败时静默回退自然播放。 */
const _tailCache = new Map();   // text -> 有效时长 ms
function trimOnlineTail(a, text) {
  if (_tailCache.has(text)) { a._effMs = _tailCache.get(text); return; }
  if (!window.OnlineTTS || !OnlineTTS.synthBlob) return;
  OnlineTTS.synthBlob(text, STORY_RATE).then(async (blob) => {
    if (!blob) return;
    try {
      const buf = await blob.arrayBuffer();
      const Ctx = window.OfflineAudioContext || window.webkitOfflineAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx(1, 1, 44100);
      const ab = await ctx.decodeAudioData(buf);
      const data = ab.getChannelData(0);
      const sr = ab.sampleRate;
      const TH = 0.012;                                  // 静音阈值（约 -38dBFS）
      let i = data.length - 1;
      while (i > 0 && Math.abs(data[i]) < TH) i--;        // 从尾往前找最后一个有声样本
      const effSec = (i + 1) / sr;
      if (effSec > 0.1 && effSec < ab.duration - 0.05) {  // 确实存在可裁剪的尾部静音
        a._effMs = effSec * 1000;
        _tailCache.set(text, a._effMs);
      }
      ctx.close && ctx.close().catch(() => {});
    } catch (e) { /* 解码失败 → 自然播放 */ }
  }).catch(() => {});
}

/* 每日故事整句播放器：豆包在线（统一童声）优先，云夏整句/整词/单字离线兜底。
   返回控制器：{ start, pause, resume, restart, stop, isPlaying, isPaused, isDone } */
function makeStoryPlayer(text, onDone) {
  const PUNCT = /[，。！？、；：""''（）…—,.!?;:\n\r]/;
  const SENT_END = /[。！？…\n\r]/;
  const MAX_WORD_LEN = 6;
  /* 故事统一按「整句」切分（不再拆成单字/单词），保证所有文章都是整句朗读、语速一致。
     每个单元是一句完整的话，朗读时优先用在线/离线整句音频，找不到再整句退回系统童声，绝不再拆字。 */
  function tokenizeStory(txt) {
    const units = [];
    let cur = '';
    for (const ch of txt) {
      cur += ch;
      if (SENT_END.test(ch)) { units.push(cur); cur = ''; }
    }
    if (cur) units.push(cur);
    return units;
  }
  const units = tokenizeStory(String(text || ''));
  let cursor = 0;
  let phase = 'idle';
  let curAudio = null;
  let token = 0;
  const STEP_GAP = 90;
  /* 句末停顿：按音频来源动态调节，避免「音频自带尾音 + 播放端停顿」双重叠加。
     在线豆包音频自带 0.5~1s 句末尾音 → 播放端几乎不再补；
     离线整句包已裁尾音（保留约 0.3s）→ 播放端小补一下；
     系统整句朗读（无尾音控制）→ 保持自然停顿。 */
  function sentenceGap(sent, a) {
    const last = Array.from(sent).pop() || '';
    const isOnline = a && a._aSrc === 'online';
    const isOffline = a && a._aSrc === 'offline';
    if (isOnline) return 80;                          // 豆包自带尾音，只留极短衔接
    if (isOffline) {
      if (/[。！？…—]/.test(last)) return 140;         // 离线包尾音 0.3s + 0.14s ≈ 0.44s，自然
      return 60;
    }
    if (/[。！？…—]/.test(last)) return 320;           // 系统朗读：无尾音控制，保留停顿
    if (/[，、；：]/.test(last)) return 160;
    return 140;
  }
  function delay(ms) { return new Promise(res => setTimeout(res, ms)); }
  function playOne(a) {
    return new Promise(resolve => {
      let settled = false;
      const fin = r => { if (!settled) { settled = true; if (a._objUrl) { try { URL.revokeObjectURL(a._objUrl); } catch (e) {} } resolve(r); } };
      a.onended = () => fin('end');
      a.onerror = () => fin('err');
      curAudio = a;
      const p = a.play();
      if (p && p.catch) p.catch(() => fin('err'));
      /* 在线豆包音频：等 _effMs 就绪后，按播放进度(currentTime)切句跳过句末静音。
         只以播放位置为准，绝不用墙钟兜底（避免加载延迟误切句尾）；_effMs 中途设置也生效。 */
      if (a._aSrc === 'online') {
        let guard = 0;
        const check = setInterval(() => {
          if (settled) { clearInterval(check); return; }
          const eff = a._effMs;
          const pos = a.currentTime * 1000;
          if (eff && eff > 0 && pos > 0 && pos >= eff) {
            clearInterval(check);
            try { a.pause(); a.currentTime = 0; } catch (e) {}
            fin('end');
            return;
          }
          /* 兜底防卡死：距播放开始超过音频总长+3s 仍未结束(异常) → 放行下一句 */
          if (++guard > ((a.duration || 10) + 3) * 20) { clearInterval(check); fin('end'); }
        }, 50);
      }
    });
  }
  /* 逐整句朗读：每句优先整句音频（在线豆包/离线云夏），找不到则整句退回系统童声，语速统一 STORY_RATE。
     流水线：播放当前句时预合成下一句（存 Promise），消除句号后等合成的 1-2s 空白 */
  async function run(myToken) {
    phase = 'playing';
    let prefetch = null;                       // 预合成的下一句 Audio（Promise）
    for (let i = 0; i < units.length; i++) {
      if (myToken !== token) return;
      if (phase === 'paused') return;
      const sent = units[i];
      const a = prefetch ? await prefetch : await audioForUnit(sent).catch(() => null);
      prefetch = null;
      /* 提前合成下一句（存 Promise，不阻塞当前播放；token 变化或暂停后丢弃） */
      if (i + 1 < units.length && myToken === token && phase === 'playing') {
        const nxt = units[i + 1];
        const p = audioForUnit(nxt).catch(() => null);
        prefetch = p.then(n => { if (myToken !== token) return null; return n; });
      }
      if (a) {
        curAudio = a;
        await playOne(a);
        if (myToken !== token) return;
      } else {
        await speakSystem(sent, STORY_RATE);
        if (myToken !== token) return;
      }
      await delay(sentenceGap(sent, a));
    }
    if (myToken === token) { phase = 'done'; curAudio = null; if (onDone) onDone(); }
  }
  function start() { token++; cursor = 0; run(token); }
  function pause() {
    if (phase !== 'playing') return false;
    phase = 'paused';
    if (curAudio) { try { curAudio.pause(); } catch (e) {} }
    else if (window.speechSynthesis) { try { speechSynthesis.pause(); } catch (e) {} }
    return true;
  }
  function resume() {
    if (phase !== 'paused') return false;
    if (curAudio && curAudio.currentTime > 0 && !curAudio.ended) {
      phase = 'playing';
      const p = curAudio.play(); if (p && p.catch) p.catch(() => {});
      return true;
    }
    if (window.speechSynthesis) {
      try { phase = 'playing'; speechSynthesis.resume(); return true; } catch (e) {}
    }
    const t = ++token; run(t); return true;   // 极端兜底：直接重跑当前句
  }
  function restart() { stop(); start(); }
  function stop() {
    phase = 'stopped'; token++;
    if (curAudio) { try { curAudio.pause(); } catch (e) {} }
    if (window.speechSynthesis) { try { speechSynthesis.cancel(); } catch (e) {} }
    curAudio = null;
  }
  return {
    start, pause, resume, restart, stop,
    get isPlaying() { return phase === 'playing'; },
    get isPaused() { return phase === 'paused'; },
    get isDone() { return phase === 'done'; }
  };
}
window.makeStoryPlayer = makeStoryPlayer;


/* 拆单字逐个播（云夏离线包），用于未命中整句/整词时的兜底 */
function speakDecompose(text) {
  const chars = Array.from(text).filter(c => /\S/.test(c));
  let i = 0;
  const next = () => {
    while (i < chars.length) {
      const ch = chars[i++];
      if (AUDIO_MAP && AUDIO_MAP[ch]) { playPkg(ch).then(next); return; }
      // 该字无音频（标点 / 数字等）→ 跳过，不发声也不退回机器音
    }
  };
  if (AUDIO_MAP) { next(); return; }
  loadAudioMap().then(() => { if (AUDIO_MAP[text]) playPkg(text); else next(); });
}

/* 用本机系统语音（Web Speech API）整段朗读，按当前音色/童声程度/语速设置；用于语音包=系统 或 离线/在线缺失时的兜底。
   返回 Promise，朗读结束（或出错）后 resolve。 */
function speakSystem(text, rate) {
  return new Promise(res => {
    if (!window.speechSynthesis) { res(); return; }
    try {
      const u = new SpeechSynthesisUtterance(text);
      if (voiceZH) u.voice = voiceZH;
      u.pitch = voicePitch || 1;
      u.rate = (rate && rate > 0) ? rate : 1;
      u.lang = 'zh-CN';
      u.onend = () => res();
      u.onerror = () => res();
      speechSynthesis.speak(u);
    } catch (e) { res(); }
  });
}

/* ---------- 拼音音节朗读（严格按汉语拼音发音，仍只用云夏包） ----------
   离线「云夏」儿童音包已预生成全部拼音音节（bo/po/zhi/a/ang… 及声调 ā á ǎ à 等）。
   读法：① 带调号精确匹配；② 去调号再匹配（如 zhī→zhi）；③ 单 ü 归为 lǜ。
   云夏包已覆盖全部拼音音节，无命中则静默（不退回系统机器音）。 */
const PY_TONE_MAP = {
  'ā':'a','á':'a','ǎ':'a','à':'a','ē':'e','é':'e','ě':'e','è':'e',
  'ī':'i','í':'i','ǐ':'i','ì':'i','ō':'o','ó':'o','ǒ':'o','ò':'o',
  'ū':'u','ú':'u','ǔ':'u','ù':'u','ǖ':'ü','ǘ':'ü','ǚ':'ü','ǜ':'ü',
  'ń':'n','ň':'n','ɡ':'g'
};
function stripTone(s) { return String(s).split('').map(c => PY_TONE_MAP[c] || c).join(''); }
function speakPinyin(syl) {
  if (App.state.settings.voice_on === '0') return;
  syl = String(syl == null ? '' : syl).trim();
  if (!syl) return;
  let key = (syl === 'ü') ? 'lǜ' : syl;   // 单 ü 无独立音频，归为 lǜ
  const base = stripTone(key);
  // 在线优先用豆包统一童声（全站同一种声音），失败/断网则回退云夏离线音节包（同音色兜底）
  if (window.OnlineTTS && OnlineTTS.enabled) {
    OnlineTTS.play(key).then(ok => { if (!ok) fallbackPy(key, base); }).catch(() => fallbackPy(key, base));
    return;
  }
  fallbackPy(key, base);
}
/* 拼音音节离线兜底：云夏儿童音离线包（带调号 / 去调号两级匹配），保证零网络也有纯童声 */
function fallbackPy(key, base) {
  const run = () => {
    if (playEdgeVoice(key, null)) return;             // ① 带调号精确匹配
    if (base !== key && playEdgeVoice(base, null)) return;  // ② 去调号匹配
    // ③ 无音频则静默（不退回系统机器音；云夏包已覆盖全部拼音音节）
  };
  if (AUDIO_MAP) { run(); return; }                     // 音频包就绪则同步播放（保持在手势内）
  loadAudioMap().then(run);
}

/* ---------- 首屏解锁音频（规避浏览器自动播放策略） ---------- */
function unlockAudio() {
  try {
    if (window.speechSynthesis) speechSynthesis.resume();
    if (_edgeAudio) { try { _edgeAudio.load(); } catch (e) {} }
  } catch (e) { /* 忽略 */ }
  window.removeEventListener('pointerdown', unlockAudio);
  window.removeEventListener('touchstart', unlockAudio);
  window.removeEventListener('keydown', unlockAudio);
}
window.addEventListener('pointerdown', unlockAudio);
window.addEventListener('touchstart', unlockAudio);
window.addEventListener('keydown', unlockAudio);

/* ---------- 提示 / 弹窗 ---------- */
let toastTimer = null;
function toast(msg, ms = 1800) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), ms);
}
function modal(html) { $('#modalBox').innerHTML = html; $('#modalMask').classList.add('show'); }
function closeModal() { $('#modalMask').classList.remove('show'); }
document.addEventListener('click', e => { if (e.target.id === 'modalMask') closeModal(); });

/* ---------- 撒花（卡通形状：圆点 / 星星 / 爱心 / 闪光 / 笑脸） ---------- */
function confetti(n = 60) {
  const box = $('#confetti');
  if (!box) return;
  const colors = ['#FFB3C7', '#A8D8F0', '#FFE29A', '#B5E6C4', '#D8C4F0', '#FFCBA4'];
  const kinds = ['dot', 'star', 'heart', 'spark', 'smile'];
  const shapeSVG = {
    dot: c => `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="7" fill="${c}"/></svg>`,
    star: c => `<svg viewBox="0 0 24 24"><path d="M12 2 L14.6 9 L22 9.6 L16 14.6 L18 22 L12 17.6 L6 22 L8 14.6 L2 9.6 L9.4 9 Z" fill="${c}"/></svg>`,
    heart: c => `<svg viewBox="0 0 24 24"><path d="M12 21 C3 14 4 7 9 7 C11 7 12 9 12 9 C12 9 13 7 15 7 C20 7 21 14 12 21 Z" fill="${c}"/></svg>`,
    spark: c => `<svg viewBox="0 0 24 24"><path d="M12 2 L13.7 10 L22 12 L13.7 14 L12 22 L10.3 14 L2 12 L10.3 10 Z" fill="${c}"/></svg>`,
    smile: c => `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="${c}"/><circle cx="9" cy="10" r="1.3" fill="#6b4f3a"/><circle cx="15" cy="10" r="1.3" fill="#6b4f3a"/><path d="M8 14.5 C10 17.5 14 17.5 16 14.5" stroke="#6b4f3a" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>`
  };
  for (let i = 0; i < n; i++) {
    const c = document.createElement('div');
    c.className = 'cf';
    const col = colors[i % colors.length];
    const kind = kinds[i % kinds.length];
    c.innerHTML = (shapeSVG[kind] || shapeSVG.dot)(col);
    c.style.left = (Math.random() * 100) + 'vw';
    c.style.top = '-30px';
    c.style.animationDuration = (2.2 + Math.random() * 1.8) + 's';
    c.style.animationDelay = (Math.random() * .6) + 's';
    box.appendChild(c);
    setTimeout(() => c.remove(), 4600);
  }
}

/* ---------- 奖励显示 ---------- */
function setReward(r) {
  if (!r) return;
  if (r.points != null) { App.state.settings.points = r.points; $('#pointCount').textContent = r.points; }
  if (r.stars != null) { App.state.settings.stars = r.stars; $('#starCount').textContent = r.stars; }
}

/* ---------- 视图切换 ---------- */
const VIEW_INIT = {};
/* 子视图归属主 tab：点击子视图时高亮对应的主 tab（故事→学习, 测试/游戏/描红→乐园, 报告/荣誉/词库/设置→我的） */
const VIEW_MAIN = {
  story: 'learn',
  exam: 'play', game: 'play', name: 'play',
  honor: 'mine', report: 'mine', words: 'mine', parent: 'mine',
};
function go(view) {
  App.view = view;
  const main = VIEW_MAIN[view] || view;
  $$('.tab').forEach(t => t.classList.toggle('active', t.dataset.view === main));
  $$('.view').forEach(v => v.classList.toggle('active', v.id === 'view-' + view));
  window.scrollTo({ top: 0, behavior: 'smooth' });
  stopAllSpeech();   // 切换视图立即停止上一句朗读（需求：点下一个/切菜单立刻停）
  if (view === 'home' && window.refreshHome) refreshHome();   // 回到首页即刷新今日进度（学/复习/测试/游戏都会同步）
  // 标记「菜单导航刚进入视图」：此阶段各视图的「内容自动朗读」被抑制，只让菜单名发音（点下一个/点读不受影响）
  ENTERING_VIEW = true;
  if (VIEW_INIT[view]) {
    const r = VIEW_INIT[view]();
    if (r && typeof r.then === 'function') r.finally(() => { ENTERING_VIEW = false; });
    else ENTERING_VIEW = false;
  } else {
    ENTERING_VIEW = false;
  }
  // 子视图顶部加「返回」栏（点击回到所属主 tab）
  if (VIEW_MAIN[view]) ensureBackBar(main);
}

/* 子视图顶部插入返回栏（幂等：已有则跳过） */
function ensureBackBar(main) {
  const v = document.getElementById('view-' + App.view);
  if (!v || v.querySelector('.back-bar')) return;
  const bar = document.createElement('div');
  bar.className = 'back-bar';
  bar.innerHTML = `<button class="btn btn-ghost btn-mini" onclick="go('${main}')">← 返回${main === 'learn' ? '学习' : main === 'play' ? '乐园' : main === 'mine' ? '我的' : ''}</button>`;
  v.insertBefore(bar, v.firstChild);
}

/* ---------- 简易图表（无依赖 Canvas） ---------- */
function drawLineChart(canvas, labels, datasets, opts = {}) {
  const dpr = window.devicePixelRatio || 1;
  const W = canvas.clientWidth, H = canvas.clientHeight;
  canvas.width = W * dpr; canvas.height = H * dpr;
  const g = canvas.getContext('2d');
  g.scale(dpr, dpr); g.clearRect(0, 0, W, H);
  const pad = { l: 42, r: 14, t: 16, b: 30 };
  const cw = W - pad.l - pad.r, ch = H - pad.t - pad.b;
  let max = opts.max || 0;
  datasets.forEach(d => d.data.forEach(v => { if (v > max) max = v; }));
  max = Math.max(max, 5); max = Math.ceil(max / 5) * 5;
  g.strokeStyle = '#EFE9E0'; g.fillStyle = '#A9A099';
  g.font = '12px sans-serif'; g.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const y = pad.t + ch * i / 4;
    g.beginPath(); g.moveTo(pad.l, y); g.lineTo(W - pad.r, y); g.stroke();
    g.textAlign = 'right'; g.fillText(Math.round(max * (1 - i / 4)), pad.l - 8, y + 4);
  }
  g.textAlign = 'center';
  const step = Math.ceil(labels.length / 7);
  labels.forEach((lb, i) => {
    if (i % step) return;
    const x = pad.l + (labels.length > 1 ? cw * i / (labels.length - 1) : cw / 2);
    g.fillText(lb, x, H - 8);
  });
  datasets.forEach(ds => {
    const pts = ds.data.map((v, i) => [
      pad.l + (labels.length > 1 ? cw * i / (labels.length - 1) : cw / 2),
      pad.t + ch * (1 - v / max)]);
    if (!pts.length) return;   // 无数据时不画线，避免访问 pts[0]/pts[-1] 触发 undefined[0]
    if (ds.fill) {
      g.beginPath();
      pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]));
      g.lineTo(pts[pts.length - 1][0], pad.t + ch); g.lineTo(pts[0][0], pad.t + ch);
      g.closePath(); g.fillStyle = ds.fill; g.fill();
    }
    g.beginPath(); g.lineWidth = 3; g.strokeStyle = ds.color; g.lineJoin = 'round';
    pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]));
    g.stroke();
    g.fillStyle = ds.color;
    pts.forEach(p => { g.beginPath(); g.arc(p[0], p[1], 4, 0, 7); g.fill(); });
  });
}
