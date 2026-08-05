/* ============================================================================
 * 木木识字 · Cloudflare Pages Function：豆包 TTS 代理
 * ----------------------------------------------------------------------------
 * Pages Functions（functions/ 目录）自动生成 /tts 端点，无需控制台配置。
 * 环境变量：DB_API_KEY（在 Pages 项目 → 设置 → 环境变量 里添加）
 * 端点：GET /tts?text=xxx&speaker=xxx → audio/mpeg
 * 安全：Key 存在 Pages 环境变量，前端不可见。
 * ========================================================================== */
export async function onRequestGet(context) {
  const { request, env } = context;
  const url = new URL(request.url);

  const apiKey = env.DB_API_KEY || '';
  if (!apiKey) {
    return new Response('{"error":"DB_API_KEY not configured"}', {
      status: 503,
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
    });
  }

  const text = (url.searchParams.get('text') || '').trim().slice(0, 500);
  if (!text) {
    return new Response('{"error":"empty text"}', {
      status: 400,
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
    });
  }

  const speaker = url.searchParams.get('speaker') || 'zh_female_tianmeixiaoyuan_uranus_bigtts';
  const body = JSON.stringify({
    user: { uid: 'mumu_web' },
    req_params: { text, speaker, audio_params: { format: 'mp3', sample_rate: 24000 } },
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
      return new Response(errText, {
        status: resp.status,
        headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
      });
    }

    // 豆包返回流式 JSON（每行 {header,data}，data 为 base64 音频分片）→ 拼成 mp3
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
