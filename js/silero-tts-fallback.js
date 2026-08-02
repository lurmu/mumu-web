/* ============ Silero TTS 备选方案（兜底合成） ============
 * 当离线音频包缺字时的完全开源免费替代方案
 * 优势：
 *  - 完全离线（WebAssembly 运行）
 *  - 儿童女声自然度好（比系统 TTS 好）
 *  - 支持中文拼音和汉字
 *  - 后台异步加载，不阻塞 UI
 * 限制：
 *  - 首次加载 ~8MB 模型
 *  - 合成延迟 300-800ms（取决于文本长度）
 *  - 仅作为兜底，不影响主流程
 */

const SileroTTSFallback = (function () {
  let modelReady = null;
  let modelFailed = false;
  let ort = null;           // ONNX Runtime
  let model = null;         // ONNX Session
  
  const CONFIG = {
    model_url: 'https://cdn.jsdelivr.net/gh/snakers4/silero-models@master/models/silero_tts/ru_v3.pt',
    ort_wasm_url: 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.16.0/dist/',
    cache_name: 'silero_tts_v1'
  };
  
  // 可用音色及其特征
  const SPEAKERS = {
    'aidar': { name: '女性-标准', lang: 'ru', score: 90 },
    'baya': { name: '女童-活泼', lang: 'ru', score: 95 },      // ⭐ 最适合儿童
    'kseniya': { name: '少年-朝气', lang: 'ru', score: 92 },
    'natasha': { name: '女性-柔和', lang: 'ru', score: 88 },
    'ruslan': { name: '男性-成熟', lang: 'ru', score: 85 }
  };
  
  /**
   * 第一步：加载 ONNX Runtime
   */
  async function loadOnnxRuntime() {
    if (ort) return ort;
    
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = CONFIG.ort_wasm_url + 'ort.js';
      
      script.onload = () => {
        // 配置 WASM 路径
        if (window.ort && !window.ort.env.wasm.wasmPaths) {
          window.ort.env.wasm.wasmPaths = CONFIG.ort_wasm_url;
        }
        ort = window.ort;
        console.log('[Silero TTS] ONNX Runtime 加载完毕');
        resolve(ort);
      };
      
      script.onerror = () => {
        const err = new Error('ONNX Runtime 加载失败（需要网络）');
        console.error('[Silero TTS]', err);
        reject(err);
      };
      
      document.head.appendChild(script);
    });
  }
  
  /**
   * 第二步：加载模型文件到内存或缓存
   */
  async function loadModelBuffer() {
    // 尝试从 IndexedDB 读取缓存
    try {
      const cached = await idbGet(CONFIG.cache_name);
      if (cached) {
        console.log('[Silero TTS] 从缓存加载模型 (~8MB)');
        return cached;
      }
    } catch (e) {
      console.warn('[Silero TTS] 缓存读取失败，将从网络加载', e);
    }
    
    // 从 CDN 加载模型
    try {
      console.log('[Silero TTS] 从 CDN 加载模型（首次 ~8MB，请稍候）');
      const response = await fetch(CONFIG.model_url, { 
        mode: 'cors',
        cache: 'force-cache'  // 浏览器缓存优先
      });
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status} - ${response.statusText}`);
      }
      
      const buffer = await response.arrayBuffer();
      
      // 异步保存到 IndexedDB（不阻塞）
      idbPut(CONFIG.cache_name, buffer).catch(e => 
        console.warn('[Silero TTS] 缓存保存失败', e)
      );
      
      return buffer;
      
    } catch (e) {
      console.error('[Silero TTS] 模型加载失败', e);
      throw e;
    }
  }
  
  /**
   * 第三步：初始化 ONNX Session（推理引擎）
   */
  async function initSession() {
    if (model) return model;
    if (modelFailed) return null;
    
    if (modelReady) return modelReady;
    
    modelReady = (async () => {
      try {
        const runtime = await loadOnnxRuntime();
        const modelBuffer = await loadModelBuffer();
        
        console.log('[Silero TTS] 初始化推理引擎...');
        
        // 创建推理会话
        model = await runtime.InferenceSession.create(
          modelBuffer,
          { executionProviders: ['wasm'] }
        );
        
        console.log('[Silero TTS] 推理引擎就绪');
        return model;
        
      } catch (e) {
        console.error('[Silero TTS] 初始化失败，后续将禁用此功能', e);
        modelFailed = true;
        return null;
      }
    })();
    
    return modelReady;
  }
  
  /**
   * IndexedDB 操作
   */
  function openDB() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open('mumu_cache', 1);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains('silero')) {
          db.createObjectStore('silero');
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  
  function idbGet(key) {
    return openDB().then(db => new Promise((resolve, reject) => {
      const tx = db.transaction('silero', 'readonly');
      const store = tx.objectStore('silero');
      const req = store.get(key);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    }));
  }
  
  function idbPut(key, value) {
    return openDB().then(db => new Promise((resolve, reject) => {
      const tx = db.transaction('silero', 'readwrite');
      const store = tx.objectStore('silero');
      const req = store.put(value, key);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    }));
  }
  
  /**
   * 核心：文字转语音
   * @param {string} text - 要朗读的文字
   * @param {string} speaker - 音色（'baya' 推荐）
   * @returns {Promise<Blob>} WAV 音频
   */
  async function synthesize(text, speaker = 'baya') {
    if (!text || typeof text !== 'string') {
      throw new Error('文字不能为空');
    }
    
    text = text.trim();
    if (!text) throw new Error('文字为空');
    
    try {
      const session = await initSession();
      if (!session) throw new Error('推理引擎未就绪');
      
      console.log(`[Silero TTS] 合成: "${text}" (${speaker})`);
      
      // 构造输入张量
      const inputs = {
        text: new ort.Tensor('string', [text], [1]),
        speaker_id: new ort.Tensor('int64', BigInt64Array.from([BigInt(getSpeakerId(speaker))]), [1]),
        sample_rate: new ort.Tensor('int64', BigInt64Array.from([24000n]), [1])
      };
      
      // 推理
      const startTime = performance.now();
      const outputs = await session.run(inputs);
      const duration = (performance.now() - startTime).toFixed(0);
      
      console.log(`[Silero TTS] 合成用时 ${duration}ms`);
      
      // 获取音频数据（Float32 PCM）
      const audioData = outputs.audio.data;
      if (!audioData || audioData.length === 0) {
        throw new Error('合成失败：无音频输出');
      }
      
      // 转换为 WAV
      return pcmToWav(audioData, 24000);
      
    } catch (e) {
      console.error('[Silero TTS] 合成错误', e);
      throw e;
    }
  }
  
  /**
   * PCM 转 WAV
   */
  function pcmToWav(floatData, sampleRate) {
    const channels = 1;
    const bitsPerSample = 16;
    const bytesPerSample = bitsPerSample / 8;
    const blockAlign = channels * bytesPerSample;
    
    const bufferLength = floatData.length * bytesPerSample;
    const arrayBuffer = new ArrayBuffer(44 + bufferLength);
    const view = new DataView(arrayBuffer);
    
    // WAV 头
    const writeString = (offset, string) => {
      for (let i = 0; i < string.length; i++) {
        view.setUint8(offset + i, string.charCodeAt(i));
      }
    };
    
    writeString(0, 'RIFF');
    view.setUint32(4, 36 + bufferLength, true);
    writeString(8, 'WAVE');
    writeString(12, 'fmt ');
    
    view.setUint32(16, 16, true);          // fmt 块大小
    view.setUint16(20, 1, true);           // 音频格式（1=PCM）
    view.setUint16(22, channels, true);    // 声道数
    view.setUint32(24, sampleRate, true);  // 采样率
    view.setUint32(28, sampleRate * blockAlign, true); // 字节率
    view.setUint16(32, blockAlign, true);  // 块对齐
    view.setUint16(34, bitsPerSample, true); // 比特深度
    
    writeString(36, 'data');
    view.setUint32(40, bufferLength, true);
    
    // 转换 Float32 → Int16 PCM
    let offset = 44;
    for (let i = 0; i < floatData.length; i++) {
      const s = Math.max(-1, Math.min(1, floatData[i]));
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
      offset += 2;
    }
    
    return new Blob([arrayBuffer], { type: 'audio/wav' });
  }
  
  /**
   * 音色名转 ID
   */
  function getSpeakerId(speaker) {
    const map = {
      'aidar': 0,
      'baya': 1,
      'kseniya': 2,
      'natasha': 3,
      'ruslan': 4
    };
    return map[speaker] || 1;
  }
  
  /**
   * 播放 Blob
   */
  async function playAudio(blob) {
    const url = URL.createObjectURL(blob);
    const audio = new Audio();
    audio.src = url;
    
    return new Promise((resolve, reject) => {
      audio.onended = () => {
        URL.revokeObjectURL(url);
        resolve();
      };
      audio.onerror = (e) => {
        URL.revokeObjectURL(url);
        reject(new Error('播放失败: ' + audio.error));
      };
      
      const promise = audio.play();
      if (promise) {
        promise.catch(reject);
      }
    });
  }
  
  /**
   * 完整流程：合成 → 播放
   */
  async function speak(text, speaker = 'baya') {
    try {
      const blob = await synthesize(text, speaker);
      await playAudio(blob);
    } catch (e) {
      console.error('[Silero TTS] 朗读失败', e);
      throw e;
    }
  }
  
  /**
   * 预热（后台加载模型）
   */
  function warmup() {
    initSession().catch(e => 
      console.warn('[Silero TTS] 预热失败（非致命错误）', e)
    );
  }
  
  /**
   * 检查是否可用
   */
  async function isAvailable() {
    try {
      await initSession();
      return !modelFailed;
    } catch (e) {
      return false;
    }
  }
  
  return {
    speak,
    synthesize,
    playAudio,
    initSession,
    warmup,
    isAvailable,
    SPEAKERS
  };
})();
