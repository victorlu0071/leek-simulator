---
phase: 2
slug: input-form-and-results-display
status: verified
threats_open: 0
asvs_level: 1
created: 2026-08-04
---

# Phase 2 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail.
> 种子来源：02-01-PLAN / 02-02-PLAN 的 `<threat_model>` 节（11 条全数转入，无增删）。

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| 用户输入 | 7 个原生 select（sel-trend/pattern/duration/magnitude/sentiment/volume/position），option 值为 ENUMS 枚举白名单，**无自由文本输入面** | 枚举值 → evaluate() normalize 白名单折叠 |
| DOM 渲染 | evaluate() 输出字符串 + LABELS/偏差库静态文案 → src/ui/results.js `el()` 唯一注入通道 | 作者控制的静态文案，全部走 createElement + textContent |
| 网络 | 不存在 — 零外部请求、零 CDN、零依赖、零外部字体 | 无 |
| 测试基建 | node 子进程拉起 headless Chrome（CDP 127.0.0.1 随机端口，独占临时 profile） | 不进浏览器运行时、不随站点分发、无凭据 |

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation / Evidence | Status |
|-----------|----------|-----------|----------|-------------|------------------------|--------|
| T-2-01 | 存储型/反射型 XSS（DOM-XSS） | src/ui/results.js, src/ui/form.js, index.html | low | mitigate | 动态内容唯一通道 `el()` 经 `node.textContent`（results.js:26, form.js:39）；`grep -rnE "innerHTML\s*([+]?=)\|insertAdjacentHTML" src/ index.html` = 0 命中（exit 1）；数据面 `grep -rnE "<[a-zA-Z/]" src/data/ src/engine/` = 0 命中；smoke-ui 红线断言 12 条 PASS；stub 故意不实现 innerHTML（误用即 TypeError） | closed |
| T-2-02 | DOM clobbering / 原型污染 | src/ui/form.js | low | mitigate | 元素 id 全部固定命名（sel-*/out-*/btn-*），FIELDS 表静态；无表单序列化、无递归 merge；readInput 只读既定 id | closed |
| T-2-03 | 供应链注入 / 外部资源 | index.html, css/*.css, src/ | low | mitigate | 零依赖核实：无 package.json / package-lock.json / node_modules（ls 三项均 No such file）；`grep https?://` index.html、src/ui/、css/（含 @import/url()）全部 0 命中；系统字体栈零外部字体；`grep eval\(|new Function` src/ index.html test/ = 0 命中 | closed |
| T-2-04 | file:// 约束破坏（CORS/module） | index.html | low | mitigate | 6 个经典 script 按序加载、无 `type="module"`；e2e 在真实 file:// 下运行 `E2E-CHROME OK`（11 断言 PASS，exit 0）——加载链端到端实证 | closed |
| T-2-05 | 敏感数据泄露 | 全站 | low | mitigate | 无用户数据、无存储（无 localStorage/cookie 使用面）、无传输；tagline 含「不构成投资建议」免责声明 | closed |
| T-2-06 | 点击劫持 | index.html | low | accept | 纯演示页无敏感操作；file:// 下 X-Frame-Options/CSP frame-ancestors 无意义；延续 Phase 1 AR-1-01，Phase 3 部署阶段复评（见 AR-2-01） | accepted-risk |
| T-2-07 | 测试基建引入供应链依赖 | test/helpers/dom-stub.js, test/smoke-ui.js, test/e2e-chrome.js | low | mitigate | 零 npm 包硬约束：stub 手写，e2e 仅用 node 内置（WebSocket/fetch/child_process/net/fs/os/path）；三条命令裸跑实测全绿（exit 0）即无依赖证明 | closed |
| T-2-08 | e2e 子进程/临时文件残留 | test/e2e-chrome.js | low | mitigate | finally → `killAndClean()`：SIGKILL + taskkill /T /F 杀进程树，`fs.rmSync` 清理 `--user-data-dir`（os.tmpdir 下 leeksim-e2e-<pid> 独占目录）；实测跑完 `ls leeksim-e2e-*` = no-leftover-profile | closed |
| T-2-09 | CDP 调试端口暴露 | test/e2e-chrome.js | low | mitigate | 仅绑定 127.0.0.1、`net.listen(0)` 取随机空闲端口（不固定占用）、进程存活期内有效随 kill 关闭；headless 实例用独占临时 profile 不碰用户真实浏览数据；无凭据/敏感信息入码 | closed |
| T-2-10 | stub 保真度不足导致假阳性 | test/helpers/dom-stub.js | medium | mitigate | 四个保真点（textContent 清 children 并注销子孙 id / id 注册表 / 同步事件 / select.value 校验 option 集合）有 T1 直接断言；交互断言在真实 Chrome e2e 复验双保险；测试断言禁复合选择器防语义漂移；smoke-ui 83 断言全 PASS | closed |
| T-2-11 | 红线扫描误伤（误报/漏报） | test/smoke-ui.js | low | mitigate | 扫描目标固定为作者控制的两个 UI 源文件，模式清单固定（innerHTML/insertAdjacentHTML/import/export/fetch/XHR）；plan 验收含"人为引入违规后退出码变 1"有效性证明；本轮 12 条红线断言全 PASS | closed |

*Severity: critical > high > medium > low — block-on-high 门槛：无 high+ 项，唯一 medium 项（T-2-10）已 closed。*
*Status: closed 10 · accepted-risk 1 · open 0 → **threats_open = 0***

---

## ASVS L1 裁剪清单（纯静态 file:// 前端）

| ASVS 域 | 适用性 | 结论 |
|---------|--------|------|
| V5 验证/消毒/编码（XSS/注入） | 适用（裁剪：仅 DOM-XSS 面） | PASS — textContent 红线 grep 0 命中；数据面无 markup；无 eval/Function；输入仅枚举 select，无自由文本 |
| V13 API/网络 | 不适用 | 零网络请求、零 API；fetch/XHR grep 0 命中 |
| V14 配置（安全头/CSP/点击劫持） | 裁剪后不适用 | file:// 下安全头无投递通道；点击劫持转 AR-2-01，Phase 3 部署时复评 |
| V10 恶意代码/供应链 | 适用 | PASS — 零依赖零 CDN 核实（无 package.json/lockfile/node_modules；http(s) 外链 grep 0 命中） |
| V1/V2/V3/V4/V6/V7/V8/V9/V11/V12 | 不适用 | 无架构服务端、无认证、无会话、无访问控制、无存储、无密码学、无日志、无文件上传 |

---

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale | Accepted By | Date |
|---------|------------|-----------|-------------|------|
| AR-2-01 | T-2-06 | 静态演示页无敏感操作，点击劫持无实际危害面；file:// 语境下 X-Frame-Options / CSP frame-ancestors 均无法投递；延续 Phase 1 AR-1-01，Phase 3 部署静态托管时配安全头并复评 | user (plan-time disposition) | 2026-08-04 |

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Accepted | Open | Run By |
|------------|---------------|--------|----------|------|--------|
| 2026-08-04 | 11 | 10 | 1 | 0 | gsd-security-auditor (State B: register from plan threat_models ×2, ASVS L1 裁剪, 证据实跑) |

### 本轮实跑证据

- `grep -rnE "innerHTML\s*([+]?=)|insertAdjacentHTML" src/ index.html` → 0 命中（exit 1）
- `grep https?://` index.html / src/ui/*.js / css/*.css（含 @import、url()）→ 全部 0 命中
- `grep -rnE "<[a-zA-Z/]" src/data/ src/engine/` → 0 命中（数据面无 markup）
- `grep -rnE "eval\(|new Function" src/ index.html test/` → 0 命中
- 零依赖核实：package.json / package-lock.json / node_modules 均不存在
- `node test/smoke-data.js && node test/smoke-engine.js && node test/smoke-ui.js` → 全绿 exit 0（smoke-ui 83/83 断言，含 12 条红线扫描断言）
- `node test/e2e-chrome.js` → `E2E-CHROME OK` exit 0（11/11，真实 Chrome file:// 下交互/重置/结构实证）；跑后无 `leeksim-e2e-*` 临时 profile 残留

---

## 遗留 / 复评项

- **AR-2-01（延续 AR-1-01）**：点击劫持 — Phase 3 部署阶段复评（配 X-Frame-Options / CSP frame-ancestors）。
- 已知非安全问题（记录在案，02-01 plan 已声明）：`flat + trending` 引擎静默折叠不回写 select，Phase 3 再议。

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-08-04 — verdict: **secure**（threats_open=0 短路收口）
