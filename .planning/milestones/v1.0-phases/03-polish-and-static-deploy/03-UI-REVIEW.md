---
phase: 3
slug: polish-and-static-deploy
type: ui-review
auditor: gsd-ui-auditor
date: 2026-08-04
verdict: CLEAN (advisory)
---

# Phase 3 — 六支柱视觉审查（Advisory）

审查基准：`03-UI-SPEC.md` delta 契约 D1-D8；`02-UI-SPEC.md` 仅作继承项抽查（不重审基线）。
改动面：`css/results.css`、`css/base.css`、`css/form.css`、`index.html`、`src/ui/form.js`、`src/ui/results.js`。

## 实证方法

1. 源码逐字核对 D1-D8（7 处行高值、footer 结构/文案/token、favicon data URI、meta description、frame-busting 位置与代码、out-meta aria-live、I1 空格、I3 token 化）。
2. `chrome --headless=new --dump-dom file:///.../index.html`：渲染 DOM 中实证 `.site-footer`/`.footer-disclaimer`（文案逐字）与 `#out-meta[aria-live="polite"]` 存在，且 footer 位于 `#out-meta` 之后、main 收尾前。
3. 改动范围核对：`git show f726792`（03-01 落地提交）diff 确认 Phase 3 对 css/index.html/src/ui 的改动**全部落在 delta 声明的清单内**，无顺手改动继承项。
4. 回写交互源码实证：`syncSelects` 仅 `node.value = v` 赋值，无 class 增删、无动画、无手动派发事件；CSS 侧无针对回写的新增规则。
5. 回归：`node test/smoke-ui.js`（96/96 PASS，含回写折叠断言）、`smoke-engine.js`、`smoke-data.js` 全绿。
6. 引用已有证据（不重复采集）：`verification/` 三张线上截图、03-VERIFICATION.md（16/16）、03-REVIEW.md（CLEAN）。

## D1-D8 逐项结论

| 项 | 结论 | 说明 |
|----|------|------|
| D1 行高 7 处 | PASS | results.css：`.trace-line`/`.counter-ref`/`.bias-steps`/`.empty-line`/`.meta-line` 均补 `1.5`（Small），`.step-reason` 补 `1.4`（Label）；base.css `.tagline` 补 `1.4`；token 未动，其余选择器行高维持原状 |
| D2 C8 footer | PASS | 结构/文案逐字命中；`index.html:44` 位于 `#out-meta` 之后、`</main>` 前（720px 限宽列内）；`--text-small` + lh 1.5 + `--color-text-secondary`；`margin-top: var(--space-xl)`，底部留白沿用 `.container` 既有 `--space-3xl` 未追加；无 accent 使用、无断点特例 |
| D3 favicon | PASS | `index.html:8`，`<title>` 之后，data URI 与契约逐字一致（#1A6B3A 圆角方块 + 白色下跌折线箭头），零外链 |
| D4 meta description | PASS | `index.html:9`，`<title>` 之后，文案逐字（48 字 ≤ 80 上限） |
| D5 frame-busting | PASS | `index.html:5`，`<meta charset>` 后、viewport `<meta>` 前，代码逐字；CSP 已含 `script-src 'unsafe-inline'`（`index.html:10`），内联脚本兼容；直接访问时 no-op |
| D6 静默回写 | PASS | `form.js` syncSelects 纯 value 赋值（form.js:117-125），run 编排中 `syncSelects(report.input)` 在渲染前（form.js:142）；无任何视觉反馈代码；smoke-ui 回写断言 PASS |
| D7 aria-live | PASS | `index.html:43` `<div id="out-meta" class="meta-line" aria-live="polite">` 逐字；dump-dom 实证渲染后保留 |
| D8 I1/I3 收口 | PASS | results.js:107 为 `'｜ 已启用通用兜底推演'`（｜ 前无空格，与 02 Copy Deck 对齐）；form.css:53/75 均为 `var(--text-body)` |

## 六支柱检查

1. **Copywriting**：footer 与 meta description 与 Copy Deck 增量逐字一致；I1 兜底文案空格已对齐。PASS
2. **Visuals**：渲染 DOM 结构与 02 契约组件树一致（C1-C7 未变，C8 追加于末尾）；favicon 为几何图形单色调。PASS
3. **Color**：C8 用 `--color-text-secondary`（#4B5450 on #F5F5F3 ≈ 7.2:1，AA 达标），未用 muted、未引入 accent；diff 确认无新增颜色直写值。PASS
4. **Typography**：D1 7 处行高值全部正确（Small=1.5 ×5 + Label=1.4 ×2），C8 lh 1.5；无 token 变更、无范围外「统一」。PASS
5. **Spacing**：`.site-footer` 仅 `margin-top: var(--space-xl)`；底部留白未叠加；无新增间距直写值。PASS
6. **Registry Safety**：Phase 3 对 css/html/ui 的全部改动逐项可映射到 D1-D8（diff 逐行核对），无清单外改动；继承项（C2 网格/断点 560px·752px、焦点可见条款、卡片规格、空态/错误条规则）未被触碰。PASS

## 继承项抽查结论

- tokens（color/typography/spacing）零变更（diff 仅新增 `.site-footer`/`.footer-disclaimer` 规则与 7 处行高、I3 两处 `16px → var(--text-body)` 值不变）。
- 断点 560px（表单两列）/752px（限宽 720px）未改动；`.container` padding 未改动。
- dump-dom 抽查：三结果容器 aria-live、卡片类名（scenario-step/counter-item/bias-card/meta-line）齐全，与 02 契约一致。
- smoke-ui 96 断言全绿（含 C4/C5/C6 契约断言、回写断言、红线断言）。

## 发现分级

- CRITICAL：0
- WARNING：0
- INFO：2
  1. 03-UI-SPEC D1 表格引用的行号（results.css:80 等）与落地后实际行号有 ±1-2 行漂移（新增行高使后续行下移），属正常文档漂移，不影响正确性。
  2. favicon 为 `rel="icon"`（SVG data URI），老浏览器（IE/旧 Safari）会静默忽略回退默认图标——契约已定「内联 SVG 零外链」，此为既定取舍，非缺陷。

## 总 Verdict

**CLEAN（advisory，不阻断）**。D1-D8 全部 PASS，继承项未被破坏，0 CRITICAL / 0 WARNING / 2 INFO。Phase 3 UI 改动面与 delta 契约严格一一对应。
