/* LeekSim 冒烟测试：2430 全量输入组合遍历（ROADMAP Phase 3 成功标准 2 硬证据）
 *
 * 用法：node test/smoke-combinations.js
 * 遍历 LeekSim.data.model.ENUMS 七维笛卡尔积（3×2×3×3×3×3×5 = 2430，node 层只跑 evaluate），
 * 每组断言：① 不抛错；② scenario.length 3-5；③ 每步 leek/counter/reason 非空字符串
 * 且 step 编号从 1 连续；④ 全部 biasId 在偏差库内；⑤ meta.fallbackUsed === false
 * （实测 2430 组 0 fallback——保留断言防 rules.js 增删回归）；⑥ 同输入两次 evaluate
 * JSON 全等（确定性）。组合总数严格断言等于 2430（防 ENUMS 变动后遍历静默缩水）。
 *
 * 遍历只打汇总行（禁止逐组合打印刷屏）；任一断言失败打印组合 key 明细并以
 * 退出码 1 结束；全部通过打印组合总数 + 耗时与末行 "SMOKE-COMBINATIONS OK" 退出码 0。
 */
'use strict';

require('../src/data/model.js');
require('../src/data/biases.js');
require('../src/data/rules.js');
require('../src/engine/evaluator.js');

var LeekSim = globalThis.LeekSim;
var ENUMS = LeekSim.data.model.ENUMS;
var engine = LeekSim.engine;
var BIAS_IDS = LeekSim.data.biases.map(function (b) { return b.id; });

var failures = [];
var total = 0;
var start = Date.now();

function comboKey(input) {
  return input.trend + '/' + input.pattern + '/' + input.duration + '/' + input.magnitude +
    '/' + input.factors.sentiment + '/' + input.factors.volume + '/' + input.factors.position;
}

function fail(input, desc) {
  failures.push('FAIL  [' + comboKey(input) + '] ' + desc);
}

function checkCombo(input) {
  total++;
  var report;
  try {
    report = engine.evaluate(input); // ① 不抛错
  } catch (err) {
    fail(input, 'evaluate 抛错：' + err.message);
    return;
  }

  // ② 剧本步数 3-5
  if (!report.scenario || report.scenario.length < 3 || report.scenario.length > 5) {
    fail(input, 'scenario.length = ' + (report.scenario && report.scenario.length) + '（期望 3-5）');
    return;
  }

  // ③ 每步 leek/counter/reason 非空字符串，step 编号从 1 连续
  for (var i = 0; i < report.scenario.length; i++) {
    var step = report.scenario[i];
    if (step.step !== i + 1) {
      fail(input, '第 ' + (i + 1) + ' 步 step 编号 = ' + step.step + '（编号不连续）');
      return;
    }
    var fields = ['leek', 'counter', 'reason'];
    for (var f = 0; f < fields.length; f++) {
      var v = step[fields[f]];
      if (typeof v !== 'string' || v.length === 0) {
        fail(input, '第 ' + (i + 1) + ' 步 ' + fields[f] + ' 为空或非字符串');
        return;
      }
    }
  }

  // ④ 全部 biasId 在偏差库内
  var seenBias = {};
  for (var s = 0; s < report.scenario.length; s++) {
    for (var b = 0; b < report.scenario[s].biasIds.length; b++) {
      var id = report.scenario[s].biasIds[b];
      if (seenBias[id]) {
        continue;
      }
      seenBias[id] = true;
      if (BIAS_IDS.indexOf(id) === -1) {
        fail(input, '第 ' + (s + 1) + ' 步 biasId "' + id + '" 不在偏差库内');
        return;
      }
    }
  }

  // ⑤ 0 fallback（防 rules.js 增删回归）
  if (report.meta.fallbackUsed !== false) {
    fail(input, 'meta.fallbackUsed = ' + report.meta.fallbackUsed + '（期望 false）');
    return;
  }

  // ⑥ 确定性：同输入两次 evaluate JSON 全等
  if (JSON.stringify(engine.evaluate(input)) !== JSON.stringify(report)) {
    fail(input, '同输入两次 evaluate 输出不一致（非确定性）');
    return;
  }
}

ENUMS.trend.forEach(function (trend) {
  ENUMS.pattern.forEach(function (pattern) {
    ENUMS.duration.forEach(function (duration) {
      ENUMS.magnitude.forEach(function (magnitude) {
        ENUMS.sentiment.forEach(function (sentiment) {
          ENUMS.volume.forEach(function (volume) {
            ENUMS.position.forEach(function (position) {
              checkCombo({
                trend: trend, pattern: pattern, duration: duration, magnitude: magnitude,
                factors: { sentiment: sentiment, volume: volume, position: position }
              });
            });
          });
        });
      });
    });
  });
});

// 组合总数严格断言（防 ENUMS 变动后遍历静默缩水；3×2×3×3×3×3×5 = 2430）
if (total !== 2430) {
  failures.push('FAIL  组合总数 = ' + total + '（期望严格等于 2430）');
}

var elapsed = Date.now() - start;
if (failures.length > 0) {
  console.log('组合总数：' + total + '，失败 ' + failures.length + ' 组，耗时 ' + elapsed + 'ms');
  failures.forEach(function (line) { console.log(line); });
  console.log('SMOKE-COMBINATIONS FAILED (' + failures.length + ' 组失败)');
  process.exit(1);
}
console.log('组合总数：' + total + '，耗时 ' + elapsed + 'ms，全部通过');
console.log('SMOKE-COMBINATIONS OK');
process.exit(0);
