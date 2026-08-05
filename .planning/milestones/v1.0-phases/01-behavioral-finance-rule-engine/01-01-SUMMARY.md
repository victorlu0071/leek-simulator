---
phase: 01-behavioral-finance-rule-engine
plan: 01
subsystem: data
tags: [behavioral-finance, vanilla-js, global-namespace, smoke-test, zero-dependency]

requires: []
provides:
  - 全局符号 LeekSim.data.model（ENUMS 七键市场变量枚举、LABELS 全量中文标签、buildLabels(ctx) 派生标签函数）
  - 全局符号 LeekSim.data.biases（5 偏差库：id/name/science/roles，含严肃学术科普与情景角色文案）
  - node 冒烟脚本 test/smoke-data.js（数据完整性断言，退出码 0/1）
  - 偏差 id 命名契约：loss_aversion / disposition_effect / herding / anchoring / overconfidence
affects: [01-02 规则库与求值器, 01-03 演示页, Phase 2 表单与展示页]

tech-stack:
  added: []
  patterns:
    - "经典 script 标签 + root 引导模式（typeof window !== 'undefined' ? window : globalThis）挂载 LeekSim 命名空间，禁 import/export，浏览器与 node require 双环境可加载"
    - "纯数据文件与求值逻辑分离：偏差库/枚举模型住 src/data，规则与引擎后续住 src/engine"

key-files:
  created:
    - src/data/model.js
    - src/data/biases.js
    - test/smoke-data.js
  modified: []

key-decisions:
  - "幅度档位标签附参考区间（如 '中幅（约 10%-25%）'）但逻辑不依赖数字，保持市场无关性"
  - "偏差 roles 按情景类别索引（up/down/flat/position_profit/position_loss），角色文案住 biases.js 而非规则文件"

patterns-established:
  - "root 引导模式：每个 src 文件 IIFE 内取 window||globalThis 为 root，挂载 root.LeekSim.data.*"
  - "枚举 + LABELS 双层结构：规则条件只比枚举，模板插值只用标签，杜绝三元表达式散落"

requirements-completed: [MODL-01]

coverage:
  - id: D1
    description: "市场变量全枚举数据模型：ENUMS 七键、LABELS 全覆盖、buildLabels(ctx) 派生中文标签"
    requirement: MODL-01
    verification:
      - kind: other
        ref: "node test/smoke-data.js"
        status: pass
      - kind: other
        ref: "node -e require('./src/data/model.js') 断言输出 '7 5'、'上涨 深度浮亏'、buildLabels 中文标签"
        status: pass
    human_judgment: false
  - id: D2
    description: "5 偏差库：id 定案集合、science ≥40 字严肃科普、roles 覆盖五情景键，无市场制度词汇红线"
    requirement: MODL-01
    verification:
      - kind: other
        ref: "node test/smoke-data.js"
        status: pass
      - kind: other
        ref: "grep -E 'T\\+1|涨停板|涨跌停' src/data/ 无输出；grep -E '<[a-zA-Z/]' src/data/*.js 无输出"
        status: pass
    human_judgment: false
  - id: D3
    description: "双环境加载契约：全部文件无 import/export，浏览器 script 标签与 node require 均可加载"
    verification:
      - kind: other
        ref: "grep -c 'import \\|export ' src/data/model.js src/data/biases.js 均为 0；node require 冒烟通过"
        status: pass
    human_judgment: true
    rationale: "浏览器 script 标签加载路径无自动化断言（node 侧已验证），file:// 双击加载需在 01-03 演示页落地后人工确认"

duration: 4 min
completed: 2026-08-04
status: complete
---

# Phase 1 Plan 01: 行为金融偏差库与市场变量数据模型 Summary

**5 偏差行为金融库（前景理论/处置效应/羊群/锚定/过度自信，含学术科普与情景角色文案）+ 七键市场变量枚举模型，经典 script 全局命名空间架构，node 冒烟全绿**

## Performance

- **Duration:** 4 min
- **Started:** 2026-08-04T09:04:09Z
- **Completed:** 2026-08-04T09:07:52Z
- **Tasks:** 3
- **Files modified:** 3 (all created)

## Accomplishments

- `LeekSim.data.model`：七键市场变量全枚举（trend/pattern/duration/magnitude/sentiment/volume/position），position 含 `deep_loss` 独立档；LABELS 覆盖全部 22 个枚举值；`buildLabels(ctx)` 供 01-02 模板插值零三元表达式
- `LeekSim.data.biases`：5 偏差定案 id，每条附 2-3 句严肃学术科普（Kahneman & Tversky 1979、Odean 1998、Banerjee 1992、Tversky & Kahneman 1974、Barber & Odean 2000 等）与 5 情景角色文案（up/down/flat/position_profit/position_loss）
- `test/smoke-data.js`：61 项断言（枚举逐一相等、bias id 集合、roles 五键、LABELS 遍历覆盖），通过打印 `SMOKE-DATA OK` 退出 0；负向验证（置空 science → 退出 1）确认断言真实有效

## Task Commits

Each task was committed atomically:

1. **Task 1: src/data/model.js 市场变量数据模型** - `756dbae` (feat)
2. **Task 2: src/data/biases.js 偏差库** - `67a538f` (feat)
3. **Task 3: test/smoke-data.js 冒烟脚本** - `9a43d0a` (test)

**Plan metadata:** 见后续 docs 提交（docs(01-01): complete ... plan）

## Files Created/Modified

- `src/data/model.js` - 市场变量 ENUMS 常量、LABELS 中文标签映射、buildLabels(ctx) 派生标签函数；root 引导模式挂载 LeekSim.data.model
- `src/data/biases.js` - 5 偏差对象数组（id/name/science/roles），root 引导模式挂载 LeekSim.data.biases
- `test/smoke-data.js` - CommonJS 冒烟断言脚本，验证命名空间挂载、枚举清单、bias 结构与 LABELS 全覆盖

## Decisions Made

- 幅度档位标签附参考区间（"中幅（约 10%-25%）"）但逻辑不绑定数字——RESEARCH 第三节建议，兼顾可读性与市场无关性
- buildLabels 对未知值回退为原始字符串而非抛异常——归一化兜底职责留给 01-02 引擎层
- 无其他决策——严格遵循 plan 的"关键设计定案"

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- 01-02（规则库 + 求值器）可直接引用定案枚举值与偏差 id；模板插值用 `buildLabels(ctx)`，角色文案从 `LeekSim.data.biases[i].roles` 按情景类别取用
- 冒烟测试模式已建立，01-02 可沿用 node 直接跑引擎验证（引擎纯函数，无需页面）
- 无阻塞项

## Self-Check: PASSED

- `[ -f src/data/model.js src/data/biases.js test/smoke-data.js ]` 全部存在
- `git log --oneline --grep="01-01"` ≥ 3 个任务提交
- 全部任务级 acceptance_criteria 逐条执行通过（含负向断言验证）
- Plan 级 verification：冒烟退出 0；两数据文件 import/export grep 计数 0；市场制度词汇红线 grep 无输出；threat model 附加 grep（无 HTML markup、无 eval/new Function）通过

---
*Phase: 01-behavioral-finance-rule-engine*
*Completed: 2026-08-04*
