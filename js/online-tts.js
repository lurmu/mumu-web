/* ============================================================================
 * 在线语音合成（全局唯一在线音源：豆包大模型 TTS）
 * ----------------------------------------------------------------------------
 * 用途：离线音频包（audio/manifest.json）未覆盖的文本在线朗读——
 *       孩子名字、家长自定义词、新句子、故事新段落，任何文本都能自然朗读。
 * 音色：豆包「甜美小源」儿童音色（zh_female_tianmeixiaoyuan_uranus_bigtts），
 *       与全站其它朗读保持同一种童声，避免多音色干扰。
 * 路径：同源代理 /tts（Cloudflare Worker _worker.js），Key 在服务端环境变量，前端不可见。
 * 回退：合成失败（断网 / Key 未配 / 限流）则交由 core.js 回退到云夏离线包，
 *       绝不使用系统/Edge 等其它音色（防止音色不一致）。
 * 缓存：合成结果内存缓存，同文本二次播放秒出。
 * ========================================================================== */
(function () {
  /* ---------- 豆包语音 配置 ---------- */
  const DB_URL = '/tts';                // 同源代理（Cloudflare Worker _worker.js），避免 CORS + 隐藏 Key
  const DB_SPEAKER = 'zh_female_tianmeixiaoyuan_uranus_bigtts';  // 甜美小源（儿童音色）
  const DB_TIMEOUT = 12000;
  const MAX_CACHE = 200;                // 内存缓存条数上限

  let _memCache = new Map();            // text -> Blob
  let _inflight = new Map();            // text -> Promise（并发去重）
  let _enabled = true;

  /* 豆包语音合成（走同源代理 /tts，Key 在服务端）→ Blob(mp3) */
  async function _getBlobDoubao(text, speed) {
    const t = String(text == null ? '' : text).trim();
    if (!t || t.length > 500) return null;
    if (!_enabled) return null;
    const sp = speed && speed !== 1 ? speed : 1;
    const cacheKey = 'db:' + (sp === 1 ? '' : sp + ':') + t;
    if (_memCache.has(cacheKey)) return _memCache.get(cacheKey);
    if (_inflight.has(cacheKey)) return _inflight.get(cacheKey);
    const p = (async () => {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), DB_TIMEOUT);
      try {
        const resp = await fetch(DB_URL + '?text=' + encodeURIComponent(t) + '&speaker=' + encodeURIComponent(DB_SPEAKER) + (sp !== 1 ? '&speed=' + sp : ''), {
          signal: ctrl.signal,
          cache: 'no-store',
        });
        if (!resp.ok) return null;                     // 503(未配Key)/网络错 → 回退云夏
        const ct = resp.headers.get('content-type') || '';
        if (!ct.includes('audio/')) return null;
        const blob = await resp.blob();
        if (blob && blob.size > 0) {
          _memCache.set(cacheKey, blob);
          if (_memCache.size > MAX_CACHE) { const first = _memCache.keys().next().value; _memCache.delete(first); }
          return blob;
        }
        return null;
      } catch (e) {
        return null;
      } finally {
        clearTimeout(timer);
      }
    })();
    _inflight.set(cacheKey, p);
    try { return await p; } finally { _inflight.delete(cacheKey); }
  }

  function _playBlob(blob) {
    return new Promise((resolve) => {
      const url = URL.createObjectURL(blob);
      const a = new Audio();
      a.src = url;
      OnlineTTS._cur = a;
      a.onended = () => { if (OnlineTTS._cur === a) OnlineTTS._cur = null; URL.revokeObjectURL(url); resolve(true); };
      a.onerror = () => { if (OnlineTTS._cur === a) OnlineTTS._cur = null; URL.revokeObjectURL(url); resolve(false); };
      try { a.play().catch(() => { if (OnlineTTS._cur === a) OnlineTTS._cur = null; URL.revokeObjectURL(url); resolve(false); }); }
      catch (e) { if (OnlineTTS._cur === a) OnlineTTS._cur = null; URL.revokeObjectURL(url); resolve(false); }
    });
  }

  /* ===== 对外 API ===== */
  window.OnlineTTS = {
    /* 合成并播放（返回 Promise<boolean>：是否成功出声）。仅豆包一种在线音源。speed 可选（0.5~2，1=常速）。 */
    async play(text, speed) {
      const blob = await _getBlobDoubao(text, speed);
      if (blob) return _playBlob(blob);
      return false;                                  // 失败 → 由 core.js 回退云夏离线包
    },
    /* 仅合成，返回 Object URL（Blob 音频）。调用方负责用完后 revokeObjectURL。失败返回 null。 */
    async synthURL(text, speed) {
      const blob = await _getBlobDoubao(text, speed);
      if (blob) return URL.createObjectURL(blob);
      return null;
    },
    /* 仅合成，直接返回 Blob（供调用方解码分析尾部静音等）。失败返回 null。 */
    async synthBlob(text, speed) {
      return await _getBlobDoubao(text, speed);
    },
    setEnabled(b) { _enabled = !!b; },
    get enabled() { return _enabled; },
    /* 立即停止当前正在播放的在线音频（用于切菜单 / 点下一个时打断上一句） */
    stop() { if (OnlineTTS._cur) { try { OnlineTTS._cur.pause(); } catch (e) {} OnlineTTS._cur = null; } }
  };
})();
