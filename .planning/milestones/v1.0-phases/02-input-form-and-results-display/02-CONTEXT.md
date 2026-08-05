# Phase 2: 输入表单与结果展示 - Context

**Gathered:** 2026-08-04
**Status:** Ready for planning

<domain>
## Phase Boundary

用户通过完整的表单界面输入全部市场变量（趋势、形态、幅度、补充因子），在结构化的结果页查看剧本、反向建议和心理剖析。覆盖需求 INPT-01/02/03/04、UI-01、UI-02。复用 Phase 1 引擎（`LeekSim.engine.evaluate`）与数据层，本阶段只重做 UI 层。部署打磨属 Phase 3。

</domain>

<decisions>
## Implementation Decisions

### 表单交互与布局
- 单页分区表单：输入区在上、结果区在下，一屏看完（变量仅 7 个；Phase 1 演示页同形态）
- 7 个变量全部原生 select（与数据模型枚举 1:1，移动端友好）
- 即时推演：任何 select 变化即重算渲染（引擎纯函数零成本），保留"重新推演"按钮 —— 满足成功标准 5
- 各变量给中性默认值，首屏自动推演一次；提供"重置"按钮 —— 打开即见完整结果

### 结果页信息架构
- 线性三段：韭菜剧本 → 反向操作建议 → 心理机制剖析（先看到会怎么错，再看该怎么对，最后懂为什么）
- 追溯信息可见但弱化：每步剧本末附小字"依据：R-XXX"（ruleIds），不收 hover、不隐藏 —— 可解释性是核心卖点
- 剖析区按偏差聚合卡片，2-3 句科普默认全显（短，无需折叠）
- 双向关联：剖析卡片标注"见于第 N 步"（relatedSteps），剧本步骤标注偏差标签（Phase 1 schema 已支持）

### 视觉风格
- 浅色主题（金融工具感，长文阅读友好）—— 调性已是锁定决策：硬核严肃，不卡通化
- 单色克制：中性灰底 + 一个强调色（深绿，扣"韭菜"梗）；剧本/建议/剖析用左侧色条区分
- 中等密度：正文 15-16px、行高 1.7，剧本步骤卡片式分隔
- 移动优先单列，桌面最大宽度 ~720px 居中（Phase 3 再全面打磨响应式）

### 与 Phase 1 资产的整合
- 重写 src/ui/：form.js（表单构建/读取/重置）+ results.js（结果渲染）职责分离；demo.js 废弃删除
- 单页演进：仍是 index.html 一个页面（输入区+结果区同页），无路由；file:// 经典 script 约束不变
- 样式拆分：base.css（变量/排版）+ form.css + results.css（多 <link> 无构建成本）
- 测试策略：保留 node 冒烟（数据/引擎不动）+ 新增 node 级 DOM 冒烟（轻量 stub 验证渲染输出结构）+ 无头 Chrome 端到端验证清单

### Claude's Discretion
无 —— 全部 16 项决策均由用户确认。

</decisions>

<code_context>
## Existing Code Insights

### Reusable Assets
- `LeekSim.engine.evaluate(input) → { input, scenario, analysis, meta }` — Phase 1 纯函数引擎，本阶段直接调用，不改引擎
- `LeekSim.data.model.ENUMS / LABELS / buildLabels(ctx)` — 7 键枚举与 22 个中文标签，表单 select 的数据源
- scenario 步骤自带 counter/ruleIds/biasIds；analysis.biases 按偏差聚合带 relatedSteps —— 结果页所需 schema 全部就绪
- demo.js 的 el() createElement/textContent 注入通道模式 —— results.js 沿用同一 XSS 红线

### Established Patterns
- 经典 script 标签 + window.LeekSim 全局命名空间；`typeof window !== 'undefined' ? window : globalThis` 引导，node require() 兼容冒烟测试
- 无 import/export、无外部请求、无 innerHTML 动态渲染 —— 三大红线继续生效
- index.html 脚本按依赖序加载（data → engine → ui）

### Integration Points
- index.html：重写为输入区 + 结果区结构，script 标签替换 demo.js 为 form.js/results.js，link 标签换三个 css
- src/ui/demo.js 删除；src/data、src/engine、test/smoke-*.js 不动

</code_context>

<specifics>
## Specific Ideas

- 成功标准（ROADMAP）：① 表单可选趋势（上涨/下跌/震荡）② 可选形态（单边/震荡）、持续时间、幅度档位 ③ 可填补充因子（情绪、成交量、持仓盈亏）④ 结果页分区清晰：剧本/反向建议/心理剖析 ⑤ 修改变量即时重新推演无需刷新
- 表单标签一律使用 LABELS 中文文案（如"深度浮亏""中幅（约 10%-25%）"），不硬编码
- 结果页空态/异常兜底：引擎输出恒有 fallback 剧本，UI 不需空白分支，但需防御性处理 undefined 字段

</specifics>

<deferred>
## Deferred Ideas

- 分享卡片、历史情景预设、多轮连续推演 —— REQUIREMENTS v2 跟踪
- 视觉全面打磨、部署安全头（含点击劫持 AR-1-01 复评）—— Phase 3
- 深色主题、分段单选控件 —— 如需可在 Phase 3 打磨时追加

</deferred>
