# Phase 3 Skeleton — 打磨与静态部署

**Phase:** 3
**Generated:** 2026-08-04
**依据输入:** 03-CONTEXT.md（锁定决定）、03-UI-SPEC.md（已批准 delta D1-D8）、03-RESEARCH.md、REQUIREMENTS.md（UI-03）、ROADMAP.md、STATE.md Deferred Items

## Phase Goal（ROADMAP 原文）

站点体验打磨（文案、样式、边界情况），部署为公开可访问的纯静态站点，打开即用。

## Plans 总览

| Plan | 目标（一句话） | Wave | Depends on | REQ 覆盖 | 决定覆盖 |
|------|----------------|------|------------|----------|----------|
| 03-01 | 体验打磨与边界兜底：遗留项全量收口（W1/W2/INFO×3/I-06/I-07/I-08/N-01）+ flat+trending 回写 + UI-SPEC D1-D8 页面侧全落地 + 2430 组合遍历与渲染抽查 | 1 | — | UI-03（成功标准 2 硬证据） | 收口清单、回写方案、边界输入兜底、部署附加项页面侧（favicon/meta/免责/footer/frame-busting/meta 安全头） |
| 03-02 | 静态部署上线：GitHub Pages 公开站点（3 个 user-gate）+ .nojekyll + e2e LEEKSIM_URL 扩展与线上 11 断言复验 + 03-SECURITY.md 收口 AR-2-01 | 2 | 03-01 | UI-03（成功标准 1/3 收口） | 部署决策（Pages/WebBridge 或降级/外发确认/root serve）、部署附加项上线侧（线上 e2e 复验、安全文档） |

**Wave 图**：Wave 1 → 03-01（打磨+边界，autonomous）；Wave 2 → 03-02（部署，blocked on Wave 1：部署物须含 03-01 全部页面增量且五件测试全绿；含 user-gate，非静默执行）。

## 与 ROADMAP 预列拆分的偏差

ROADMAP 预列「03-01 体验打磨与边界情况处理」「03-02 静态部署上线」——**无偏差，完全对齐预列**。唯一边界裁决：e2e 的 LEEKSIM_URL 扩展（一行改）放 **03-02 开头**（T2）而非 03-01 末尾——它唯一的真实用途是部署后线上复验，放 03-02 与其唯一使用场景相邻，避免 wave 间半成品；03-01 因此保持纯本地打磨切片，五件测试全部不依赖远端。

另有一处数字纠正记录在 03-01：CONTEXT/G1 的「810 组合」实为 **2430**（3×2×3×3×3×3×5，03-RESEARCH Pitfalls 1 实测），plans 全部按 2430 设计断言。

## 多源覆盖审计

### REQUIREMENTS（本 phase 1 项）

| REQ-ID | 覆盖 Plan | 验证入口 |
|--------|-----------|----------|
| UI-03 纯静态站点部署后打开即用 | 03-01（打磨半边）+ 03-02（部署半边） | 03-01 五件测试全绿 + 2430 遍历；03-02 curl 探活 + 线上 e2e 11 断言 + 截图目检 |

### CONTEXT 决定

| 决定 | 内容摘要 | 覆盖 Plan |
|------|----------|-----------|
| 全量收口：W1/W2 line-height | Small×5 补 1.5、.step-reason/.tagline 补 1.4 | 03-01 T1（= D1） |
| 全量收口：INFO×3 | results.js:107 空格（I1）、16px 引 token（I3）、aria-live（I2=I-07） | 03-01 T1（I1/I3）、T3（I2/I-07=D7） |
| 全量收口：I-06/I-08 | catch 容器 null 守卫、smoke-ui 死变量 | 03-01 T2（I-06）、T4（I-08） |
| 全量收口：N-01 | import 红线正则补 `import * as ns` | 03-01 T4 |
| 回写方案 | evaluate 规范化值回写 select，静默无提示 | 03-01 T2（+ D6 纪律） |
| 边界输入兜底 | 2430 全遍历 + stub 10 组合渲染抽查 + e2e 不动 | 03-01 T4（smoke-combinations.js 新建 + smoke-ui 断言组 9） |
| 部署：GitHub Pages | 公开 repo、push 即更新 | 03-02 T3/T4/T5 |
| 部署：执行方式 | WebBridge 驱动用户浏览器 / 降级手动指导 | 03-02 T1 路线探测 + 各 T GATE |
| 部署：外发动作确认 | repo 名/公开可见性显式确认 | 03-02 GATE-1（T1） |
| 部署：部署物边界 | root serve + .nojekyll，test/.planning 可 serve | 03-02 T1（.nojekyll）+ T5（Source 配置） |
| 附加项：安全头 AR-2-01 | frame-busting 兜底 + meta 等效 + 残余风险文档 | 03-01 T3（页面侧落地）+ 03-02 T7（03-SECURITY.md） |
| 附加项：favicon + meta description | 内联 SVG data: URI、48 字描述 | 03-01 T3（D3/D4） |
| 附加项：免责声明 | 页脚小字 | 03-01 T3（D2） |
| 附加项：上线 e2e 复验 | LEEKSIM_URL 环境变量 + 线上同款断言 | 03-02 T2（扩展）+ T6（复验） |

### UI-SPEC delta 契约 D1-D8

| 契约项 | 覆盖 Plan |
|--------|-----------|
| D1 Typography 修订（7 选择器 line-height） | 03-01 T1 |
| D2 新组件 C8 页脚免责行 | 03-01 T3（index.html + base.css 组件规则） |
| D3 favicon（内联 SVG data:） | 03-01 T3 |
| D4 meta description | 03-01 T3 |
| D5 frame-busting | 03-01 T3 |
| D6 回写零视觉反馈纪律 | 03-01 T2（含禁 dispatchEvent 验收） |
| D7 out-meta aria-live="polite" | 03-01 T3 |
| D8 I1/I3 收口修订 | 03-01 T1 |

### STATE Deferred Items

| 条目 | 覆盖 Plan |
|------|-----------|
| AR-2-01 点击劫持/安全头 | 03-01 T3（落地）+ 03-02 T7（03-SECURITY.md 关闭） |
| flat+trending 折叠不回写 | 03-01 T2（回写）+ T4（stub 实证断言组 8） |
| I-06 / I-08 | 03-01 T2 / T4 |
| I-07 aria-live | 03-01 T3（D7） |
| N-01 红线正则 | 03-01 T4 |
| W1/W2 + INFO×3 | 03-01 T1（W1/W2/I1/I3）+ T3（I2） |

### ROADMAP Phase 3 成功标准

| 标准 | 覆盖 |
|------|------|
| SC1 公开 URL 访问，无需登录无后端 | 03-02 T5（curl 探活 + 资源 200）+ T6（匿名线上 e2e 11 断言） |
| SC2 极端/边界输入组合兜底不空白不报错 | 03-01 T4（2430 遍历 + 10 组合渲染抽查）+ T5（全绿实证） |
| SC3 移动端与桌面端均可用 | 03-01 T1/T3（行高/页脚样式半边）+ 03-02 T7（双视口截图目检） |

### 审计结论

**全部覆盖，无未计划项。** UI-03、03-CONTEXT 全部决定、03-UI-SPEC D1-D8、STATE Deferred Items 全部 6 行、ROADMAP 3 条成功标准均逐项映射到 plan 任务与验收。记录在案的非本 plan 事项：REQUIREMENTS.md/ROADMAP.md 未提交修改已于 commit 8409258 入库（03-RESEARCH 附录 6 的对应观察已过时，plans 不再处理）。

## 验证入口速查（Phase 3 完成后）

- 全量本地回归：`node test/smoke-data.js` / `smoke-engine.js` / `smoke-ui.js` → 各 `SMOKE-* OK`
- 边界遍历：`node test/smoke-combinations.js` → 输出含 `2430`，末行 `SMOKE-COMBINATIONS OK`
- 本地 e2e：`node test/e2e-chrome.js` → `E2E-CHROME OK`
- 线上 e2e：`LEEKSIM_URL=https://<owner>.github.io/<repo>/ node test/e2e-chrome.js` → `E2E-CHROME OK`
- 站点探活：`curl -sI https://<owner>.github.io/<repo>/` → 200
- 安全收口：`.planning/phases/03-polish-and-static-deploy/03-SECURITY.md`（AR-2-01 关闭，threats_open=0）
- 人工终验：公开 URL 匿名打开，首屏完整三段，flat+trending 自动回写为 ranging，页脚见免责行
