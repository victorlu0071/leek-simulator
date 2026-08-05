---
phase: 03-polish-and-static-deploy
plan: 01
subsystem: ui
tags: [vanilla-js, global-namespace, design-tokens, accessibility, zero-dependency, silent-writeback, boundary-traversal, headless-chrome-verification]

requires: [Phase 2 LeekSim.ui.form / LeekSim.ui.results / index.html / css 三件套]
provides:
  - 静默回写（D6）：run() 拆 evaluate → syncSelects(report.input) → renderReport 三步，引擎 normalize 折叠后表单所见即所得
  - I-06 守卫：run() catch 体整体包 if (containers.scenario)，容器全缺静默吞掉
  - index.html 六项增量：frame-busting（head 首位）、favicon（data: SVG）、meta description、meta CSP + referrer、out-meta aria-live="polite"、C8 免责页脚
  - D1 七处 line-height 落地 + D8/I3 form.css token 化 + I1 文案逐字对齐
  - test/smoke-combinations.js：2430 全量组合遍历（成功标准 2 硬证据）
  - smoke-ui 断言组 (7) 回写实证、(8) 10 组合渲染抽查；N-01 import 正则修复；I-08 死变量删除
affects: [03-02 部署（CSP 保留结论、03-SECURITY.md 素材、aria-live 计数 4 为断言基准）]

tech-stack:
  added: []
  patterns:
    - "回写契约：程序化 select.value 赋值不触发 change（浏览器与 stub 语义一致），禁止手动派发事件、零视觉反馈（D6 静默纪律）"
    - "meta CSP 指令集含 'unsafe-inline'（frame-busting 内联脚本）与 data:（favicon），以 file:// e2e 全绿为硬验收"
    - "2430 遍历只打汇总行，失败才打印组合 key 明细（防刷屏）"

key-files:
  created:
    - test/smoke-combinations.js
  modified:
    - css/results.css
    - css/base.css
    - css/form.css
    - src/ui/results.js
    - src/ui/form.js
    - index.html
    - test/smoke-ui.js
  deleted: []

key-decisions:
  - "meta CSP 保留：file:// e2e 加 CSP 后全绿（E2E-CHROME OK），未触发 opaque origin 自伤，无需降级（03-02 的 03-SECURITY.md 可引用此结论；'unsafe-inline' 削弱项为 accepted，本站无用户输入反射面）"
  - "syncSelects 为 form.js 私有函数不导出（导出签名 LeekSim.ui.form 不变），取值用 input[key] !== undefined 区分顶层 4 键与 factors 3 键"
  - "渲染抽查等距取样 index = floor(i × 2430 / 10) 天然命中 2 组 flat+trending 折叠组，仍保留显式替换兜底逻辑"

patterns-established:
  - "组合遍历测试协议：总数严格断言（防 ENUMS 变动静默缩水）+ 每组 6 断言（不抛错/步数 3-5/步骤字段非空且编号连续/biasId 在库/0 fallback/确定性）+ 汇总行 + SMOKE-COMBINATIONS OK 末行"

requirements-completed: [UI-03]

coverage:
  - id: T1
    description: "CSS 与文案收口（D1 七处 line-height / D8-I3 token 化 / I1 文案）"
    requirement: UI-03
    verification:
      - kind: other
        ref: "grep -c 'line-height: 1.5;' css/results.css = 6；.step-reason/.tagline 含 1.4；form.css 16px = 0、var(--text-body) = 2；results.js '｜ 已启用' = 1、' ｜ 已启用' = 0；token 未动（--text-small: 13px = 1）；直写 13px/14px 两文件均 0"
        status: pass
    human_judgment: false
  - id: T2
    description: "form.js 回写（syncSelects）+ I-06 catch 守卫"
    requirement: UI-03
    verification:
      - kind: other
        ref: "grep syncSelects = 2、dispatchEvent = 0、if (containers.scenario) = 1、innerHTML 红线 = 0"
        status: pass
      - kind: other
        ref: "stub 实证：sel-trend=flat + sel-pattern=trending 派发 change 后 sel-pattern.value 输出 ranging；命令正常终结（无递归挂起）"
        status: pass
    human_judgment: false
  - id: T3
    description: "index.html 增量（D2 页脚/D3 favicon/D4 description/D5 frame-busting/D7 aria-live + CSP/referrer meta）"
    requirement: UI-03
    verification:
      - kind: other
        ref: "frame-busting 1 处且行号 5 < viewport 行号 6；icon/description/referrer 各 1；out-meta aria-live 1、aria-live 总计 4；footer-disclaimer 1 且位于 </main> 前；零外链 grep 无输出；script src = 6、type=module = 0"
        status: pass
    human_judgment: false
  - id: T4
    description: "测试增量（N-01 正则 / I-08 死变量 / smoke-ui 断言组 (7)(8) / 新建 smoke-combinations.js）"
    requirement: UI-03
    verification:
      - kind: other
        ref: "新正则 re.test(\"import * as ns from 'x'\")=true、re.test('importing = 2')=false；死变量 grep = 0"
        status: pass
      - kind: other
        ref: "node test/smoke-ui.js 末行 SMOKE-UI OK 退出码 0，断言计数 96（≥95），输出含「回写」「渲染抽查」描述"
        status: pass
      - kind: other
        ref: "node test/smoke-combinations.js 末行 SMOKE-COMBINATIONS OK 退出码 0，输出「组合总数：2430，耗时 47ms，全部通过」；grep -c '^FAIL' = 0"
        status: pass
    human_judgment: false
  - id: T5
    description: "plan 级验证闭环（五件回归 + 红线扫描 + 破坏性抽查 + 真实浏览器抽查）"
    requirement: UI-03
    verification:
      - kind: other
        ref: "五件全绿退出码均 0：SMOKE-DATA OK / SMOKE-ENGINE OK / SMOKE-UI OK（96 通过）/ SMOKE-COMBINATIONS OK（2430 全过）/ E2E-CHROME OK（11 通过，CDP 主路线，非降级）"
        status: pass
      - kind: other
        ref: "红线扫描 grep -rcE 'innerHTML|insertAdjacentHTML|fetch(|XMLHttpRequest' src/ 六文件全 0；smoke-ui 红线组无 FAIL"
        status: pass
      - kind: other
        ref: "破坏性抽查：form.js 注入 import * as ns 违规 → smoke-ui 退出码 1（FAIL 红线：不含 import）；恢复后 96 通过退出码 0"
        status: pass
      - kind: other
        ref: "真实浏览器 dump-dom（file://）：footer/favicon/description/referrer/CSP 各 1、aria-live=4、scenario-step=4；CDP 回写实测 {pattern:ranging, trend:flat, steps:4} SPOT-WRITEBACK OK"
        status: pass
    human_judgment: false

duration: ~25 min
completed: 2026-08-04
status: complete
---

# Phase 3 Plan 01: 体验打磨与边界情况处理 Summary

**D1-D8 全量落地：7 处行高收口 + 静默回写（flat+trending 折叠后表单所见即所得）+ I-06 守卫 + 页脚/favicon/meta/frame-busting/CSP 六项页面增量；新建 2430 全量组合遍历（0 抛错 0 fallback 全确定性），五件测试全绿，N-01 正则经破坏性抽查验证，真实浏览器 file:// 抽查全过**

## Performance

- **Duration:** ~25 min
- **Completed:** 2026-08-04
- **Tasks:** 5 (T1-T5)
- **Files modified:** 8（1 created / 7 modified）

## Accomplishments

- `css/results.css`：6 个选择器补 line-height（`.step-reason` 1.4 + `.trace-line`/`.counter-ref`/`.bias-steps`/`.empty-line`/`.meta-line` 各 1.5）；`css/base.css` `.tagline` 补 1.4——D1 七处落地，token 零改动，其余选择器零顺手修改
- `css/form.css`：两处直写 `16px` 改引 `var(--text-body)`（D8/I3），注释同步；`css/base.css` 末尾新增 `.site-footer`/`.footer-disclaimer` 组件规则（全引既有 token，不用 accent 色）
- `src/ui/results.js:107`：`' ｜ 已启用通用兜底推演'` → `'｜ 已启用通用兜底推演'`（I1 逐字对齐 Copy Deck）
- `src/ui/form.js`：`run()` 拆 evaluate → `syncSelects(report.input)` → renderReport 三步（D6 静默：无动画无高亮无 change 派发）；新增私有 `syncSelects`（前 4 键顶层、后 3 键 factors，normalize 七键恒存在）；catch 体整体包 `if (containers.scenario)`（I-06）；头注释补回写契约行
- `index.html`：frame-busting 内联脚本（charset 后、viewport 前首位）、favicon data: SVG（D3 逐字）、meta description（D4 逐字 48 字）、meta CSP + referrer、out-meta `aria-live="polite"`（D7，aria-live 计数 3→4）、C8 免责页脚（D2 逐字结构）
- `test/smoke-ui.js`：N-01 import 正则加 `\s*\*` 分支（覆盖 `import * as ns` 不误报 `importing`）；删 I-08 死变量；新增断言组 (7) 回写实证（2 断言 + 复位）、(8) 渲染抽查（2430 等距抽 10 组三容器非空 + 折叠组覆盖断言），原红线组顺延 (9)；断言总数 83→96
- `test/smoke-combinations.js`（新建）：七维笛卡尔积 2430 全量遍历，每组 6 断言（不抛错/步数 3-5/步骤字段非空且编号从 1 连续/biasId 在库/`fallbackUsed === false`/两次 evaluate JSON 全等），总数严格断言 2430，只打汇总行

## Task Commits

单提交原子落地（见下 Commit 段）。

## Files Created/Modified

- `css/results.css` / `css/base.css` / `css/form.css`（修改：D1/D2/D8）
- `src/ui/results.js`（修改：I1 文案）/ `src/ui/form.js`（修改：回写 + I-06）
- `index.html`（修改：D2/D3/D4/D5/D7 + CSP/referrer meta）
- `test/smoke-ui.js`（修改：N-01/I-08/断言组 (7)(8)）
- `test/smoke-combinations.js`（新建）

## Decisions Made

- **CSP 保留**：meta CSP（调研指令集逐字）加上后 file:// e2e 仍全绿（E2E-CHROME OK，CDP 主路线），未触发 opaque origin 自伤，无需降级——结论供 03-02 的 03-SECURITY.md 引用；`'unsafe-inline'` 削弱项为 accepted（本站无用户输入反射面）
- **D6 静默纪律落实**：syncSelects 只赋 `select.value`，无 dispatchEvent、无视觉反馈；stub 与真实浏览器（CDP）双层实证 flat+trending → ranging 回写且命令正常终结（无递归）
- **2430 定案落实**：遍历与取样全部按 2430（3×2×3×3×3×3×5），断言总数严格等于 2430 防缩水；实测 0 抛错、0 fallback、全确定性

## Deviations from Plan

1. **syncSelects 注释措辞**：plan 模板注释含 "dispatchEvent" 字样会被 T2 验收 grep（要求计数 0）命中，改写为「禁止手动派发 change 事件」。代码行为无变化。
2. **破坏性抽查方式微调**：直接插入裸 `import * as ns from 'x'` 语句时 node 25 在 require 阶段按 ESM 解析先崩（smoke-ui 退出码 1 但非正则 FAIL）；改用字符串字面量形式插入同一违规文本，精确验证红线正则路径：FAIL「红线：src/ui/form.js 不含 import（ES 模块/动态导入）」退出码 1，恢复后 96 通过退出码 0。两种形态 smoke-ui 均变红。
3. **T5 (2) grep 逐文件输出**：plan 验收「各文件 0」实测输出为 `src/xxx.js:0` 逐文件六行全 0（grep -rc 格式），语义一致。

## Issues Encountered

- Edit 误删 `.step-reason {` 选择器行一次，当轮 Read 复核发现并立即修复，最终 grep 验收全过，无残留。
- Git Bash 下 chrome `--user-data-dir=$TMPDIR/...` 的 dump-dom 直跑挂起（TMPDIR 未设定 profile 路径非法）；改走 node execFileSync + `os.tmpdir()` 独占 profile（与 e2e 同路线）后正常。

## User Setup Required

None - file:// 双击 index.html 即可运行。

## Next Phase Readiness

- 03-02 可引用：CSP 保留结论（file:// e2e 全绿实证）、frame-busting/referrer 已落地（AR-2-01 页面侧完成，残余风险转 03-SECURITY.md 收口）
- DOM/样式契约增量：`.site-footer`、`.footer-disclaimer`、aria-live 计数 4——后续 plan 与 review 的断言基准
- e2e LEEKSIM_URL 扩展属 03-02 范围，本 plan 未动 e2e-chrome.js
- 无阻塞项

## Self-Check: PASSED

- 全部任务级 acceptance_criteria 逐条执行通过（T1 5 组 / T2 4 组 / T3 6 组 / T4 5 组 / T5 4 组）
- plan 级 must_haves 8 条全部有验证证据；五件测试全绿退出码 0；红线扫描零命中；破坏性抽查变红→恢复复绿闭环
- 边界硬证据：「组合总数：2430，耗时 47ms，全部通过」+ 渲染抽查 10 组全 PASS（含 flat+trending 折叠组）——ROADMAP 成功标准 2 机器证据

---
*Phase: 03-polish-and-static-deploy*
*Completed: 2026-08-04*
