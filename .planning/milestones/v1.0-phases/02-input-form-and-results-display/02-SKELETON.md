# Phase 2 Skeleton — 输入表单与结果展示

**Phase:** 2
**Generated:** 2026-08-04
**依据输入:** 02-CONTEXT.md（D1-D16）、02-UI-SPEC.md（已批准）、02-RESEARCH.md、REQUIREMENTS.md、ROADMAP.md

## Phase Goal（ROADMAP 原文）

用户通过完整的表单界面输入全部市场变量（趋势、形态、幅度、补充因子），在结构化的结果页查看剧本、反向建议和心理剖析。

## Plans 总览

| Plan | 目标（一句话） | Wave | Depends on | REQ 覆盖 | 决定覆盖 |
|------|----------------|------|------------|----------|----------|
| 02-01 | UI 层重写：数据驱动 7 变量表单 + 线性三段结果渲染 + UI-SPEC 设计系统三 CSS，删除 demo.js/style.css | 1 | — | INPT-01, INPT-02, INPT-03, INPT-04, UI-01, UI-02 | D1-D15 |
| 02-02 | 测试三层：DOM stub 冒烟（含静态红线扫描）+ 无头 Chrome CDP e2e，构成 UI 回归底线 | 2 | 02-01 | （验证性 plan，为全部 6 项 REQ 提供机器实证） | D16（并实证 D2/D3/D4） |

**Wave 图**：Wave 1 → 02-01（实现）；Wave 2 → 02-02（测试，blocked on Wave 1：stub/e2e 断言依赖 02-01 的 DOM id 契约与函数签名）。

## 与 ROADMAP 预列拆分的偏差

ROADMAP 预列「02-01 变量输入表单」「02-02 结构化结果展示页」。**裁决：重画边界，仍为 2 个 plan**——02-01 合并表单与结果展示为"UI 层重写"（表单/结果共享 change→evaluate→render 闭环，且 counter 拆段使 demo.js 必须同批替换，拆开是伪切片）；02-02 改为测试基建切片（02-RESEARCH 证明 stub + e2e 有独立复杂度，且成功标准 5 需要真实浏览器实证）。理由详见 02-01-PLAN.md「与 ROADMAP 预列拆分的偏差说明」。

## 多源覆盖审计

### REQUIREMENTS（本 phase 6 项）

| REQ-ID | 覆盖 Plan | 验证入口 |
|--------|-----------|----------|
| INPT-01 趋势选择 | 02-01（sel-trend） | 02-02 smoke-ui 断言组(1) + e2e |
| INPT-02 形态/时长 | 02-01（sel-pattern/sel-duration） | 同上 |
| INPT-03 幅度档位 | 02-01（sel-magnitude） | 同上 |
| INPT-04 补充因子 | 02-01（sel-sentiment/sel-volume/sel-position） | 同上 |
| UI-01 表单界面 | 02-01（form.js + form.css） | 02-02 断言组(1)(3)(4) |
| UI-02 结果展示页 | 02-01（results.js + results.css） | 02-02 断言组(2)(5)(6) + e2e |

### CONTEXT 决定 D1-D16

| 决定 | 内容摘要 | 覆盖 Plan |
|------|----------|-----------|
| D1 | 单页分区表单（输入上结果下） | 02-01（index.html 结构） |
| D2 | 7 变量全部原生 select | 02-01（FIELDS × ENUMS 生成）+ 02-02 断言 |
| D3 | 即时推演 + 重新推演按钮 | 02-01（change 绑定 + btn-run）+ 02-02 实证 |
| D4 | 中性默认值 + 首屏自动推演 + 重置 | 02-01（FIELDS.def + boot run + btn-reset）+ 02-02 实证 |
| D5 | 结果线性三段 | 02-01（renderScenario/Counter/Analysis 各自成段） |
| D6 | 依据行可见但弱化 | 02-01（trace-line 恒可见，13px muted） |
| D7 | 剖析按偏差聚合卡片全显 | 02-01（renderAnalysis，无折叠） |
| D8 | 双向关联（见于第 N 步 + 偏差 chip） | 02-01（bias-chip + relatedSteps 行）+ 02-02 断言 |
| D9 | 浅色主题硬核严肃 | 02-01（base.css color tokens） |
| D10 | 单色克制 + 三段色条 | 02-01（--color-bar-* + accent 保留清单） |
| D11 | 中等密度 16px/1.7 | 02-01（--text-body 等 typography tokens） |
| D12 | 移动优先单列，720px 居中 | 02-01（.container + 752px 断点 + 560px 表单两列） |
| D13 | 重写 src/ui/，demo.js 删除 | 02-01（form.js/results.js 新建，demo.js 删除） |
| D14 | 单页 file:// 经典 script 不变 | 02-01（6 script 依赖序，禁 module）+ 02-02 e2e file:// 实证 |
| D15 | 样式拆分 base/form/results | 02-01（css/ 三文件，style.css 删除） |
| D16 | 测试三层 | 02-02（stub 冒烟 + 红线扫描 + Chrome e2e；node 冒烟保留不动） |

### UI-SPEC 契约项

| 契约项 | 覆盖 Plan |
|--------|-----------|
| C1 页头（h1 + tagline） | 02-01 T3 |
| C2 表单字段 ×7（结构/label 关联/默认值/ENUMS×LABELS） | 02-01 T2；02-02 断言组(1) |
| C3 按钮行（重新推演/重置为默认值，主次样式） | 02-01 T2 + form.css；02-02 断言组(1)(4) |
| C4 剧本步骤卡（标题/chip/正文/说明/依据行） | 02-01 T1；02-02 断言组(5) |
| C5 反向建议条目（1:1 独立成段） | 02-01 T1；02-02 断言组(2) |
| C6 剖析卡（偏差名/科普/角色/见于第 N 步） | 02-01 T1；02-02 断言组(5) |
| C7 meta 行（命中规则 N 条 + 兜底追加） | 02-01 T1；02-02 断言组(2) |
| Copy Deck 12 行文案 | 02-01 逐字落地；02-01-T4 dump DOM 抽查 + 02-02 断言 |
| Design tokens（color 13（含三条 `--color-bar-*` 与 destructive）/ text 6 / space 7） | 02-01 T3（base.css 逐字照抄） |
| 断点表（560/752） | 02-01 T3 |
| 交互状态表（hover/focus-visible/disabled） | 02-01 T3（form.css） |
| 防御性渲染规则表 7 行 | 02-01 T1（代码分支）；02-02 断言组(6) 实证 |
| 可访问性硬性条款 8 项 | 02-01 T2/T3（label 关联/aria-label/aria-live/focus-visible/lang） |

### ROADMAP Phase 2 成功标准

| 标准 | 覆盖 |
|------|------|
| SC1 趋势选择 | 02-01 + 02-02 |
| SC2 形态/时长/幅度 | 02-01 + 02-02 |
| SC3 补充因子 | 02-01 + 02-02 |
| SC4 结果分区清晰 | 02-01 + 02-02 |
| SC5 修改即时重推演 | 02-01（绑定）+ 02-02（stub 与真实 Chrome 双实证） |

### 审计结论

**全部覆盖，无未计划项。** 记录在案的非本 phase 事项（非覆盖缺口）：① `flat + trending` 引擎折叠不回写 select——02-RESEARCH 3.3 明确"Phase 2 不处理，Phase 3 再议"；② 视觉全面打磨/响应式上调/深色主题/部署安全头——02-CONTEXT deferred 节锁定属 Phase 3。

## 验证入口速查（Phase 2 完成后）

- UI 结构与行为：`node test/smoke-ui.js` → 末行 `SMOKE-UI OK`
- 真实浏览器端到端：`node test/e2e-chrome.js` → 末行 `E2E-CHROME OK`（无浏览器 `E2E-CHROME SKIP` 退出码 0）
- Phase 1 回归：`node test/smoke-data.js` / `node test/smoke-engine.js` → `SMOKE-DATA OK` / `SMOKE-ENGINE OK`
- 人工终验：双击 `index.html`（file://），首屏见完整三段结果，改任意 select 即时重算
