# Phase 2: 输入表单与结果展示 — 技术调研

**Researched:** 2026-08-04
**Status:** Complete
**依据输入:** 02-CONTEXT.md（D1-D16）、02-UI-SPEC.md（已批准）、REQUIREMENTS.md、ROADMAP.md、Phase 1 全部源码
**实测环境:** Windows + Git Bash；node v25.8.1；Chrome 与 Edge 均已安装（路径实测，见附录）

---

## 1. Standard Stack（技术选型结论）

| 领域 | 定案 | 理由 |
|------|------|------|
| UI 实现 | 原生 DOM（`createElement` + `textContent`），零框架零依赖 | 02-UI-SPEC 渲染红线；demo.js `el()` 模式已验证可行，直接沿用 |
| 表单生成 | **JS 数据驱动生成**（form.js 在 DOMContentLoaded 时由 `ENUMS` × `LABELS` 构建 7 个 select），index.html 只留挂载点 | 02-CONTEXT 锁定方向；option 文案禁止硬编码（UI-SPEC C2） |
| 结果渲染 | 渲染函数树：一个 report → `renderScenario / renderCounter / renderAnalysis / renderMeta` 四个纯渲染函数 + 总控 `renderReport` | 与引擎输出 schema（`scenario` / `analysis.biases` / `meta`）一一对应；C4-C7 组件 1:1 映射 |
| 样式 | 三个 `<link>`：`css/base.css`（tokens + 排版 + 布局）→ `css/form.css` → `css/results.css`；删除 `style.css` | UI-SPEC 锁定；多 `<link>` 在 file:// 下无构建成本 |
| 测试 | 三层：① 保留现有 node 冒烟（数据/引擎不动）② 新增 node + 手写最小 DOM stub 冒烟 ③ 无头 Chrome CDP e2e | 02-CONTEXT 测试三层方案；②③ 均已实测可行（附录） |
| Chrome 探测 | 顺序：环境变量覆盖 → 注册表 `App Paths` → 常见安装路径 → Edge 兜底 | 全部实测可用（附录 A.2） |

**node 版本事实（实测）:** v25.8.1；全局 `WebSocket` 存在（node ≥ 21 内置，本机确认 `'WebSocket' in globalThis === true`）；全局 `Event` 构造器存在（node ≥ 15），stub 测试里 `new Event('change')` 可直接用，无需自造事件对象。

---

## 2. Architecture Patterns

### 2.1 UI 分层与模块契约

```
index.html  ── 静态骨架：header(C1) / form 挂载点 / 三段结果容器(带 aria-live) / meta 行
                <script> 依赖序：data/model → data/biases → data/rules → engine/evaluator → ui/form → ui/results
src/ui/form.js     ── 表单构建、读取、重置、事件绑定、run() 编排（evaluate → render）
src/ui/results.js  ── 纯渲染：输入 engine report 对象 + 容器引用，输出 DOM；不读表单、不调引擎
```

- **form.js 持有编排，results.js 保持纯渲染**。`run()` 住 form.js（它需要读表单值）；results.js 的函数签名全部是 `(container, data)` 形态，node stub 测试可脱离表单独立调用。
- **挂载契约沿用 Phase 1**：IIFE + `var root = typeof window !== 'undefined' ? window : globalThis`，挂到 `LeekSim.ui.form` / `LeekSim.ui.results`。
- **node 兼容守卫沿用 demo.js 模式**：`if (typeof document === 'undefined') return;`——但注意这只保证"无 DOM 环境 require 不炸"；**stub 冒烟测试的做法是先装 `globalThis.document` stub 再 require**，此时守卫不触发，模块完整执行。两个新 UI 文件必须把 DOM 访问全部推迟到函数调用期（require 期不触碰 document），否则 stub 安装顺序变成隐式依赖。

### 2.2 表单生成策略（推荐：数据驱动生成）

实现要点：

- form.js 内置一张 **FIELDS 配置表**（唯一允许硬编码的地方）：
  `[{ key: 'trend', id: 'sel-trend', label: '大盘趋势', default: 'up' }, …]` ×7。
  **注意：`LeekSim.data.model.LABELS` 只覆盖枚举值的中文文案，不含字段级标签**（"大盘趋势"/"行情形态"等字段名在数据层不存在）。因此字段名硬编码在 FIELDS 表里是实现必需品，不违反"option 文案禁止硬编码"——option 的 `value` 取自 `ENUMS[key]`、文案取自 `LABELS[key][value]`，逐值生成。
- **默认值**：FIELDS 表的 `default` 即 UI-SPEC C2 锁定的 7 个值（up / trending / mid / mid / neutral / flat / none）。构建 option 后执行 `select.value = field.default` 设默认——浏览器与 stub 语义一致（见 3.2）。
- **重置**：遍历 FIELDS 重新赋值 `select.value = field.default`，然后调用一次 `run()`。不要重建 DOM。
- **事件绑定**：构建时对每个 select `addEventListener('change', run)`；「重新推演」按钮 click → `run()`；「重置」click → reset + run。首屏 boot 末尾调用一次 `run()`（首屏自动推演）。
- **可访问性**：`label.htmlFor = select.id`（或 `setAttribute('for', id)`）一一对应（UI-SPEC 硬性条款）；select 与按钮 id 用 UI-SPEC 锁定命名 `sel-{key}`。
- **readInput()** 组装引擎输入契约时注意嵌套：sentiment/volume/position 要放进 `factors: {}`（见 `evaluator.js:66-97` normalize 的输入结构），demo.js 的 `readInput` 已是正确范本，直接搬。

### 2.3 结果渲染策略（推荐：createElement/textContent 渲染函数树）

- **不推荐 innerHTML 拼接**。虽然本项目威胁模型下 XSS 面极小（7 个输入全是枚举白名单、规则文案全部静态、引擎 normalize 对非法值有兜底），但 02-UI-SPEC 已把 `createElement` + `textContent` 定为红线且 demo.js 的 `el(tag, className, text)` 帮手已验证够用——没有任何理由放松红线换一点点拼接便利。
- **C1-C7 → 渲染函数映射**：

  | 组件 | 渲染函数 | 数据源 |
  |------|---------|--------|
  | C4 剧本步骤卡 | `renderScenario(container, scenario, biasNameMap)` | `report.scenario[]`（step/stageLabel/leek/reason/ruleIds/biasIds） |
  | C5 反向建议条目 | `renderCounter(container, scenario)` | 同一 `scenario[]` 的 `step.counter`（1:1，schema 结构性保证） |
  | C6 剖析卡 | `renderAnalysis(container, biases)` | `report.analysis.biases[]` |
  | C7 meta 行 | `renderMeta(container, meta)` | `report.meta` |

  C4 与 C5 遍历同一数组但**各自独立成段**（三段线性不重复，UI-SPEC 定案，与 demo.js 把 counter 嵌进剧本卡不同）。
- **biasId → 中文名**：results.js 自建 `biasNameMap()`（数据源 `LeekSim.data.biases`，demo.js 已有实现可搬）；查不到时回退显示原始 biasId 字符串（UI-SPEC 防御规则）。
- **防御性渲染**：UI-SPEC「空态与防御性渲染规则」表全部 7 行都要落到代码分支（biases 空数组占位文案、biasIds 空不渲染 chip 行、role 空占位、relatedSteps 空不渲染、evaluate 抛异常渲染 destructive 错误条、scenario 空占位）。evaluate 调用包 try/catch——**错误条分支放 form.js 的 run()**（它持有调用点），错误条本身的渲染可以是 results.js 的一个小函数。
- **重渲染方式**：容器 `textContent = ''` 清空 → 逐节点 `appendChild` 重建（UI-SPEC 定案，同步纯函数无加载态）。
- **aria-live**：结果区容器在 index.html 静态写 `aria-live="polite"`（不需要 JS 干预）。

### 2.4 CSS 架构

- **base.css**：`:root` 声明全部 design tokens——`--color-*`（13 个，含三段色条 `--color-bar-*` 与 destructive）、`--text-*`（6 档字号刻度）、`--space-*`（7 档间距刻度），值逐字取自 UI-SPEC 表；再加 reset（`body { margin: 0 }`）、字体栈、`.container` 布局、排版基线。
- **form.css**：`.field` 网格（<560px 单列；≥560px `grid-template-columns: 1fr 1fr`，position 字段跨两列 `grid-column: 1 / -1`）、select 40px 高/16px 字号（防 iOS 缩放）、hover/focus-visible 态、C3 按钮行（主/次按钮样式）。
- **results.css**：C4/C5/C6 卡片公共规格（surface 底 + 1px border + 4px 左色条 + 6px 圆角 + 16px padding）+ 三段各自色条色（可用公共类 `.card` + 修饰类或直接三个区块类，都是手写 CSS 常规做法）、chip 样式（999px 圆角）、muted 小字行、错误条。
- **720px 居中实现模式**（移动优先）：
  ```css
  .container { padding: 0 16px; }                 /* 默认全宽 */
  @media (min-width: 752px) {
    .container { max-width: 720px; margin: 0 auto; }
  }
  ```
  断点 752 = 720 内容宽 + 2×16 padding，与 UI-SPEC 断点表一致。
- 色条用 `border-left: 4px solid var(--color-bar-scenario)` 即可，不需要伪元素。

---

## 3. Common Pitfalls

### 3.1 file:// 陷阱

- **ES Modules 在 file:// 下必炸**（CORS 拒绝 module script）——已定禁止 import/export，保持经典 script + 全局命名空间，新写的 form.js/results.js 同样遵守。
- `<link>` 相对路径在 file:// 下正常，但注意 UI-SPEC 定的 CSS 路径是 `css/base.css`（新目录），而现状是根目录 `style.css`——index.html 重写时三个 `<link>` 路径别写错。
- 脚本依赖序：data → engine → ui，form.js 依赖 results.js 的渲染函数时 **results.js 要在 form.js 之前加载**（或者 form.js 把 DOMContentLoaded 之前的调用全部推迟——推荐前者，顺序即契约）。
- `--dump-dom` / CDP 对 `file:///C:/...` URL 实测正常（附录），无需起 HTTP 服务。

### 3.2 DOM stub 保真度陷阱（核心风险）

手写 stub 必然与浏览器语义有偏差，已识别的偏差点与缓解：

| 偏差点 | 浏览器行为 | 风险 | 缓解 |
|--------|-----------|------|------|
| `select.value` | 赋不存在的值会变空串、选中项随 option 变化 | stub 存原始字符串，测不出"默认值不在 option 里"这类 bug | 实现代码只从 FIELDS.default（必在 ENUMS 内）赋值；stub 测试断言每个 select 的 value ∈ ENUMS[key] |
| `textContent = ''` | 清空所有子节点 | stub 若只置字符串不清 children，重渲染测试假阳性 | **stub 的 textContent setter 必须实现"赋值即清空 children"**，这是 stub 的关键保真点 |
| `label.htmlFor` vs `for` 属性 | 两者联动 | stub 不联动 | 实现统一用 `setAttribute('for', id)`；stub 只需 attribute 存取 |
| 事件 | `dispatchEvent(new Event('change'))` 走完整事件流 | stub 简化为同步调 listener | 足够——本项目无冒泡依赖、无 preventDefault；node 25 有全局 `Event`，测试侧写法与浏览器完全一致 |
| `getElementById` | 全局唯一 id 查找 | stub 需维护 id 注册表 | element 的 `id` setter 里注册到 document 级 map；实现代码赋值 `el.id = …` 触发 |
| querySelectorAll 选择器 | 完整 CSS 引擎 | 自实现完整选择器不现实 | **stub 只实现测试断言用到的三种简单形式**：`#id`、`.class`、`tag`，后代语义用递归遍历 children；测试断言禁止写复合选择器 |

**总推荐：手写最小 stub（约 100-150 行），不引入任何 npm 包**（jsdom 违反零依赖红线，linkedom 同理）。Stub 放 `test/helpers/dom-stub.js`，只被测试 require，不进运行时。

**stub 需覆盖的 API 清单**（从 form.js/results.js 预期实现反推，按 2.2/2.3 的实现方案）：

- `document`：`createElement(tag)`、`getElementById(id)`、`addEventListener('DOMContentLoaded', fn)`（stub 可立即调用或存起来由测试手动触发——推荐存起来手动触发，测试可控）、`querySelector/querySelectorAll`（可选，若断言都走容器引用则不需要 document 级）
- element：`tagName`、`className`、`id`（setter 注册到 id map）、`textContent`（get 聚合子树文本；set 清空 children）、`value`、`type`、`setAttribute/getAttribute`（for / aria-label / aria-live）、`appendChild`（维护 parentNode/children）、`children` / `childNodes`、`addEventListener` / `dispatchEvent`（listener map + 同步调用）、`querySelector/querySelectorAll`（`#id`/`.class`/`tag` 简单后代选择）
- **不需要**：classList（实现用 className，与 demo.js 一致）、dataset、innerHTML（**故意不实现**——实现代码若误用会直接抛错，等于白送一道红线检查）、style、removeChild

另加一道**静态红线检查**：测试脚本里用 `fs.readFileSync` 扫 `src/ui/*.js`，断言不含 `innerHTML`、`import `、`export `、`fetch(`、`XMLHttpRequest`——比 stub 行为推断更可靠地守住红线。

### 3.3 其他风险点

- **字段级标签不在数据层**（2.2 已述）：LABELS 只有枚举值文案，"大盘趋势"等字段名必须在 form.js FIELDS 表硬编码——这不是违规，但 planner 别以为能从 LABELS 里拿到。
- **counter 拆段后与 demo.js 结构不同**：C5 建议段是独立 section，与 C4 1:1 对位渲染；别顺手把 demo.js 的 renderScenario 整个搬过来（它把 counter 嵌在剧本卡里，违反 UI-SPEC C4"剧本卡片不内嵌 counter"）。
- **引擎 `flat + trending` 折叠**（evaluator.js:87-89）：用户选"震荡 + 单边持续"时引擎会静默改成 ranging，UI 不回写 select。本阶段可接受（结果仍正确），但属已知的"表单显示 ≠ 实际推演输入"小割裂，Phase 3 打磨时可考虑提示。不需要 Phase 2 处理，记录在案。
- **`selected` 属性不要用**：动态生成 option 时不要给 option 设 `selected` 属性再指望浏览器同步——统一走 `select.value = default`（浏览器与 stub 语义都简单）。
- **meta 行拼接**：`fallbackUsed` 为 true 时追加「｜ 已启用通用兜底推演」，注意 UI-SPEC 文案里 ｜ 两侧有空格，照抄 Copy Deck 原文。

---

## 4. Validation Architecture

三层，全部零 npm 依赖，node 直接可跑：

### 第 1 层：node 数据/引擎冒烟（已有，不动）

```bash
node test/smoke-data.js     # 61 断言，现状全绿
node test/smoke-engine.js   # 46 断言，现状全绿
```
Phase 2 不改数据/引擎层，这两个测试是回归底线。

### 第 2 层：node + DOM stub UI 冒烟（新增，`test/smoke-ui.js` + `test/helpers/dom-stub.js`）

运行：`node test/smoke-ui.js`

流程：装 `globalThis.document = stub` → `require` 数据/引擎/两个 UI 文件 → 手动触发 DOMContentLoaded → 断言：

- 表单结构：7 个 select 存在且 id 为 `sel-{key}`；每个 select 的 option 数 === `ENUMS[key].length`；option value 全集 === ENUMS[key]；option 文案 === LABELS 对应值；每个 select 有配对 label（`for` 属性 === id）；默认值 === FIELDS 表（up/trending/mid/mid/neutral/flat/none）
- 首屏自动推演：boot 后结果区已有 ≥3 个 `.scenario-step`、≥1 个 `.bias-card`、meta 行含「命中规则」
- 即时推演：改 `sel-trend.value = 'down'` + `dispatchEvent(new Event('change'))` → 结果区重建（断言首步 leek 文案变化 / 容器 children 数量正确）
- 重置：改乱所有值 → 触发重置 → 7 个 select 全回默认值且结果区重渲染
- C4 结构：步骤标题格式「第 N 步｜…」；依据行含「依据：R-」或「依据：FALLBACK」；biasIds 非空的步骤有 chip 行
- C5/C6 结构：建议条数 === 剧本步数；剖析卡含「见于第」关联行；「本剧本中的作用：」行恒存在
- 防御分支：直接调 results 渲染函数喂异常数据（biases: [] → 占位文案；role: '' → 占位文案；relatedSteps: [] → 无关联行）
- 静态红线：`src/ui/*.js` 源码不含 innerHTML / import / export / fetch / XMLHttpRequest

断言风格沿用现有 smoke 测试的 `check(desc, ok)` + 失败汇总退出码 1。

### 第 3 层：无头 Chrome e2e（新增，`test/e2e-chrome.js`，**已实测可行**，见附录）

运行：`node test/e2e-chrome.js`（内部 spawn Chrome + CDP over node 全局 WebSocket）

主路线（实测通过）：
1. 探测 chrome 可执行路径（附录 A.2 顺序；找不到 chrome 时降级 Edge）
2. `spawn(chrome, ['--headless=new', '--disable-gpu', '--remote-debugging-port=<port>', '--user-data-dir=<os.tmpdir()>/leeksim-e2e-<pid>', 'file:///<abs path>/index.html'])`
3. 轮询 `http://127.0.0.1:<port>/json`（node ≥ 18 全局 fetch）拿 page target 的 `webSocketDebuggerUrl`
4. 全局 `WebSocket` 连接，`Runtime.evaluate`（`returnByValue: true`）执行断言表达式：
   - 首屏：`document.querySelectorAll('#out-scenario .scenario-step').length >= 3`
   - 交互：改 select 值 + `dispatchEvent(new Event('change'))`，断言剧本内容变化且 step 数仍 ≥3
   - 重置按钮：click 后 7 个 select value 全为默认值
   - 结构：三段 section、meta 行文案、label for 关联齐全
5. `Browser.close` 或 kill 子进程，清理临时 profile 目录

降级路线（e2e 环境缺失时）：`chrome --headless=new --dump-dom file:///.../index.html`（实测通过，附录 A.1），对转储 DOM 做 grep 断言。只能覆盖"首屏自动推演 + 结构存在"，覆盖不了交互——作为 Chrome/Edge 都不可用时的最后手段（本机实测两条路线都通，降级路线主要是 CI/他机保险）。

---

## 5. 实测附录

### A.1 `--dump-dom` 实测（2026-08-04，本机）

命令：
```bash
"/c/Program Files/Google/Chrome/Application/chrome.exe" --headless=new --disable-gpu \
  --dump-dom "file:///C:/Users/victo/zsq/index.html"
```
**结果：成功**。转储 DOM 中 `#out-scenario` 含 4 个 `.scenario-step`（含 leek/counter/reason/trace-line 全文）、`#out-analysis` 含 4 个 `.bias-card`（含「见于第 N 步」）、meta 行「命中规则 6 条」——证明 file:// 下经典 script 加载、DOMContentLoaded 自动推演在无头 Chrome 全链路正常。同步渲染无需 `--virtual-time-budget`。

### A.2 Chrome/Edge 路径探测实测

- 常见路径：`C:\Program Files\Google\Chrome\Application\chrome.exe` ✓ 存在；`C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe` ✓ 存在
- 注册表（Git Bash 中注意 `//ve` 双斜杠防路径转换）：
  ```
  reg query "HKLM\SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\chrome.exe" //ve
  → C:\Program Files\Google\Chrome\Application\chrome.exe
  reg query "HKLM\SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\msedge.exe" //ve
  → C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe
  ```
- `where chrome` / `where msedge` 均无输出（不在 PATH）——**不能只靠 PATH 探测**
- node 侧探测推荐顺序：`process.env.LEEKSIM_CHROME` 覆盖 → `reg query`（child_process 同步执行）→ 常见路径 `fs.existsSync` 轮询 → Edge 同法兜底 → 都失败时打印降级提示并以退出码 0 跳过（e2e 是增强验证，不因环境缺失变红；stub 层已覆盖逻辑正确性）

### A.3 CDP 裸用实测（node v25.8.1 全局 WebSocket）

流程：chrome `--headless=new --remote-debugging-port=9333 --user-data-dir=<temp>` 启动 → `curl http://127.0.0.1:9333/json` 取 page target `webSocketDebuggerUrl` → node `new WebSocket(url)` 连接 → `Runtime.evaluate` 序列执行：

| 步骤 | 表达式 | 实测返回 |
|------|--------|---------|
| 首屏步数 | `document.querySelectorAll('#out-scenario .scenario-step').length` | `4` |
| 交互 | `s.value='down'; s.dispatchEvent(new Event('change'))` 后查首步标题与步数 | `第 1 步｜初期反应 \| steps=4`（重渲染成功，无异常） |

**结论：CDP e2e 主路线完全可行，零 npm 依赖**（node 25 全局 WebSocket + 全局 fetch + child_process）。注意 Windows 下 `--user-data-dir` 必须指向可写临时目录（headless=new 复用默认 profile 可能撞锁），测试结束 kill 子进程并清理目录——本次实测的临时 profile 已清理。

### A.4 node 环境事实

- `node --version` → `v25.8.1`
- 全局 `WebSocket`：存在（node ≥ 21 起内置，无需 `--experimental-websocket` 旗标——node 22 起默认启用）
- 全局 `Event` / `fetch`：存在（node ≥ 15 / ≥ 18）
- 现有冒烟测试用裸 `require()` + `check()` 模式，`node test/xxx.js` 直接可跑，无 package.json 依赖（仓库根无 package.json，测试即脚本）

---

## 给 planner 的一句话清单

1. UI 分层：form.js 编排（构建/读取/重置/run+try-catch），results.js 纯渲染四函数 + el() 帮手，沿用 IIFE + LeekSim 命名空间 + document 守卫。
2. 表单：FIELDS 配置表（字段名硬编码在此，option 由 ENUMS×LABELS 生成），`select.value = default` 设默认与重置，change 即时 run。
3. 渲染：createElement/textContent 红线不放松；C4/C5 同遍历 scenario 但各自成段；UI-SPEC 防御表 7 行全落地。
4. CSS：tokens 全进 base.css `:root`；三文件拆分边界 = tokens/排版/布局 | 表单网格+控件态 | 卡片+chip+错误条；720px @ 752px 断点。
5. 测试：node stub 冒烟（stub 手写，textContent setter 清空 children 是关键保真点）+ 静态红线扫描 + Chrome CDP e2e（主，实测可行）/ dump-dom grep（降级）。
6. 已知不处理项：flat+trending 引擎折叠不回写 UI（记录，Phase 3 再议）。
