/* LeekSim 冒烟测试：UI 层（node + 手写 DOM stub）+ 静态红线扫描
 *
 * 用法：node test/smoke-ui.js
 * 全部断言通过时打印通过/失败计数与 "SMOKE-UI OK" 并以退出码 0 结束；
 * 任一断言失败打印失败项并以退出码 1 结束。
 *
 * require 顺序契约：先装 globalThis.document stub（此时 form.js 的 document 守卫
 * 不触发、模块完整执行），再 require 数据/引擎/UI 源码，最后手动触发
 * DOMContentLoaded 驱动 boot()。挂载点（form-root / out-* 四容器）由本测试
 * 按 index.html 的 DOM id 契约手工搭建。
 *
 * stub 选择器只支持 #id / .class / tag 三种简单形式——断言一律先
 * getElementById 拿容器再 querySelectorAll('.xxx')，禁止复合选择器。
 */
'use strict';

var fs = require('fs');
var path = require('path');
var createDocument = require('./helpers/dom-stub.js').createDocument;

// 1) 装 stub + 按 index.html 契约搭挂载点（必须先于 require UI 源码）
var document = createDocument();
globalThis.document = document;
['form-root', 'out-scenario', 'out-counter', 'out-analysis', 'out-meta'].forEach(function (id) {
  var mount = document.createElement('div');
  mount.id = id;
  document.body.appendChild(mount);
});

// 2) 依赖序 require（与 index.html script 序一致：data → engine → results → form）
require('../src/data/model.js');
require('../src/data/biases.js');
require('../src/data/rules.js');
require('../src/engine/evaluator.js');
require('../src/ui/results.js');
require('../src/ui/form.js');

var failures = [];
var total = 0;

function check(desc, ok) {
  total++;
  if (ok) {
    console.log('PASS  ' + desc);
  } else {
    console.log('FAIL  ' + desc);
    failures.push(desc);
  }
}

var LeekSim = globalThis.LeekSim;
var model = LeekSim.data.model;
var results = LeekSim.ui.results;

// 3) 手动触发 DOMContentLoaded → boot()：建表单 + 绑事件 + 首屏自动推演
document._fireDOMContentLoaded();

var KEYS = ['trend', 'pattern', 'duration', 'magnitude', 'sentiment', 'volume', 'position'];
var DEFAULTS = { trend: 'up', pattern: 'trending', duration: 'mid', magnitude: 'mid', sentiment: 'neutral', volume: 'flat', position: 'none' };
var formRoot = document.getElementById('form-root');
var labels = formRoot.querySelectorAll('label');

function sel(key) { return document.getElementById('sel-' + key); }
function optionsOf(select) { return select.querySelectorAll('option'); }

// ── 断言组 (1) 表单结构 ─────────────────────────────────────────────
KEYS.forEach(function (key) {
  var select = sel(key);
  check('表单结构：select#sel-' + key + ' 存在', !!select && select.tagName === 'SELECT');
  var options = optionsOf(select);
  check('表单结构：sel-' + key + ' option 数 === ENUMS.' + key + '.length (' + model.ENUMS[key].length + ')',
    options.length === model.ENUMS[key].length);
  check('表单结构：sel-' + key + ' option value 全集 === ENUMS.' + key,
    options.map(function (o) { return o.value; }).join(',') === model.ENUMS[key].join(','));
  check('表单结构：sel-' + key + ' option 文案 === LABELS.' + key + '[value]',
    options.every(function (o) { return o.textContent === model.LABELS[key][o.value]; }));
  check('表单结构：sel-' + key + ' 有配对 label（for === id）',
    labels.some(function (l) { return l.getAttribute('for') === 'sel-' + key; }));
  check('表单结构：sel-' + key + ' 默认值 === ' + DEFAULTS[key], select.value === DEFAULTS[key]);
});
check('表单结构：btn-run 文案「重新推演」', document.getElementById('btn-run').textContent === '重新推演');
check('表单结构：btn-reset 文案「重置为默认值」', document.getElementById('btn-reset').textContent === '重置为默认值');

// ── 断言组 (2) 首屏自动推演 ─────────────────────────────────────────
var outScenario = document.getElementById('out-scenario');
var outCounter = document.getElementById('out-counter');
var outAnalysis = document.getElementById('out-analysis');
var outMeta = document.getElementById('out-meta');

var steps = outScenario.querySelectorAll('.scenario-step');
check('首屏推演：out-scenario 内 .scenario-step >= 3（实际 ' + steps.length + '）', steps.length >= 3);
var counterItems = outCounter.querySelectorAll('.counter-item');
check('首屏推演：.counter-item 数 === .scenario-step 数（1:1）', counterItems.length === steps.length);
check('首屏推演：out-analysis 内 .bias-card >= 1', outAnalysis.querySelectorAll('.bias-card').length >= 1);
check('首屏推演：out-meta 含「命中规则」', outMeta.textContent.indexOf('命中规则') !== -1);

// ── 断言组 (3) 即时推演（ROADMAP 成功标准 5 实证）────────────────────
var firstCard = steps[0];
var firstLeekBefore = firstCard.querySelector('.step-leek').textContent;
var firstTitleBefore = firstCard.querySelector('.step-title').textContent;
sel('trend').value = 'down';
sel('trend').dispatchEvent(new Event('change'));
var stepsAfter = outScenario.querySelectorAll('.scenario-step');
var firstLeekAfter = stepsAfter[0].querySelector('.step-leek').textContent;
check('即时推演：change 后 out-scenario 已重建（首卡节点换新）', stepsAfter[0] !== firstCard);
check('即时推演：首步 leek 文案变化', firstLeekAfter !== firstLeekBefore);
check('即时推演：重推演后步数仍 >= 3（实际 ' + stepsAfter.length + '）', stepsAfter.length >= 3);

// ── 断言组 (4) 重置恢复默认 ─────────────────────────────────────────
KEYS.forEach(function (key) {
  var select = sel(key);
  var values = model.ENUMS[key];
  select.value = values[values.length - 1] === DEFAULTS[key] ? values[0] : values[values.length - 1];
});
document.getElementById('btn-reset').dispatchEvent(new Event('click'));
KEYS.forEach(function (key) {
  check('重置：sel-' + key + ' 回到默认值 ' + DEFAULTS[key], sel(key).value === DEFAULTS[key]);
});
var stepsReset = outScenario.querySelectorAll('.scenario-step');
check('重置：结果区重渲染且首步标题与首屏一致', stepsReset.length >= 3 &&
  stepsReset[0].querySelector('.step-title').textContent === firstTitleBefore);

// ── 断言组 (5) C4-C7 结构契约（基于重置后的默认渲染）─────────────────
var report = LeekSim.engine.evaluate({
  trend: 'up', pattern: 'trending', duration: 'mid', magnitude: 'mid',
  factors: { sentiment: 'neutral', volume: 'flat', position: 'none' }
});
var cards = outScenario.querySelectorAll('.scenario-step');
check('C4：步骤标题全部匹配 /^第 \\d+ 步｜/',
  cards.every(function (c) { return /^第 \d+ 步｜/.test(c.querySelector('.step-title').textContent); }));
// 依据行契约（UI-SPEC：「依据：{step.ruleIds.join('、')}」恒可见）逐步比对引擎输出；
// 引擎规则 id 除 R- 主规则外还有 M- 修饰规则（某步可仅有 M-），故逐 id 全等比对
check('C4：依据行逐步 === 「依据：' + '{ruleIds.join(\'、\')}」（UI-SPEC 契约全等）',
  cards.length === report.scenario.length && cards.every(function (c, i) {
    return c.querySelector('.trace-line').textContent === '依据：' + report.scenario[i].ruleIds.join('、');
  }));
check('C4：至少一步依据行含「依据：R-」（主规则命中）',
  cards.some(function (c) { return c.querySelector('.trace-line').textContent.indexOf('依据：R-') !== -1; }));
var expectedChipSteps = report.scenario.filter(function (s) { return s.biasIds && s.biasIds.length; }).length;
var actualChipCards = cards.filter(function (c) { return c.querySelectorAll('.bias-chip').length > 0; }).length;
check('C4：biasIds 非空的步骤含 .bias-chip（期望 ' + expectedChipSteps + '，实际 ' + actualChipCards + '）',
  actualChipCards === expectedChipSteps);
var biasCards = outAnalysis.querySelectorAll('.bias-card');
check('C6：剖析卡全部含「本剧本中的作用：」行',
  biasCards.length > 0 && biasCards.every(function (c) { return c.textContent.indexOf('本剧本中的作用：') !== -1; }));
check('C6：至少一张剖析卡含「见于第」关联行',
  biasCards.some(function (c) { return c.textContent.indexOf('见于第') !== -1; }));
var items = outCounter.querySelectorAll('.counter-item');
check('C5：建议条目全部含「对应第」与「反向操作：」',
  items.length > 0 && items.every(function (c) {
    return c.textContent.indexOf('对应第') !== -1 && c.textContent.indexOf('反向操作：') !== -1;
  }));

// ── 断言组 (6) 防御分支（直喂异常数据，脱离表单）─────────────────────
var probe = document.createElement('div');
results.renderAnalysis(probe, []);
check('防御：renderAnalysis([]) → 占位文案「本输入组合未命中特定心理偏差规则。」',
  probe.textContent === '本输入组合未命中特定心理偏差规则。');

probe = document.createElement('div');
results.renderAnalysis(probe, [{ biasId: 'x', name: 'x', science: 's', role: '', relatedSteps: [] }]);
check('防御：role 空 → 含「（本情景下无特定角色说明）」',
  probe.textContent.indexOf('（本情景下无特定角色说明）') !== -1);
check('防御：relatedSteps 空 → 无「见于第」行', probe.textContent.indexOf('见于第') === -1);

probe = document.createElement('div');
results.renderScenario(probe, [], {});
check('防御：renderScenario([]) → 占位文案「本次推演未产生剧本步骤」',
  probe.textContent === '本次推演未产生剧本步骤，请调整变量后重试。');

probe = document.createElement('div');
results.renderError(probe);
check('防御：renderError → 错误条文案', probe.textContent === '推演出现异常，请点击「重置为默认值」后重试。');

// ── 断言组 (7) 回写实证（D6 静默回写：所见即所得）────────────────────
sel('trend').value = 'flat';
sel('pattern').value = 'trending';
sel('trend').dispatchEvent(new Event('change'));
check('回写：flat+trending 被引擎折叠后 sel-pattern 回写为 ranging（实际生效值）',
  sel('pattern').value === 'ranging');
check('回写：sel-trend 保持 flat（折叠只动 pattern）', sel('trend').value === 'flat');
document.getElementById('btn-reset').dispatchEvent(new Event('click')); // 复位回默认，不影响后续断言组

// ── 断言组 (8) 渲染抽查（2430 组合按索引等距确定性抽 10 组：渲染不空白硬证据）───
var combos = [];
model.ENUMS.trend.forEach(function (trend) {
  model.ENUMS.pattern.forEach(function (pattern) {
    model.ENUMS.duration.forEach(function (duration) {
      model.ENUMS.magnitude.forEach(function (magnitude) {
        model.ENUMS.sentiment.forEach(function (sentiment) {
          model.ENUMS.volume.forEach(function (volume) {
            model.ENUMS.position.forEach(function (position) {
              combos.push({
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
var samples = [];
for (var si = 0; si < 10; si++) {
  samples.push(combos[Math.floor(si * combos.length / 10)]);
}
// 必须覆盖 flat+trending 折叠组：等距抽样未命中时在取样表中显式替换末位样本
if (!samples.some(function (c) { return c.trend === 'flat' && c.pattern === 'trending'; })) {
  samples[samples.length - 1] = combos.filter(function (c) {
    return c.trend === 'flat' && c.pattern === 'trending';
  })[0];
}
check('渲染抽查：10 组抽样含 flat+trending 折叠组',
  samples.some(function (c) { return c.trend === 'flat' && c.pattern === 'trending'; }));
var containers = { scenario: outScenario, counter: outCounter, analysis: outAnalysis, meta: outMeta };
samples.forEach(function (combo, i) {
  results.renderReport(containers, LeekSim.engine.evaluate(combo));
  var comboKey = combo.trend + '/' + combo.pattern + '/' + combo.duration + '/' + combo.magnitude +
    '/' + combo.factors.sentiment + '/' + combo.factors.volume + '/' + combo.factors.position;
  check('渲染抽查：第 ' + (i + 1) + ' 组（' + comboKey + '）三容器 textContent 非空',
    outScenario.textContent.length > 0 && outCounter.textContent.length > 0 && outAnalysis.textContent.length > 0);
});
// 恢复默认组合重渲染一次（不影响后续红线扫描组，红线只读源码不读 DOM）
results.renderReport(containers, LeekSim.engine.evaluate({
  trend: 'up', pattern: 'trending', duration: 'mid', magnitude: 'mid',
  factors: { sentiment: 'neutral', volume: 'flat', position: 'none' }
}));

// ── 断言组 (9) 静态红线扫描 ─────────────────────────────────────────
// import/export 红线按行扫描并跳过注释行（//、/*、* 开头），降低注释正文误报；
// 正则覆盖 import( 动态导入、import{/export{ 无空格解构及裸 specifier 写法
var REDLINES = [
  ['innerHTML', /innerHTML/, false],
  ['insertAdjacentHTML', /insertAdjacentHTML/, false],
  ['import（ES 模块/动态导入）', /\bimport(?:\s*[\({'"]|\s*\*|\s+[A-Za-z_$])/, true],
  ['export（ES 模块）', /\bexport(?:\s*[{*]|\s+(?:default|const|let|var|function|class)\b)/, true],
  ['fetch(', /fetch\(/, false],
  ['XMLHttpRequest', /XMLHttpRequest/, false]
];
// skipComments=true 的红线只在非注释行内匹配（命中即返回 true）
function hitsCodeLine(src, re) {
  var lines = src.split('\n');
  for (var i = 0; i < lines.length; i++) {
    var t = lines[i].replace(/^\s+/, '');
    if (t.indexOf('//') === 0 || t.indexOf('/*') === 0 || t.charAt(0) === '*') {
      continue; // 注释行不参与匹配
    }
    if (re.test(lines[i])) {
      return true;
    }
  }
  return false;
}
['src/ui/form.js', 'src/ui/results.js'].forEach(function (rel) {
  var src = fs.readFileSync(path.join(__dirname, '..', rel), 'utf8');
  REDLINES.forEach(function (pair) {
    var hit = pair[2] ? hitsCodeLine(src, pair[1]) : pair[1].test(src);
    check('红线：' + rel + ' 不含 ' + pair[0], !hit);
  });
});

// ── 汇总 ────────────────────────────────────────────────────────────
console.log('断言计数：' + (total - failures.length) + ' 通过 / ' + failures.length + ' 失败（共 ' + total + '）');
if (failures.length > 0) {
  console.log('SMOKE-UI FAILED (' + failures.length + ' 项断言失败)');
  process.exit(1);
}
console.log('SMOKE-UI OK');
process.exit(0);
