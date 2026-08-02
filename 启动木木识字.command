#!/bin/bash
# 木木识字 · 本地一键启动（双击本文件即可在浏览器打开）
cd "/Users/lumu/WorkBuddy/2026-07-30-21-33-03/mumu_web"

PORT=8000
# 若端口被占用，自动顺延
while lsof -iTCP:$PORT -sTCP:LISTEN -P >/dev/null 2>&1; do
  PORT=$((PORT+1))
done

PY="/Users/lumu/.workbuddy/binaries/python/versions/3.13.12/bin/python3"
if [ ! -x "$PY" ]; then PY="$(command -v python3)"; fi

echo "🌰 木木识字本地服务启动中…"
echo "请在浏览器打开： http://localhost:$PORT"
echo "（同一 WiFi 下手机可访问： http://$(ipconfig getifaddr en0 2>/dev/null || echo 本机IP):$PORT ）"
echo "按 Ctrl+C 可停止服务。"
"$PY" -m http.server "$PORT" --bind 0.0.0.0
