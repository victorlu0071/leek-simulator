# Roadmap: 韭菜动作仿真器 (Leek Action Simulator)

## Overview

从行为金融规则引擎出发，先让"输入市场变量 → 输出韭菜剧本 + 反向建议 + 心理剖析"的核心闭环在最简页面上跑通，再构建完整的表单输入与结果展示界面，最后打磨并部署为纯静态站点。

## Phases

**Phase Numbering:**

- Integer phases (1, 2, 3): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

Decimal phases appear between their surrounding integers in numeric order.

- [x] **Phase 1: 行为金融规则引擎** - 偏差库 + 规则引擎 + 三类输出，最简演示页验证核心闭环 (completed 2026-08-04)
- [x] **Phase 2: 输入表单与结果展示** - 完整变量输入表单与结构化结果展示界面 (completed 2026-08-04)
- [x] **Phase 3: 打磨与静态部署** - 体验打磨，部署为打开即用的纯静态站点 (completed 2026-08-04)

## Phase Details

### Phase 1: 行为金融规则引擎

**Goal:** 核心韭菜行为模型可运行：给定市场变量，规则引擎基于行为金融偏差库推演出韭菜行为剧本、反向操作建议和心理机制剖析，并在最简演示页上可验证。
**Mode:** mvp
**Depends on**: Nothing (first phase)
**Requirements**: MODL-01, MODL-02, MODL-03, OUTP-01, OUTP-02, OUTP-03
**Success Criteria** (what must be TRUE):

  1. 用户输入一组市场变量后，能看到一份具体的韭菜行为剧本（操作序列）
  2. 每条剧本附带对应的反向操作建议
  3. 每条输出标注触发了哪些心理偏差及简要科普
  4. 任意输出可追溯到触发它的规则条目
  5. 全部逻辑在浏览器本地运行，无任何外部 API 调用

**Plans**: 3/3 plans complete

Plans:

- [x] 01-01-PLAN.md
- [x] 01-02-PLAN.md
- [x] 01-03-PLAN.md

**Wave 1**

- [x] 01-01: 行为金融偏差库与市场变量数据模型

**Wave 2** *(blocked on Wave 1 completion)*

- [x] 01-02: 规则引擎与三类输出生成（剧本/反向建议/心理剖析）

**Wave 3** *(blocked on Wave 2 completion)*

- [x] 01-03: 最简演示页串联核心闭环

### Phase 2: 输入表单与结果展示

**Goal:** 用户通过完整的表单界面输入全部市场变量（趋势、形态、幅度、补充因子），在结构化的结果页查看剧本、反向建议和心理剖析。
**Mode:** mvp
**Depends on**: Phase 1
**Requirements**: INPT-01, INPT-02, INPT-03, INPT-04, UI-01, UI-02
**Success Criteria** (what must be TRUE):

  1. 用户可通过表单选择大盘趋势方向（上涨/下跌/震荡）
  2. 用户可选择行情形态（单边持续 vs 反复震荡）、持续时间、涨跌幅度档位
  3. 用户可填写补充因子（市场情绪、成交量、个人持仓盈亏状态等）
  4. 结果页分区清晰展示：韭菜剧本、反向操作建议、心理机制剖析
  5. 用户可修改变量并重新推演，无需刷新页面

**Plans**: 2/2 plans complete

Plans:

- [x] 02-01-PLAN.md
- [x] 02-02-PLAN.md

**Wave 1**

- [x] 02-01: 变量输入表单（趋势/形态/幅度/补充因子）

**Wave 2** *(blocked on Wave 1 completion)*

- [x] 02-02: 结构化结果展示页

### Phase 3: 打磨与静态部署

**Goal:** 站点体验打磨（文案、样式、边界情况），部署为公开可访问的纯静态站点，打开即用。
**Mode:** mvp
**Depends on**: Phase 2
**Requirements**: UI-03
**Success Criteria** (what must be TRUE):

  1. 站点通过公开 URL 访问，无需登录、无需后端
  2. 极端/边界输入组合下有合理的兜底输出，不出现空白或报错
  3. 页面在移动端和桌面端均可正常使用

**Plans**: 2/2 plans complete

Plans:

- [x] 03-01-PLAN.md
- [x] 03-02-PLAN.md

**Wave 1**

- [x] 03-01: 体验打磨与边界情况处理

**Wave 2** *(blocked on Wave 1 completion)*

- [x] 03-02: 静态部署上线

## Progress

**Execution Order:**
Phases execute in numeric order: 1 → 2 → 3

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. 行为金融规则引擎 | 3/3 | Complete    | 2026-08-04 |
| 2. 输入表单与结果展示 | 2/2 | Complete    | 2026-08-04 |
| 3. 打磨与静态部署 | 2/2 | Complete    | 2026-08-04 |
