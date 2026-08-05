# Phase 1: 行为金融规则引擎 - Context

**Gathered:** 2026-08-04
**Status:** Ready for planning

<domain>
## Phase Boundary

核心韭菜行为模型可运行：给定市场变量，规则引擎基于行为金融偏差库推演出韭菜行为剧本、反向操作建议和心理机制剖析，并在最简演示页上可验证。覆盖需求 MODL-01/02/03、OUTP-01/02/03。完整表单与精美结果页属于 Phase 2，部署打磨属于 Phase 3。

</domain>

<decisions>
## Implementation Decisions

### 规则引擎架构
- 规则以声明式数据（JS 对象数组）表达：id、触发条件（条件函数）、产出内容、关联偏差 —— 满足"可追溯"成功标准，数据与求值器分离
- 求值方式为"全量匹配 + 去重合并"：所有命中的规则按输入分组归并 —— 一次输入产出完整剧本，无优先级冲突
- 剧本生成为模板槽位拼装：每条规则贡献带变量的文案模板，求值时填充市场变量 —— 纯规则引擎的可解释性，不用 LLM
- 每条输出携带触发规则 id 与偏差 id，演示页可直接渲染依据 —— 成功标准第 4 条硬性要求

### 行为金融偏差库
- v1 内置 5 个核心偏差：损失厌恶、处置效应、羊群效应、锚定效应、过度自信 —— 覆盖 REQUIREMENTS MODL-01 列举项
- 每个偏差附带 2-3 句严肃科普（定义 + 市场中的表现）—— 硬核调性（PROJECT.md 既定决策）
- 情景覆盖走主干组合：趋势（3）× 形态（2）× 幅度（3 档）+ 补充因子修正 —— 控制规则数量在可维护范围
- 偏差库单独成文件（如 data/biases.js），与规则、文案解耦 —— 后续增删偏差不改引擎

### 输出剧本结构
- 剧本按情节阶段组织：初期反应 → 情绪演变 → 末期动作，3-5 步操作序列 —— 用户输入快照变量，无真实时间轴
- 反向建议与剧本逐步 1:1 对应 —— "看到韭菜做什么，立刻知道反过来做什么"
- 心理剖析单独成区，按偏差聚合：列出本剧本触发的偏差 + 科普 —— 信息架构清晰，Phase 2 展示页可直接复用
- 文案为严肃推演风格，保留"韭菜"梗但不用段子腔 —— PROJECT.md 硬核行为金融调性

### 技术栈与演示页
- 纯 vanilla HTML + 经典 script 标签多文件加载（无构建工具），双击 index.html 即可运行 —— 零依赖、最契合纯静态部署目标
- **修正（2026-08-04，plan 前研究发现）**：file:// 协议禁止加载 ES Modules（CORS），与"双击即运行"硬冲突。用户决策：改用经典 script 标签加载多个 JS 文件，模块间通过全局命名空间（如 `window.LeekSim`）通信，不使用 import/export —— 分层与双击即运行兼得
- 代码组织为 src/data（偏差库、规则库）+ src/engine（求值器）+ index.html（演示页）—— 引擎与 UI 分层，Phase 2 直接复用引擎
- 演示页用最简下拉表单（原生 select）输入变量 —— Phase 2 才做完整表单
- 样式为少量手写 CSS，先保证可读 —— 打磨属于 Phase 3

### Claude's Discretion
无 —— 全部 16 项决策均由用户确认。

</decisions>

<code_context>
## Existing Code Insights

### Reusable Assets
- 无 —— 全新 greenfield 目录，无任何已有代码

### Established Patterns
- 无 —— 本项目将建立初始代码规范（ES Modules、data/engine/UI 分层）

### Integration Points
- index.html 为唯一入口；引擎以 ES Module 形式被页面引入
- Phase 2 的表单页将复用同一引擎模块，因此引擎 API 需与 UI 解耦

</code_context>

<specifics>
## Specific Ideas

- 引擎需覆盖 ROADMAP 成功标准：输入一组市场变量 → 具体剧本（操作序列）→ 每条剧本附带反向建议 → 每条输出标注触发的心理偏差及简要科普 → 任意输出可追溯到规则条目 → 全部浏览器本地运行，零外部 API
- 市场变量维度（供 Phase 1 数据模型设计，Phase 2 表单细化）：大盘趋势方向（上涨/下跌/震荡）、行情形态（单边持续 vs 反复震荡）、持续时间、涨跌幅度档位、补充因子（市场情绪、成交量、个人持仓盈亏状态）

</specifics>

<deferred>
## Deferred Ideas

- 更多行为偏差（确认偏误、禀赋效应、沉没成本等）—— v2 视情况扩充偏差库
- 分享卡片、历史情景预设、多轮连续推演 —— 已在 REQUIREMENTS v2 中跟踪
- 实时行情接入、用户系统、A 股特定规则、LLM 文案 —— 明确 Out of Scope

</deferred>
