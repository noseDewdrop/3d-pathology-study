/* ============================================================================
 * 3D Pathology Reader Study — Unified Final Upload Configuration
 *
 * 最简单用法（零配置开箱即用）：
 *   保持 submitUrl 为 ""，完成评估后页面会自动弹出「一键下载评估结果 (.json)」
 *   与「一键复制结果码（粘贴发微信）」，绝对不会丢失任何答卷。
 *
 * 升级为「最后一步自动一键上传云端」（任选其一，只需填 1 行 URL）：
 *   1. Formspree（最简免费，50 份/月）：https://formspree.io/f/你的表单ID
 *      -> submitMode: "formspree"
 *   2. 飞书自动化 Webhook（国内医院免梯子秒达）：https://www.feishu.cn/flow/api/trigger-webhook/xxxx
 *      -> submitMode: "feishu"
 *   3. 自建 / 云函数 JSON API（兼容 server.py / Cloudflare Worker）：https://你的域名/api/response
 *      -> submitMode: "json_post"
 * ============================================================================ */
window.LAPRI_SITE_CONFIG = {
  staticMode: true,
  submitUrl: "",
  submitMode: "auto",
  contactHint: "请点击上方「下载评估结果 (.json)」或「一键复制结果码」，直接发给研究团队即可。",
};
