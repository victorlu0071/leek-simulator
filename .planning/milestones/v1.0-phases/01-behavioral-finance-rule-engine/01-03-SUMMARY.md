---
phase: 01-behavioral-finance-rule-engine
plan: 03
subsystem: ui
tags: [vanilla-js, classic-script, global-namespace, dom-rendering, textcontent-xss-safe, zero-dependency, headless-chrome-e2e]

requires:
  - phase: 01-behavioral-finance-rule-engine (plan 01-01)
    provides: LeekSim.data.model（ENUMS/LABELS/buildLabels）与 LeekSim.data.biases（5 偏差库）
  - phase: 01-behavioral-finance-rule-engine (plan 01-02)
    provides: LeekSim.data.rules（32 条规则）与 LeekSim.engine.evaluate 输出契约 { input, scenario, analysis, meta }
provides:
  - index.html 唯一入口：5 个经典 script 标签按依赖序加载，7 个原生 select + 推演按钮 + 三结果容器，file:// 双击可运行
  - 全局符号 LeekSim.ui（readInput / renderReport / run），evaluate 输出全 textContent 渲染
  - style.css 最简可读样式（零外部字体）
  - Phase 1 交付物整体收口：核心闭环"输入市场变量 → 规则推演 → 剧本/反向建议/心理剖析"端到端可验证
affects: [Phase 2 输入表单与结果展示（复用引擎与渲染分层）, Phase 3 部署打磨]

tech-stack:
  added: []
  patterns:
    - "经典 script + 全局命名空间（root 引导模式）：同一 JS 文件可被浏览器 script 标签与 node require 双加载，file:// 双击免构建"
    - "渲染侧 XSS 红线落地：动态文本唯一注入通道为 textContent，容器清空用 textContent 置空，全程无 HTML 字符串拼接"

key-files:
  created:
    - index.html
    - src/ui/demo.js
    - style.css
  modified: []

key-decisions:
  - "缺省表单值定为 上涨/单边持续/数月/中幅/中性/平量/空仓（selected 静态标注），保证首屏自动推演产出有代表性的 4 步剧本"
  - "T3 端到端验证采用无头 Chrome（系统已装 Chrome 150）：--dump-dom 取首屏 DOM、注入驱动脚本的页面副本做交互断言、netlog 与 about:blank 对照组 diff 证明零页面外部请求"

patterns-established:
  - "无头浏览器 E2E 取证模式：页面副本 + 注入 driver script（DOMContentLoaded 后快照 → 改 select 派事件 → 再快照 → JSON 写入 pre），--dump-dom 提取；netlog 对照组 diff 归属页面请求"

requirements-completed: [MODL-03]

coverage:
  - id: D1
    description: "index.html 演示页骨架：5 个经典 script 按依赖序加载（无 module/import）、7 个原生 select 覆盖全部市场变量、零外部资源引用、file:// 打开控制台无报错"
    requirement: MODL-03
    verification:
      - kind: other
        ref: "grep -c 'type=\"module\"' index.html = 0；grep -c '<script src=\"src/' = 5（顺序 model→biases→rules→evaluator→demo）；grep -oE 'src=\"https?://|href=\"https?://' index.html style.css 无输出；grep -c '<select' = 7"
        status: pass
      - kind: e2e
        ref: "headless Chrome --dump-dom file:///index.html：out-scenario 非空、命中规则 6 条、stderr 无 CONSOLE 报错"
        status: pass
    human_judgment: false
  - id: D2
    description: "src/ui/demo.js 渲染胶水：readInput 组装引擎输入、renderReport 三区块全 textContent 渲染（剧本逐步含反向操作与依据行、剖析区含科普/角色/见于步骤、元信息行）、change/click 即时重推演、node 环境安全加载"
    requirement: MODL-03
    verification:
      - kind: other
        ref: "grep -cE 'innerHTML 拼接/insertAdjacentHTML' src/ui/demo.js = 0；grep -c textContent = 7；grep -cE 'fetch\\(|XMLHttpRequest|new WebSocket' = 0；node -e require 输出 node-safe"
        status: pass
      - kind: e2e
        ref: "注入 driver 的页面副本 DOM 快照：initial/comboUp/comboDown 三组 JSON 快照结构与文案断言全过"
        status: pass
    human_judgment: false
  - id: D3
    description: "核心闭环端到端：首屏免操作自动推演、大涨组合 4 步含羊群效应与过度自信、大跌深亏组合 5 步含损失厌恶与追加步骤、select 变更即时无刷新更新、零页面外部网络请求、控制台无报错"
    requirement: MODL-03
    verification:
      - kind: e2e
        ref: "headless Chrome 三组 DOM 快照（step 数 4/4/5、每步含'反向操作：'与'依据：R-*'、剖析区偏差名断言、URL 不变）；netlog 与 about:blank 对照 diff：page-attributable 外部请求 NONE"
        status: pass
      - kind: other
        ref: "node test/smoke-data.js → SMOKE-DATA OK；node test/smoke-engine.js → SMOKE-ENGINE OK；grep -rE 'fetch\\(|XMLHttpRequest' src/ 无输出"
        status: pass
    human_judgment: false

duration: 8 min
completed: 2026-08-04
status: complete
---

# Phase 1 Plan 03: 最简演示页串联核心闭环 Summary

**file:// 双击即运行的最简演示页：7 个原生 select 驱动 LeekSim.engine.evaluate，全 textContent 渲染韭菜剧本（逐步反向建议 + 规则/偏差依据行）、心理剖析与元信息，无头 Chrome 端到端验证含 netlog 对照组零外部请求证据，Phase 1 五条成功标准全部落地**

## Performance

- **Duration:** 8 min
- **Started:** 2026-08-04T09:42:56Z
- **Completed:** 2026-08-04T09:50:28Z
- **Tasks:** 3
- **Files modified:** 3 (all created)

## Accomplishments

- `index.html`：唯一入口，5 个经典 script 标签按依赖序加载（model → biases → rules → evaluator → demo），7 个带 label 的原生 select（枚举值与 LABELS 一致）+ 推演按钮 + 三结果容器；零外部资源引用，file:// 双击控制台零报错
- `src/ui/demo.js`：`LeekSim.ui`（readInput/renderReport/run），动态内容 100% 经 textContent 注入（grep 机器验收：innerHTML 拼接/insertAdjacentHTML = 0，fetch/XHR/WebSocket = 0）；首屏 DOMContentLoaded 自动推演，任一 select 变更或点击按钮即时无刷新重推演；node require 安全
- 端到端闭环验证（无头 Chrome）：大涨组合 4 步剧本含 R-UP-LARGE 系列依据行与羊群效应/过度自信剖析；大跌深亏组合 5 步（含 2 条追加动作）含损失厌恶；netlog 与 about:blank 对照组 diff 证明页面外部请求为零
- 回归绿：SMOKE-DATA OK / SMOKE-ENGINE OK

## Task Commits

Each task was committed atomically:

1. **Task 1: index.html + style.css 演示页骨架** - `044cd23` (feat)
2. **Task 2: src/ui/demo.js 渲染胶水** - `56d5525` (feat)
3. **Task 3: 浏览器端到端验证 + 回归** - 无提交（纯验证任务，临时取证文件已删除，未产生仓库产物）

**Plan metadata:** 见后续 docs 提交（docs(01-03): complete ... plan）

## Files Created/Modified

- `index.html` - 演示页入口：静态骨架含 7 select（sel-trend/sel-pattern/sel-duration/sel-magnitude/sel-sentiment/sel-volume/sel-position）、btn-run、out-scenario/out-analysis/out-meta，body 末尾 5 个经典 script
- `src/ui/demo.js` - 表单读取 → evaluate → 纯 DOM 渲染；root 引导模式，`typeof document === 'undefined'` 时仅挂载命名空间（node 兼容）
- `style.css` - 最简样式：max-width 容器、剧本步骤左边框、灰色小字依据行，零外部字体

## T3 端到端验证记录（plan 验证清单逐项）

方式：系统已装 Chrome 150，采用无头 Chrome 可编程验证（`--headless=new --dump-dom --enable-logging=stderr --log-net-log`）。交互断言通过"页面副本 + 注入 driver script"完成：DOMContentLoaded 后快照渲染结果 → 程序设置 select 值并派发 change 事件 → 再快照 → 结果 JSON 写入 `<pre id="e2e-out">` 由 dump-dom 提取。临时文件验证后全部删除。

1. **首屏免操作自动推演** — 通过。初始快照：剧本 4 步（初期反应/情绪演变/末期动作/追加动作），剖析区 4 条偏差，元信息"命中规则 6 条"，全程无用户操作。
2. **上涨/单边持续/数月/大幅/亢奋/放量/空仓** — 通过。4 步剧本（3-5 区间），每步含"反向操作："段落与"依据："小字行（如 `依据：R-UP-LARGE-FINAL ｜ 偏差：过度自信、羊群效应`）；剖析区含羊群效应与过度自信（另含锚定效应），每条含 science 科普、role、"见于第 N 步"。
3. **下跌/单边持续/一年以上/大幅/恐慌/放量/深度浮亏** — 通过。5 步剧本含 2 条追加动作（M-POSITION-DEEP-LOSS、M-DURATION-LONG-DOWN）；剖析区含损失厌恶（"见于第 1、2、3、4、5 步"）。
4. **变更即时更新、无刷新** — 通过。三次快照 URL 恒为同一 file:// 地址，结果内容随 change 事件即时变化（命中规则 6 → 9 → 10 条），无整页刷新。
5. **零外部网络请求** — 通过。netlog 与 `about:blank` 对照组 diff：页面运行出现的外部 URL 全部同样出现于空白页运行（Chrome 自身时间同步/安全浏览/账户服务），**page-attributable 外部请求 = NONE**；页面 6 个资源全走 file://（不过网络栈）。代码侧佐证：`grep -oE 'src="https?://|href="https?://' index.html style.css` 无输出，`grep -rE "fetch\(|XMLHttpRequest" src/` 无输出。
6. **控制台无报错** — 通过。两次运行 stderr 均无 CONSOLE 行（无 CORS/module 类错误）。

回归：`node test/smoke-data.js` → `SMOKE-DATA OK`；`node test/smoke-engine.js` → `SMOKE-ENGINE OK`。

## ROADMAP Phase 1 成功标准验收（5 条逐条证据）

1. **输入市场变量后看到具体韭菜行为剧本（操作序列）** — 快照证据：大涨组合 4 步、大跌深亏组合 5 步，按 初期反应→情绪演变→末期动作→追加动作 排序，逐步含完整 leek 文案。
2. **每条剧本附带反向操作建议** — 每步渲染 `反向操作：…` 段落（4/4、5/5 步全有），与数据层 1:1 契约一致。
3. **每条输出标注触发的心理偏差及简要科普** — 剖析区显示偏差名 + science 学术科普（如 "Kahneman 与 Tversky 1979 年提出的前景理论…"）+ 本剧本角色 + "见于第 N 步"；每步依据行含偏差中文名。
4. **任意输出可追溯到触发规则条目** — 每步依据行显示具体 ruleIds（R-UP-LARGE-INITIAL、M-SENTIMENT-EUPHORIC、M-POSITION-DEEP-LOSS 等）与偏差名。
5. **全部逻辑浏览器本地运行，零外部 API** — netlog 对照组 diff 零页面外部请求；代码 grep 零外部引用、零 fetch/XHR。

## Decisions Made

- 缺省表单值定为 上涨/单边持续/数月/中幅/中性/平量/空仓（静态 selected 标注）：plan 未指定缺省组合，取一组有代表性的非兜底输入，保证首屏自动推演即有 4 步完整剧本
- T3 采用无头 Chrome + 注入 driver 的页面副本做交互断言 + netlog about:blank 对照组：本机无 puppeteer/jsdom，该方式零新增依赖且证据可机器复核（符合 plan"可用无头浏览器…如实记录方式与证据"）

## Deviations from Plan

None - plan executed exactly as written.

（T2 验收首轮 `grep -c textContent` = 3 未达 ≥5：将三容器清空由 replaceChildren() 改为 plan 明示允许的 textContent 置空写法，达 7 处后通过——属验收循环内即时修正，非计划偏离。）

## Issues Encountered

- Chrome `--log-net-log` 相对路径不落盘：改用 Windows 绝对路径后正常（环境问题，与产物无关）。
- netlog 初捕含 Chrome 浏览器自身服务流量（时间同步/安全浏览/账户端点）：加 about:blank 对照组 diff 后确认全部非页面请求，证据反而更强。

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Phase 1 全部 3 plan 完成，ROADMAP 5 条成功标准逐条有界面观察证据，可进入 Phase 1 验证/收尾或直接进入 Phase 2（完整表单与结果展示页）
- Phase 2 可直接复用：引擎输出契约 `{ input, scenario, analysis, meta }`、demo.js 的三区块渲染结构与 textContent 红线、LABELS 驱动的表单 option 生成方式
- 无阻塞项

## Self-Check: PASSED

- `[ -f index.html src/ui/demo.js style.css ]` 全部存在
- `git log --oneline --grep="01-03"` 含 2 个任务提交（044cd23 / 56d5525）
- T1 全部 grep 验收通过（module=0、script=5 且顺序正确、外部引用无输出、select=7、deep_loss=1、trending=1）；file:// 控制台无报错由 T3 无头 Chrome 覆盖
- T2 全部验收通过（innerHTML 拼接=0、textContent=7≥5、网络 API=0、node-safe）；select 变更即时更新由 T3 快照覆盖
- T3 验证清单 6 项逐项记录通过；双冒烟脚本 OK；ROADMAP 5 条成功标准逐条有证据
- must_haves 逐条复核通过（file:// 双击可运行、首屏自动推演、7 下拉全覆盖变更即重推演、三区块齐备含规则 id/偏差名、渲染全程 textContent、零外部资源与请求）

---
*Phase: 01-behavioral-finance-rule-engine*
*Completed: 2026-08-04*
