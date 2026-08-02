/* ============================================================
 * 木木识字 · 后端同步配置（部署时填写一次即可，全站自动同步）
 * ------------------------------------------------------------
 * 作用：把"云端同步"的 Supabase 后端地址写在这里后，进入网站时
 *       注册/登录就会直接连后端，学习进度自动多端同步，无需在网站里
 *       反复填写资料来开启同步。
 *
 * 获取方法（Supabase 免费版）：
 *   1. 打开 https://supabase.com 注册并新建一个项目（免费）。
 *   2. 左侧 Project Settings → API，复制 Project URL 与 anon public key。
 *   3. 左侧 SQL Editor，粘贴本项目 supabase/schema.sql 并执行（建表+权限）。
 *   4. Authentication → Providers → Email 打开（建议关闭"确认邮件"以便一键注册）。
 *   5. 把下面两个值填好即可，无需改其它代码。
 *
 * 留空 '' 时自动降级为"本机离线模式"（数据只存在本浏览器），网站照常可用。
 * ============================================================ */
window.__SUPABASE_CONFIG = {
  url: 'https://xqamxsgwqqqhqrqpvglk.supabase.co',
  anon: 'sb_publishable_sb7muVMafWXnk8HIZ24twg_NSutA5HE'
};
