---
phase: 01-behavioral-finance-rule-engine
review: code-review
depth: deep
status: issues_found
files_reviewed:
  - index.html
  - src/data/biases.js
  - src/data/model.js
  - src/data/rules.js
  - src/engine/evaluator.js
  - src/ui/demo.js
  - style.css
  - test/smoke-data.js
  - test/smoke-engine.js
findings:
  critical: 0
  warning: 1
  info: 4
  total: 5
reviewed: 2026-08-04
---

# Phase 1 Code Review: 行为金融规则引擎

**结论：0 critical / 1 warning / 4 info。核心逻辑（规则匹配、分槽归并、priority 竞争、去重合并、模板槽位填充、XSS 防线）全部正确，无 bug。1 个 warning 为健壮性不一致（非现行路径缺陷），4 个 info 为契约一致性/可维护性建议。**

## 验证方式（deep：跨文件调用链 + 穷举）

- 命名空间链路：`model.js → biases.js → rules.js → evaluator.js → demo.js` 挂载点与 `index.html:94-98` 加载顺序一致；`demo.js` 的 7 个 `SELECT_IDS` 与 `index.html` 的 select id 逐一对应；`evaluator.js:86` 调用的 `buildLabels` 由 `model.js:67` 提供，键名（`trendLabel` 等）与 `rules.js:50` 模板插值消费端一致。
- 冒烟测试：`node test/smoke-data.js` → SMOKE-DATA OK（61 断言）；`node test/smoke-engine.js` → SMOKE-ENGINE OK（46 断言 + 平手注入专项）。
- 穷举验证（临时脚本，已删除）：全部 3×2×3×3×3×3×5 = **2430 个枚举组合**跑 `evaluate`，结果 `bad=0`（无空文案、无 `undefined` 插值泄漏、无空 role）、`fallbackUsed=0`、scenario 长度恒 4-5（在 3-5 契约内）。
- 安全 grep：`innerHTML|outerHTML|insertAdjacentHTML|document.write|eval(|new Function|fetch(|XMLHttpRequest|import/export` 在 src/index/style 中零命中（仅 model.js 注释提及 require）。
- 市场无关性 grep：`T+1|涨停|跌停|A股|沪深|创业板|科创板|北交所|融资融券|印花税|证监会|https?://` 零命中。

## 合规核验（对照 01-CONTEXT.md 锁定决策）

| 锁定约束 | 结果 |
|---|---|
| 零 import/export（经典 script + 全局命名空间） | 通过：全部 src 文件 IIFE + root 引导模式，grep 零命中 |
| 零外部网络调用 | 通过：无 fetch/XHR/WebSocket；index.html/style.css 零外部 URL、零外部字体 |
| 5-bias 白名单 | 通过：biases.js 恰 5 条定案 id；穷举确认所有输出 biasId 均在白名单内 |
| 市场无关性（无 A 股制度词汇） | 通过：红线词 grep 全仓零命中 |
| textContent-only 渲染（XSS 红线） | 通过：demo.js 动态文本唯一通道为 `el()` 内 `node.textContent`（demo.js:66），容器清空亦为 textContent 置空（demo.js:123-125）；无任何 HTML 字符串拼接 |
| 数据/求值分离、规则声明式 | 通过：rules.js 纯数据，`when` 只比枚举，`template` 只做字符串拼接 |

## 逻辑正确性核验（无 bug 项）

- **同 slot 竞争**：`pickStageRule`（evaluator.js:104-112）priority 降序、平手 id 字典序升序，与 rules.js 注释契约一致；冒烟注入探针（smoke-engine.js:119-147）双向验证通过。priority 20 专属规则正确压过 priority 10 通用骨架（大涨/大跌三段、小涨、跌后震荡、上涨震荡）。
- **modifier 归并**：升序排序（evaluator.js:179-184）使 priority 20 措辞合并先于 30/40 追加步骤；无 slot 合并进 mid（reason 片段追加 + ruleIds/biasIds `uniquePush` 去重）正确；`M-DURATION-LONG`（trend≠down）与 `M-DURATION-LONG-DOWN`（trend=down）条件互补无重叠。
- **dedup / off-by-one**：step 从 1 连续编号（evaluator.js:205-207）；analysis 聚合 relatedSteps/triggeredByRuleIds 均去重；`roleCategory`（evaluator.js:128-137）五分支与 biases.js roles 五键一一对应，穷举确认无空 role。
- **边界**：`when(ctx) === true` 严格比较与全部规则返回布尔一致；`stepsByStage.mid` 在 modifier 合并前必已填充（三 slot 循环含 fallback 分支），无空指针路径。

## Findings

### W1 — warning — 健壮性不一致：`normalize` 对 model 依赖无兜底

`src/engine/evaluator.js:67`：`var model = LeekSim.data.model;` 直接解引用，若 model.js 缺失/加载失败将抛 `TypeError`；而同文件 `evaluate` 对 rules/biases 均有 `|| []` 兜底（evaluator.js:140-141），防御策略不一致。现行路径不受影响（index.html:94 保证 model.js 最先加载，双冒烟均验证），属潜在崩溃路径。

**建议修复**：与其他依赖对齐，加显式守卫并给出可读错误，例如：
```js
var model = LeekSim.data && LeekSim.data.model;
if (!model) { throw new Error('LeekSim.data.model 未加载：请先引入 src/data/model.js'); }
```
（显式 throw 优于静默降级——缺 model 时归一化无合法输出可言。）

### I1 — info — node 环境下 `LeekSim.ui` 挂载与文件头契约不符

`src/ui/demo.js:3-4` 注释声明挂载 `readInput / renderReport / run`，但 `demo.js:17-19` 的 node 守卫在赋值（demo.js:151-153）之前 return，node 下 `LeekSim.ui` 为空对象。当前无消费者（冒烟不测 ui），但 Phase 2 若在 node 侧复用渲染逻辑会踩到。

**建议修复**：将三行 `ui.*` 赋值移到 `typeof document === 'undefined'` 守卫之前（readInput/renderReport 本身不触碰 document，仅在调用时需要 DOM），或把文件头注释改为如实描述"node 下仅挂载空命名空间"。

### I2 — info — 两处缺省值来源不一致

引擎归一化缺省为 trend=flat/pattern=ranging（evaluator.js:72-73），页面静态 selected 缺省为 up/trending（index.html:20,28）。功能无影响（表单恒提供合法值，引擎缺省仅在输入缺失/非法时生效），但存在两份"缺省真源"，后续改一处忘另一处会产生认知偏差。

**建议修复**：在 evaluator.js 缺省值处加一行注释指明"页面缺省（up/trending）见 index.html selected 属性，二者职责不同、不要求一致"，或反之。

### I3 — info — FALLBACK_TEMPLATES 当前为不可达代码（经穷举确认）

通用骨架规则覆盖全部 3 trend × 3 slot（rules.js:26-160），穷举 2430 组合 `fallbackUsed=0`，引擎兜底（evaluator.js:39-55）永不触发。这是有意的防御设计且冒烟未覆盖该路径——若未来删改某条通用 stage 规则，兜底会静默激活且无测试告警。

**建议修复**：在 smoke-engine.js 增加一个临时移除/屏蔽某 slot 规则的注入用例（仿照平手探针模式），断言 fallback 步骤出现、`meta.fallbackUsed === true`、ruleIds 含 `'FALLBACK'`，使防御代码处于测试监视之下。

### I4 — info — smoke-engine.js 断言编号乱序

`test/smoke-engine.js:107` 注释编号从 (6) 跳到 (8)，而 (7) 出现在文件尾部 line 119。纯注释问题，不影响断言执行，但阅读时易误以为漏了用例。

**建议修复**：将 line 107 的 `(8)` 改为 `(7)`、line 119 的 `(7)` 改为 `(8)`，或统一去除编号。

## 安全专项结论

- **XSS**：渲染侧 100% textContent 纪律成立（见合规表）。数据侧文案零 HTML 标签（grep `<[a-zA-Z/]` 无命中）；`model.js:72` 的 `String(value)` 未知值回退在 evaluate 路径不可达（normalize 白名单先行），且即使到达也经 textContent 渲染，无注入面。
- **代码执行**：无 `eval` / `new Function` / 字符串计时器；规则 `when`/`template` 为静态声明的函数，不执行任何输入字符串。
- **网络**：零 fetch/XHR/WebSocket/外部资源；01-03 SUMMARY 的 netlog 对照组取证（page-attributable 请求 = NONE）与代码侧 grep 互证。

## 遗留与后续

- 无阻塞项；W1 与 I1-I4 均可在 Phase 2 顺手处理，不建议单独返工。
- 观察（非 finding）：scenario 长度实际恒为 4-5（position 五值各有 append 型 modifier，至少追加 1 步），永不出现 3 步——符合 3-5 契约，Phase 2  UI 布局可按 4-5 步设计。
