<!-- GSD:project-start source:PROJECT.md -->

## Project

**韭菜动作仿真器 (Leek Action Simulator)**

一个基于硬核行为金融学的散户（"韭菜"）行为仿真网页应用。用户输入市场环境变量（大盘趋势、持续下跌还是震荡、跌幅、其他因子），系统输出典型散户在该情境下的行为剧本和对应的反向操作建议，帮助股民识别并规避韭菜式操作。

**Core Value:** 用行为金融学的严谨模型推演韭菜会怎么做，让用户看到剧本后能反向操作——提示股民不要跟韭菜做一样的操作。

### Constraints

- **技术架构**: 纯前端静态站 — 规则引擎跑在浏览器里，无后端、无数据库，部署简单
- **可解释性**: 纯规则引擎实现行为模型，每条输出可追溯到具体规则和心理偏差依据
- **市场无关性**: 不绑定特定市场规则，模型抽象化处理

<!-- GSD:project-end -->

<!-- GSD:stack-start source:STACK.md -->

## Technology Stack

Technology stack not yet documented. Will populate after codebase mapping or first phase.
<!-- GSD:stack-end -->

<!-- GSD:conventions-start source:CONVENTIONS.md -->

## Conventions

Conventions not yet established. Will populate as patterns emerge during development.
<!-- GSD:conventions-end -->

<!-- GSD:architecture-start source:ARCHITECTURE.md -->

## Architecture

Architecture not yet mapped. Follow existing patterns found in the codebase.
<!-- GSD:architecture-end -->

<!-- GSD:skills-start source:skills/ -->

## Project Skills

No project skills found. Add skills to any of: `.claude/skills/`, `.agents/skills/`, `.cursor/skills/`, `.github/skills/`, or `.codex/skills/` with a `SKILL.md` index file.
<!-- GSD:skills-end -->

<!-- GSD:workflow-start source:GSD defaults -->

## GSD Workflow Enforcement

Before using Edit, Write, or other file-changing tools, start work through a GSD command so planning artifacts and execution context stay in sync.

Use these entry points:

- `/gsd-quick` for small fixes, doc updates, and ad-hoc tasks
- `/gsd-debug` for investigation and bug fixing
- `/gsd-execute-phase` for planned phase work

Do not make direct repo edits outside a GSD workflow unless the user explicitly asks to bypass it.
<!-- GSD:workflow-end -->

<!-- GSD:profile-start -->

## Developer Profile

> Profile not yet configured. Run `/gsd-profile-user` to generate your developer profile.
> This section is managed by `generate-claude-profile` -- do not edit manually.
<!-- GSD:profile-end -->
