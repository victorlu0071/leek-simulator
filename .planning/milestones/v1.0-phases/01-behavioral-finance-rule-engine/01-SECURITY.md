---
phase: 1
slug: behavioral-finance-rule-engine
status: verified
threats_open: 0
asvs_level: 1
created: 2026-08-04
---

# Phase 1 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail.

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| 浏览器 DOM 渲染 | evaluate() 输出字符串经 demo.js 渲染进 DOM | 作者控制的静态文案（规则/偏差库），无用户自由文本 |
| 用户输入 | 7 个原生 select，值为写死枚举 option | 枚举值，经 normalize 白名单折叠 |
| 网络 | 不存在 — 零外部请求、零 CDN、零依赖 | 无 |

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation | Status |
|-----------|----------|-----------|----------|-------------|------------|--------|
| T-1-01 | XSS（数据携带 markup） | src/data/biases.js, src/data/model.js | low | mitigate | 文案为静态字符串不含 HTML 标签；验收 grep `<[a-zA-Z/]` 无输出（verifier 已复验通过） | closed |
| T-1-02 | 注入（命令/代码） | src/data/*.js, test/smoke-data.js | low | mitigate | 无 eval / new Function / 动态代码执行；验收 grep 无输出 | closed |
| T-1-03 | XSS（模板槽位注入） | src/data/rules.js, src/engine/evaluator.js | low | mitigate | 模板只做枚举比较与字符串拼接，不执行输入；grep markup/eval 验收通过 | closed |
| T-1-04 | 原型污染 | src/engine/evaluator.js | low | mitigate | 只读既定键、产出新对象、无递归 merge；输入经 normalize 枚举白名单折叠 | closed |
| T-1-05 | 拒绝服务（规则爆炸） | src/data/rules.js | low | mitigate | 规则 32 条（≤60），全量匹配 O(n)；smoke 断言 matchedRuleCount 防回归 | closed |
| T-1-06 | 存储型/反射型 XSS | src/ui/demo.js, index.html | low | mitigate | 渲染红线 textContent/createElement（demo.js 唯一注入通道 el()）；grep 阻断 innerHTML/insertAdjacentHTML；select 值经引擎白名单折叠 | closed |
| T-1-07 | DOM clobbering | index.html | low | mitigate | 元素 id 固定命名，无表单序列化 | closed |
| T-1-08 | 供应链注入（CDN 篡改） | index.html, style.css | low | mitigate | 零外部资源；grep 阻断 http(s) 外链；netlog 对照实验零外部请求 | closed |
| T-1-09 | 敏感数据泄露 | 全站 | low | mitigate | 无用户数据、无存储、无传输 | closed |
| T-1-10 | 点击劫持 | index.html | low | accept | 纯演示页无敏感操作；file:// 下 X-Frame-Options 无意义，Phase 3 部署阶段再评估（见 Accepted Risks） | closed |

*Status: open · closed · open — below high threshold (non-blocking)*
*Severity: critical > high > medium > low — only open threats at or above workflow.security_block_on count toward threats_open*

---

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale | Accepted By | Date |
|---------|------------|-----------|-------------|------|
| AR-1-01 | T-1-10 | 静态演示页无敏感操作，点击劫持无实际危害面；部署阶段（Phase 3）配置静态托管安全头时重新评估 | user (plan-time disposition) | 2026-08-04 |

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-08-04 | 10 | 10 | 0 | gsd-secure-phase (L1 short-circuit: threats_open=0, register authored at plan time, ASVS L1) |

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-08-04
