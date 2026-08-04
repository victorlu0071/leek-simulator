# Phase 3 — Deep Code Review（gsd-code-reviewer）

**日期：** 2026-08-04
**范围：** `git diff ba8cbbc~1..HEAD` 全部改动（css 三件套 / form.js / results.js / index.html / smoke-ui.js / smoke-combinations.js / e2e-chrome.js / .nojekyll / .gitignore）
**基准：** 03-UI-SPEC D1-D8、03-CONTEXT、03-RESEARCH、03-01/03-02 PLAN+SUMMARY、02-REVIEW/02-REVIEW-FIX 遗留清单

## Verdict: **CLEAN**（CRITICAL 0 / WARNING 0 / INFO 4，无阻塞项）

## 五件测试实跑退出码（本次复跑）

| 测试 | 退出码 | 关键输出 |
|------|--------|----------|
| `node test/smoke-data.js` | 0 | SMOKE-DATA OK |
| `node test/smoke-engine.js` | 0 | SMOKE-ENGINE OK |
| `node test/smoke-ui.js` | 0 | 96 通过 / 0 失败（共 96） |
| `node test/smoke-combinations.js` | 0 | 组合总数：2430，耗时 44ms，全部通过 |
| `node test/e2e-chrome.js`（file://） | 0 | 11 通过 / 0 失败，E2E-CHROME OK（CDP 主路线） |
| 加验：`LEEKSIM_URL=线上 node test/e2e-chrome.js`（经系统代理） | 0 | 11 通过 / 0 失败，E2E-CHROME OK |

## 发现

### INFO

1. **INFO — `src/ui/form.js:146-152` catch 守卫只判 `containers.scenario`**：若 DOM 契约被部分破坏（scenario 存在而 meta/counter/analysis 缺失），catch 体内赋 `textContent` 会二次抛 TypeError。plan 03-01 规格即「容器全缺静默吞掉」，index.html 四容器共存（全有或全无），仅理论面。最小修复（可选）：守卫改为四容器同判。
2. **INFO — `test/smoke-combinations.js:65` 失败文案笔误**「非非空字符串」（双重否定），仅影响失败时的可读性，判定逻辑（`typeof v !== 'string' || v.length === 0`）正确。
3. **INFO — commit `ac4dd99` 提交信息笔误**「LEEKIM_URL」，代码与头注释均为正确的 `LEEKIM_URL`；不影响行为。
4. **INFO — `test/smoke-ui.js:242-254` 红线按行扫描的理论漏检面**：跨行 import（`import` 行尾后换行再接 `{`/specifier）单行正则覆盖不到。红线属冒烟辅助而非安全边界，当前 `src/` 零 import 且加载契约另有 code review 把关，风险≈0，记录备查。

## 逐维度结论

### 1. 正确性 — 通过

- **syncSelects 回写（form.js:117-125）**：全量同步 7 个 select 是安全的——写回值恒等于 `normalize(readInput())`，非折叠字段写回值与当前值相同（无视觉副作用）；change 事件在用户赋值完成后触发，JS 单线程无竞态，不存在「覆盖用户刚改的值」。折叠场景全覆盖：normalize（evaluator.js:86-89）唯一折叠规则为 flat+trending→ranging，回写后 sel-pattern 显示 ranging，smoke-ui 断言组 (7) 实证。`input[key] !== undefined` 区分顶层 4 键/factors 3 键可靠：evaluate 返回的 `input`（evaluator.js:264-275）七键恒存在且结构固定。无 dispatchEvent，无递归（smoke-ui 正常终结）。
- **I-06 catch 守卫**：容器全缺静默吞掉，符合 plan 规格；部分缺失的理论残留见 INFO-1。
- **2430 遍历严格性（无假绿）**：组合总数硬断言 `total !== 2430` 即 FAIL（防 ENUMS 缩水）；每组 6 断言（抛错/步数 3-5/字段非空且编号连续/biasId 在库/fallbackUsed===false/两次 evaluate JSON 全等）；任一断言失败即记录且 fail 路径 `return` 不误计通过。断言 ④ 若 `biasIds` 非数组会抛错退出码 1（变红非变绿）。
- **渲染抽查 10 组真含折叠组**：等距取样 index=floor(i×2430/10)，按 ENUMS 顺序（trend=['up','down','flat']、pattern=['trending','ranging']）实证 index 1701、1944 落在 flat+trending 区段（1620-2024），天然命中 2 组；另有「未命中则显式替换末位样本」兜底 + `samples.some(...)` 覆盖断言（smoke-ui.js:209-215），不会假绿。

### 2. 安全 — 通过

- **frame-busting（index.html:5）**：`self !== top` 比较 + `top.location = self.location.href` 赋值，经典写法逐字正确；位于 charset 后、viewport 前（行号 5 < 6）；正常访问 `self === top` 为 no-op；sandbox 禁 top-navigation 场景被浏览器静默拦截，不级联破坏（残余风险已记录 03-SECURITY.md ③）。
- **CSP meta（index.html:10）**：指令集与 03-RESEARCH 推荐值逐字一致；`frame-ancestors` 未误写进 meta（Pitfalls 3 回避）；`'unsafe-inline'`（frame-busting 必需）与 `data:`（favicon 必需）两个削弱项如实记录；file:// e2e 11/11 + 线上 e2e 11/11 双端实证无自伤（Pitfalls 2 强制复验点通过）。
- **favicon data URI（index.html:8）**：decodeURIComponent 解码后与 03-UI-SPEC D3 原始 SVG 逐字一致（32×32 圆角 rect #1A6B3A + 两条白色折线 path），无可执行内容。
- **.nojekyll** 空文件无误伤；**.gitignore** 仅 `.planning/tmp/`；commit 153c299 只删除 4 个误提交的 `.planning/tmp/snap-*.json`，无其他文件被动。
- **零外链**：`src="https?://|href="https?://` 在 index.html 与 css/*.css 全 0 命中。

### 3. 契约一致性（D1-D8）— 逐条落地

| Delta | 核验 |
|-------|------|
| D1 | 7 处行高全部落地且 diff 零顺手修改：results.css `.step-reason` 1.4 + `.trace-line`/`.counter-ref`/`.bias-steps`/`.empty-line`/`.meta-line` 各 1.5（`line-height: 1.5;` 计数 6 含既有 `.bias-chip`）；base.css `.tagline` 1.4；token 未动（`--text-small: 13px` 唯一） |
| D2 | footer 结构逐字（index.html:44），位于 `#out-meta` 之后、`</main>` 之前（main 内）；样式全引既有 token（`--text-small`/`--space-xl`/`--color-text-secondary`），无 accent、无底部追加 padding |
| D3 | favicon 逐字（解码比对一致） |
| D4 | meta description 逐字（index.html:9） |
| D5 | frame-busting 逐字、位置正确 |
| D6 | 静默回写：form.js 无 dispatchEvent、无动画/高亮/提示行/附加类；回写后外观与手动选择一致 |
| D7 | out-meta `aria-live="polite"` 逐字（index.html:43），全页 aria-live 计数 3→4 |
| D8 | I1：results.js:107 已去 ｜ 前空格（`' ｜ 已启用` 计数 0）；I3：form.css 两处 `16px`→`var(--text-body)`（直写 16px 计数 0，值不变） |

### 4. 测试质量 — 通过

- 断言组编号顺延真落实：smoke-ui.js 注释与结构为 (7) 回写、(8) 渲染抽查、(9) 红线扫描；断言总数 83→96 与 SUMMARY 一致。
- N-01 正则 `/\bimport(?:\s*[\({'"]|\s*\*|\s+[A-Za-z_$])/` 五探针边界实测：`import * as ns`→true、`importing`→false、`import('x')`→true、`reimport`→false、`important`→false，无假绿/假红；I-08 死变量已删（grep 计数 0）。
- LEEKSIM_URL 扩展（e2e-chrome.js:32-33）不破坏 file:// 默认：`||` 兜底原路径，本地 e2e 复跑全绿。
- smoke-combinations.js 只打汇总行（`^FAIL` 计数 0），失败路径打印组合 key 明细 + 退出码 1，协议与既有冒烟文件一致。

### 5. SUMMARY 真实性抽查（7 条全成立）

1. 「五件全绿退出码 0」— 本次复跑 0/0/0/0/0 ✓
2. 「2430 全过」— 输出「组合总数：2430，耗时 44ms，全部通过」✓
3. 「smoke-ui 断言计数 96」— 实测 96 通过 / 0 失败 ✓
4. 「线上 11/11」— 经系统代理复跑 `LEEKSIM_URL=线上` e2e：11/0，E2E-CHROME OK ✓（直连 000 与 03-02 偏差 3 的网络环境记录一致）；线上页面含 footer-disclaimer + aria-live×4 ✓
5. 03-01 偏差 1（syncSelects 注释措辞）— form.js:115 为「禁止手动派发 change 事件」，全文无 dispatchEvent 字样 ✓
6. 03-02 偏差 1（LEEKSIM_URL 误判后补）— `git log -S` 证实该变量首次出现于 ac4dd99（03-02 提交），此前版本确无内建 ✓
7. 「aria-live 计数 3→4」「line-height 1.5×6」「frame-busting 行号 < viewport」— 均实测一致 ✓

### 6. 代码质量 — 通过

无死代码（I-08 已清）、无新增重复（`el()` 双文件各一份为 02 阶段既定模式）、注释与改动同步（form.js 头注释补回写契约行、form.css 注释同步 token 化）、无实质可维护性问题。Phase 2 遗留 I-06/I-07/I-08/N-01 全部真收口，无误改。

---

**结论：** Phase 3 改动与 UI-SPEC delta 契约逐字一致，安全增量（frame-busting/CSP/referrer/favicon）实现正确且双端实证无自伤，2430 遍历与回写测试无假绿面，两份 SUMMARY 关键声明全部抽查属实。**CLEAN，4 条 INFO 均为可选改进，不阻塞里程碑收口。**
