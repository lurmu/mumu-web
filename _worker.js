/* ============================================================================
 * 木木识字 · Cloudflare Worker 静态资产入口 + 豆包 TTS 代理
 * ----------------------------------------------------------------------------
 * 放在仓库根目录 _worker.js，Cloudflare Workers 静态资产模式自动接管：
 *   - /tts?text=xxx  → 代理豆包语音合成（Key 存在 Worker 环境变量，前端不可见）
 *   - 其他路径       → 返回静态资源（assets.fetch）
 * 安全：DB_API_KEY 从 Worker 环境变量读取；未配置时 /tts 返回 503，不影响静态站。
 * ========================================================================== */
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    /* ---------- 豆包 TTS 代理 ---------- */
    if (url.pathname === '/tts' && request.method === 'GET') {
      const apiKey = env.DB_API_KEY || '';
      if (!apiKey) {
        return new Response('{"error":"DB_API_KEY not configured"}', {
          status: 503, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
        });
      }
      const text = (url.searchParams.get('text') || '').trim().slice(0, 500);
      if (!text) {
        return new Response('{"error":"empty text"}', {
          status: 400, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
        });
      }
      const speaker = url.searchParams.get('speaker') || 'zh_female_tianmeixiaoyuan_uranus_bigtts';
      const resource = 'volc.seedtts.default';
      const body = JSON.stringify({
        user: { uid: 'mumu_web' },
        req_params: {
          text,
          speaker,
          audio_params: { format: 'mp3', sample_rate: 24000 },
        },
      });
      try {
        const resp = await fetch('https://openspeech.bytedance.com/api/v3/tts/unidirectional', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Api-Key': apiKey,
            'X-Api-Resource-Id': resource,
            'X-Api-Request-Id': `mumu_${Date.now()}_${Math.random().toString(16).slice(2)}`,
          },
          body,
        });
        if (!resp.ok) {
          const errText = await resp.text();
          return new Response(errText, {
            status: resp.status,
            headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
          });
        }
        // 豆包返回流式 JSON（每行 {header,data}，data 为 base64 音频分片）→ 转成单个 mp3
        const contentType = resp.headers.get('content-type') || '';
        if (contentType.includes('audio/')) {
          // 直通音频
          return new Response(resp.body, {
            status: 200,
            headers: { 'Content-Type': 'audio/mpeg', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'public, max-age=31536000, immutable' },
          });
        }
        // 流式 JSON → 拼接 base64
        const raw = await resp.text();
        const chunks = [];
        for (const line of raw.split('\n')) {
          const t = line.trim();
          if (!t) continue;
          try {
            const d = JSON.parse(t);
            if (d.data) chunks.push(d.data);
          } catch (e) { /* 忽略非 JSON 行 */ }
        }
        const binary = atob(chunks.join(''));
        const bytes = Uint8Array.from(binary, c => c.charCodeAt(0));
        return new Response(bytes, {
          status: 200,
          headers: {
            'Content-Type': 'audio/mpeg',
            'Access-Control-Allow-Origin': '*',
            'Cache-Control': 'public, max-age=31536000, immutable',
            'Content-Length': String(bytes.length),
          },
        });
      } catch (e) {
        return new Response(JSON.stringify({ error: String(e) }), {
          status: 502,
          headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
        });
      }
    }

    /* ---------- 静态资源（原样返回，含缓存头） ---------- */
    // CORS 预检
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, OPTIONS',
          'Access-Control-Allow-Headers': '*',
        },
      });
    }
    try {
      const resp = await env.ASSETS.fetch(request);
      return resp;
    } catch (e) {
      return new Response('Not Found', { status: 404 });
    }
  },
};
