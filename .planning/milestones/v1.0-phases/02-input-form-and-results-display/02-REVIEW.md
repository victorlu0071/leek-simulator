# Phase 2 Deep Code Review — 输入表单与结果展示

**Reviewer:** gsd-code-reviewer（deep）
**范围:** `git diff 6a5236f..HEAD`（src/ui/form.js、src/ui/results.js、index.html、css/*.css、test/helpers/dom-stub.js、test/smoke-ui.js、test/e2e-chrome.js；删除 src/ui/demo.js、style.css）
**基准:** 02-UI-SPEC.md / 02-CONTEXT.md / 02-01-PLAN.md / 02-02-PLAN.md（threat_model）/ Phase 1 接口（evaluator.js、model.js、rules.js、biases.js）

## Verdict: ISSUES FOUND

无 CRITICAL；1 条 WARNING（e2e 降级路径可静默放行核心交互断言）；8 条 INFO（stub 保真盲区、测试微缺口、防御缺口）。功能实现本身未检出正确性 bug，红线（innerHTML / import / export / fetch / 外链）零命中，UI-SPEC token 与 Copy Deck 逐字落地核验通过。

## 验证证据（本机实跑）

| 命令 | 结果 |
|------|------|
| `node test/smoke-ui.js` | 83/83 PASS，SMOKE-UI OK |
| `node test/smoke-data.js` | SMOKE-DATA OK |
| `node test/smoke-engine.js` | SMOKE-ENGINE OK |
| `node test/e2e-chrome.js` | 真实 Chrome 注册表探测命中，CDP 主路线 11/11 PASS，E2E-CHROME OK |

## 发现列表

### WARNING

- **W-01 e2e 降级路径静默放行交互断言 + freePort TOCTOU 竞态** — `test/e2e-chrome.js:83-92, 294-304`
  `freePort()` 先占用再释放端口，chrome 在之后某时刻才绑定，窗口期内端口可被其他进程抢走；此时 `waitForPageTarget` 15s 超时 → `runCDP` 抛出 → 降级 `runDumpDom`。dump-dom 只覆盖首屏与结构存在，**交互断言（change 即时重推演，即 ROADMAP 成功标准 5 的唯一真实浏览器实证）与重置断言完全未执行**，而最终仍打印 `E2E-CHROME OK`、退出码 0。降级事实虽有 console 提示，但不计入 `failures`，CI/回归场景下核心标准可无验证放行。
  最小修复：降级路径跑完后在汇总处显式计数（如 `degraded = true`，末行输出 `E2E-CHROME OK (dump-dom 降级，交互断言未覆盖)`，或以退出码 2 区分）；端口竞态可在 spawn 前紧邻取端口、或对 CDP 路线做一次换端口重试。

### INFO

- **I-01 e2e 重置断言对 sel-position 空转** — `test/e2e-chrome.js:227`
  「改乱」逻辑取 `options[length-1].value`，而 sel-position 末位 option 恰为 `'none'`（即默认值），该字段从未被真正改动，`reset()` 若对它失效此断言依旧绿。smoke-ui 断言组 (4) 已用「末位==默认则取首位」逻辑覆盖同一行为，故整体不丢覆盖；建议 e2e 对齐该逻辑补齐单点盲区。
- **I-02 stub `textContent` 清空不注销 idMap / appendChild 不摘旧父** — `test/helpers/dom-stub.js:84-91, 98-102`
  浏览器中 `textContent=''` 会移除子树，`getElementById` 不再命中；stub 清空 `children` 但后代已注册的 id 仍留在 `idMap`，重渲染后可返回游离节点（当前用例的被渲染子树均无 id，未触发；未来给动态节点加 id 即产生假阳性）。`appendChild` 同样不从旧父节点摘除（浏览器会移动节点），当前无 reparent 用例。属已知取舍，建议在头注释「故意不实现/分歧清单」中补记这两条。
- **I-03 stub select.value 无 option 集合校验** — `test/helpers/dom-stub.js:53`
  stub 的 `value` 是普通属性，任意赋值都成立；浏览器中对 select 赋不在 option 集合内的值会得到 `''`。即 `FIELDS.def ∉ ENUMS[key]` 的不一致 stub 层测不出（浏览器首屏即破）。已由 e2e 默认值断言覆盖兜底；低成本加固：smoke-ui 断言组 (1) 增一条 `DEFAULTS[key] ∈ ENUMS[key]`。
- **I-04 红线扫描正则盲区与注释脆性** — `test/smoke-ui.js:177-184`
  `/(^|\s)import\s/m` 不匹配 `import(`（动态导入）与 `import{`/`export{`（无空格解构写法）；同时正则会命中注释正文（当前两文件头注释恰以「import/export。」「ES 模块语法」措辞避开 `\s`，属侥幸），未来注释出现 `import ` 即误报。建议词边界收紧（如 `/\bimport\s*[\({'"]/`）或扫描前剥离注释。
- **I-05 CDP 连接与应答无超时** — `test/e2e-chrome.js:139-171`
  `connectCDP` 的 `open` 事件不触发且无 `error` 事件时 Promise 永不 settle；`send()` 的 pending 应答亦无超时。chrome 僵死场景脚本无限挂起（仅靠外层人工/CI 超时兜底）。建议给 connect 与 send 各加一个 10s 超时 reject。
- **I-06 run() catch 分支假定容器非 null** — `src/ui/form.js:126-132`
  catch 内直接 `containers.scenario.textContent = ''`，若挂载点缺失（index.html 契约被破坏），catch 自身抛 TypeError，错误条无法呈现——错误处理路径本身不防御。index.html 契约当前保证四容器存在，纯理论缺口；如需加固可先判空。
- **I-07 out-meta 无 aria-live** — `index.html:38`
  meta 行每次 run() 都更新（`renderMeta` 直写 textContent），但三个结果容器均有 `aria-live="polite"` 而 out-meta 没有，屏幕阅读器不播报命中规则数/兜底状态变化。UI-SPEC 可访问性表未对 C7 硬性要求，列为改进项：`aria-live="polite"` 加上即可。
- **I-08 smoke-ui 死变量** — `test/smoke-ui.js:54`
  `var form = LeekSim.ui.form;` 声明后全文未使用（结构断言均走 `document.getElementById` 与 `results`）。删除即可。

## 逐维度结论

1. **正确性**：未检出 bug。change/click 均同步调用 `run()`，引擎为同步纯函数，无异步竞态窗口；`renderReport` 与 catch 分支均先清空四容器再重建，无 DOM 状态泄漏；默认值统一走 `select.value = def` 且 7 项 def 均 ∈ ENUMS（e2e 实证）；`reset()` 不重建 DOM、重置后手动触发 `run()` 语义正确；`evaluate` throw 路径（如 model 未加载）被 try/catch 捕获并渲染错误条，文案与 UI-SPEC 逐字一致。防御分支（空 scenario / 空 biases / 空 role / 空 relatedSteps / biasId 查名回退）全部实现且被 smoke 断言组 (6) 覆盖。
2. **安全**：动态内容注入面 100% 经 `createElement` + `textContent`，两 UI 文件红线扫描（innerHTML/insertAdjacentHTML/import/export/fetch/XHR）零命中；输入值经引擎 `normalize` 白名单折叠，注入面仅限作者控制的静态文案（threat_model 已评估为低）。e2e 使用独占临时 profile（`os.tmpdir()/leeksim-e2e-<pid>`）、随机空闲端口、finally 中 SIGKILL + taskkill /T /F 杀进程树并带重试清理 profile，进程与临时资源卫生合格。残余为 W-01（端口竞态）与 I-05（无超时挂起），均为健壮性而非安全漏洞。
3. **契约一致性**：CSS 三文件 token 值与 UI-SPEC 逐项核对一致（色板 12 项、字号 6 档、间距 7 档、40px 触控高、560/752 断点、focus-visible 2px+2px outline、accent 保留清单无越界使用、destructive 仅错误条一处）；Copy Deck 逐字核验通过（「重新推演」「重置为默认值」「第 N 步｜」「依据：」「对应第 N 步」「反向操作：」「本剧本中的作用：」「见于第 N 步」「命中规则 N 条」「｜ 已启用通用兜底推演」及三条防御/错误文案）；label for/id 一一关联、section aria-label、h1→h2 层级、`lang="zh-CN"` 均落地。与 evaluator 输出字段名级对接正确（`scenario[].step/stageLabel/leek/counter/reason/ruleIds/biasIds`、`analysis.biases[].name/science/role/relatedSteps`、`meta.matchedRuleCount/fallbackUsed`）。唯一缺口：I-07（C7 aria-live，SPEC 未硬性要求）。
4. **测试质量**：stub 四个声明保真点（textContent 清子树、id 注册、同步 listener、三种简单选择器）实现正确，「故意不实现 innerHTML」确为白送的红线检查；残余盲区为 I-02/I-03（均已由 e2e 层交叉覆盖，无现行假绿）。断言整体收紧良好（依据行与引擎输出全等比对、option 值全集比对），可假绿处为 I-01（e2e 重置单字段空转）。flake 风险集中于 W-01 与 I-05。
5. **代码质量**：无实质死代码（I-08 为测试内一处死变量）；`el()` 帮手在 form.js/results.js 各定义一份属项目既定模式（沿用 demo.js），不构成需报告的重复；两 UI 文件注释密度与 Phase 1 风格一致，职责分离（构建/读取/重置 vs 纯渲染）干净。

## 处置建议

W-01 建议在本阶段收口前修（改动限于 e2e 汇总输出与一次重试，~15 行）；I-01～I-05 可一并顺手修（均 ≤5 行）；I-06～I-08 可留 Phase 3 打磨。均不阻塞 Phase 2 功能验收。

---

# 复审轮 2/3（修复后复核，commit a7cd411）

**Reviewer:** gsd-code-reviewer（复审）
**Verdict: ISSUES FOUND（仅 1 条新 INFO，非阻塞；W-01 与 I-01~I-05 修复全部核验通过）**

## 逐条核对（行号证据）

- **W-01 fixed ✓** — `test/e2e-chrome.js:322-349`：CDP 失败换端口重试一次（327-329），仍失败降级 dump-dom 并置 `degraded=true`（332-333），末行 `E2E-CHROME DEGRADED` + 退出码 2（346-349），与全绿 OK/0 区分；头注释 10-11 行同步。语义闭环正确。
- **I-01 fixed ✓** — `test/e2e-chrome.js:255`：重置改乱逻辑改为「末位==默认则取首位」`(last===defs[i])?s.options[0].value:last`，与 smoke-ui 断言组 (4)（`test/smoke-ui.js:114`）对齐，sel-position 空转消除。
- **I-02 fixed ✓** — `test/helpers/dom-stub.js:53-62`（`unregisterSubtree` 递归注销 id + 清 parentNode）、`99-105`（textContent setter 调用之）、`132-143`（appendChild 先摘旧父）。探针实证：清空后 getElementById 子孙均返回 null，reparent 后旧父 children=0。
- **I-03 fixed ✓** — `test/helpers/dom-stub.js:108-125`：SELECT value accessor 校验 option 集合，非法值置 `''`。探针实证：赋 `'zzz'` → `''`，赋合法值正常。
- **I-04 fixed ✓** — `test/smoke-ui.js:177-207`：按行扫描跳过 `//`/`/*`/`*` 开头注释行；正则收紧覆盖 `import(`、`import{`、`export{`、`export *`、裸 specifier，不误伤 `important`/`exporter`。13/14 探针样例符合预期（1 例 MISS 见 N-01）。
- **I-05 fixed ✓** — `test/e2e-chrome.js:141,147-153`（connect 10s 超时 reject）、`164-169`（send 每条 pending 10s 超时，message 回调 clearTimeout 183 行）。超时抛错经 main() 走重试/降级，无挂起路径。
- **I-06 / I-07 / I-08 deferred，未被误改 ✓** — `src/ui/form.js:126-132` catch 分支原样；`index.html:38` out-meta 仍无 aria-live；`test/smoke-ui.js:54` 死变量 `var form` 仍在。

## 验证证据（本机实跑，复审轮）

| 命令 | 退出码 | 结果 |
|------|--------|------|
| `node test/smoke-data.js` | 0 | SMOKE-DATA OK |
| `node test/smoke-engine.js` | 0 | SMOKE-ENGINE OK |
| `node test/smoke-ui.js` | 0 | 83/83 PASS，SMOKE-UI OK |
| `node test/e2e-chrome.js` | 0 | CDP 主路线 11/11 PASS，E2E-CHROME OK |

## 探针结果（node -e 内联，零文件写入）

1. 红线正则 14 样例自检：13 OK；**`import * as ns from 'x'`（namespace import）漏检**。
2. stub 探针：textContent 清空注销子孙 id ✓、appendChild reparent ✓、select.value 非法置空 ✓。

## 新发现

- **N-01（INFO）红线 import 正则漏 namespace import** — `test/smoke-ui.js:182`
  `\bimport(?:\s*[\({'"]|\s+[A-Za-z_$])` 的 `\s+` 分支字符集不含 `*`，`import * as ns from 'x'` 为合法 ES 模块写法但不命中（假绿）。上一轮旧正则同样漏，修复收紧时未补齐。最小修复：字符集加 `*`，即 `\s+[A-Za-z_$*]`。两被扫文件为项目手写源码、本就无 ES 模块语法，属纵深防御盲区，不阻塞验收。

## 复审结论

W-01 与 I-01~I-05 修复落地正确、无回归、无新引入健壮性问题（端口重试/超时逻辑闭环，stub 注销语义与浏览器对齐）；I-06~I-08 按记录 deferred 且未被误改。新增 N-01（INFO）建议与 I-06~I-08 一并留 Phase 3 处理（1 字符改动）。**功能与测试体系可验收。**
