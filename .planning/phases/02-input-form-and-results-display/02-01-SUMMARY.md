---
phase: 02-input-form-and-results-display
plan: 01
subsystem: ui
tags: [vanilla-js, global-namespace, design-tokens, accessibility, zero-dependency, headless-chrome-verification]

requires: [Phase 1 LeekSim.data.* / LeekSim.engine.evaluate]
provides:
  - 全局符号 LeekSim.ui.results（el / biasNameMap / renderScenario / renderCounter / renderAnalysis / renderMeta / renderError / renderReport，签名一律 (container, data)，不读表单不调引擎）
  - 全局符号 LeekSim.ui.form（FIELDS 配置表 ×7、buildForm / readInput / reset / run / boot）
  - 重写 index.html：#form-root 挂载点 + out-scenario/out-counter/out-analysis/out-meta 四容器 + 6 script 依赖序
  - css/base.css（design tokens 逐字取自 02-UI-SPEC）+ css/form.css + css/results.css
  - DOM id 契约：form-root / sel-{7 键} / btn-run / btn-reset / out-*（02-02 测试断言基准）
affects: [02-02 测试三层（stub/e2e 的机器断言基准）, Phase 3 部署]

tech-stack:
  added: []
  patterns:
    - "root 引导挂载无条件执行；typeof document 守卫仅包裹 DOMContentLoaded 注册（node require 不炸，stub 测试可复用）"
    - "表单配置表驱动：FIELDS ×7 硬编码字段级中文标签（唯一允许处），option 一律 ENUMS × LABELS 数据驱动生成，默认值统一走 select.value 赋值"
    - "渲染函数树 (container, data) 纯渲染签名；重渲染 = textContent = '' 清空 + appendChild 重建，无加载态无动画"

key-files:
  created:
    - src/ui/results.js
    - src/ui/form.js
    - css/base.css
    - css/form.css
    - css/results.css
  modified:
    - index.html
  deleted:
    - src/ui/demo.js
    - style.css

key-decisions:
  - "C4 剧本卡与 C5 建议段遍历同一 report.scenario 但各自独立成段（剧本卡不内嵌 counter，与 demo.js 结构分叉）"
  - "sel-position 字段由 buildForm 加 field-span class，CSS 在 ≥560px 断点下 grid-column: 1 / -1 跨两列；按钮行 button-row 同跨两列右对齐"
  - "错误条渲染进 out-scenario 容器（evaluate 异常时四容器清空后唯一内容），destructive 色仅此一处"

patterns-established:
  - "防御性渲染分支全覆盖：空 scenario/空 biases/空 biasIds/空 role/空 relatedSteps/未知 biasId/evaluate 异常 7 条规则均有代码分支"
  - "无头 Chrome --dump-dom 在真实 file:// 下端到端验证首屏自动推演（02-RESEARCH 附录 A.1 路线实测可行）"

requirements-completed: [INPT-01, INPT-02, INPT-03, INPT-04, UI-01, UI-02]

coverage:
  - id: T1
    description: "src/ui/results.js 纯渲染函数树（C4-C7 + 错误条 + renderReport 总控）"
    requirement: UI-02
    verification:
      - kind: other
        ref: "node -e require('./src/ui/results.js') → renderReport typeof function；六函数（renderScenario/renderCounter/renderAnalysis/renderMeta/renderError/biasNameMap）均 function"
        status: pass
      - kind: other
        ref: "grep -cE 'innerHTML\\s*([+]?=)|insertAdjacentHTML' = 0；grep -c textContent = 9 (≥5)；grep -c 'import |export ' = 0"
        status: pass
    human_judgment: false
  - id: T2
    description: "src/ui/form.js FIELDS 驱动表单 + run() 编排（change 即时推演 / 重置 / 首屏自动推演 / try-catch 错误条）"
    requirement: INPT-01
    verification:
      - kind: other
        ref: "node -e require → 输出 '7 sel-trend,sel-pattern,sel-duration,sel-magnitude,sel-sentiment,sel-volume,sel-position'"
        status: pass
      - kind: other
        ref: "grep -c 'selected' = 0；红线 grep（innerHTML/insertAdjacentHTML/fetch/XHR）= 0；import/export = 0；grep -c 'try' = 1 (≥1)"
        status: pass
    human_judgment: false
  - id: T3
    description: "index.html 重写 + css 三文件（tokens 逐字抄 UI-SPEC）+ 删除 style.css 与 src/ui/demo.js"
    requirement: UI-01
    verification:
      - kind: other
        ref: "script src 计数 6 且顺序 model→biases→rules→evaluator→results→form；type=module 计数 0；link css/ 计数 3；http(s) 外链 grep 无输出"
        status: pass
      - kind: other
        ref: "aria-live=polite 3 处；aria-label 4 处；lang=zh-CN 1 处；base.css 含 --color-bar-scenario/--color-accent-soft/--text-display/--space-xl（计数 5）；min-width: 752px 计数 1；outline: none 计数 0；style.css 与 demo.js 已删除（REMOVED）"
        status: pass
    human_judgment: false
  - id: T4
    description: "plan 级验证闭环：node 回归 + 无头 Chrome dump-dom 8 项断言 + 红线扫描 + Copy Deck 抽查"
    requirement: UI-02
    verification:
      - kind: other
        ref: "node test/smoke-data.js 末行 SMOKE-DATA OK、node test/smoke-engine.js 末行 SMOKE-ENGINE OK，退出码均 0"
        status: pass
      - kind: other
        ref: "chrome --headless=new --dump-dom file:///...index.html：scenario-step=4、counter-item=4、bias-card=4、依据：=4、反向操作：=4、命中规则=1、select#sel-=7、见于第=4（grep -o 计数，全部达阈值）"
        status: pass
      - kind: other
        ref: "红线扫描 src/ui/ 两文件均 0 命中；Copy Deck「重新推演/重置为默认值/韭菜剧本/反向操作建议/心理机制剖析/市场变量」均在 dump DOM 出现；sel-trend option 含上涨/下跌/震荡；addEventListener('change' 绑定存在（成功标准 5 佐证）"
        status: pass
    human_judgment: true
    rationale: "视觉呈现（色条/网格/焦点框）与真实浏览器交互（change 即时重推演）无机器断言，02-02 的 stub/e2e 补强；人工双击 file:// 抽查可选"

duration: ~15 min
completed: 2026-08-04
status: complete
---

# Phase 2 Plan 01: UI 层重写——输入表单、结果展示与设计系统样式 Summary

**FIELDS 配置表驱动的 7 变量表单（ENUMS×LABELS 数据驱动 option）+ 线性三段结果渲染（剧本/反向建议/心理剖析独立成段）+ UI-SPEC 逐字 tokens 设计系统，首屏自动推演，无头 Chrome dump-dom 端到端验证全绿，node 冒烟零回归**

## Performance

- **Duration:** ~15 min
- **Completed:** 2026-08-04
- **Tasks:** 4 (T1-T4)
- **Files modified:** 8（5 created / 1 rewritten / 2 deleted）

## Accomplishments

- `src/ui/results.js`：纯渲染函数树（签名一律 `(container, data)`），C4 剧本卡（步骤标题/偏差 chip/依据行恒可见）、C5 建议条目（1:1 独立成段，不内嵌于剧本卡）、C6 剖析卡（科普+剧中角色+「见于第 N 步」）、C7 meta 行、destructive 错误条；防御性渲染 7 条规则全分支落地
- `src/ui/form.js`：FIELDS ×7 配置表驱动 buildForm/readInput/reset/run/boot；option 由 `ENUMS[key] × LABELS[key]` 生成零硬编码文案；默认值与重置统一走 `select.value = def`（无 selected 属性）；change 即时推演 + 双按钮 + 首屏自动 run；evaluate 包 try/catch 渲染错误条
- `index.html` 重写：C1 页头（tagline 原文保留）+ `#form-root` 挂载点 + 三结果 section（aria-label + aria-live="polite"）+ meta 行；script 依赖序 data→engine→results→form
- `css/base.css`：`:root` 全部 tokens（--color-* 13 个、--text-* 6 档、--space-* 7 档，值逐字抄 UI-SPEC）+ 系统字体栈 + 移动优先 720px 居中（752px 断点）+ `:focus-visible` 2px accent outline
- `css/form.css`：≥560px 两列网格（field-span/button-row 跨两列右对齐）、select 40px 高 16px 字号、C3 主/次按钮（次按钮禁用 destructive 色）
- `css/results.css`：卡片公共规格 + 三段 4px 左色条（赭红/深绿/中性灰）+ C5 accent-soft 底色 + `.bias-chip` 999px 圆角 + `.error-bar` destructive 左色条
- 删除 `src/ui/demo.js` 与 `style.css`（被完整替代）

## Task Commits

单提交原子落地（见下 Commit 段）。

## Files Created/Modified

- `src/ui/results.js`（新建）→ `LeekSim.ui.results`
- `src/ui/form.js`（新建）→ `LeekSim.ui.form`
- `index.html`（重写）
- `css/base.css` / `css/form.css` / `css/results.css`（新建，`css/` 新目录）
- `src/ui/demo.js` / `style.css`（删除）

## Decisions Made（决定落实对照 D1-D15）

- D2/D4：FIELDS 表 ×7（key/id/label/def），option 数据驱动，`select.value` 赋默认值——已落实（grep 'selected' = 0）
- D3/D4：change → run、btn-run → run、btn-reset → reset+run、boot 末尾自动 run——已落实
- D5-D8：C4/C5 独立成段遍历同一 scenario；biasNameMap 自建（查不到回退原始 biasId）；重渲染 textContent 清空 + appendChild——已落实
- D9-D12/D15：tokens 全进 base.css `:root`；色条 border-left 4px；移动优先 720px 居中；≥560px 两列 + sel-position 跨列；select 40px/16px；focus-visible 禁 outline:none；零外部字体——已落实
- D14：挂载无条件执行、document 守卫仅包 DOMContentLoaded 注册、DOM 访问全推迟到调用期——已落实（node require 冒烟通过）

## Deviations from Plan

1. **dump-dom 断言计数方式**：plan 写 `grep -c`（按行计数），实测 Chrome dump-dom 输出把每个卡片压在同一行，`grep -c 'class="scenario-step"'` 得 1。改用 `grep -o ... | wc -l` 按出现次数计数（语义一致），实际数字：scenario-step=4 / counter-item=4 / bias-card=4 / 依据：=4 / 反向操作：=4 / 命中规则=1 / select#sel-=7 / 见于第=4，全部达阈值。
2. **results.js 头注释措辞**：初版注释含 "innerHTML / insertAdjacentHTML" 字样被 T1 红线 grep 命中（计数 1），改写为"禁止任何形式的 HTML 字符串拼接渲染"后归 0。代码行为无变化。
3. **C4 leek 正文 class 名**：plan 未指定 class 名，取 `step-leek`（与 `step-title`/`step-reason` 同族命名）；C5 建议正文取 `counter-text`、关联标注取 `counter-ref`。

## Issues Encountered

- Chrome dump-dom 行计数问题（见偏差 1），已通过 grep -o 解决，无阻塞。

## User Setup Required

None - file:// 双击 index.html 即可运行。

## Next Phase Readiness

- 02-02 可直接 `require('./src/ui/results.js')` / `require('./src/ui/form.js')` 做 stub 测试（挂载无 DOM 依赖）；DOM id 契约（form-root/sel-*/btn-*/out-*）即测试断言基准
- 已知不处理项记录在案：`flat + trending` 引擎静默折叠不回写 select（02-RESEARCH 3.3，Phase 3 再议）
- 无阻塞项

## Self-Check: PASSED

- `[ -f src/ui/results.js src/ui/form.js css/base.css css/form.css css/results.css index.html ]` 全部存在；`style.css`/`src/ui/demo.js` 已删除
- 全部任务级 acceptance_criteria 逐条执行通过（T1 4 项 / T2 4 项 / T3 5 项 / T4 4 组）
- plan 级 must_haves 8 条全部有验证证据；node 冒烟回归双绿；红线扫描 0 命中

---
*Phase: 02-input-form-and-results-display*
*Completed: 2026-08-04*
