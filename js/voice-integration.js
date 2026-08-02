/* ============ 统一语音集成层 ============
 * 协调三个语音来源的优先级：
 * 1. Piper 整句自然语音包（audio/sentences/*.mp3）
 * 2. 微软云夏离线字/词包（audio/*.mp3）
 * 3. Silero 开源备选（后台加载，自动降级）
 * 
 * 用途：在 core.js speak() 函数调用前插入此模块，实现智能多源合成
 */

const VoiceIntegration = (function () {
  let sileroAvailable = false;
  
  /**
   * 初始化：后台加载 Silero（非阻塞）
   */
  function init() {
    if (typeof SileroTTSFallback === 'undefined') {
      console.warn('[Voice] Silero 模块未加载');
      return;
    }
    
    // 在空闲时预加载 Silero
    if ('requestIdleCallback' in window) {
      requestIdleCallback(() => {
        SileroTTSFallback.warmup();
        checkSileroAvailable();
      });
    } else {
      // 降级：用 setTimeout 延迟加载
      setTimeout(() => {
        SileroTTSFallback.warmup();
        checkSileroAvailable();
      }, 3000);
    }
  }
  
  /**
   * 检查 Silero 是否可用（异步）
   */
  async function checkSileroAvailable() {
    try {
      sileroAvailable = await SileroTTSFallback.isAvailable();
      if (sileroAvailable) {
        console.log('[Voice] Silero TTS 已就绪（备选方案）');
      }
    } catch (e) {
      console.warn('[Voice] Silero 不可用', e);
      sileroAvailable = false;
    }
  }
  
  /**
   * 智能朗读（多源兜底）
   * 调用流程：
   *  1. Piper 整句 ✓
   *  2. 云夏字/词 ✓
   *  3. Silero 合成 ✓
   */
  async function smartSpeak(text, options = {}) {
    if (!text) return;
    
    const speaker = options.speaker || 'baya';
    const fallbackToSilero = options.fallback !== false;  // 默认启用备选
    
    try {
      // 源 1：Piper 自然整句（已在 core.js 中处理）
      // 此时已经过 core.js 的 speak() 尝试，如果走到这里说明未命中
      
      // 源 2：云夏字/词（已在 core.js 中处理）
      // 此时已经过 core.js 的 playPkg() 尝试
      
      // 源 3：Silero 备选合成
      if (fallbackToSilero && sileroAvailable && typeof SileroTTSFallback !== 'undefined') {
        console.log(`[Voice] 使用 Silero TTS 合成: "${text}"`);
        try {
          await SileroTTSFallback.speak(text, speaker);
          return;
        } catch (e) {
          console.warn('[Voice] Silero 合成失败，跳过备选', e);
        }
      }
      
      console.warn(`[Voice] 无法合成: "${text}"（所有源都不可用）`);
      
    } catch (e) {
      console.error('[Voice] 智能朗读异常', e);
    }
  }
  
  /**
   * 家长后台音色选择器（扩展）
   */
  function getSileroSpeakers() {
    if (typeof SileroTTSFallback === 'undefined') return [];
    
    return Object.entries(SileroTTSFallback.SPEAKERS).map(([id, info]) => ({
      id,
      label: info.name,
      source: 'silero',
      available: sileroAvailable
    }));
  }
  
  /**
   * 状态信息（用于家长后台展示）
   */
  function getStatus() {
    return {
      piper: {
        name: 'Piper 开源自然语音',
        available: typeof SENTENCE_MAP !== 'undefined',
        description: '整句自然流畅朗读'
      },
      microsoftOffline: {
        name: '微软·云夏离线包',
        available: typeof AUDIO_MAP !== 'undefined',
        description: '单字/词精准发音'
      },
      silero: {
        name: 'Silero 开源TTS',
        available: sileroAvailable,
        description: '完全离线合成（备选）'
      }
    };
  }
  
  return {
    init,
    smartSpeak,
    getSileroSpeakers,
    getStatus,
    checkSileroAvailable
  };
})();

// 页面加载时初始化
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => VoiceIntegration.init());
} else {
  VoiceIntegration.init();
}
