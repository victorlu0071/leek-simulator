---
phase: 2
slug: input-form-and-results-display
status: ready
shadcn_initialized: false
preset: none
created: 2026-08-04
---

# Phase 2 — UI Design Contract

> 输入表单与结果展示阶段的视觉与交互契约。由 gsd-ui-researcher 生成，gsd-ui-checker 校验。
> 依据：02-CONTEXT.md 全部 16 项锁定决策（不重开）、ROADMAP Phase 2 五条成功标准、REQUIREMENTS INPT-01..04 / UI-01 / UI-02。

---

## 0. 阶段范围与技术约束（锁定）

| 约束 | 定案 |
|------|------|
| 页面形态 | 单页分区：`index.html` 一页，输入区在上、结果区在下，无路由 |
| 加载方式 | 经典 `<script>`/`<link>` 多文件，禁止 import/export，`file://` 双击可运行 |
| 渲染红线 | 动态内容一律 `createElement` + `textContent` 注入，禁止 `innerHTML` 拼接（XSS 红线，延续 Phase 1） |
| 网络红线 | 零外部请求：不引外部字体、图标库、CSS 框架（`file://` + MODL-03） |
| UI 文件 | `src/ui/form.js`（表单构建/读取/重置）+ `src/ui/results.js`（结果渲染），`src/ui/demo.js` 删除 |
| 样式文件 | `css/base.css`（design tokens + 排版 + 布局）+ `css/form.css` + `css/results.css`，三个 `<link>`；`style.css` 删除 |
| 数据源 | 表单 option 一律由 `LeekSim.data.model.ENUMS / LABELS` 生成，禁止硬编码枚举文案 |
| 引擎契约 | `LeekSim.engine.evaluate(input) → { input, scenario, analysis, meta }`，本阶段不改引擎 |

---

## Design System

| Property | Value |
|----------|-------|
| Tool | none（纯手写 CSS，无构建） |
| Preset | not applicable |
| Component library | none（原生 HTML 控件） |
| Icon library | none（本阶段零图标；图形区分仅靠左侧色条与文字标签） |
| Font | 系统字体栈：`system-ui, "PingFang SC", "Microsoft YaHei", "Hiragino Sans GB", sans-serif`（禁止外部字体，`file://` 约束） |

---

## Spacing Scale

声明值（均为 4 的倍数，以 CSS custom properties 定义于 `base.css` `:root`）：

| Token | Value | Usage |
|-------|-------|-------|
| `--space-xs` | 4px | 标签与控件间距、依据行与正文间距 |
| `--space-sm` | 8px | 字段内部间距、卡片内行距 |
| `--space-md` | 16px | 卡片内边距、卡片之间间距、字段之间间距、表单网格 gap |
| `--space-lg` | 24px | 输入区/结果区容器内边距 |
| `--space-xl` | 32px | 输入区与结果区之间、结果三段之间 |
| `--space-2xl` | 48px | 页头与输入区之间 |
| `--space-3xl` | 64px | 页面底部留白 |

Exceptions: 左侧色条宽 4px（装饰性元素，非间距）；select/按钮高度 40px（触控目标尺寸，非间距 token）；C4 chip 垂直内边距 2px（紧凑徽章视觉平衡，非间距 token）。

---

## Typography

字号刻度（`base.css` `:root` 定义）：

| Role | Token | Size | Weight | Line Height | 用途 |
|------|-------|------|--------|-------------|------|
| Display | `--text-display` | 24px | 700 | 1.3 | 页面标题 h1「韭菜动作仿真器」 |
| Heading | `--text-heading` | 20px | 600 | 1.4 | 区块标题 h2（市场变量 / 韭菜剧本 / 反向操作建议 / 心理机制剖析） |
| Body | `--text-body` | 16px | 400 | 1.7 | 正文：剧本 leek/reason、反向建议、剖析 science/role |
| Card Title | `--text-card-title` | 16px | 600 | 1.4 | 剖析卡片偏差名（C6 唯一权威定义） |
| Label | `--text-label` | 14px | 500 | 1.4 | 表单 label、步骤标题「第 N 步｜阶段标签」（步骤标题 weight 覆盖为 600，见下） |
| Small | `--text-small` | 13px | 400 | 1.5 | 依据行「依据：R-XXX」、「见于第 N 步」、meta 行、偏差标签 chip |

Weight overrides（对 token 默认 weight 的显式覆盖清单，除此表外不得另有覆盖）：

| 元素 | 基于 Token | 覆盖后 Weight |
|------|-----------|---------------|
| 步骤标题「第 N 步｜阶段标签」（C4） | `--text-label`（14px / 500） | 600 |
| 主按钮「重新推演」文字（C3） | `--text-body`（16px / 400） | 600 |

正文密度定案：16px / 1.7（02-CONTEXT 锁定区间 15-16px 取上档，长文阅读友好）。

---

## Color

浅色主题。中性灰底 + 深绿单一强调色（扣"韭菜"梗），三段以左侧色条色相区分（色条为装饰元素，信息区分同时依赖标题文字，不单靠颜色）。

| Role | Token | Value | Usage |
|------|-------|-------|-------|
| Dominant (60%) | `--color-bg` | `#F5F5F3` | 页面背景 |
| Secondary (30%) | `--color-surface` | `#FFFFFF` | 输入区面板、剧本步骤卡片、剖析卡片 |
| — | `--color-border` | `#E0E2DF` | 卡片/面板 1px 描边、select 默认描边 |
| — | `--color-text` | `#1F2421` | 正文与标题（on `#FFFFFF` 对比度 ≈ 15.4:1） |
| — | `--color-text-secondary` | `#4B5450` | tagline、label、次要说明（on `#FFFFFF` ≈ 7.9:1） |
| — | `--color-text-muted` | `#6B7370` | 依据行、「见于第 N 步」、meta 行（on `#FFFFFF` ≈ 4.9:1，满足 AA 4.5:1） |
| Accent (10%) | `--color-accent` | `#1A6B3A` | 见下方保留清单（on `#FFFFFF` ≈ 6.0:1） |
| — | `--color-accent-hover` | `#14522D` | 主按钮 hover/active 态 |
| — | `--color-accent-soft` | `#E8F1EB` | 偏差标签 chip 底色、反向建议条目底色 |
| — | `--color-bar-scenario` | `#B44A2F` | 韭菜剧本段步骤卡片左侧色条（赭红——"会怎么错"警示） |
| — | `--color-bar-counter` | `#1A6B3A` | 反向操作建议段条目左侧色条（深绿——"该怎么对"，与 accent 同色系） |
| — | `--color-bar-analysis` | `#8A918D` | 心理机制剖析段卡片左侧色条（中性灰——"为什么"冷静层） |
| Destructive | `--color-destructive` | `#B3261E` | 本阶段唯一使用处：`evaluate` 异常时错误条的 4px 左色条（见「空态与防御性渲染规则」）；不得用于「重置」按钮（重置为可逆操作，走次按钮样式） |

Accent reserved for: ① 主按钮「重新推演」底色；② 所有可交互控件 `:focus-visible` 焦点框；③ 反向建议段色条与条目底色（`--color-accent-soft`）；④ 偏差标签 chip 底色。除此之外的任何元素不得使用 accent 系颜色。

---

## 布局与响应式断点

移动优先单列，桌面限宽居中（02-CONTEXT 锁定 ~720px）。

| 断点 | 规则 |
|------|------|
| 默认（< 560px） | 单列。`.container` 左右 padding 16px；表单字段独占一行，select 宽度 100%；结果区单列 |
| ≥ 560px | 表单区改两列网格（`grid-template-columns: 1fr 1fr`，gap 16px），「个人持仓状态」字段跨两列；按钮行独占一行右对齐；结果区仍单列 |
| ≥ 752px | `.container` `max-width: 720px; margin: 0 auto`，内容不再拉伸 |

- 结果三段（剧本/建议/剖析）在任何断点下均为单列纵向排列，不做多列。
- 不设打印样式（Phase 3 再议）。

---

## 页面结构与组件规格

DOM 顺序（`index.html`）：页头 header → 输入区 section → 结果区（三段 section 线性排列：韭菜剧本 → 反向操作建议 → 心理机制剖析）→ meta 行。所有区块标题为 h2，区块容器带 `aria-label`。

### C1 页头 header

- h1「韭菜动作仿真器」+ tagline 一段（沿用现文案：「基于行为金融学的规则推演：给定市场变量，推演典型散户行为剧本与反向操作参考。本页输出为行为模式推演，不构成投资建议。」）
- tagline 用 `--color-text-secondary` 14px

### C2 表单字段 field（×7）

| 项 | 规格 |
|----|------|
| 结构 | `<div class="field"><label for="sel-{key}">{中文标签}</label><select id="sel-{key}">…</select></div>` |
| label | 14px / 500 / `--color-text-secondary`，与 select 间距 4px；`for`/`id` 一一关联（可访问性硬性要求） |
| select | 原生 `<select>`；高 40px；padding `8px 12px`；字号 16px（防 iOS 聚焦自动放大）；1px `--color-border` 描边；圆角 6px；底色 `--color-surface` |
| option | 由 `ENUMS[key]` × `LABELS[key]` 生成，`value` 为枚举英文值，文案为 LABELS 中文（如「深度浮亏」「中幅（约 10%-25%）」）；禁止硬编码 |
| 7 字段 id 与默认值 | `sel-trend`=up（上涨）、`sel-pattern`=trending（单边持续）、`sel-duration`=mid（数月）、`sel-magnitude`=mid（中幅）、`sel-sentiment`=neutral（中性）、`sel-volume`=flat（平量）、`sel-position`=none（空仓） |

默认值即引擎 `normalize()` 缺省值之外的「中性叙事」默认（与 Phase 1 演示页一致），保证首屏自动推演有完整输出。

### C3 按钮行

| 按钮 | 类型 | 文案 | 规格 |
|------|------|------|------|
| 重新推演 | 主按钮 | 「重新推演」 | 高 40px，padding `0 24px`，accent 底 + 白字（#FFFFFF on `#1A6B3A` ≈ 6.0:1），圆角 6px，weight 600 |
| 重置 | 次按钮 | 「重置为默认值」 | 同尺寸，白底 + 1px `--color-border` 描边 + `--color-text` 文字；非破坏性样式（不得用 destructive 色） |

行为：任何 select `change` 即调用 `evaluate` 重渲染（即时推演）；「重新推演」按钮手动触发同一函数（满足成功标准 5）；「重置」将 7 个 select 恢复默认值并触发一次推演。

### C4 剧本步骤卡片 scenario-step（韭菜剧本段）

| 子元素 | 结构与文案 |
|--------|-----------|
| 容器 | `--color-surface` 底，1px `--color-border` 描边，左色条 4px `--color-bar-scenario`，圆角 6px，padding 16px，卡片间距 16px |
| 步骤标题 | 「第 {step.step} 步｜{step.stageLabel}」，`--text-label` 14px + weight 600 覆盖（见 Typography 覆盖清单）/ `--color-text` |
| 偏差标签 chip | 每个 `step.biasIds` 映射偏差中文名（biasId→name 映射源：`LeekSim.data.biases`），渲染为 inline chip：`--color-accent-soft` 底、`--color-accent` 字、13px、padding `2px 8px`、圆角 999px、chip 间距 4px；`biasIds` 为空（兜底步骤）时不渲染 chip 行 |
| 剧本正文 | `{step.leek}`，16px / 1.7 |
| 推演说明 | `{step.reason}`，14px / `--color-text-secondary` |
| 依据行 | 「依据：{step.ruleIds.join('、')}」，13px / `--color-text-muted`，恒可见、不收 hover、不隐藏（可解释性核心卖点） |

剧本卡片不内嵌 counter（与 Phase 1 演示页不同）：反向内容统一收进 C5 建议段，三段线性不重复。

### C5 反向建议条目 counter-item（反向操作建议段）

| 子元素 | 结构与文案 |
|--------|-----------|
| 容器 | 与剧本卡片同规格，左色条 4px `--color-bar-counter`，底色 `--color-accent-soft`（极浅绿，与剧本段白底拉开层次） |
| 关联标注 | 「对应第 {step.step} 步」，13px / `--color-text-muted` |
| 建议正文 | 「反向操作：{step.counter}」，16px / 1.7 / `--color-text` |

与剧本步骤 1:1（schema 结构性保证），条数与顺序恒等于 scenario 步数。

### C6 剖析卡片 bias-card（心理机制剖析段）

| 子元素 | 结构与文案 |
|--------|-----------|
| 容器 | 同卡片规格，左色条 4px `--color-bar-analysis` |
| 偏差名 | `{bias.name}`，`--text-card-title`（16px / 600 / 1.4，唯一权威定义见 Typography 表） |
| 科普 | `{bias.science}`，16px / 1.7，默认全显不折叠（2-3 句短文） |
| 剧中角色 | 「本剧本中的作用：{bias.role}」；`role` 为空字符串时显示「本剧本中的作用：（本情景下无特定角色说明）」（防御性文案，沿用 demo.js 定案） |
| 双向关联行 | 「见于第 {bias.relatedSteps.join('、')} 步」，13px / `--color-text-muted`；`relatedSteps` 为空则不渲染该行 |

### C7 meta 行

- 文案：「命中规则 {meta.matchedRuleCount} 条」；`meta.fallbackUsed === true` 时追加「｜ 已启用通用兜底推演」
- 13px / `--color-text-muted`，位于结果区末尾

---

## 交互状态

| 元素 | 状态 | 规格 |
|------|------|------|
| select | default | 1px `--color-border` 描边 |
| select | hover | 描边加深为 `--color-text-muted` |
| select | focus-visible | 2px `--color-accent` outline + 2px offset（`outline: 2px solid`，不用 box-shadow 模拟，保证 Windows 高对比模式可见） |
| select | disabled | 本阶段不存在 disabled 态（引擎对任意枚举组合恒有输出）；如出现则 `opacity: 0.5` + `cursor: not-allowed` |
| 主按钮 | default / hover / active | accent 底 → hover/active 用 `--color-accent-hover`；active 加 `transform: translateY(1px)` |
| 次按钮 | default / hover | 白底灰边 → hover 底色 `#F0F1EF` |
| 按钮 | focus-visible | 同 select 焦点框规格 |
| 按钮 | disabled | `opacity: 0.5` + 不响应点击；本阶段正常流程不出现（见下） |

**加载态定案：无 spinner、无 skeleton。** `evaluate` 为同步纯函数（规则数十条量级，单次 <16ms），select change 与按钮点击均在同一事件帧内完成重算并同步替换结果区 DOM。因此：
- 不设计任何加载/过渡动画，重算即最终态，避免"闪烁的加载态"反而造成卡顿感；
- 重渲染方式为「容器 `textContent = ''` 清空 → 逐节点 `appendChild` 重建」，无渐进 reveal；
- 按钮不设 disabled 防抖（同步函数不存在重入窗口）。

---

## 空态与防御性渲染规则

引擎契约保证 `scenario` 恒 ≥ 3 步（FALLBACK 填充）、`counter` 与 `leek` 结构性 1:1，UI 不需要"无结果"空白分支。但渲染层必须防御以下字段级异常（红线：任何分支不得抛错导致结果区空白）：

| 场景 | 规则 |
|------|------|
| `analysis.biases` 为空数组 | 剖析段渲染单条占位文案：「本输入组合未命中特定心理偏差规则。」（沿用 demo.js 定案） |
| `step.biasIds` 为空（兜底步骤） | 不渲染 chip 行；该步骤不计入任何剖析卡片 |
| `bias.role` 为空/undefined | 显示「（本情景下无特定角色说明）」 |
| `bias.relatedSteps` 为空 | 不渲染「见于第 N 步」行 |
| biasId 在偏差库中查不到中文名 | 回退显示 biasId 原始字符串（同 `buildLabels` 的未知值回退策略） |
| `evaluate` 抛异常（如数据层未加载） | `form.js` try/catch 捕获，结果区渲染错误条：「推演出现异常，请点击「重置为默认值」后重试。」（problem + solution path），错误条样式：白底 + 4px `--color-destructive` 左色条（destructive 色本阶段唯一使用处） |
| `scenario` 意外为空数组 | 剧本段与建议段各渲染占位文案「本次推演未产生剧本步骤，请调整变量后重试。」（理论上不可达，仅防御） |

---

## 可访问性（硬性条款）

| 项 | 条款 |
|----|------|
| label 关联 | 7 个 select 的 `<label for>` 与 `id` 一一对应，禁止只用 placeholder 或裸文字 |
| 区块语义 | 输入区与三个结果段均为 `<section aria-label="…">`；区块标题 h2 层级不跳跃（h1 → h2） |
| 焦点可见 | 所有可交互元素 `:focus-visible` 有 2px accent outline + 2px offset，不得 `outline: none` |
| 对比度 | 正文/标题 ≥ 7:1（实测 15.4:1）；次要文字 ≥ 4.5:1（muted 实测 4.9:1）；主按钮白字 on accent ≈ 6.0:1；全部满足 WCAG AA |
| 颜色不作为唯一信息载体 | 三段区分 = 左色条 + h2 标题文字 + 内容格式；兜底/异常状态均有文字说明 |
| 动态更新播报 | 结果区容器 `aria-live="polite"`，即时重算后屏幕阅读器播报更新 |
| 触控目标 | select 与按钮高度 40px（≥ 推荐 44px 的移动端底线，配合整行可点 area；Phase 3 打磨时可上调） |
| 语言 | `<html lang="zh-CN">`（沿用现状） |

---

## Copywriting Contract

| Element | Copy |
|---------|------|
| Primary CTA | 「重新推演」 |
| Secondary CTA | 「重置为默认值」 |
| 区块标题 | 「市场变量」/「韭菜剧本」/「反向操作建议」/「心理机制剖析」 |
| 剧本步骤标题 | 「第 {N} 步｜{stageLabel}」（stageLabel 来自引擎：初期反应/情绪演变/末期动作/追加动作） |
| 依据行 | 「依据：{ruleIds}」（示例：「依据：R-003、R-011」；兜底步骤为「依据：FALLBACK」） |
| 剖析关联行 | 「见于第 {N} 步」 |
| 建议条目 | 「对应第 {N} 步」+「反向操作：{counter}」 |
| Empty state heading | 「本输入组合未命中特定心理偏差规则。」（剖析区空态） |
| Error state | 「推演出现异常，请点击「重置为默认值」后重试。」（问题 + 解决路径） |
| meta 行 | 「命中规则 {N} 条」/「｜ 已启用通用兜底推演」 |
| 免责 tagline | 「基于行为金融学的规则推演：给定市场变量，推演典型散户行为剧本与反向操作参考。本页输出为行为模式推演，不构成投资建议。」 |
| Destructive confirmation | not applicable（本阶段无破坏性操作） |

调性：硬核严肃推演风格，保留"韭菜"梗不用段子腔（PROJECT.md 锁定）；界面文案一律中文，技术标识符（ruleId、biasId、id/class 名）保留英文。

---

## Registry Safety

| Registry | Blocks Used | Safety Gate |
|----------|-------------|-------------|
| shadcn official | none | not required |
| （任何第三方） | none | not applicable — 零第三方依赖，纯手写 CSS + 原生控件 |

---

## 与成功标准 / 需求的映射

| 标准/需求 | 契约落点 |
|-----------|---------|
| SC1 / INPT-01 趋势选择 | C2 `sel-trend`（上涨/下跌/震荡） |
| SC2 / INPT-02、INPT-03 形态/时长/幅度 | C2 `sel-pattern` / `sel-duration` / `sel-magnitude` |
| SC3 / INPT-04 补充因子 | C2 `sel-sentiment` / `sel-volume` / `sel-position` |
| SC4 / UI-02 结果分区 | C4 剧本段 + C5 建议段 + C6 剖析段，线性三段 + 色条区分 |
| SC5 修改即时重推演 | select change 即时重算 + 「重新推演」按钮，无刷新 |
| UI-01 表单界面 | C2 + C3，ENUMS/LABELS 驱动 |
| MODL-02 可追溯 | C4 依据行「依据：R-XXX」恒可见 + C6「见于第 N 步」 |

---

## Checker Sign-Off

- [x] Dimension 1 Copywriting: PASS
- [x] Dimension 2 Visuals: PASS
- [x] Dimension 3 Color: PASS
- [x] Dimension 4 Typography: PASS
- [x] Dimension 5 Spacing: PASS
- [x] Dimension 6 Registry Safety: PASS

**Approval:** approved (2026-08-04, 三轮复审后通过)
