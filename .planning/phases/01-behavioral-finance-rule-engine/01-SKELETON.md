# Walking Skeleton — 韭菜动作仿真器 (Leek Action Simulator)

**Phase:** 1
**Generated:** 2026-08-04

## Capability Proven End-to-End

> 用户双击打开 index.html，用最简下拉表单选择一组市场变量，页面本地（零网络请求）展示规则引擎推演出的韭菜行为剧本（3-5 步操作序列）、逐步 1:1 反向操作建议、按偏差聚合的心理机制剖析，且每一步可见触发它的规则 id 与偏差名。

即最薄端到端切片：**最小变量输入（7 个原生 select）→ `LeekSim.engine.evaluate()` 纯函数推演 → DOM 渲染三类输出**。本项目为纯静态站（无 DB、无后端、无部署流水线），"全栈"即"数据 → 引擎 → 页面"三层在浏览器本地闭环。

## Architectural Decisions

| Decision | Choice | Rationale |
|---|---|---|
| 技术栈 | 纯 vanilla HTML/CSS/JS，零依赖、零构建工具 | CONTEXT 锁定：双击 index.html 即可运行，最契合纯静态部署目标 |
| 模块系统 | 经典 script 标签 + 全局命名空间 `window.LeekSim`，**禁止 ES Modules** | CONTEXT 2026-08-04 修正：file:// 协议禁止加载 ES Modules（CORS），与"双击即运行"硬冲突；每个 JS 文件用 `typeof window !== 'undefined' ? window : globalThis` 引导，兼获 node require 冒烟测试能力 |
| 目录布局 | `src/data/`（model.js 枚举与标签、biases.js 偏差库、rules.js 规则库）+ `src/engine/`（evaluator.js 求值器）+ `src/ui/`（demo.js）+ `index.html` 唯一入口 + `test/`（node 冒烟脚本）+ `style.css` | CONTEXT 锁定分层：数据/引擎/UI 解耦，Phase 2 表单页零成本复用引擎 |
| 引擎架构 | 声明式规则（数据）与求值器（代码）分离；`evaluate(input) → report` 纯函数，五步流程：归一化 → 全量匹配 → 分槽归并（显式 priority）→ 组装 → 引擎层兜底 | 满足"可追溯"硬性成功标准；纯函数使 node 冒烟测试无需浏览器与测试框架 |
| 规则结构 | 两层：stage 规则（主干变量，填充 initial/mid/final 三槽位）+ modifier 规则（补充因子，修正/追加步骤）；偏差归属内嵌 `biasIds`，科普与情景角色文案住 biases.js | 反组合爆炸（RESEARCH 2.1）：≥30 条规则覆盖 7 主干情景，避免 18 个完整剧本的重复文案 |
| 数据模型 | 全枚举档位（trend 3 / pattern 2 / duration 3 / magnitude 3 / sentiment 3 / volume 3 / position 5），不绑定具体百分比与特定市场制度；`flat + trending` 在归一化层折叠 | 规则条件只与枚举比较，可解释；市场无关性为 PROJECT 既定约束 |
| 输出契约 | `report = { input, scenario[], analysis{biases[]}, meta }`；每步 `{ leek, counter, reason, ruleIds[], biasIds[] }` 同节点存储保证剧本与反向建议结构性 1:1 | schema 定死后 Phase 2 UI 是纯渲染，不再有设计决策（RESEARCH 第四节） |
| 偏差库 | 5 个核心偏差，id 定死：`loss_aversion` / `disposition_effect` / `herding` / `anchoring` / `overconfidence`；每条含学术科普（science）与情景角色文案（roles） | REQUIREMENTS MODL-01 列举项；CONTEXT 锁定偏差库单独成文件 |
| 安全基线 | 渲染动态内容一律 textContent，禁止 innerHTML 拼接；零外部资源、零网络请求；文案不携带 markup | 威胁模型唯一实质注入面（模板槽位 → DOM）的根除式缓解 |
| 测试策略 | 无测试框架：`test/smoke-data.js` + `test/smoke-engine.js` 两个 node 冒烟脚本（require 数据/引擎文件 + 断言，退出码 0/1） | greenfield 无基础设施；引擎纯函数化使 node 直接可测（RESEARCH 风险 9） |

## Stack Touched in Phase 1

- [x] 项目骨架（目录布局 + 全局命名空间约定 + node 冒烟脚本替代测试框架）— 01-01
- [x] "数据层"真实读写——静态等价物：偏差库/枚举模型的真实定义与完整性断言（本项目无 DB）— 01-01
- [x] 引擎真实求值——`evaluate()` 对 5 个典型输入组合产出符合 schema 的完整报告（node 冒烟验证）— 01-02
- [x] UI 真实交互——7 个 select 变更即重新推演并渲染三区块，无刷新 — 01-03
- [x] "部署"——静态等价物：file:// 双击 index.html 即可运行（Phase 3 才做公开 URL 部署）— 01-03

## Out of Scope (Deferred to Later Slices)

- 完整表单 UI 与结构化结果页设计（Phase 2：INPT-01..04、UI-01/02；Phase 1 的 7 个裸 select 已覆盖全部变量维度，Phase 2 只做体验升级，不改引擎 API）
- 极端/边界输入的文案打磨（引擎层兜底已在 01-02 解决，Phase 3 做体验层面打磨）
- 公开 URL 部署、移动端样式适配（Phase 3：UI-03）
- 更多行为偏差（确认偏误、禀赋效应、沉没成本等）——v2 扩充 biases.js，不动引擎
- 分享卡片、历史情景预设、多轮连续推演（REQUIREMENTS v2）
- 实时行情接入、用户系统、A 股特定规则、LLM 文案（明确 Out of Scope，永不进入）

## Subsequent Slice Plan

后续 phase 在本骨架之上叠加纵向切片，**不得更改上表架构决策**（命名空间、目录分层、引擎 API、输出 schema、textContent 红线）：

- Phase 2（输入表单与结果展示）：在 `src/ui/` 新增完整表单页与结构化结果页，复用 `LeekSim.engine.evaluate` 与 `LeekSim.data.model.LABELS`；引擎与 schema 零改动。
- Phase 3（打磨与静态部署）：文案/样式/边界体验打磨 + 静态托管上线；上线后走 http(s)，经典 script 加载方式无需任何迁移。

## 验证入口速查

- 数据完整性：`node test/smoke-data.js` → 末行 `SMOKE-DATA OK`
- 引擎三类输出与追溯：`node test/smoke-engine.js` → 末行 `SMOKE-ENGINE OK`
- 端到端闭环：双击 `index.html`，对照 01-03-PLAN.md T3 验证清单 6 项
