---
phase: 2
slug: input-form-and-results-display
type: ui-review
status: advisory
reviewed: 2026-08-04
reviewer: gsd-ui-auditor
baseline: 02-UI-SPEC.md (approved 2026-08-04)
---

# Phase 2 — Retroactive UI Review（六支柱视觉审查）

> Advisory 审查，不阻断流程。审查对象：`index.html`、`css/base.css`、`css/form.css`、`css/results.css`、`src/ui/form.js`、`src/ui/results.js`。
> 实证方法：源码逐条比对 SPEC + 无头 Chrome `--dump-dom` 核对渲染文本/结构 + 390×844 与 1280×800 两视口截图核对断点布局（截图阅后已删除）。

## 总 Verdict: **PASS（advisory）** — 0 CRITICAL / 2 WARNING / 3 INFO

---

## 1. Copywriting — PASS

dump-dom 实证渲染文本，Copy Deck 逐条命中：

| Copy Deck 项 | 实证结果 |
|---|---|
| h1「韭菜动作仿真器」+ 免责 tagline 全文 | ✅ 逐字一致（index.html:14-15，渲染一致） |
| 区块标题「市场变量 / 韭菜剧本 / 反向操作建议 / 心理机制剖析」 | ✅ 四个 h2 渲染一致 |
| Primary CTA「重新推演」/ Secondary CTA「重置为默认值」 | ✅ 渲染一致（btn-run / btn-reset） |
| 步骤标题「第 N 步｜初期反应/情绪演变/末期动作/追加动作」 | ✅ 4 步渲染，格式「第 1 步｜初期反应」 |
| 依据行「依据：R-UP-INITIAL」等（含多规则「、」连接） | ✅ 恒可见，如「依据：R-UP-MID、M-SENTIMENT-NEUTRAL、M-VOLUME-FLAT」 |
| 「对应第 N 步」+「反向操作：…」 | ✅ 与剧本 4 步 1:1 |
| 「本剧本中的作用：…」 | ✅ |
| 「见于第 1、2 步」 | ✅ |
| meta 行「命中规则 6 条」 | ✅（默认输入非兜底，未触发追加文案） |
| 空态/错误文案（「本输入组合未命中特定心理偏差规则。」/「推演出现异常，请点击「重置为默认值」后重试。」/「本次推演未产生剧本步骤，请调整变量后重试。」） | ✅ 源码逐字一致（results.js:45/86/114），默认路径未渲染属正常 |
| option 文案（「深度浮亏」「中幅（约 10%-25%）」等） | ✅ 全部由 ENUMS × LABELS 数据驱动，零硬编码 |

调性：硬核严肃、无段子腔，符合锁定决策。

## 2. Visuals — PASS

- DOM 顺序：header → 输入区 section → 三段结果 section（剧本→建议→剖析）→ meta 行，与 SPEC 页面结构一致（dump-dom 实证）。
- C2 七字段 `<div class="field"><label for><select>` 结构、`sel-{key}` id、默认值（up/trending/mid/mid/neutral/flat/none）全部落地；首屏自动推演输出完整（上涨叙事 4 步剧本）。
- C4/C5/C6 卡片规格（surface 底 + 1px 描边 + 6px 圆角 + 16px padding + 4px 左色条）与 chip（999px 圆角、accent-soft 底 accent 字）源码与截图双重确认。
- 截图实证：390px 单列独占；1280px 两列网格、个人持仓状态跨两列、按钮行右对齐、720px 限宽居中——断点行为与 SPEC 布局表一致。
- 剧本卡片未内嵌 counter，三段线性不重复；剖析卡片 4 张按偏差聚合。

## 3. Color — PASS

13 个 `--color-*` token 值与 SPEC 表逐值一致（base.css:9-21 全量比对，含 `#F5F5F3`/`#1A6B3A`/`#B44A2F`/`#B3261E` 等）。
Accent 保留清单遵守：仅主按钮底、focus-visible outline、C5 色条+条目底色、chip 底色使用 accent 系。`--color-destructive` 唯一使用处为 `.error-bar` 左色条（results.css:128），重置按钮为白底灰边非破坏性样式。grep 全部十六进制色值：除 13 个 token 定义外仅 `#FFFFFF`（主按钮白字，SPEC 明定）与 `#F0F1EF`（次按钮 hover 底，SPEC 明定），无越权色值。

## 4. Typography — PASS（2 WARNING）

字号/字重归类全部正确：h1 24/700/1.3、h2 20/600/1.4、正文 16/1.7、`.bias-name` 走 `--text-card-title` 16/600/1.4、label/chip/依据行 14/13 归类无误。Weight 覆盖清单恰好两处（`.step-title` 600、`.btn-primary` 600），无表外覆盖。

- **W1（WARNING）**：`--text-small` 行高 1.5 未落地。`.trace-line` / `.counter-ref` / `.bias-steps` / `.meta-line` / `.empty-line` 只设 `font-size: var(--text-small)`，行高继承 body 的 1.7（SPEC Small = 13px/400/**1.5**）。仅 `.bias-chip` 显式设了 1.5（results.css:60）。视觉影响小，建议补 `line-height: 1.5`。
- **W2（WARNING）**：`--text-label` 行高 1.4 在 `.step-reason`（results.css:74-77）与 `.tagline`（base.css:79-82）未设置，继承 1.7；同为 Label 类的 `.field label` 与 `.step-title` 则显式设了 1.4，类内不一致。

## 5. Spacing — PASS

7 档 `--space-*`（4/8/16/24/32/48/64）定义与引用位置全部对齐 SPEC 用途表：卡片 padding/间距 md、面板 padding lg、区间距 xl、页头间距 2xl、页底留白 3xl。Exceptions 三项落地：色条 4px、控件高 40px、chip padding `2px 8px`。SPEC 明定直写值（select `8px 12px`、按钮 `0 24px`、圆角 6px、1px 描边、2px outline、720/752/560 断点）逐一核对无误。

## 6. Registry Safety — PASS

- 零第三方依赖：grep 无 `@import`/`url()`/外部 URL/字体/图标库；系统字体栈与 SPEC 一致。
- XSS 红线：grep 无 `innerHTML`/`insertAdjacentHTML`/`document.write`，动态内容全走 `createElement` + `textContent`。
- 无 SPEC 外新增组件/文案：字段级中文 label（「大盘趋势」等 7 个）硬编码于 `FIELDS`，属契约允许的唯一处（SPEC 数据源红线仅针对 option 文案）。
- 防御规则 7 行全部落地（空 biases 占位、空 biasIds 不渲染 chip、role 空兜底文案、relatedSteps 空不渲染、未知 biasId 回退原串、evaluate 异常错误条、scenario 空占位）。

## 发现汇总

| # | 级别 | 支柱 | 描述 | 位置 |
|---|------|------|------|------|
| W1 | WARNING | Typography | Small 类 5 个选择器缺 `line-height: 1.5`（继承 1.7） | results.css:80-135 |
| W2 | WARNING | Typography | `.step-reason` / `.tagline` 缺 `line-height: 1.4`，Label 类内不一致 | results.css:74, base.css:79 |
| I1 | INFO | Copywriting | meta 兜底追加实现为 `' ｜ 已启用通用兜底推演'`（｜ 前多一空格），SPEC 为「｜ 已启用通用兜底推演」 | results.js:107 |
| I2 | INFO | A11y | `#out-meta` 无 `aria-live`（三段结果容器均有 polite，SPEC 条款字面已满足；meta 变更不播报属边界情况） | index.html:38 |
| I3 | INFO | Registry | `.btn` / `select` 字号直写 `16px` 未引用 `var(--text-body)`（值相同，SPEC 亦明定 16px，仅 token 引用严谨性） | form.css:53,75 |

## Checker Sign-Off

- [x] Dimension 1 Copywriting: PASS
- [x] Dimension 2 Visuals: PASS
- [x] Dimension 3 Color: PASS
- [x] Dimension 4 Typography: PASS（W1/W2 建议修补，不阻断）
- [x] Dimension 5 Spacing: PASS
- [x] Dimension 6 Registry Safety: PASS

**Verdict:** PASS（advisory）— 实现与已批准 UI-SPEC 高度一致；2 个 WARNING 均为行高 token 未显式落地的次要偏差，3 个 INFO 为措辞空格/aria-live 边界/token 引用严谨性，均可留待 Phase 3 打磨时一并处理。
