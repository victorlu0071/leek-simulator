# Requirements: 韭菜动作仿真器 (Leek Action Simulator)

**Defined:** 2026-08-04
**Core Value:** 用行为金融学的严谨模型推演韭菜会怎么做，让用户看到剧本后能反向操作——提示股民不要跟韭菜做一样的操作。

## v1 Requirements

Requirements for initial release. Each maps to roadmap phases.

### 输入 (INPUT)

- [x] **INPT-01**: 用户可选择大盘趋势方向（上涨 / 下跌 / 震荡）
- [x] **INPT-02**: 用户可选择行情形态（单边持续 vs 反复震荡）及持续时间
- [x] **INPT-03**: 用户可输入涨跌幅度的档位
- [x] **INPT-04**: 用户可输入补充因子（市场情绪、成交量、个人持仓盈亏状态等）

### 模型 (MODEL)

- [x] **MODL-01**: 规则引擎内置行为金融偏差库（损失厌恶、处置效应、羊群效应、锚定效应、过度自信等）
- [x] **MODL-02**: 每条推演结果可追溯到触发的规则和心理偏差依据
- [x] **MODL-03**: 模型纯前端运行，零外部 API 依赖

### 输出 (OUTPUT)

- [x] **OUTP-01**: 输出韭菜行为剧本——典型散户在该情境下的操作序列
- [x] **OUTP-02**: 输出与韭菜行为对应的反向操作建议
- [x] **OUTP-03**: 输出心理机制剖析（涉及哪些偏差、为什么）

### 界面 (UI)

- [x] **UI-01**: 表单式变量输入界面
- [x] **UI-02**: 结果展示页（剧本 + 反向建议 + 心理剖析）
- [x] **UI-03**: 纯静态站点，部署后打开即用

## v2 Requirements

Deferred to future release. Tracked but not in current roadmap.

### 分享 (SHARE)

- **SHAR-01**: 用户可生成韭菜剧本的分享卡片/链接
- **SHAR-02**: 分享内容包含结果摘要和回站链接

### 情景 (SCENARIO)

- **SCEN-01**: 用户可选择历史经典市场情景预设（如 2015 股灾、2020 熔断）
- **SCEN-02**: 用户可进行持仓情景连续推演（多轮模拟心态演变）

## Out of Scope

Explicitly excluded. Documented to prevent scope creep.

| Feature | Reason |
|---------|--------|
| 实时行情数据接入 | v1 靠用户手动输入变量，不接行情 API |
| 用户系统与历史记录 | 纯静态站无后端，不支持账户与持久化 |
| 特定市场规则建模（A 股 T+1/涨跌停） | 通用股票市场抽象，扩大适用面 |
| LLM 生成文案 | 纯规则引擎保证可解释性和可控性 |
| 移动 App | Web 优先 |

## Traceability

Which phases cover which requirements. Updated during roadmap creation.

| Requirement | Phase | Status |
|-------------|-------|--------|
| INPT-01 | Phase 2 | Complete |
| INPT-02 | Phase 2 | Complete |
| INPT-03 | Phase 2 | Complete |
| INPT-04 | Phase 2 | Complete |
| MODL-01 | Phase 1 | Complete |
| MODL-02 | Phase 1 | Complete |
| MODL-03 | Phase 1 | Complete |
| OUTP-01 | Phase 1 | Complete |
| OUTP-02 | Phase 1 | Complete |
| OUTP-03 | Phase 1 | Complete |
| UI-01 | Phase 2 | Complete |
| UI-02 | Phase 2 | Complete |
| UI-03 | Phase 3 | Complete |

**Coverage:**

- v1 requirements: 13 total
- Mapped to phases: 13
- Unmapped: 0 ✓

---
*Requirements defined: 2026-08-04*
*Last updated: 2026-08-04 after initial definition*
