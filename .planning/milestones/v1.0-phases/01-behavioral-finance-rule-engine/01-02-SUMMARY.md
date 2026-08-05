---
phase: 01-behavioral-finance-rule-engine
plan: 02
subsystem: engine
tags: [behavioral-finance, rule-engine, pure-function, vanilla-js, global-namespace, smoke-test, zero-dependency]

requires:
  - phase: 01-behavioral-finance-rule-engine (plan 01-01)
    provides: LeekSim.data.model（ENUMS/LABELS/buildLabels）与 LeekSim.data.biases（5 偏差库：id/name/science/roles）
provides:
  - 全局符号 LeekSim.data.rules（32 条声明式规则：18 stage + 14 modifier，显式 priority，schema 定案）
  - 全局符号 LeekSim.engine（纯函数 normalize(input)/evaluate(input)，五步流程，引擎内置三槽位兜底模板）
  - 输出 schema 契约 { input, scenario[], analysis{biases[]}, meta }（01-03 与 Phase 2 UI 的纯渲染契约）
  - node 冒烟脚本 test/smoke-engine.js（46 项断言，退出码 0/1）
  - 规则 id 命名契约：R-*（stage）/ M-*（modifier）/ FALLBACK（兜底）
affects: [01-03 演示页, Phase 2 表单与展示页, Phase 3 部署打磨]

tech-stack:
  added: []
  patterns:
    - "两层规则结构：stage 骨架（通用 priority 10 + 关键情景专属 priority 20）+ modifier 修正（无 slot 合并进 mid 步骤 / slot='append' 追加步骤），追加步骤上限由持仓枚举互斥 + 长期下跌单条天然封顶为 2，保证 scenario 恒在 3-5"
    - "同 slot 竞争显式 priority 降序、平手 id 字典序升序，无任何依赖数组顺序的隐式行为"
    - "追溯字段数组合并去重：多条规则共同贡献一步时 ruleIds/biasIds 完整保留（RESEARCH 风险 4）"

key-files:
  created:
    - src/data/rules.js
    - src/engine/evaluator.js
    - test/smoke-engine.js
  modified: []

key-decisions:
  - "无 slot 的 modifier 合并进 mid（情绪演变）步骤：reason 措辞片段追加、ruleIds/biasIds 合并去重，不产生新步骤——情绪/量能/时长因子语义上作用于情绪演变阶段，同时保证 scenario 长度封顶 5"
  - "追加型 modifier 仅持仓类（枚举互斥，至多 1 条）与 M-DURATION-LONG-DOWN（至多 1 条），任意合法输入 appended 步骤 ≤ 2，scenario 恒在 3-5"
  - "evaluate 的 input 字段回显归一化后的枚举快照（不含派生标签），比原始输入回显更利于 UI 渲染且保持确定性"

patterns-established:
  - "规则库纯数据化：when 只比枚举、template 只做字符串拼接与 ctx 标签插值，不执行输入、不携带 markup"
  - "冒烟脚本模式复用：真实输入组合断言 + 临时注入规则验证引擎语义 + 负向验证（置空 counter → 退出 1）"

requirements-completed: [MODL-02, OUTP-01, OUTP-02, OUTP-03]

coverage:
  - id: D1
    description: "32 条声明式规则库（18 stage + 14 modifier）：schema 合规、id 全局唯一、biasIds 全在定案 5 偏差内、无市场制度词汇、无 import/export"
    requirement: MODL-02
    verification:
      - kind: other
        ref: "node -e 规则计数断言输出 '32 18 14'，schema/id 唯一性断言均 true"
        status: pass
      - kind: other
        ref: "grep -E 'T\\+1|涨停板|涨跌停' src/data/rules.js 无输出；grep -c 'import \\|export ' = 0"
        status: pass
    human_judgment: false
  - id: D2
    description: "纯函数求值器 normalize/evaluate：折叠 flat+trending、枚举缺省补全、显式 priority 归并、追溯字段合并、引擎层兜底、scenario 恒 3-5、零 DOM 零网络"
    requirement: MODL-02
    verification:
      - kind: other
        ref: "node -e evaluate 冒烟输出 '4 true true true'、normalize 输出 'flat ranging mid none'、深亏组合输出 'true true true'"
        status: pass
      - kind: other
        ref: "grep -cE 'document\\.|\\.innerHTML|fetch\\(|XMLHttpRequest' src/engine/evaluator.js = 0；grep 'eval\\(|new Function' 无输出"
        status: pass
      - kind: other
        ref: "node test/smoke-engine.js"
        status: pass
    human_judgment: false
  - id: D3
    description: "三类输出生成：3-5 步韭菜剧本（OUTP-01）、逐步 1:1 反向建议（OUTP-02）、按偏差聚合的心理剖析含科普与情景角色（OUTP-03），每步可追溯到规则与偏差"
    requirement: OUTP-01
    verification:
      - kind: other
        ref: "node test/smoke-engine.js（5 典型组合 × 9 项断言 + 平手注入专项，46 项全过）"
        status: pass
    human_judgment: false
  - id: D4
    description: "中文文案严肃硬核调性、counter 落到具体可执行动作、无股评腔"
    requirement: OUTP-02
    verification:
      - kind: other
        ref: "node test/smoke-engine.js（counter/leek/reason 非空结构断言）"
        status: pass
    human_judgment: true
    rationale: "调性与'具体可执行'属文本质量判断，无自动化断言能证明文案不空洞，需人工抽查规则文案"

duration: 12 min
completed: 2026-08-04
status: complete
---

# Phase 1 Plan 02: 规则引擎与三类输出生成 Summary

**32 条声明式行为规则（18 stage + 14 modifier，显式 priority）+ 纯函数求值器（归一化折叠/分槽归并/追溯合并/引擎兜底），evaluate 一次产出 3-5 步韭菜剧本、1:1 反向建议与按偏差聚合的心理剖析，node 冒烟 46 项断言全绿**

## Performance

- **Duration:** 12 min
- **Started:** 2026-08-04T09:19:28Z
- **Completed:** 2026-08-04T09:31:25Z
- **Tasks:** 3
- **Files modified:** 3 (all created)

## Accomplishments

- `LeekSim.data.rules`：32 条规则（18 stage + 14 modifier）覆盖 RESEARCH 1.6 触发矩阵全部 7 个主干情景——通用骨架（每趋势 initial/mid/final，priority 10）+ 关键情景专属规则（大涨/大跌三段专属、小涨处置效应、跌后震荡解套即卖、上涨震荡波段，priority 20）；modifier 覆盖情绪/量能/持仓/时长全部补充因子，含全部 7 条点名必备规则
- `LeekSim.engine`：`normalize` 枚举白名单校验 + 缺省补全 + `flat+trending` 折叠 + buildLabels 派生标签；`evaluate` 五步流程产出定案 schema，同 slot 显式 priority 归并（平手 id 字典序）、无 slot modifier 合并进 mid 步骤（追溯字段完整合并）、三槽位引擎内置兜底（ruleIds `['FALLBACK']` + `meta.fallbackUsed`）
- `test/smoke-engine.js`：5 典型组合 × 9 项断言（长度 3-5、文案非空、追溯数组、step 连续、剖析区结构与 relatedSteps 有效性、biasId 白名单、matchedRuleCount 一致性、确定性）+ 平手注入专项，46 项全过；负向验证（置空 stage counter → 退出 1）确认断言真实有效

## Task Commits

Each task was committed atomically:

1. **Task 1: src/data/rules.js 规则库（32 条）** - `78de29a` (feat)
2. **Task 2: src/engine/evaluator.js 纯函数求值器** - `381bf16` (feat)
3. **Task 3: test/smoke-engine.js 冒烟脚本** - `61c2826` (test)

**Plan metadata:** 见后续 docs 提交（docs(01-02): complete ... plan）

## Files Created/Modified

- `src/data/rules.js` - 32 条声明式规则（id/layer/slot/priority/biasIds/when/template），root 引导模式挂载 LeekSim.data.rules
- `src/engine/evaluator.js` - normalize/evaluate 纯函数 + 模块内常量 FALLBACK_TEMPLATES（不导出），root 引导模式挂载 LeekSim.engine
- `test/smoke-engine.js` - CommonJS 冒烟断言脚本，46 项断言验证引擎输出契约

## Decisions Made

- 无 slot 的 modifier 合并进 mid（情绪演变）步骤而非追加独立步骤：情绪/量能/时长因子语义上作用于情绪演变阶段；配合"追加型 modifier 至多 2 条"（持仓枚举互斥 1 条 + M-DURATION-LONG-DOWN 1 条），任意合法输入 scenario 恒在 3-5，无需引擎层截断等隐式行为
- evaluate 的 `input` 字段回显归一化后的枚举快照（不含派生标签），比原始输入回显更利于 UI 渲染且保持确定性
- 其余严格遵循 plan 的"关键设计定案"

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] 文件头注释自引用红线词汇导致验收 grep 失败**
- **Found during:** Task 1（src/data/rules.js 验收）
- **Issue:** 头部注释写"无 T+1 等特定市场制度词汇"，注释本身命中 `grep -E "T\+1|涨停板|涨跌停"` 验收命令
- **Fix:** 注释改写为"不出现特定市场制度词汇（当日回转、幅度限制类表述）"，语义不变
- **Files modified:** src/data/rules.js
- **Verification:** grep 无输出，规则计数与 schema 断言复跑通过
- **Committed in:** 78de29a（Task 1 提交，修复在提交前完成）

---

**Total deviations:** 1 auto-fixed (1 bug)
**Impact on plan:** 注释措辞修复，不影响任何行为与契约。无 scope creep。

## Issues Encountered

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- 01-03（演示页）可直接以经典 script 标签按序加载 model/biases/rules/evaluator 四文件，调用 `LeekSim.engine.evaluate(input)` 纯渲染输出契约 `{ input, scenario, analysis, meta }`，无任何设计决策遗留
- 渲染侧红线：scenario/analysis 文案将以 textContent 入 DOM（模板槽位注入 XSS 的渲染侧缓解在 01-03 验收）
- 无阻塞项

## Self-Check: PASSED

- `[ -f src/data/rules.js src/engine/evaluator.js test/smoke-engine.js ]` 全部存在
- `git log --oneline --grep="01-02"` 3 个任务提交（78de29a / 381bf16 / 61c2826）
- 全部任务级 acceptance_criteria 逐条执行通过（含 T3 负向断言验证：置空 counter → 退出 1，恢复后全绿）
- Plan 级 verification：`node test/smoke-data.js` 与 `node test/smoke-engine.js` 均退出 0；`grep -rE "fetch\(|XMLHttpRequest|https?://" src/` 无输出；5 典型组合输出满足剧本 3-5 步、每步有 counter、analysis 按偏差聚合含科普、每步有 ruleIds/biasIds
- must_haves 逐条复核通过（确定性双调用一致、ruleIds 可回溯、3-5 步排序、counter 1:1 同节点、剖析区聚合、显式 priority、引擎兜底、7 主干情景覆盖）

---
*Phase: 01-behavioral-finance-rule-engine*
*Completed: 2026-08-04*
