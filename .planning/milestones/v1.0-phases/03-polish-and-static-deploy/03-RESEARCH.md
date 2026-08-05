# Phase 3: 打磨与静态部署 - Research

**Researched:** 2026-08-04
**Researcher:** gsd-phase-researcher
**Status:** Complete

> 依据：03-CONTEXT.md 锁定决策、03-UI-SPEC.md（D1-D8）、STATE.md Deferred Items、现状源码逐行核实 + 本机实测。

---

## Standard Stack

本 phase 不引入任何新技术/依赖。栈即现状：

- **纯静态单页**：`index.html` + `css/{base,form,results}.css` + 经典 script 全局命名空间 `window.LeekSim`（src/data → src/engine → src/ui 加载序即契约）。file:// 直跑是既有架构定案（Phase 1 决策），GitHub Pages 部署不改变这一点。
- **托管平台：GitHub Pages（project site，branch source）**。官方定案事实（[About GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/about-github-pages)）：
  - project site 默认地址 `http(s)://<owner>.github.io/<repositoryname>/`（子路径，见 Architecture Patterns 兼容性核实）。
  - 免费层仅 public repo 可用 Pages——与 03-CONTEXT「建公开 repo」决策一致，无冲突。
  - Source 可选「Deploy from a branch」→ branch + `/(root)` 或 `/docs`（[Configuring a publishing source](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)）。**推荐 branch=main、/(root)**。
- **push 凭据：Git Credential Manager 已就绪（本机实测）**。`git config --system --list` 实测输出含 `credential.helper=manager`，且 `C:/Program Files/Git/mingw64/bin/git-credential-manager` 存在。首次 `git push` 会弹 GCM 的 OAuth 浏览器窗口走 github.com 授权流——**凭据全程在用户浏览器/Windows 凭据管理器，agent 不接触 token**。这正是 03-CONTEXT「凭据全程在你浏览器」的落地路径。注意 `git config --global credential.helper` 为空是正常现象（配置在 system 级），不要被误导去改配置。
- **测试基建沿用四层**：smoke-data（61）/ smoke-engine（46）/ smoke-ui（83）/ e2e-chrome（11），全部 node 直跑零依赖；本 phase 只增量扩展，不改框架。

## Architecture Patterns

### 1. 子路径兼容性：双兼容成立，无坑（已核实源码）

project site 部署在 `/<repo>/` 子路径下。逐行核实 `index.html`：

- `index.html:7-9` 三个 CSS：`<link rel="stylesheet" href="css/base.css">` 等——**全部相对路径，无 `/` 前缀**。
- `index.html:41-46` 六个 script src（`src/data/model.js` … `src/ui/form.js`）——**全部相对路径**。
- 红线测试（smoke-ui.js:179-186）强制无 `fetch(`/XHR/外链，引擎零网络（evaluator.js 头注释）。站内无任何绝对 URL 引用。

结论：`css/…`/`src/…` 相对引用在 `https://<owner>.github.io/<repo>/index.html` 下解析为 `https://<owner>.github.io/<repo>/css/…`，与 file:// 下行为一致。**file:// 与 Pages 子路径双兼容，无需任何路径改造**。唯一注意点：新增 favicon link（D3）是 data: URI、meta 无 URL，同样无路径问题——保持「一切相对或 data:」纪律即可。

### 2. 部署物边界：推荐 root serve 一切从简 + `.nojekyll`

三方案评估：

| 方案 | 评估 |
|------|------|
| **A. root serve + `.nojekyll`（推荐）** | Pages 从 main `/root` serve。加空文件 `.nojekyll` 跳过 Jekyll 构建：站点是纯静态、无 `_` 前缀目录、无 front matter，Jekyll 只会增加构建时延与失败面，跳过它行为最确定。test/ 与 .planning/ 会被一并 serve——**但 repo 本来就是公开的，任何人都能通过 GitHub repo 页面读到这两个目录，Pages 多 serve 一份不增加任何暴露面**（.planning 为规划文档无密钥；test/ 为纯测试脚本，已核实无凭据）。 |
| B. gh-pages 分支只放站点文件 | 需维护第二分支 + 拷文件脚本，收益只是把「公开 repo 里本来就公开的文件」从 Pages URL 里藏起来——零安全收益，复杂度实打实。**否决**。 |
| C. 不加 `.nojekyll` | Jekyll 默认构建对纯静态站通常也能过，但引入了无收益的构建环节与潜在失败模式（如误把某文件当 front matter 处理）。**否决，用 A**。 |

推荐落点：仓库根新建空文件 `.nojekyll`，Settings → Pages → Source = Deploy from a branch / main / (root)。

### 3. 回写方案（form.js 最小改法，落点已定位）

现状 `src/ui/form.js:121-133` 的 `run()`：

```js
function run() {
  var containers = getContainers();
  var results = LeekSim.ui.results;
  try {
    results.renderReport(containers, LeekSim.engine.evaluate(readInput()));  // :125
  } catch (err) { ... }
}
```

`evaluate` 返回值已含规范化 input（evaluator.js:264-275：`{ trend, pattern, duration, magnitude, factors: { sentiment, volume, position } }`），与 FIELDS（form.js:23-31）七键一一对应。最小改法：`:125` 拆开为「先存结果、回写、再渲染」三步，新增一个 ~8 行的私有函数：

```js
// run() 内：
var report = LeekSim.engine.evaluate(readInput());
syncSelects(report.input);   // 回写：所见即所得
results.renderReport(containers, report);

// 新增：
function syncSelects(input) {
  for (var i = 0; i < FIELDS.length; i++) {
    var key = FIELDS[i].key;
    var v = hasOwn(input, key) ? input[key] : input.factors[key]; // 前 4 键顶层，后 3 键 factors
    var node = document.getElementById(FIELDS[i].id);
    if (node) { node.value = v; }
  }
}
```

（`hasOwn` 可内联为 `input[key] !== undefined` 判断；normalize 保证七键恒存在，factors 三键走 else 分支即可。）

**事件循环核实——不会循环**：浏览器语义下程序化 `select.value = x` **不触发 change 事件**（change 仅由用户交互派发）；stub 同样不触发（dom-stub.js:108-122 的 value setter 只做 option 集合校验与置值，注释明确对齐浏览器语义）。因此回写静默、无递归，无需加「回写中」标志位。D6 已定案无视觉反馈，与此一致。

### 4. e2e LEEKSIM_URL 扩展（最小改造，落点已定位）

现状 `test/e2e-chrome.js:30`：

```js
var INDEX_URL = 'file:///' + path.resolve(__dirname, '..', 'index.html').replace(/\\/g, '/');
```

**最小改法：一行改为 `process.env.LEEKSIM_URL ||` 兜底**：

```js
var INDEX_URL = process.env.LEEKSIM_URL ||
  ('file:///' + path.resolve(__dirname, '..', 'index.html').replace(/\\/g, '/'));
```

**无需跳过任何断言**：逐条核实 11 条 CDP 断言（:237-269）与 dump-dom 断言（:294-302），全部是 DOM 结构/交互断言，无一条 file 协议特有。INDEX_URL 同时是 spawn 参数（:218）与 dump-dom 参数（:292），http(s) URL 透传即可。

对线上 URL 跑 CDP 的注意事项：

- 新增网络依赖：Pages 首次部署有传播延迟（官方通常数分钟内；runbook 里先 curl 探活再跑 e2e）。
- 建议顺手在输出头部打印 `目标 URL：' + INDEX_URL`（一行），让日志可区分本地/线上跑——属最小增益，可选。
- 不追加 `--allow-file-access-from-files` 等 flag，现有 flag 对 http(s) 完全够用。

## Common Pitfalls

1. **810 是算错的：实际组合数是 2430。** 03-CONTEXT 写「3×2×3×3×3×3×5=810」，但 3×2×3×3×3×3×5 **= 2430**（实测 ENUMS 长度 3/2/3/3/3/3/5 确认，全遍历计数 2430）。遍历测试应按 2430 设计与断言计数，别拿 810 当期望值硬编码——这是规划期必须纠正的数字。
2. **meta CSP 会同时卡死 frame-busting 和 favicon**：`default-src 'self'` 会拦掉 D5 的内联 `<script>`（script-src 无 'unsafe-inline' 时内联脚本被阻断）和 D3 的 `data:` favicon（img-src 不含 `data:` 时被阻断）。见 Security 节的推荐指令集；**上线后必须跑一次 e2e 复验渲染未被 CSP 打挂**（LEEKSIM_URL 机制正好覆盖）。
3. **`frame-ancestors` 写在 `<meta>` 里无效**（官方明确，见 Security 节）；不要把它塞进 meta CSP 假装有 XFO 等效——点击劫持兜底只有 D5 的 frame-busting 脚本一条路。
4. **GCM OAuth 弹窗是 OS/浏览器级交互，WebBridge 点不动**：push 触发的授权窗口需要用户本人点。Runbook 必须把「等用户完成授权弹窗」列为显式步骤，agent 不得假定 push 一次成功。
5. **github.com/new 建 repo 时不要勾 README/.gitignore/License 初始化**：初始化会产生首个 commit，与本地已有历史的 push 冲突（需 pull --rebase/force）。建**空 repo** 再 push 最干净。
6. **Pages 从 root serve 时 `.nojekyll` 缺失的隐性成本**：不报错但多走 Jekyll 构建，部署耗时与失败面上升；加上它（空文件）一次了断。
7. **回写不要画蛇添足加 dispatchEvent(new Event('change'))**：加了才会制造 run() 递归循环（浏览器与 stub 都会同步派发）。静默赋值即正确。

## Validation Architecture

新增/改造全部落在既有四层测试体系内，命令不变（node 直跑、零依赖）：

### A. 新增 `test/smoke-combinations.js`（组合遍历，**推荐新文件**而非扩展 smoke-engine）

理由：smoke-engine.js 是「5 典型组合 + 契约断言 + 注入探针」的语义层测试（46 断言），组合遍历是暴力兜底层，关注点不同、断言粒度不同（遍历只打汇总行，否则 2430×N 行输出刷屏）；失败定位方式也不同（遍历失败打印组合 key）。独立文件保持两者各自可读。

设计（全部实测可行）：

- 遍历 `model.ENUMS` 七维笛卡尔积（**2430 组合**，见 Pitfalls 1），node 层只跑 `evaluate`，不跑渲染（CONTEXT 已定案）。
- 每组断言（失败时打印组合）：① 不抛错；② `scenario.length` 3-5；③ 每步 leek/counter/reason 非空字符串、step 编号 1 连续；④ 全部 biasId 在偏差库内；⑤ meta.matchedRuleCount 与重算一致（可选，smoke-engine 已覆盖同语义）。
- 确定性：同一输入两次 `evaluate` JSON 全等——对全量 2430 跑也廉价（见实测附录，毫秒级）。
- 末行协议与既有文件对齐：全过打印 `SMOKE-COMBINATIONS OK` 退出码 0，失败打印组合明细退出码 1。
- 汇总行打印组合总数（2430）与耗时，让「遍历全量」本身成为可核对证据。

### B. 渲染层组合抽查：**推荐补，放 smoke-ui.js 增量断言组**

「渲染不空白」是成功标准 2 的硬证据，node 层遍历只证引擎不空。stub 层成本极低：从 2430 中**确定性抽 10 组合**（如按索引等距取样，覆盖各 trend/pattern/position 极值 + flat+trending 折叠组），直喂 `results.renderReport(containers, report)`，断言三个结果容器 textContent 非空。e2e 保留现状代表性组合不动（CONTEXT 已定案）。这是 cheap 的直接证据，**推荐做**。

### C. 遗留项收口落点（全部逐行核实）

| 项 | 落点 | 精确修法 |
|----|------|----------|
| N-01 | `test/smoke-ui.js:182` | import 正则 `/\bimport(?:\s*[\({'"]|\s+[A-Za-z_$])/` → **`/\bimport(?:\s*[\({'"]|\s*\*|\s+[A-Za-z_$])/`**（加 `\s*\*` 分支）。实测：`import * as ns from 'x'` 旧=false→新=true；`import {a}`/默认导入/副作用导入/动态导入原命中保持；`importing = 2` 不误报（`\b` + 后续分支均不命中）；注释行本就由 `hitsCodeLine`（:188-200）跳过。export 侧 `:183` 已含 `\s*[{*]`，`export * from` 无漏检，不动。 |
| I-06 | `src/ui/form.js:126-131`（run 的 catch 分支） | catch 内四行 `containers.X.textContent = ''` 与 `renderError(containers.scenario)` 在容器缺失时自身抛 TypeError。最小守卫：`if (containers.scenario)` 包整个 catch 体（或逐容器判空）——容器全缺时静默吞掉已无更多可做的兜底。 |
| I-07 | `index.html:38` | `<div id="out-meta" class="meta-line">` → 加 `aria-live="polite"`（D7 逐字已定）。 |
| I-08 | `test/smoke-ui.js:54` | `var form = LeekSim.ui.form;` **删除整行**。实测全文检索：`form.FIELDS/buildForm/readInput/reset/run/boot` 零调用，其余 `form` 词面命中均为注释/`form-root`/require 路径，确为死变量。 |
| W1/W2 + I1/I3 | css/results.css、css/base.css、results.js:107、form.css:53/75 | 03-UI-SPEC D1/D8 已给出逐字规格，executor 照单执行，无调研缺口。 |

### D. 上线后复验

`LEEKSIM_URL=https://<owner>.github.io/<repo>/ node test/e2e-chrome.js`（改造见 Architecture Patterns 4）。11 条断言全 URL 无关，线上跑绿即完成「公开 URL 打开即用」的机器验证；配合 WebBridge 截图做一轮移动端/桌面端人工目检（成功标准 3）。

## 安全头收口（AR-2-01 素材，供 03-SECURITY.md 直接引用）

**前提定案**：GitHub Pages 不支持自定义响应头（官方文档无此能力，platform 限制），ASVS 要求项全部走 JS/meta 降级或如实记残余。

### meta / JS 能做的（有效，已核实官方文档）

1. **frame-busting（D5 已定案）**：`<script>if (self !== top) { top.location = self.location.href; }</script>`。是点击劫持**唯一**可用兜底——因为：
2. **`frame-ancestors` 在 `<meta>` 中无效**（[MDN frame-ancestors](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/frame-ancestors)：「This directive is not supported in the `<meta>` element」）。X-Frame-Options 同样无 meta 等效。两者都只能响应头下发 → Pages 上不可得。
3. **meta CSP 可做**，推荐指令集（避开 Pitfalls 2 的两个自伤点）：
   ```html
   <meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'self'">
   ```
   - `script-src` 的 `'unsafe-inline'` 是为 D5 内联脚本不得不放——它确实削弱 script CSP 的 XSS 价值，但 `object-src 'none'`、`base-uri 'self'`、`connect-src`（继承 default-src 'self'，站本零网络）仍有实质收益；本站无用户输入反射面，XSS 残余风险低，记为 accepted。
   - `img-src 'self' data:` 的 `data:` 为 D3 favicon 必需。
   - CSP meta 不支持 `frame-ancestors`/`sandbox`/`report-uri`——不写。
4. **Referrer-Policy 有 meta 等效**（[MDN Referrer-Policy](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Referrer-Policy)：`<meta name="referrer" content="same-origin">`）。本站无出站资源需求，`same-origin` 即最严可用档。

### 无 meta 等效 → 残余风险清单（写进 03-SECURITY.md，记 accepted）

- **X-Frame-Options / frame-ancestors 缺失**：点击劫持仅由 frame-busting 脚本兜底；JS 被禁或脚本被剥离的嵌入场景无防护。影响评估：站点无会话、无操作、无表单提交，被嵌套最坏情形是 UI 红鲱鱼钓鱼展示——低危，accepted。
- **X-Content-Type-Options: nosniff 缺失**：无 meta 等效。Pages 对静态资源下发正确 Content-Type，MIME 嗅探利用面≈0，accepted。
- **Permissions-Policy / Cross-Origin-* 系不可配**：站点不需要任何强大特性，默认即收敛，accepted。
- **HSTS**：`github.io` 域由平台统一 HTTPS + 在浏览器 HSTS preload 列表内，平台侧已覆盖，非残余。

## 部署 Runbook

### 路线 1（首选）：WebBridge 驱动用户浏览器 + 本地 git push

前置：用户在场且浏览器已登录 GitHub；WebBridge daemon 可用（不可用先 `& "$env:USERPROFILE\.kimi-webbridge\bin\kimi-webbridge.exe" start`，`no extension connected` 时等几秒重试——AGENTS.md 已记录此行为）。Windows 下 WebBridge 请求一律走「写 JSON 临时文件 + `curl.exe --data-binary @file`」，不用内联 JSON（shell 会损坏非 ASCII）。

执行顺序：

1. **与用户确认 repo 名与公开可见性**（03-CONTEXT 外发动作确认条款，必须显式问）。
2. **建空公开 repo**：WebBridge `navigate` → `https://github.com/new`（session 如 `leeksim-deploy`，group_title 中文如「韭菜仿真器部署」）；`snapshot` 取 `@e` 引用；`fill` repo name；确认 Public 选中；**不勾** Add README/.gitignore/License（Pitfalls 5）；`click` Create repository。
3. **本地配 remote + push**（agent 在 Bash 执行）：
   ```bash
   git remote add origin https://github.com/<owner>/<repo>.git
   git branch -M main   # 若当前分支名为 master
   git push -u origin main
   ```
   首次 push 触发 **GCM OAuth 弹窗**（本机实测 `credential.helper=manager` 已配，见 Standard Stack）——**提示用户在弹窗里完成 GitHub 授权**，agent 等待 push 返回。若用户此前已授权过 github.com，GCM 直接静默取凭据，无弹窗。
4. **开 Pages**：WebBridge `navigate` → `https://github.com/<owner>/<repo>/settings/pages`；`snapshot`；Source 选「Deploy from a branch」，Branch 选 `main` + `/(root)`，`click` Save。
5. **探活**：`curl -sI https://<owner>.github.io/<repo>/` 轮询至 200（首次部署传播通常 1-10 分钟）。
6. **线上复验**：`LEEKSIM_URL=https://<owner>.github.io/<repo>/ node test/e2e-chrome.js` 跑绿；WebBridge 截图存档桌面端 + 移动视口。
7. `.nojekyll` 应在 push 前就 commit 进 main（Architecture Patterns 2），勿事后补推造成两次部署。

### 路线 2（降级）：用户手动 + agent 指导清单

WebBridge 不可用或用户不在场时，给用户逐步清单：

1. 浏览器打开 `https://github.com/new`：Repository name 填 `<repo>`，选 **Public**，**不勾任何初始化选项**，点 Create repository。
2. 在项目根目录执行（用户或后续会话的 agent 均可）：
   ```bash
   git remote add origin https://github.com/<owner>/<repo>.git
   git branch -M main
   git push -u origin main
   ```
   若弹出 GitHub 授权窗口，按提示登录授权（Git Credential Manager，凭据存 Windows 凭据管理器）。
3. repo 页面 → Settings → Pages → Source 选 **Deploy from a branch** → Branch 选 `main` / `/(root)` → Save。
4. 等 1-10 分钟，访问 `https://<owner>.github.io/<repo>/` 确认打开。
5. 把 URL 发给 agent 跑 `LEEKSIM_URL=<url> node test/e2e-chrome.js` 复验。

## 实测附录（2026-08-04 本机，node v25，Windows Git Bash）

1. **组合遍历实测**（2430 组全量 `evaluate`，含 0 抛错统计/步数分布/fallback 统计）：
   - 组合总数 **2430**（ENUMS 3/2/3/3/3/3/5，纠正 CONTEXT 的 810）；
   - 抛错 **0**；`fallbackUsed` **0**（全部组合均有规则命中，兜底模板遍历内未触发——兜底断言仍保留，防 rules.js 后续增删导致回归）；
   - 步数分布 `{"4":2160,"5":270}`，全部在 3-5 契约内；
   - **耗时 14.4ms**——遍历测试运行成本可忽略，CI/本地随便跑。
2. **红线正则修复验证**：新旧正则在 8 个用例上逐一对照（`import * as ns` 旧漏检新命中；其余命中集不变；`importing` 不误报），输出见调研记录，结论直接可落地。
3. **GCM 配置实测**：`git config --system --list | grep credential` → `credential.helper=manager`；`git-credential-manager` 二进制存在于 Git 安装目录；`git config --global credential.helper` 为空（正常）。
4. **子路径兼容核实**：index.html 全部 9 个资源引用（3 CSS + 6 script）均为无前导 `/` 相对路径（index.html:7-9, 41-46），无 fetch/XHR（smoke-ui 红线强制）。
5. **I-08 死变量核实**：`var form = LeekSim.ui.form;`（smoke-ui.js:54）全文零调用确认。
6. **git 现状**：无 remote（`git remote -v` 空），HEAD 在 Phase 3 文档 commit（db317cb）；`.planning/REQUIREMENTS.md`、`ROADMAP.md` 有未提交修改——部署 push 前由 executor/plan 决定是否一并入库，本调研不动。
7. **官方文档引用**：[About GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/about-github-pages)（站点类型与 URL 格式）、[Configuring a publishing source](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)（branch/root source）、[MDN frame-ancestors](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/frame-ancestors)（meta 无效声明）、[MDN Referrer-Policy](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Referrer-Policy)（meta 等效）。
