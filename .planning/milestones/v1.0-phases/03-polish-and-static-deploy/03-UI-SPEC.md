---
phase: 3
slug: polish-and-static-deploy
status: ready
shadcn_initialized: false
preset: none
created: 2026-08-04
---

# Phase 3 — UI Design Contract（Delta）

> 打磨与静态部署阶段的**增量** UI 契约。由 gsd-ui-researcher 生成，gsd-ui-checker 校验。
> **本契约是 02-UI-SPEC.md（已批准）的 delta：未在本文件声明的项，全部继承 02-UI-SPEC 原文，不得在本阶段改动。**
> 依据：03-CONTEXT.md 锁定决策（全量收口清单、回写方案、部署附加项全选）、02-UI-REVIEW.md W1/W2/I1-I3 定位。

---

## D1. Typography 修订（修 02-UI-REVIEW W1/W2）

**修订方式定案：组件级覆盖，不改 token。** 理由：`base.css` 的 `--text-*` token 按既有架构只编码字号（base.css:23 注释「weight/line-height 见各组件规则」），line-height 一律落在组件选择器上（先例：`.step-title`/`.bias-name` 各自显式 `line-height: 1.4`）；02-UI-SPEC Typography 表声明的 Small=1.5 / Label=1.4 是权威目标值，本次只是把它落地到漏网的组件选择器，token 本身无需变更。

**权威声明（02-UI-SPEC Typography 表不变，以下为落地清单）：**

| 选择器 | 文件 | 归属 Role | 补充声明 |
|--------|------|-----------|---------|
| `.trace-line` | results.css:80 | Small（13px） | `line-height: 1.5;` |
| `.counter-ref` | results.css:86 | Small | `line-height: 1.5;` |
| `.bias-steps` | results.css:115 | Small | `line-height: 1.5;` |
| `.empty-line` | results.css:121 | Small | `line-height: 1.5;` |
| `.meta-line` | results.css:132 | Small | `line-height: 1.5;` |
| `.step-reason` | results.css:74 | Label（14px） | `line-height: 1.4;` |
| `.tagline` | base.css:79 | Label | `line-height: 1.4;` |

以上 7 处为**唯一**允许的 Typography 改动（D2 新组件 `.footer-disclaimer` 的 `line-height: 1.5` 为新增组件规格，非改动，不在此限）；其余既有选择器行高维持现状，不得顺手「统一」。

---

## D2. 新组件 C8 页脚 footer（免责声明行）

| 项 | 规格 |
|----|------|
| 结构 | `<footer class="site-footer"><p class="footer-disclaimer">仅供行为金融科普，不构成投资建议</p></footer>` |
| 文案 | 「仅供行为金融科普，不构成投资建议」（逐字） |
| 位置 | `index.html` 中 `<main class="container">` 内部、`#out-meta` 之后、main 收尾前——落入 720px 限宽列内 |
| 字号/颜色 | `--text-small`（13px）/ `line-height: 1.5` / `--color-text-secondary`（on `#F5F5F3` 背景对比度 ≈ 7.2:1，满足 AA；`--color-text-muted` 实测仅 ≈ 4.46:1 不达 4.5:1 硬性条款，弃用；footer 直接在页面背景上，非白卡内） |
| 间距 | `.site-footer { margin-top: var(--space-xl); }`（32px，与 meta 行拉开一档）；底部留白沿用 `.container` 既有 `padding-bottom: var(--space-3xl)`（64px），不再追加 |
| 移动端 | 单列自然换行，无断点特例；无 hover/交互态，纯静态文本 |
| Accent 纪律 | 不使用 accent 系颜色（02 契约保留清单不变） |

---

## D3. favicon（内联 SVG，零外链）

`index.html` `<head>` 内、`<title>` 之后加入（逐字）：

```html
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='6' fill='%231A6B3A'/%3E%3Cpath d='M7 9l6 6 4-3 8 8' fill='none' stroke='%23FFFFFF' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3Cpath d='M19 22h6v-6' fill='none' stroke='%23FFFFFF' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E">
```

设计说明：32×32 圆角方块，accent 深绿 `#1A6B3A` 底 + 白色下跌折线带箭头——几何图形、单色调、硬核调性，无 emoji 无外部文件。SVG 原始形态（调试用，落地以上面编码后单行 URI 为准）：

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">
  <rect width="32" height="32" rx="6" fill="#1A6B3A"/>
  <path d="M7 9l6 6 4-3 8 8" fill="none" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M19 22h6v-6" fill="none" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
</svg>
```

---

## D4. meta description

`index.html` `<head>` 内、`<title>` 之后加入（逐字，48 字 ≤ 80 字上限）：

```html
<meta name="description" content="输入市场变量，推演典型散户行为剧本、反向操作参考与心理机制剖析。行为金融科普工具，不构成投资建议。">
```

---

## D5. frame-busting（安全脚本，非视觉组件）

| 项 | 规格 |
|----|------|
| 形态 | 内联经典 `<script>`，置于 `<meta charset>` 之后、viewport `<meta>` 之前（`<head>` 内一切可渲染内容之前） |
| 代码（逐字） | `<script>if (self !== top) { top.location = self.location.href; }</script>` |
| 行为契约 | 页面被 `<iframe>` 嵌套时强制顶层跳转回自身 URL，兜底 GitHub Pages 不可配置 `X-Frame-Options`/`frame-ancestors` 的点击劫持风险（残余风险记录见 03-SECURITY.md） |
| 零影响声明 | 正常直接访问时 `self === top`，脚本为 no-op；无 DOM 操作、无视觉输出、无网络请求，对渲染管线与既有测试零影响 |

---

## D6. 回写交互的视觉反馈（静默定案）

normalize 折叠（如 flat+trending → flat+ranging）后，UI 层把引擎生效值回写 `select.value`。**视觉反馈契约：无动画、无高亮、无过渡、无附加 CSS 类、无提示行。** 回写与用户手动选择产生完全相同的静态外观；结果区重渲染沿用 02 契约「清空重建、无渐进 reveal」定案。executor 不得为回写擅自添加任何特效或通知条。

---

## D7. aria-live 补强（修 02-UI-REVIEW I2）

`index.html:38` 的 `<div id="out-meta" class="meta-line">` 补 `aria-live="polite"`（逐字）：

```html
<div id="out-meta" class="meta-line" aria-live="polite"></div>
```

选 **polite** 而非 assertive/off 的理由：meta 行随每次推演变更，且承载兜底状态「｜ 已启用通用兜底推演」这一用户应知晓的模式切换信息，off 会让屏幕阅读器漏报；但它是补充性统计而非紧急告警，与三个结果容器的既有 `polite` 保持一致，assertive 会打断当前播报、违反 02 契约可访问性第 6 项的既定基调。

---

## D8. 收口修订（02-UI-REVIEW I1/I3，非设计变更）

| 项 | 修订 | 性质 |
|----|------|------|
| I1 | results.js:107 `' ｜ 已启用通用兜底推演'` → `'｜ 已启用通用兜底推演'`（去掉 ｜ 前多余空格），与 02-UI-SPEC Copy Deck 逐字对齐 | 文案对齐 |
| I3 | form.css:53、75 两处直写 `16px` 改引 `var(--text-body)`，值不变 | token 引用严谨性 |

---

## Copy Deck 增量（在 02-UI-SPEC 12 行之上追加）

| Element | Copy |
|---------|------|
| 页脚免责行（C8） | 「仅供行为金融科普，不构成投资建议」 |
| meta description | 「输入市场变量，推演典型散户行为剧本、反向操作参考与心理机制剖析。行为金融科普工具，不构成投资建议。」 |

---

## 一致性声明

- 不新增 color/spacing/typography token；D1 仅落地既有 token 的既定行高，D2 全部引用既有 token。
- Accent 保留清单不变；C8 用 `--color-text-secondary`（muted 对比度不达 AA 弃用，checker 复核确认），favicon 用 `#1A6B3A`（accent 原值，favicon 不参与页面渲染配色纪律）。
- 布局/断点/组件 C1-C7/交互状态/空态规则/可访问性其余 7 项全部继承 02-UI-SPEC。

---

## Checker Sign-Off

- [x] Dimension 1 Copywriting
- [x] Dimension 2 Visuals
- [x] Dimension 3 Color
- [x] Dimension 4 Typography
- [x] Dimension 5 Spacing
- [x] Dimension 6 Registry Safety

**Approval:** approved (2026-08-04, checker 一轮：WARNING 对比度失实 → C8 改 `--color-text-secondary`；INFO×2 措辞已调和；grounding 全量命中)
