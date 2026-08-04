/* LeekSim 冒烟测试：数据层完整性与命名空间挂载验证
 *
 * 用法：node test/smoke-data.js
 * 全部断言通过时打印 "SMOKE-DATA OK" 并以退出码 0 结束；
 * 任一断言失败打印失败项并以退出码 1 结束。
 */
'use strict';

require('../src/data/model.js');
require('../src/data/biases.js');

var failures = [];

function check(desc, ok) {
  if (ok) {
    console.log('PASS  ' + desc);
  } else {
    console.log('FAIL  ' + desc);
    failures.push(desc);
  }
}

function arraysEqual(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
  for (var i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

// (1) 命名空间挂载
var LeekSim = globalThis.LeekSim;
check('LeekSim.data.model 存在', !!(LeekSim && LeekSim.data && LeekSim.data.model));
check('LeekSim.data.biases 存在', !!(LeekSim && LeekSim.data && Array.isArray(LeekSim.data.biases)));

var model = LeekSim && LeekSim.data && LeekSim.data.model;
var biases = (LeekSim && LeekSim.data && LeekSim.data.biases) || [];

// (2) ENUMS 七个键逐一与定案枚举清单相等
var EXPECTED_ENUMS = {
  trend: ['up', 'down', 'flat'],
  pattern: ['trending', 'ranging'],
  duration: ['short', 'mid', 'long'],
  magnitude: ['small', 'mid', 'large'],
  sentiment: ['euphoric', 'neutral', 'fearful'],
  volume: ['expanding', 'flat', 'shrinking'],
  position: ['profit', 'breakeven', 'loss', 'deep_loss', 'none']
};
var ENUMS = (model && model.ENUMS) || {};
var enumKeys = Object.keys(EXPECTED_ENUMS);
check('ENUMS 恰含 7 个键', Object.keys(ENUMS).length === 7);
enumKeys.forEach(function (key) {
  check(
    'ENUMS.' + key + ' 与定案清单相等 (' + EXPECTED_ENUMS[key].join('|') + ')',
    arraysEqual(ENUMS[key], EXPECTED_ENUMS[key])
  );
});

// (3) biases 恰为 5 条且 id 集合与定案一致
var EXPECTED_IDS = ['loss_aversion', 'disposition_effect', 'herding', 'anchoring', 'overconfidence'];
check('biases 恰为 5 条', biases.length === 5);
check(
  'bias id 集合与定案一致',
  arraysEqual(biases.map(function (b) { return b.id; }), EXPECTED_IDS)
);

// (4) 每条 bias：roles 覆盖五键且 science 非空
var REQUIRED_ROLE_KEYS = ['up', 'down', 'flat', 'position_profit', 'position_loss'];
biases.forEach(function (b) {
  var id = b && b.id;
  check('bias ' + id + ': science 非空', !!(b && typeof b.science === 'string' && b.science.length > 0));
  REQUIRED_ROLE_KEYS.forEach(function (key) {
    check(
      'bias ' + id + ': roles.' + key + ' 非空',
      !!(b && b.roles && typeof b.roles[key] === 'string' && b.roles[key].length > 0)
    );
  });
});

// (5) LABELS 覆盖 ENUMS 中每一个枚举值（遍历校验无缺失）
var LABELS = (model && model.LABELS) || {};
enumKeys.forEach(function (group) {
  (EXPECTED_ENUMS[group] || []).forEach(function (value) {
    check(
      'LABELS.' + group + '.' + value + ' 存在',
      !!(LABELS[group] && Object.prototype.hasOwnProperty.call(LABELS[group], value))
    );
  });
});

if (failures.length > 0) {
  console.log('SMOKE-DATA FAILED (' + failures.length + ' 项断言失败)');
  process.exit(1);
}
console.log('SMOKE-DATA OK');
process.exit(0);
