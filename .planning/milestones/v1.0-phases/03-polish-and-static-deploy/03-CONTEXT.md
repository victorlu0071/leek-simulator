# Phase 3: 打磨与静态部署 - Context

**Gathered:** 2026-08-04
**Status:** Ready for planning

<domain>
## Phase Boundary

站点体验打磨（遗留项收口、边界输入兜底、flat+trending 割裂修复），然后部署为公开可访问的纯静态站点（GitHub Pages），打开即用。覆盖需求 UI-03。成功标准：① 公开 URL 访问无需登录无后端；② 极端/边界输入组合有合理兜底输出，不空白不报错；③ 移动端与桌面端均可用。

</domain>

<decisions>
## Implementation Decisions

### 打磨范围（全量收口）
- UI review 遗留全修：Small 类 5 个选择器补 `line-height: 1.5`，`.step-reason`/`.tagline` 补 `1.4`（W1/W2）；INFO×3（results.js:107 meta 兜底「｜」前多一空格、按钮/select 16px 直写改引 token）
- Code review 遗留全修：I-06 form.js catch 分支容器 null 守卫；I-07 out-meta 加 aria-live；I-08 smoke-ui.js 死变量
- 测试红线收口：N-01 红线正则补 `import * as ns` 命名空间导入漏检
- 可访问性补强与视觉微调属本阶段，但不重做已通过 UI-SPEC 六支柱审查的设计体系

### flat+trending 折叠割裂（回写方案）
- normalize 折叠后把引擎生效值**回写 select**：用户看到的输入即实际生效输入（如选 flat+trending 自动变为 flat+ranging）
- 回写在推演后静默执行，不加提示行（所见即所得已自解释）
- 引擎 normalize 语义不变，只动 UI 层表单同步

### 边界输入兜底（成功标准 2 的硬证据）
- 2430 种输入组合全遍历验证（3 趋势×2 形态×3 时长×3 幅度×3 情绪×3 量能×5 持仓）：每种组合 evaluate 不抛错、输出结构完整（scenario 3-5 步、字段非空）、渲染不空白（调研实测：2430 组合 0 抛错、0 fallback、耗时 14.4ms）
- 遍历测试进 node 层新文件 `test/smoke-combinations.js`（smoke-engine 保持语义层）；stub 层另抽 10 组合渲染非空，补"渲染不空白"硬证据；e2e 保留代表性边界组合抽查

### 部署（GitHub Pages）
- 平台：GitHub Pages——git 原生、免费、push 即更新
- 执行方式：WebBridge 驱动用户真实浏览器建公开 repo 并开启 Pages（凭据全程留在用户浏览器）；或用户手动操作、agent 指导——以用户在场时的实际选择为准
- 外发动作确认：部署到公开 URL 属 outward-facing，执行前再次与用户确认 repo 名与公开可见性
- 部署物 = 仓库根静态文件（index.html + css/ + src/），零构建直接 servable；测试与 .planning 不进 Pages 站点内容（视 Pages source 配置而定，首选根目录 serve 但测试文件无安全隐患——纯静态测试脚本；如有 docs/ 或分支方案再议）

### 部署附加项（全选）
- 安全头 + AR-2-01 收口：GitHub Pages 不支持自定义响应头 → 用 frame-busting 脚本兜底点击劫持并在 03-SECURITY.md 记录残余风险（nosniff/Referrer-Policy 等平台不可配项如实降级）
- favicon：内联 SVG（零外链，硬核调性不用卡通 emoji，用文字/几何图形）
- meta description：搜索引擎与分享描述
- 免责声明：页脚小字「仅供行为金融科普，不构成投资建议」
- 上线后 e2e 复验：e2e-chrome.js 扩展支持 LEEKSIM_URL 环境变量指向公开 URL，部署后对线上页面跑同款断言

### Claude's Discretion
- frame-busting 脚本具体实现、favicon 图形设计、免责声明精确措辞、meta description 文案

</decisions>

<code_context>
## Existing Code Insights

### Reusable Assets
- Phase 2 完整 UI 层：`src/ui/form.js`（FIELDS 数据驱动表单 + 即时推演 + 重置）、`src/ui/results.js`（三段渲染）、`css/` 三文件设计系统
- 四层测试基建：smoke-data（61）+ smoke-engine（46）+ smoke-ui（83，含红线扫描）+ e2e-chrome（11/11，CDP 主路线 + dump-dom 降级）
- 引擎 normalize 已具折叠语义（evaluator.js:66-97，flat+trending→ranging 在 :87-89），UI 回写只需读 evaluate 返回的规范化 input

### Established Patterns
- file:// 经典 script + window.LeekSim，三大红线（无 import/export、无外部请求、无 innerHTML 动态渲染）
- textContent 唯一注入通道；typeof document 守卫仅包 DOMContentLoaded 注册
- 测试命令全部 node 直跑，零 npm 依赖

### Integration Points
- `src/ui/form.js`：回写逻辑落点（推演后用 evaluate 返回的 input 同步 select.value）
- `index.html`：favicon link、meta description、免责声明页脚、frame-busting script
- `test/e2e-chrome.js`：LEEKSIM_URL 环境变量支持
- `test/smoke-engine.js` 或新增组合遍历测试文件

### Known Constraints
- GitHub Pages 无自定义响应头 → 安全头只能 JS/meta 兜底，残余风险记录
- 部署属 outward-facing，repo 公开可见性需用户确认
- WebBridge 浏览器自动化以用户在场为前提；不在场则降级为手动指导

</code_context>

<specifics>
## Specific Ideas（用户原话/确认记录）

- G1 全量收口：「全部遗留项 + 810 组合遍历验证」（Accept recommended）
- G2 flat+trending：「回写 select——所见即所得，最诚实」（Accept recommended）
- G3 部署：「GitHub Pages——WebBridge 驱动你的浏览器建 repo+开 Pages，凭据全程在你浏览器」（Accept recommended）
- G4 附加项：「全选：安全头、favicon+meta、免责声明、上线 e2e 复验」（Accept all）

</specifics>
