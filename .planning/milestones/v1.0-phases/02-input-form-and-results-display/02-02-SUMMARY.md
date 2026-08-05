---
phase: 02-input-form-and-results-display
plan: 02
subsystem: test
tags: [zero-dependency, dom-stub, headless-chrome, cdp, websocket, redline-scan, regression-baseline]

requires: [02-01 UI 层产出（form.js/results.js 的 DOM id 契约与函数签名）]
provides:
  - test/helpers/dom-stub.js → module.exports.createDocument()（手写最小 DOM stub 工厂，只被测试 require）
  - test/smoke-ui.js → `node test/smoke-ui.js` 冒烟（83 断言：表单结构/首屏推演/即时推演/重置/C4-C7 结构/防御分支/静态红线扫描，成功末行 SMOKE-UI OK）
  - test/e2e-chrome.js → `node test/e2e-chrome.js` 无头 Chrome e2e（CDP 主路线 11 断言 + dump-dom 降级 6 断言 + 无浏览器 E2E-CHROME SKIP 退出码 0；LEEKSIM_CHROME 为浏览器路径覆盖口）
affects: [Phase 3 及以后全部 UI 改动的回归底线（三条 smoke + 一条 e2e）]

tech-stack:
  added: []
  patterns:
    - "stub 三保真点：textContent setter 赋值即清空 children / id setter 注册 document 级 id map / listener map 同步 dispatchEvent；innerHTML 故意不实现（误用即抛错，白送红线检查）"
    - "require 顺序契约：先装 globalThis.document stub + 手工搭挂载点，再 require 数据/引擎/UI，最后 _fireDOMContentLoaded() 驱动 boot()"
    - "e2e 浏览器探测序：LEEKSIM_CHROME → 注册表 App Paths（chrome→edge）→ 常见路径轮询 → 全灭则 E2E-CHROME SKIP 退出码 0"
    - "CDP 裸用：node 全局 WebSocket + 全局 fetch 轮询 /json + Runtime.evaluate(returnByValue)；随机空闲端口 + os.tmpdir 独占 profile + finally kill 进程树（taskkill /T /F 兜底）+ rmSync 重试清理"

key-files:
  created:
    - test/helpers/dom-stub.js
    - test/smoke-ui.js
    - test/e2e-chrome.js
  modified: []
  deleted: []

key-decisions:
  - "C4 依据行断言按 UI-SPEC 契约全等比对「依据：{ruleIds.join('、')}」而非 plan 原文的「含依据：R-」——引擎 ruleIds 含 M- 修饰规则，某步可仅有 M-（实测 M-POSITION-NONE），plan 断言过严与真实数据冲突；另补「至少一步含依据：R-」"
  - "e2e 交互断言去掉「首步标题变化」——stageLabel 由引擎阶段决定，改 trend 不变；改为断言 leek 文案变化 + 标题仍匹配「第 N 步｜」格式"
  - "LEEKSIM_CHROME 指向不存在路径 = 显式误配置，退出码 1；其余探测失败路径一律 E2E-CHROME SKIP 退出码 0"

patterns-established:
  - "测试断言禁止复合选择器：stub 只支持 #id/.class/tag 三种简单形式，一律先 getElementById 拿容器再 querySelectorAll('.xxx')"
  - "破坏性验证作为测试有效性的验收方式：人为注入违规（innerHTML / 错误默认值）后断言必须变红，验证后恢复"

requirements-completed: []

coverage:
  - id: T1
    description: "test/helpers/dom-stub.js 手写最小 DOM stub（三保真点 + 故意不实现 innerHTML）"
    requirement: 无（测试基建）
    verification:
      - kind: other
        ref: "node -e 三保真点脚本输出 'true true' 换行 'true'（id 注册/文本聚合/textContent 清空 children）；DOMContentLoaded 手动触发计数输出 1"
        status: pass
      - kind: other
        ref: "grep -cE 'innerHTML\\s*([+]?=)' test/helpers/dom-stub.js = 0"
        status: pass
    human_judgment: false
  - id: T2
    description: "test/smoke-ui.js 七组断言（表单结构/首屏/即时推演/重置/C4-C7/防御分支/红线扫描）"
    requirement: INPT-01
    verification:
      - kind: other
        ref: "node test/smoke-ui.js 末行 '断言计数：83 通过 / 0 失败（共 83）' + 'SMOKE-UI OK'，退出码 0（≥40 达标）"
        status: pass
      - kind: other
        ref: "破坏性验证①：results.js 注入 innerHTML 赋值后退出码 1（12 项失败）；②：form.js 默认值 up→down 后退出码 1（默认值/即时推演/重置断言变红）；均已恢复并复跑全绿（git status 仅三个新测试文件）"
        status: pass
    human_judgment: false
  - id: T3
    description: "test/e2e-chrome.js CDP 主路线 + dump-dom 降级 + SKIP 分支 + 回归三件套"
    requirement: UI-02
    verification:
      - kind: other
        ref: "node test/e2e-chrome.js 本机真实 Chrome（注册表探测）：11 通过 / 0 失败，末行 E2E-CHROME OK，退出码 0；交互（change 即时重推演）与重置在真实浏览器实证"
        status: pass
      - kind: other
        ref: "强制 CDP 失败（临时注入 throw）实测降级路线：dump-dom 6 断言全过并打印 'dump-dom fallback: 交互断言未覆盖'，退出码 0，已恢复"
        status: pass
      - kind: other
        ref: "进程卫生：两次执行后 os.tmpdir() 无 leeksim-e2e-* 残留、无持有该 profile 的 chrome 进程（powershell Win32_Process 计数 0）；LEEKSIM_CHROME=/nonexistent 退出码 1 显式报错；E2E-CHROME SKIP 分支 grep 可见（e2e-chrome.js:289）"
        status: pass
      - kind: other
        ref: "回归三件套：node test/smoke-data.js / smoke-engine.js / smoke-ui.js 退出码均 0（SMOKE-DATA/SMOKE-ENGINE/SMOKE-UI OK）"
        status: pass
    human_judgment: false

duration: ~25 min
completed: 2026-08-04
status: complete
---

# Phase 2 Plan 02: 测试三层——DOM stub 冒烟、静态红线扫描与无头 Chrome e2e Summary

**手写 150 行零依赖 DOM stub（三保真点 + innerHTML 故意不实现）撑起 83 断言 node UI 冒烟，node 全局 WebSocket/fetch 裸用 CDP 在真实无头 Chrome 实证即时重推演与重置（11 断言），dump-dom 降级路线实测可用，无浏览器优雅 SKIP，红线扫描与默认值断言经破坏性验证证明真实有效，基线冒烟零回归**

## Performance

- **Duration:** ~25 min
- **Completed:** 2026-08-04
- **Tasks:** 3 (T1-T3)
- **Files modified:** 3（3 created / 0 modified / 0 deleted）

## Accomplishments

- `test/helpers/dom-stub.js`：CommonJS 工厂 `createDocument()`；element stub 覆盖 tagName/className/id（setter 注册 document 级 id map）/value/type/textContent（get 递归聚合、set 清空 children）/setAttribute/getAttribute/appendChild/children/parentNode/addEventListener/dispatchEvent（同步）/querySelector[All]（#id/.class/tag 三种简单后代选择）；document stub 含 createElement/getElementById/addEventListener（DOMContentLoaded 存回调）/_fireDOMContentLoaded/body；**故意不实现** innerHTML/classList/dataset/style/removeChild
- `test/smoke-ui.js`：83 断言七组——(1) 表单结构 44 条（7 select 存在/option 数=value 全集=文案 对齐 ENUMS×LABELS/label for 关联/默认值/btn 文案）(2) 首屏自动推演 (3) 即时推演（change 后首卡节点换新 + leek 文案变化 + 步数 ≥3，成功标准 5 stub 侧实证）(4) 重置回默认 + 重渲染 (5) C4-C7 结构契约（依据行与引擎输出逐步全等）(6) 防御分支直喂异常数据 5 条 (7) 静态红线扫描 12 条（form.js/results.js × innerHTML/insertAdjacentHTML/import/export/fetch/XHR）
- `test/e2e-chrome.js`：CDP 主路线 11 断言（首屏/1:1/交互/重置/结构契约），真实 Chrome 注册表探测命中；dump-dom 降级 6 断言（强制失败实测走通）；LEEKSIM_CHROME 覆盖口 + 误配置退出码 1；无浏览器 E2E-CHROME SKIP 退出码 0
- 进程卫生：随机空闲端口 + `os.tmpdir()/leeksim-e2e-<pid>` 独占 profile + finally 杀进程树（exit 事件 + taskkill /T /F 兜底 + 500ms 句柄释放等待 + rmSync 10 次重试）——两次实跑后零残留零僵尸进程
- 破坏性验证：innerHTML 注入 → 12 项变红；默认值改错 → 3 项变红；均恢复复绿

## Task Commits

单提交原子落地（见下 Commit 段）。

## Files Created/Modified

- `test/helpers/dom-stub.js`（新建）→ `module.exports.createDocument()`
- `test/smoke-ui.js`（新建，`node test/smoke-ui.js`）
- `test/e2e-chrome.js`（新建，`node test/e2e-chrome.js`；`LEEKSIM_CHROME` 环境变量覆盖口）

## Decisions Made

- 依据行断言全等化与 e2e 标题断言修正：见 frontmatter key-decisions 前两条（均为 plan 断言与真实引擎数据/行为的冲突修正，src 未动）
- 环境变量显式误配置（LEEKSIM_CHROME 指向不存在路径）退出码 1 而非 SKIP——用户显式指定的路径错了应当响亮失败，与"探测不到浏览器"区分

## Deviations from Plan

1. **C4 依据行断言改写**：plan T2 原文「依据行含『依据：R-』或『依据：FALLBACK』」，实测引擎 ruleIds 含 M- 修饰规则且第 4 步仅 `M-POSITION-NONE`（引擎正常行为，Phase 1 设计：无 slot 的 modifier 合并进步骤）。按 UI-SPEC 契约改为逐步全等比对「依据：{ruleIds.join('、')}」（更强），另补「至少一步含依据：R-」。
2. **e2e 交互断言去掉「首步标题变化」**：plan T3 原文要求标题与 leek 文案均变化，实测 stageLabel（初期反应等）由引擎阶段决定，改 trend 不变标题。改为断言 leek 文案变化 + 标题仍匹配 /^第 \d+ 步｜/。
3. **profile 清理加强**：初版 proc.kill 后立即 rmSync 在 Windows 撞 EPERM（chrome 子进程文件锁未释放），改为等 exit 事件 + taskkill /T /F 杀进程树 + 500ms 等待 + rmSync maxRetries 10——实跑验证零残留。

## Issues Encountered

- 上述三条偏差（依据行/标题断言、EPERM 清理），均已当场解决并复跑验证，无阻塞。

## User Setup Required

None - `node test/smoke-ui.js` / `node test/e2e-chrome.js` 直接可跑；无浏览器机器上 e2e 自动 SKIP 不阻塞。

## Next Phase Readiness

- Phase 3 及以后 UI 改动回归底线：`node test/smoke-data.js && node test/smoke-engine.js && node test/smoke-ui.js && node test/e2e-chrome.js`
- stub 新增 API 需求（如 classList）出现时需同步扩 dom-stub.js 并补保真点断言
- 遗留观察项（非 bug，未改 src）：引擎 ruleIds 中 M- 修饰规则单独构成某步依据（如「依据：M-POSITION-NONE」），展示层如实渲染；`flat + trending` 引擎折叠不回写 select（02-RESEARCH 3.3 已记录在案）
- 无阻塞项

## Self-Check: PASSED

- `[ -f test/helpers/dom-stub.js test/smoke-ui.js test/e2e-chrome.js ]` 全部存在
- 全部任务级 acceptance_criteria 逐条真实执行通过（T1 3 项 / T2 4 项含破坏性验证 / T3 4 项含降级路线实测与残留检查）
- plan 级 must_haves 6 条全部有验证证据；三条 smoke + 一条 e2e 构成回归底线；零 npm 依赖零 package.json

---
*Phase: 02-input-form-and-results-display*
*Completed: 2026-08-04*
