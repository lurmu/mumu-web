/* ============================================================================
 * 木木识字 · Cloudflare Worker：静态资产 + 豆包 TTS 代理
 * ----------------------------------------------------------------------------
 * 部署: wrangler deploy（见 wrangler.toml, main 指向本文件）
 * 路由:
 *   - /tts  → 豆包 Seed-TTS 2.0 大模型语音代理（Key 从环境变量 DB_API_KEY 读取）
 *   - 其余  → 静态资产（env.ASSETS 绑定）
 * ==========================================================================*/

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    // ============ CORS 预检 ============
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

    // ============ /tts 豆包代理 ============
    if (url.pathname === '/tts' && request.method === 'GET') {
      const apiKey = env.DB_API_KEY || '';
      if (!apiKey) {
        return json('{"error":"DB_API_KEY not configured"}', 503);
      }
      const text = (url.searchParams.get('text') || '').trim().slice(0, 500);
      if (!text) {
        return json('{"error":"empty text"}', 400);
      }
      const speaker = url.searchParams.get('speaker') || 'zh_female_tianmeixiaoyuan_uranus_bigtts';
      const speed = Math.min(2, Math.max(0.5, parseFloat(url.searchParams.get('speed')) || 1));

      const body = JSON.stringify({
        user: { uid: 'mumu_web' },
        req_params: {
          text,
          speaker,
          audio_params: { format: 'mp3', sample_rate: 24000, speed },
        },
      });

      try {
        const resp = await fetch('https://openspeech.bytedance.com/api/v3/tts/unidirectional', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Api-Key': apiKey,
            'X-Api-Resource-Id': 'volc.seedtts.default',
            'X-Api-Request-Id': `mumu_${Date.now()}_${Math.random().toString(16).slice(2)}`,
          },
          body,
        });

        if (!resp.ok) {
          const errText = await resp.text();
          return json(errText, resp.status);
        }

        // 若上游直接返回音频流则透传
        const contentType = resp.headers.get('content-type') || '';
        if (contentType.includes('audio/')) {
          return new Response(resp.body, {
            status: 200,
            headers: {
              'Content-Type': 'audio/mpeg',
              'Access-Control-Allow-Origin': '*',
              'Cache-Control': 'public, max-age=31536000, immutable',
            },
          });
        }

        // 流式 JSON：每行一条消息，data 字段为 base64 音频分片
        const raw = await resp.text();
        const chunks = [];
        for (const line of raw.split('\n')) {
          const t = line.trim();
          if (!t) continue;
          try {
            const d = JSON.parse(t);
            if (d.data) chunks.push(d.data);
          } catch (e) {
            /* 忽略非 JSON 行 */
          }
        }
        const binary = atob(chunks.join(''));
        const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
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
        return json(JSON.stringify({ error: String(e) }), 502);
      }
    }

    // ============ 静态资产 ============
    try {
      const resp = await env.ASSETS.fetch(request);
      return resp;
    } catch (e) {
      return new Response('Not Found', { status: 404 });
    }
  },
};

function json(body, status) {
  return new Response(body, {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
    },
  });
}
