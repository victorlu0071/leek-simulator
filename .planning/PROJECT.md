# 韭菜动作仿真器 (Leek Action Simulator)

## What This Is

一个基于硬核行为金融学的散户（"韭菜"）行为仿真网页应用。用户输入市场环境变量（大盘趋势、持续下跌还是震荡、跌幅、其他因子），系统输出典型散户在该情境下的行为剧本和对应的反向操作建议，帮助股民识别并规避韭菜式操作。

## Core Value

用行为金融学的严谨模型推演韭菜会怎么做，让用户看到剧本后能反向操作——提示股民不要跟韭菜做一样的操作。

## Requirements

### Validated

(None yet — ship to validate)

### Active

- [ ] 市场环境变量输入体系（大盘涨跌、下跌/震荡形态、幅度、其他因子，维度由行为金融模型推导设计）
- [ ] 纯规则引擎的韭菜行为模型（损失厌恶、处置效应、羊群效应、锚定效应等，可解释、不依赖外部 API）
- [ ] 输出韭菜行为剧本（散户在该情境下会怎么做）
- [ ] 输出反向操作建议（与韭菜行为对应的理性操作）
- [ ] 行为金融心理机制剖析（每个结果附带对应心理偏差科普）
- [ ] 网页应用形态，纯前端静态站，打开即用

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
| 硬核行为金融调性（非段子化） | 用户明确要求严肃建模，输出带依据的推演 | — Pending |
| 通用股票市场（不绑定 A 股规则） | 扩大适用面，模型抽象化 | — Pending |
| 纯规则引擎（不用 LLM） | 可解释、可控、零外部依赖 | — Pending |
| 纯前端静态站 | 规则引擎天然可在浏览器运行，无需后端 | — Pending |
| 输出包含反向操作建议 | 用户明确需要"剧本+反向建议"，而非只给剧本 | — Pending |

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
*Last updated: 2026-08-04 after initialization*
