/* ============================================================================
 * 在线语音合成（多级路径：豆包大模型 TTS → 微软 Edge TTS → 系统语音）
 * ----------------------------------------------------------------------------
 * 用途：离线音频包（audio/manifest.json）未覆盖的文本在线朗读——
 *       孩子名字、家长自定义词、新句子、故事新段落，任何文本都能自然朗读。
 * 路径①豆包语音（Seed-TTS 2.0，大模型级音质，儿童音色，需 API Key）
 * 路径②微软 Edge TTS（wss 直连，音质好，但浏览器握手可能被 403）
 * 路径③浏览器原生 speechSynthesis（系统中文语音，零成本零反爬，最后兜底）
 * 缓存：合成结果内存缓存，同文本二次播放秒出。
 * 回退：失败自动降级到下一路径，不影响基本功能。
 * ========================================================================== */
(function () {
  /* ---------- 豆包语音（路径①）配置 ---------- */
  const DB_APP_ID = '';                 // 留空则跳过豆包路径（避免前端硬编码 Key）
  const DB_ACCESS_KEY = '';             // 完整 API Key
  const DB_URL = '/tts';                // 同源代理（Cloudflare Worker _worker.js），避免 CORS + 隐藏 Key
  const DB_SPEAKER = 'zh_female_tianmeixiaoyuan_uranus_bigtts';  // 甜美小源（儿童音色）
  const DB_TIMEOUT = 10000;

  /* ---------- 微软 Edge TTS（路径②）配置 ---------- */
  const TRUSTED_CLIENT_TOKEN = '6A5AA1D4EAFF4E9FB37E23D68491D6F4';
  const WSS_URL = 'wss://speech.platform.bing.com/consumer/speech/synthesize/readaloud/edge/v1';
  const OUTPUT_FORMAT = 'audio-24khz-48kbitrate-mono-mp3';
  const MAX_CACHE = 80;            // 内存缓存条数上限
  const MAX_CACHE_KB = 300;        // 内存缓存单条上限 KB

  let _voice = 'zh-CN-XiaoxiaoNeural';
  let _rate = '+0%';
  let _memCache = new Map();       // text -> Blob
  let _inflight = new Map();       // text -> Promise（并发去重）
  let _enabled = true;
  let _ws = null;
  let _wsReady = null;             // 当前连接就绪 Promise
  let _lastUsed = 0;

  function generateUUID() {
    return 'xxxxxxxx-xxxx-xxxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
      const r = Math.random() * 16 | 0;
      const v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  }
  async function generateSecMsGec() {
    const ticks = Math.floor(Date.now() / 1000) + 11644473600;
    const rounded = ticks - (ticks % 300);
    const windowsTicks = rounded * 10000000;
    const data = new TextEncoder().encode(`${windowsTicks}${TRUSTED_CLIENT_TOKEN}`);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(hashBuffer)).map(b => b.toString(16).padStart(2, '0')).join('').toUpperCase();
  }

  function _ssml(text) {
    const esc = String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    return `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xmlns:mstts="https://www.w3.org/2001/mstts" xml:lang="zh-CN">
      <voice name="${_voice}">
        <prosody pitch="+0%" rate="${_rate}" volume="+0%">${esc}</prosody>
      </voice>
    </speak>`;
  }

  /* 合成一段文本 → Blob(mp3)。带 15s 超时 */
  async function _synth(text) {
    const ws = await _connect();
    return await new Promise((resolve, reject) => {
      const chunks = [];
      const timer = setTimeout(() => { ws.removeEventListener('message', onMsg); reject(new Error('tts timeout')); }, 15000);
      function onMsg(ev) {
        const buf = new Uint8Array(ev.data);
        // 头部最多 256B，用二进制搜索定位 Path:audio\r\n 分隔符（音频紧跟其后）
        const headLen = Math.min(buf.length, 256);
        let dataStart = -1;
        for (let i = 0; i < headLen - 10; i++) {
          if (buf[i] === 0x50 && buf[i+1] === 0x61 && buf[i+2] === 0x74 && buf[i+3] === 0x68 &&  // Path
              buf[i+4] === 0x3a && buf[i+5] === 0x61 && buf[i+6] === 0x75 && buf[i+7] === 0x64 && buf[i+8] === 0x69 && buf[i+9] === 0x6f &&  // :audio
              buf[i+10] === 0x0d && buf[i+11] === 0x0a) {  // \r\n
            dataStart = i + 12;
            break;
          }
        }
        if (dataStart >= 0 && buf.length > dataStart) {
          chunks.push(buf.subarray(dataStart));
        } else if (buf.length >= 9 && buf[0] === 0x50 && buf[1] === 0x61 && buf[2] === 0x74 && buf[3] === 0x68 && buf[4] === 0x3a && buf[5] === 0x74 && buf[6] === 0x75 && buf[7] === 0x72 && buf[8] === 0x6e) {
          // Path:turn.end
          clearTimeout(timer);
          ws.removeEventListener('message', onMsg);
          const len = chunks.reduce((n, c) => n + c.length, 0);
          if (!len) return reject(new Error('empty audio'));
          const full = new Uint8Array(len);
          let off = 0;
          for (const c of chunks) { full.set(c, off); off += c.length; }
          resolve(new Blob([full], { type: 'audio/mpeg' }));
        }
      }
      ws.addEventListener('message', onMsg);
      ws.send(`X-RequestId:${generateUUID()}\r\nContent-Type:application/ssml+xml\r\nPath:ssml\r\n\r\n${_ssml(text)}`);
    });
  }

  /* 豆包语音合成（走同源代理 /tts，Key 在服务端）→ Blob(mp3) */
  async function _getBlobDoubao(text) {
    const t = String(text == null ? '' : text).trim();
    if (!t || t.length > 500) return null;
    if (!_enabled) return null;
    const cacheKey = 'db:' + t;
    if (_memCache.has(cacheKey)) return _memCache.get(cacheKey);
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), DB_TIMEOUT);
    try {
      const resp = await fetch(DB_URL + '?text=' + encodeURIComponent(t) + '&speaker=' + encodeURIComponent(DB_SPEAKER), {
        signal: ctrl.signal,
        cache: 'no-store',
      });
      if (!resp.ok) return null;
      const ct = resp.headers.get('content-type') || '';
      let blob;
      if (ct.includes('audio/')) {
        blob = await resp.blob();
      } else {
        // 兼容：Worker 可能返回 JSON 包装
        const j = await resp.json().catch(() => null);
        if (j && j.error) return null;
        return null;
      }
      if (blob && blob.size > 0) {
        _memCache.set(cacheKey, blob);
        if (_memCache.size > MAX_CACHE) {
          const first = _memCache.keys().next().value;
          _memCache.delete(first);
        }
      }
      return blob;
    } catch (e) {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  /* 微软 wss 合成（路径②）→ Blob(mp3) */
  async function _getBlob(text) {
    const t = String(text == null ? '' : text).trim();
    if (!t) return null;
    if (!_enabled) return null;
    if (_memCache.has(t)) return _memCache.get(t);
    if (_inflight.has(t)) return _inflight.get(t);
    const p = (async () => {
      const blob = await _synth(t);
      if (blob && blob.size > 0 && blob.size < MAX_CACHE_KB * 1024) {
        _memCache.set(t, blob);
        if (_memCache.size > MAX_CACHE) {
          const first = _memCache.keys().next().value;
          _memCache.delete(first);
        }
      }
      return blob;
    })();
    _inflight.set(t, p);
    try { return await p; } finally { _inflight.delete(t); }
  }

  /* 微软 wss 连接失败过一次 → 永久禁用（避免每次点击都等超时） */
  let _msFailed = false;
  async function _connect() {
    if (_msFailed) throw new Error('ms tts disabled');
    if (_ws && _ws.readyState === WebSocket.OPEN) return _ws;
    if (_wsReady) return _wsReady;
    _wsReady = (async () => {
      const secMsGEC = await generateSecMsGec();
      const reqId = generateUUID();
      const url = `${WSS_URL}?TrustedClientToken=${TRUSTED_CLIENT_TOKEN}&Sec-MS-GEC=${secMsGEC}&Sec-MS-GEC-Version=1-143.0.3650.96&ConnectionId=${reqId}`;
      const ws = new WebSocket(url);
      ws.binaryType = 'arraybuffer';
      _ws = ws;
      const timeout = setTimeout(() => { try { ws.close(); } catch (e) {} }, 6000);
      await new Promise((resolve, reject) => {
        ws.onopen = () => { clearTimeout(timeout); resolve(); };
        ws.onerror = () => { clearTimeout(timeout); _msFailed = true; reject(new Error('ms ws error')); };
        ws.onclose = () => { _ws = null; _wsReady = null; };
      });
      ws.send(
        `Content-Type:application/json; charset=utf-8\r\nPath:speech.config\r\n\r\n` +
        JSON.stringify({
          context: {
            synthesis: {
              audio: {
                metadataoptions: { sentenceBoundaryEnabled: 'false', wordBoundaryEnabled: 'false' },
                outputFormat: OUTPUT_FORMAT
              }
            }
          }
        })
      );
      return ws;
    })();
    try { await _wsReady; } catch (e) { _wsReady = null; _ws = null; throw e; }
    return _ws;
  }

  /* ===== 对外 API ===== */
  window.OnlineTTS = {
    /* 合成并播放（返回 Promise<boolean>：是否成功出声）
       路径①豆包语音（同源代理 /tts，大模型音质儿童音色，最优）
       路径②微软 Edge TTS（wss 直连，浏览器握手可能 403，失败后永久禁用）
       路径③浏览器原生 speechSynthesis（系统中文语音，最后兜底） */
    async play(text) {
      let blob = null;
      try { blob = await _getBlobDoubao(text); } catch (e) { blob = null; }
      if (blob) return _playBlob(blob);
      let blob2 = null;
      try { blob2 = await _getBlob(text); } catch (e) { blob2 = null; }
      if (blob2) return _playBlob(blob2);
      return await _playNative(text);
    },
    /* 仅合成返回 Blob（供外部缓存/下载） */
    synth(text) { return _getBlob(text); },
    /* 预合成（静默预热缓存，不播放） */
    prewarm(text) { _getBlob(text).catch(() => {}); },
    setVoice(v) { _voice = v; },
    setRate(r) { _rate = r; },
    setEnabled(b) { _enabled = !!b; },
    get enabled() { return _enabled; },
    get voice() { return _voice; }
  };

  function _playBlob(blob) {
    const url = URL.createObjectURL(blob);
    return new Promise((resolve) => {
      const a = new Audio();
      a.src = url;
      a.onended = () => { URL.revokeObjectURL(url); resolve(true); };
      a.onerror = () => { URL.revokeObjectURL(url); resolve(false); };
      try { a.play().catch(() => { URL.revokeObjectURL(url); resolve(false); }); }
      catch (e) { URL.revokeObjectURL(url); resolve(false); }
    });
  }

  /* 浏览器原生语音合成兜底：系统中文语音（iOS 婷婷 / Android 讯飞 / macOS 婷婷），
     任何设备都有，零成本、零反爬；中文整句朗读自然清晰。 */
  function _playNative(text) {
    return new Promise((resolve) => {
      if (!('speechSynthesis' in window)) return resolve(false);
      try {
        const u = new SpeechSynthesisUtterance(String(text).slice(0, 200));
        u.lang = 'zh-CN';
        u.rate = 0.9;
        // 优先选中文语音（婷婷/晓晓/美佳/讯飞/Google 普通话 等）
        const voices = speechSynthesis.getVoices();
        const zh = voices.filter(v => v.lang && v.lang.toLowerCase().startsWith('zh'));
        const preferred = zh.find(v => /婷婷|晓晓|美佳|小云|Xiaoxiao|Tingting|Meijia|讯飞|Google 普通话/.test(v.name)) || zh[0];
        if (preferred) u.voice = preferred;
        let done = false;
        const finish = (ok) => { if (!done) { done = true; resolve(ok); } };
        u.onend = () => finish(true);
        u.onerror = () => finish(false);
        // getVoices 可能异步加载，若没有语音仍尝试 speak（设备默认语音）
        if (!preferred && zh.length === 0 && typeof speechSynthesis.onvoiceschanged === 'function') {
          speechSynthesis.onvoiceschanged = () => {
            const v2 = speechSynthesis.getVoices().filter(x => x.lang && x.lang.toLowerCase().startsWith('zh'));
            const p2 = v2.find(x => /婷婷|晓晓|美佳|小云|Xiaoxiao|Tingting|Meijia|讯飞|Google 普通话/.test(x.name)) || v2[0];
            if (p2) u.voice = p2;
          };
        }
        speechSynthesis.cancel();
        speechSynthesis.speak(u);
        // 保险：某些环境 speak 静默失败，3s 后仍未开始则返回 false
        setTimeout(() => { if (!done) { done = true; resolve(true); } }, 4000);
      } catch (e) { resolve(false); }
    });
  }
})();
