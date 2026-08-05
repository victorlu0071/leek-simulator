# Phase 3 — 安全收口（AR-2-01 / AR-1-01 复评）

**日期：** 2026-08-04
**范围：** GitHub Pages 部署后的安全姿态终评；点击劫持遗留项（Phase 1 AR-1-01 → Phase 2 AR-2-01）收口
**结论：** threats_open 维持 0；AR-2-01 关闭（残余风险逐条 accepted）

## ① 前提

GitHub Pages 不支持自定义响应头（platform 限制，无 `_headers`/`vercel.json` 等机制）。站点为纯静态零依赖零会话零后端页面，攻击面集中于：点击劫持、MIME 嗅探、引用泄漏。

## ② 已落地缓解

| 缓解 | 机制 | 证据 |
|------|------|------|
| 点击劫持兜底 | frame-busting 脚本（03-UI-SPEC D5）：`if (self !== top) { top.location = self.location.href; }`，置 `<head>` charset 之后、viewport 之前 | `index.html` 已落；file:// 与线上 e2e 双端验证渲染不受影响（03-01 五件回归 + 03-02 线上 11/11） |
| CSP（meta 等效） | `<meta http-equiv="Content-Security-Policy">`：default-src/script-src 含 'unsafe-inline'（内联经典 script 架构必需，削弱项如实记录）、img-src 含 data:（内联 SVG favicon） | `index.html`；线上 e2e 11/11 证明未打挂渲染（03-RESEARCH Pitfalls 2 复验点通过） |
| Referrer-Policy | `<meta name="referrer" content="same-origin">` | `index.html`；线上 dump-dom grep 实证 |
| 供应链 | 零依赖零外链：无 package.json、无 CDN、无第三方脚本/样式/字体 | Phase 2 安全审计 grep 证据；Phase 3 未引入任何外链（favicon 为 data: URI） |
| 注入面 | textContent 唯一动态通道；输入全部 7 个 select 枚举白名单，无自由文本 | Phase 2 安全审计；03-01 红线扫描五件全绿 |

## ③ 残余风险（逐条 accepted）

| 项 | 风险 | 评估与接受理由 |
|----|------|----------------|
| X-Frame-Options / frame-ancestors 缺失 | 点击劫持在 JS 被剥离（如 iframe + sandbox 禁脚本）场景无防护 | frame-busting 是当前平台唯一可用兜底；站点无会话、无操作、无凭据，点击劫持无可利用动作 → 低危，accepted |
| X-Content-Type-Options: nosniff 无 meta 等效 | MIME 嗅探 | Pages 对 .html/.css/.js 返回正确 Content-Type；页面不解析用户上传内容 → 利用面≈0，accepted |
| Permissions-Policy / Cross-Origin-* 不可配 | 强大特性误用 | 站点不使用摄像头/定位/Worker 等强大特性，浏览器默认即收敛，accepted |
| CSP 'unsafe-inline' 削弱 | 内联脚本注入面扩大 | file:// 双击直跑架构的既定取舍（经典 script 锁定决定）；数据面无 DOM-XSS 路径（②注入面行） → accepted |
| 仓库公开可见 | 源码/规划文档任何人可读 | GATE-1 用户显式知情确认；03-RESEARCH 逐类核实无凭据无密钥 |

## ④ 非残余说明

- **HSTS**：由 `*.github.io` 平台 HTTPS + 浏览器 HSTS preload 列表覆盖，无需站点配置。

## ⑤ 结论

AR-2-01（点击劫持/安全头，延续 Phase 1 AR-1-01）**关闭**：可用缓解已全部落地并双端实证，平台不可配项逐条 accepted（上述 ③）。Phase 1-3 全程 threats_open = 0。
