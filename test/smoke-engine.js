/* LeekSim 冒烟测试：规则引擎 evaluate/normalize 输出契约验证
 *
 * 用法：node test/smoke-engine.js
 * 全部断言通过时打印 "SMOKE-ENGINE OK" 并以退出码 0 结束；
 * 任一断言失败打印失败项并以退出码 1 结束。
 */
'use strict';

require('../src/data/model.js');
require('../src/data/biases.js');
require('../src/data/rules.js');
require('../src/engine/evaluator.js');

var failures = [];

function check(desc, ok) {
  if (ok) {
    console.log('PASS  ' + desc);
  } else {
    console.log('FAIL  ' + desc);
    failures.push(desc);
  }
}

var LeekSim = globalThis.LeekSim;
var engine = LeekSim && LeekSim.engine;
var rules = (LeekSim && LeekSim.data && LeekSim.data.rules) || [];
var biases = (LeekSim && LeekSim.data && LeekSim.data.biases) || [];
var BIAS_IDS = biases.map(function (b) { return b.id; });

// 5 个典型输入组合（对应 RESEARCH 1.6 触发矩阵主干情景）
var CASES = [
  {
    name: '上涨·单边·大涨·亢奋·放量·空仓',
    input: { trend: 'up', pattern: 'trending', duration: 'mid', magnitude: 'large',
      factors: { sentiment: 'euphoric', volume: 'expanding', position: 'none' } }
  },
  {
    name: '下跌·单边·大跌·恐慌·放量·深亏·长期',
    input: { trend: 'down', pattern: 'trending', duration: 'long', magnitude: 'large',
      factors: { sentiment: 'fearful', volume: 'expanding', position: 'deep_loss' } }
  },
  {
    name: '下跌·单边·小跌·中性·缩量·浮亏',
    input: { trend: 'down', pattern: 'trending', duration: 'mid', magnitude: 'small',
      factors: { sentiment: 'neutral', volume: 'shrinking', position: 'loss' } }
  },
  {
    name: '震荡·横盘·中性·缩量·回本',
    input: { trend: 'flat', pattern: 'ranging', duration: 'mid', magnitude: 'small',
      factors: { sentiment: 'neutral', volume: 'shrinking', position: 'breakeven' } }
  },
  {
    name: '上涨·震荡·中幅·中性·平量·浮盈',
    input: { trend: 'up', pattern: 'ranging', duration: 'mid', magnitude: 'mid',
      factors: { sentiment: 'neutral', volume: 'flat', position: 'profit' } }
  }
];

check('LeekSim.engine 存在且暴露 normalize/evaluate', !!(engine && typeof engine.normalize === 'function' && typeof engine.evaluate === 'function'));

CASES.forEach(function (c) {
  var prefix = '[' + c.name + '] ';
  var r = engine.evaluate(c.input);

  // (1) scenario 长度 3-5
  check(prefix + 'scenario 长度在 3-5（实际 ' + (r.scenario || []).length + '）',
    Array.isArray(r.scenario) && r.scenario.length >= 3 && r.scenario.length <= 5);

  // (2) 每步 counter/leek/reason 非空字符串
  check(prefix + '每步 counter/leek/reason 非空字符串',
    r.scenario.every(function (s) {
      return typeof s.counter === 'string' && s.counter.length > 0 &&
        typeof s.leek === 'string' && s.leek.length > 0 &&
        typeof s.reason === 'string' && s.reason.length > 0;
    }));

  // (3) 每步 ruleIds 非空数组、biasIds 为数组
  check(prefix + '每步 ruleIds 非空数组且 biasIds 为数组',
    r.scenario.every(function (s) {
      return Array.isArray(s.ruleIds) && s.ruleIds.length > 0 && Array.isArray(s.biasIds);
    }));

  // (4) step 编号从 1 连续
  check(prefix + 'step 编号从 1 连续',
    r.scenario.every(function (s, i) { return s.step === i + 1; }));

  // (5) analysis.biases 每个偏差含非空 name/science/role，relatedSteps 指向存在的 step
  var stepNos = r.scenario.map(function (s) { return s.step; });
  check(prefix + 'analysis.biases 结构完整且 relatedSteps 有效',
    Array.isArray(r.analysis && r.analysis.biases) && r.analysis.biases.length > 0 &&
    r.analysis.biases.every(function (b) {
      return typeof b.name === 'string' && b.name.length > 0 &&
        typeof b.science === 'string' && b.science.length > 0 &&
        typeof b.role === 'string' && b.role.length > 0 &&
        Array.isArray(b.relatedSteps) && b.relatedSteps.length > 0 &&
        b.relatedSteps.every(function (n) { return stepNos.indexOf(n) !== -1; });
    }));

  // (6) 出现的每个 biasId 都在 5 个定案 id 内（scenario 与 analysis 两侧）
  var scenarioBiasIds = [];
  r.scenario.forEach(function (s) { scenarioBiasIds = scenarioBiasIds.concat(s.biasIds); });
  var analysisBiasIds = r.analysis.biases.map(function (b) { return b.biasId; });
  check(prefix + '所有 biasId 均在定案偏差库内',
    scenarioBiasIds.concat(analysisBiasIds).every(function (id) { return BIAS_IDS.indexOf(id) !== -1; }));

  // (8) meta.matchedRuleCount 与实际命中数一致
  var ctx = engine.normalize(c.input);
  var actualMatched = rules.filter(function (rule) { return rule.when(ctx) === true; }).length;
  check(prefix + 'meta.matchedRuleCount 与实际命中数一致（' + r.meta.matchedRuleCount + ' = ' + actualMatched + '）',
    r.meta.matchedRuleCount === actualMatched);

  // 确定性：同一输入两次调用结构相同（纯函数）
  var r2 = engine.evaluate(c.input);
  check(prefix + '同一输入两次调用输出结构相同（确定性）',
    JSON.stringify(r) === JSON.stringify(r2));
});

// (7) 同 slot 同 priority 平手时取 id 字典序小者（临时注入规则，验证后移除）
(function () {
  var probeInput = { trend: 'up', pattern: 'trending', duration: 'mid', magnitude: 'mid',
    factors: { sentiment: 'euphoric', volume: 'expanding', position: 'none' } };
  // 与 R-UP-MID（mid slot, priority 10）同槽同优先级，id 字典序更小
  var injected = {
    id: 'R-AAA-TIE-PROBE',
    layer: 'stage',
    slot: 'mid',
    priority: 10,
    biasIds: ['anchoring'],
    when: function (ctx) { return ctx.trend === 'up'; },
    template: function () {
      return { leek: '注入规则文案', counter: '注入规则反向建议', reason: '注入规则机制说明' };
    }
  };
  rules.push(injected);
  var r = engine.evaluate(probeInput);
  var mid = null;
  r.scenario.forEach(function (s) { if (s.stage === 'mid') { mid = s; } });
  check('同 slot 同 priority 平手时取 id 字典序小者（R-AAA-TIE-PROBE 胜出 R-UP-MID）',
    !!mid && mid.ruleIds.indexOf('R-AAA-TIE-PROBE') !== -1 && mid.ruleIds.indexOf('R-UP-MID') === -1);
  rules.splice(rules.indexOf(injected), 1);
  var rAfter = engine.evaluate(probeInput);
  var midAfter = null;
  rAfter.scenario.forEach(function (s) { if (s.stage === 'mid') { midAfter = s; } });
  check('注入规则移除后 R-UP-MID 恢复胜出',
    !!midAfter && midAfter.ruleIds.indexOf('R-UP-MID') !== -1 && midAfter.ruleIds.indexOf('R-AAA-TIE-PROBE') === -1);
})();

if (failures.length > 0) {
  console.log('SMOKE-ENGINE FAILED (' + failures.length + ' 项断言失败)');
  process.exit(1);
}
console.log('SMOKE-ENGINE OK');
process.exit(0);
