---
status: all_fixed
findings_in_scope: 1
fixed: 1
skipped: 0
iteration: 1
fix_scope: critical_warning
reviewed_source: .planning/phases/01-behavioral-finance-rule-engine/01-REVIEW.md
---

# Phase 1 REVIEW-FIX: 行为金融规则引擎

**范围**：仅 Critical + Warning（0 critical / 1 warning）。Info 项 I1-I4 按指令不在本次范围内，未触碰。

## W1 — warning — `normalize` 对 model 依赖无兜底 — FIXED

- **问题**：`src/engine/evaluator.js:67` 直接解引用 `LeekSim.data.model`，model.js 缺失时抛 `TypeError`，与 `evaluate` 对 rules/biases 的 `|| []` 防御策略不一致。
- **修复**：按 review 建议加入显式守卫并抛出可读错误（显式 throw 优于静默降级）：
  ```js
  var model = LeekSim.data && LeekSim.data.model;
  if (!model) {
    throw new Error('LeekSim.data.model 未加载：请先引入 src/data/model.js');
  }
  ```
  位置：src/engine/evaluator.js:66-72（normalize 函数入口）。
- **提交**：`91b3a0b` — `fix(01): W1 normalize() 对 model 依赖加显式守卫并抛出可读错误`
- **锁定约束核验**：未引入 import/export；node require() 兼容性与 `typeof window !== 'undefined' ? window : globalThis` 引导未改动（diff 仅 normalize 函数体内 +5/-1 行）。
- **验证**：`node test/smoke-data.js` → SMOKE-DATA OK（61 断言全过）；`node test/smoke-engine.js` → SMOKE-ENGINE OK（46 断言 + 平手注入专项全过）。两者均 exit 0。

## 范围外说明

- I1（demo.js node 下 LeekSim.ui 挂载）、I2（缺省值两处来源）、I3（FALLBACK_TEMPLATES 不可达代码无测试监视）、I4（smoke-engine.js 注释编号乱序）：均为 info 级，超出 critical_warning 修复范围，留待 Phase 2 顺手处理。
