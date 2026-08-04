# 韭菜动作仿真器 (Leek Action Simulator)

## What This Is

一个基于硬核行为金融学的散户（"韭菜"）行为仿真网页应用。用户输入市场环境变量（大盘趋势、持续下跌还是震荡、跌幅、其他因子），系统输出典型散户在该情境下的行为剧本和对应的反向操作建议，帮助股民识别并规避韭菜式操作。

## Core Value

用行为金融学的严谨模型推演韭菜会怎么做，让用户看到剧本后能反向操作——提示股民不要跟韭菜做一样的操作。

## Requirements

### Validated

- 纯规则引擎的韭菜行为模型（5 偏差库：损失厌恶、处置效应、羊群效应、锚定效应、过度自信，32 条声明式规则）— Validated in Phase 1: 行为金融规则引擎
- 输出韭菜行为剧本（3-5 步操作序列：初期反应 → 情绪演变 → 末期动作）— Validated in Phase 1
- 输出反向操作建议（与剧本逐步 1:1 对应）— Validated in Phase 1
- 行为金融心理机制剖析（按偏差聚合，附学术科普）— Validated in Phase 1
- 每条输出可追溯到触发规则（ruleIds/biasIds）；纯前端运行零外部 API — Validated in Phase 1
- 市场环境变量输入体系（7 个原生 select 数据驱动表单，即时推演+重置，默认值首屏自动推演）— Validated in Phase 2: 输入表单与结果展示
- 结果展示界面（剧本→反向建议→心理剖析线性三段，依据行恒可见，剖析带"见于第 N 步"回溯）— Validated in Phase 2
- 网页应用形态，纯静态站打开即用——GitHub Pages 上线（https://victorlu0071.github.io/leek-simulator/），线上 e2e 11/11 实证；2430 种输入组合兜底全过 — Validated in Phase 3: 打磨与静态部署

### Active

（v1.0 需求全部 Validated，无 Active 项；v2 候选见 REQUIREMENTS.md）

### Out of Scope

- 真实行情数据接入 — v1 靠用户手动输入变量，不接实时行情 API
- 用户系统与历史记录 — 纯静态站无后端，不支持账户和数据持久化
- 针对特定市场的交易规则建模（如 A 股 T+1/涨跌停） — 通用股票市场抽象
- LLM 生成文案 — 纯规则引擎保证可解释性和可控性
- 移动 App — Web 优先

## Context

- 项目灵感：A 股语境下的"韭菜"梗，但内核是严肃的行为金融学（ prospect theory、disposition effect、herding、anchoring、loss aversion 等）
- 调性定位：硬核行为金融——模型基于真实散户行为研究，输出带依据的严肃推演
- 目标用户：股票投资者（通用市场，不绑定特定市场规则），尤其是想克服情绪化交易的散户
- 使用方式：网页表单输入变量 → 页面展示韭菜剧本 + 反向建议 + 心理剖析
- 工作目录为全新空目录，greenfield 项目

## Constraints

- **技术架构**: 纯前端静态站 — 规则引擎跑在浏览器里，无后端、无数据库，部署简单
- **可解释性**: 纯规则引擎实现行为模型，每条输出可追溯到具体规则和心理偏差依据
- **市场无关性**: 不绑定特定市场规则，模型抽象化处理

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| 硬核行为金融调性（非段子化） | 用户明确要求严肃建模，输出带依据的推演 | ✓ Phase 1 |
| 通用股票市场（不绑定 A 股规则） | 扩大适用面，模型抽象化 | ✓ Phase 1 |
| 纯规则引擎（不用 LLM） | 可解释、可控、零外部依赖 | ✓ Phase 1 |
| 纯前端静态站 | 规则引擎天然可在浏览器运行，无需后端 | ✓ Phase 1（站点部署待 Phase 3） |
| 输出包含反向操作建议 | 用户明确需要"剧本+反向建议"，而非只给剧本 | ✓ Phase 1 |
| 经典 script 标签 + window.LeekSim 命名空间（弃 ES Modules） | file:// 协议禁止 module 加载，与"双击即运行"冲突；用户拍板分层与免构建兼得 | ✓ Phase 1 |
| 规则合并语义：显式 priority + 无 slot modifier 并入 mid 步骤 | 避免隐式截断，scenario 恒在 3-5 步 | ✓ Phase 1 |
| 单页分区 + 原生 select 数据驱动表单 + 即时推演 | 零依赖约束下最简单可靠的交互；UI-SPEC 契约化（D1-D16） | ✓ Phase 2 |
| 三层测试：node 冒烟 + 手写 DOM stub 冒烟 + 无头 Chrome CDP e2e | 零 npm 依赖下兼顾速度、覆盖率与真实浏览器实证 | ✓ Phase 2 |
| flat+trending 折叠回写 select（所见即所得） | 用户看到的输入即引擎实际生效输入，消除静默割裂 | ✓ Phase 3 |
| GitHub Pages 部署：root serve + .nojekyll，WebBridge 驱动用户浏览器 | 零构建 push 即更新；凭据全程留在用户浏览器/凭据管理器，agent 零接触 | ✓ Phase 3 |
| 安全兜底：frame-busting + meta CSP + Referrer-Policy（Pages 无自定义响应头） | 平台不可配项逐条 accepted，threats_open 全程为 0 | ✓ Phase 3 |

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd-transition`):
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `/gsd:complete-milestone`):
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state

---
*Last updated: 2026-08-04 after Phase 3 completion (v1.0 全部需求 Validated)*
