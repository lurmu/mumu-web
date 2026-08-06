#!/bin/bash
# ============================================================================
# 木木识字 · 一键部署脚本
# 用法: ./deploy.sh "提交说明" [--no-verify]
#   - 自动 bump 版本号 (20260806a → b → c ...)
#   - git add + commit + push
#   - wrangler deploy 上线
#   - 验证线上版本号
# ============================================================================
set -euo pipefail
cd "$(dirname "$0")"

MSG="${1:-update: 常规更新}"
VERIFY="${2:-}"

echo "🚀 木木识字部署开始..."

# ---------- 1. 检查工作区 ----------
if [ -n "$(git status --porcelain)" ]; then
  echo "📝 工作区有未提交的修改，将一并提交："
  git status --short
fi

# ---------- 2. bump 版本号 ----------
CUR=$(grep -oE '20260806[a-z]' index.html | sort -u | head -1)
CURLET=$(echo "$CUR" | grep -oE '[a-z]$')
NEXTLET=$(python3 -c "
c = '$CURLET'
if c == 'z':
    print('z')  # 到 z 后保持（同一天内极少超过 26 版）
else:
    print(chr(ord(c) + 1))
")
if [ "$NEXTLET" = "z" ] && [ "$CURLET" = "z" ]; then
  echo "❌ 版本字母已到 z，请手动处理或改日期前缀。"
  exit 1
fi
NEXT="${CUR%?}${NEXTLET}"
echo "📦 版本号: $CUR → $NEXT"
sed -i '' "s/${CUR}/$NEXT/g" index.html
echo "   ✓ 已更新 $(grep -c "$NEXT" index.html) 处"

# ---------- 3. 提交 + 推送 ----------
git add -A
git commit -m "$MSG [${NEXT}]" >/dev/null
git push origin main 2>&1 | tail -1
echo "   ✓ 已推送 GitHub"

# ---------- 4. wrangler 部署 ----------
echo "🌩️  部署到 Cloudflare..."
npx --yes wrangler@latest deploy 2>&1 | grep -E "Current Version ID|Deployed mumu-web" | tail -2

# ---------- 5. 验证线上 ----------
echo "🔍 验证线上版本..."
sleep 12
VER=$(curl -s --max-time 20 "https://lurmu.cn/?_=$(date +%s)" | grep -oE '20260806[a-z]' | sort -u | head -1 || echo "?")
if [ "$VER" = "$NEXT" ]; then
  echo "✅ 线上已更新到 $VER"
else
  echo "⚠️  线上版本 $VER ≠ 期望 ${NEXT}（可能缓存未刷新，稍后手动验证）"
fi
echo "🎉 部署完成！"
