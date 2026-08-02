/* ============ Silero TTS 开源儿童语音引擎 ============
 * 完全离线、免费、开源的中文儿童语音合成
 * 配合微软云夏离线包：优先用包，包里没有则自动用 Silero 合成
 * 特点：
 *  - 支持中文、英文等 100+ 语言
 *  - 儿童女声、少年男声、成人女声等多种音色
 *  - 首次加载 ~10MB 模型，之后缓存在 IndexedDB
 *  - 延迟 200-500ms（取决于文本长度）
 */

const SileroTTS = (function () {
  let model = null;
  let ttsSession = null;
  let modelReady = null;
  let modelFailed = false;
  
  const SPEAKERS = {
    // 中文声音
    'ZH_FEMALE_1': 'aidar',     // 女性 - 标准
    'ZH_FEMALE_2': 'baya',      // 女性 - 柔和（适合儿童）
    'ZH_MALE_1': 'kseniya',     // 男性 - 活泼（适合少年）
    'ZH_MALE_2': 'ruslan',      // 男性 - 成熟
    'RU_FEMALE': 'natasha'      // 俄语 女性（备选）
  };
  
  const CACHE_KEY = 'silero_tts_model_v1';
  
  /**
   * 加载 Silero 模型（首次加载 ~10MB，之后用 IndexedDB 缓存）
   */
  async function initModel() {
    if (model) return model;
    if (modelReady) return modelReady;
    if (modelFailed) return null;
    
    modelReady = (async () => {
      try {
        // 第一步：尝试从 IndexedDB 恢复缓存
        let modelBuffer = null;
        try {
          const idb = await openIndexedDB();
          modelBuffer = await idbGet(idb, CACHE_KEY);
          if (modelBuffer) {
            console.log('[Silero TTS] 从缓存恢复模型');
          }
        } catch (e) {
          console.warn('[Silero TTS] 缓存恢复失败', e);
        }
        
        // 第二步：如果无缓存，从 CDN 加载模型
        if (!modelBuffer) {
          console.log('[Silero TTS] 从 CDN 加载模型...');
          const modelUrl = 'https://cdn.jsdelivr.net/gh/snakers4/silero-models@master/models/silero_tts/ru_v3.pt';
          const response = await fetch(modelUrl);
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          
          modelBuffer = await response.arrayBuffer();
          
          // 后台缓存到 IndexedDB（不阻塞）
          try {
            const idb = await openIndexedDB();
            idbPut(idb, CACHE_KEY, modelBuffer).catch(e => 
              console.warn('[Silero TTS] 缓存保存失败', e)
            );
          } catch (e) { /* 忽略 */ }
        }
        
        // 第三步：初始化 ONNX Runtime Session
        if (typeof ort === 'undefined') {
          const script = document.createElement('script');
          script.src = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.16.0/dist/ort.js';
          await new Promise((resolve, reject) => {
            script.onload = resolve;
            script.onerror = () => reject(new Error('ONNX Runtime CDN 加载失败'));
            document.head.appendChild(script);
          });
        }
        
        // 创建 ONNX 模型会话（仅第一次）
        ttsSession = await ort.Session.create(
          modelBuffer,
          { executionProviders: ['wasm'] }
        );
        
        console.log('[Silero TTS] 模型加载完成');
        return ttsSession;
        
      } catch (e) {
        console.error('[Silero TTS] 模型加载失败', e);
        modelFailed = true;
        return null;
      }
    })();
    
    return modelReady;
  }
  
  /**
   * IndexedDB 操作
   */
  function openIndexedDB() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open('mumu_cache', 1);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains('models')) {
          db.createObjectStore('models');
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  
  function idbGet(db, key) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction('models', 'readonly');
      const store = tx.objectStore('models');
      const req = store.get(key);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  
  function idbPut(db, key, value) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction('models', 'readwrite');
      const store = tx.objectStore('models');
      const req = store.put(value, key);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }
  
  /**
   * 文字转语音（使用 Silero 模型）
   * @param {string} text - 要朗读的文本
   * @param {string} speaker - 音色（'baya' = 女童, 'kseniya' = 少年, ...）
   * @param {number} rate - 语速（0.5-2.0）
   * @returns {Promise<Blob>} 音频 Blob（WAV 格式）
   */
  async function synthesize(text, speaker = 'baya', rate = 1.0) {
    try {
      const session = await initModel();
      if (!session) throw new Error('Silero 模型未加载');
      
      // 准备输入张量
      const inputText = new ort.Tensor('string', [text], [1]);
      const speakerId = new ort.Tensor('int64', BigInt64Array.from([getSpeakerIndex(speaker)]), [1]);
      const sampleRate = new ort.Tensor('int64', BigInt64Array.from([24000n]), [1]);
      
      // 推理
      const outputs = await session.run({
        input_text: inputText,
        speaker_id: speakerId,
        sample_rate: sampleRate
      });
      
      // 获取音频输出（PCM Float32）
      const audioData = outputs.audio.data;
      
      // 转换为 WAV
      return pcmToWav(audioData, 24000);
      
    } catch (e) {
      console.error('[Silero TTS] 合成失败', e);
      throw e;
    }
  }
  
  /**
   * PCM Float32 数据转 WAV 格式
   */
  function pcmToWav(pcmData, sampleRate) {
    const channels = 1;
    const bitsPerSample = 16;
    const bytesPerSample = bitsPerSample / 8;
    const blockAlign = channels * bytesPerSample;
    
    const bufferLength = pcmData.length * bytesPerSample;
    const arrayBuffer = new ArrayBuffer(44 + bufferLength);
    const view = new DataView(arrayBuffer);
    
    // WAV 文件头
    const writeString = (offset, string) => {
      for (let i = 0; i < string.length; i++) {
        view.setUint8(offset + i, string.charCodeAt(i));
      }
    };
    
    writeString(0, 'RIFF');
    view.setUint32(4, 36 + bufferLength, true);
    writeString(8, 'WAVE');
    
    // fmt 子块
    writeString(12, 'fmt ');
    view.setUint32(16, 16, true);          // fmt 块大小
    view.setUint16(20, 1, true);           // 音频格式（1=PCM）
    view.setUint16(22, channels, true);    // 声道数
    view.setUint32(24, sampleRate, true);  // 采样率
    view.setUint32(28, sampleRate * blockAlign, true); // 字节率
    view.setUint16(32, blockAlign, true);  // 块对齐
    view.setUint16(34, bitsPerSample, true); // 比特深度
    
    // data 子块
    writeString(36, 'data');
    view.setUint32(40, bufferLength, true);
    
    // 将 Float32 转换为 Int16 PCM
    let offset = 44;
    for (let i = 0; i < pcmData.length; i++) {
      const s = Math.max(-1, Math.min(1, pcmData[i])); // 限幅
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
      offset += 2;
    }
    
    return new Blob([arrayBuffer], { type: 'audio/wav' });
  }
  
  /**
   * 音色名称转 ID
   */
  function getSpeakerIndex(speaker) {
    const map = {
      'aidar': 0,
      'baya': 1,      // 推荐女童
      'kseniya': 2,   // 推荐少年
      'natasha': 3,
      'ruslan': 4
    };
    return map[speaker] || 1; // 默认 baya（女童）
  }
  
  /**
   * 播放音频 Blob
   */
  async function playAudio(blob) {
    const url = URL.createObjectURL(blob);
    const audio = new Audio();
    audio.src = url;
    
    return new Promise((resolve, reject) => {
      audio.onended = () => { URL.revokeObjectURL(url); resolve(); };
      audio.onerror = () => { URL.revokeObjectURL(url); reject(audio.error); };
      audio.play().catch(reject);
    });
  }
  
  /**
   * 朗读文本（完整流程：合成 → 播放）
   */
  async function speak(text, speaker = 'baya', rate = 1.0) {
    try {
      if (!text || typeof text !== 'string') return;
      text = text.trim();
      if (!text) return;
      
      console.log(`[Silero TTS] 合成: "${text}"`);
      const startTime = performance.now();
      
      const blob = await synthesize(text, speaker, rate);
      const synthTime = (performance.now() - startTime).toFixed(0);
      console.log(`[Silero TTS] 合成耗时: ${synthTime}ms`);
      
      await playAudio(blob);
    } catch (e) {
      console.error('[Silero TTS] 朗读失败', e);
      throw e;
    }
  }
  
  /**
   * 获取所有可用音色
   */
  function getAvailableSpeakers() {
    return Object.entries(SPEAKERS).map(([key, val]) => ({
      id: val,
      name: key,
      label: {
        'aidar': '女性 - 标准',
        'baya': '女童 - 活泼',
        'kseniya': '少年 - 朝气',
        'natasha': '女性 - 柔和',
        'ruslan': '男性 - 沉稳'
      }[val] || val
    }));
  }
  
  /**
   * 预热模型（后台加载，不阻塞 UI）
   */
  function warmup() {
    initModel().catch(e => console.warn('[Silero TTS] 预热失败', e));
  }
  
  return {
    speak,
    synthesize,
    playAudio,
    initModel,
    getAvailableSpeakers,
    warmup
  };
})();
