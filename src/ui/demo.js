/* LeekSim 演示页脚本：表单读取 → 引擎推演 → 纯 DOM 渲染
 *
 * 加载方式（全局契约）：经典 script 标签，禁止 import/export。
 * 挂载点：root.LeekSim.ui（readInput / renderReport / run）。
 *
 * 安全红线：evaluate 输出与 LABELS 一律经 textContent 赋值，
 * 不以 HTML 字符串形式拼接任何动态内容（XSS 威胁模型高优先级项）。
 * 网络红线：本文件不发起任何网络请求（零外部 API，MODL-03）。
 *
 * node 兼容：无 document 环境（如 node require 冒烟）直接返回，不执行 DOM 逻辑。
 */
(function () {
  var root = typeof window !== 'undefined' ? window : globalThis;
  var LeekSim = root.LeekSim || (root.LeekSim = {});
  var ui = LeekSim.ui || (LeekSim.ui = {});

  if (typeof document === 'undefined') {
    return; // node 冒烟环境：仅完成命名空间挂载，不触碰 DOM
  }

  var SELECT_IDS = {
    trend: 'sel-trend',
    pattern: 'sel-pattern',
    duration: 'sel-duration',
    magnitude: 'sel-magnitude',
    sentiment: 'sel-sentiment',
    volume: 'sel-volume',
    position: 'sel-position'
  };

  // 从 7 个 select 读取 value，组装 evaluate 输入契约
  function readInput() {
    function valueOf(id) {
      var el = document.getElementById(id);
      return el ? el.value : undefined;
    }
    return {
      trend: valueOf(SELECT_IDS.trend),
      pattern: valueOf(SELECT_IDS.pattern),
      duration: valueOf(SELECT_IDS.duration),
      magnitude: valueOf(SELECT_IDS.magnitude),
      factors: {
        sentiment: valueOf(SELECT_IDS.sentiment),
        volume: valueOf(SELECT_IDS.volume),
        position: valueOf(SELECT_IDS.position)
      }
    };
  }

  // biasId → 中文名映射（数据源：LeekSim.data.biases，演示页唯一映射来源）
  function biasNameMap() {
    var map = {};
    var lib = LeekSim.data.biases || [];
    for (var i = 0; i < lib.length; i++) {
      map[lib[i].id] = lib[i].name;
    }
    return map;
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) {
      node.className = className;
    }
    if (typeof text === 'string') {
      node.textContent = text; // 动态文本唯一注入通道
    }
    return node;
  }

  // 剧本区：逐步渲染 stageLabel + leek + reason + counter + 依据行（规则 id / 偏差中文名）
  function renderScenario(container, scenario, names) {
    for (var i = 0; i < scenario.length; i++) {
      var step = scenario[i];
      var card = el('div', 'scenario-step');
      card.appendChild(el('p', 'step-title', '第 ' + step.step + ' 步｜' + step.stageLabel));
      card.appendChild(el('p', 'leek', step.leek));
      card.appendChild(el('p', 'counter', '反向操作：' + step.counter));
      card.appendChild(el('p', 'step-reason', step.reason));
      var biasNames = [];
      for (var j = 0; j < step.biasIds.length; j++) {
        var id = step.biasIds[j];
        biasNames.push(names[id] || id);
      }
      var trace = '依据：' + step.ruleIds.join('、') +
        ' ｜ 偏差：' + (biasNames.length ? biasNames.join('、') : '无（通用兜底推演）');
      card.appendChild(el('p', 'trace-line', trace));
      container.appendChild(card);
    }
  }

  // 剖析区：按偏差渲染 name / science / role / relatedSteps
  function renderAnalysis(container, biases) {
    if (!biases.length) {
      container.appendChild(el('p', 'bias-card', '本输入组合未命中特定心理偏差规则。'));
      return;
    }
    for (var i = 0; i < biases.length; i++) {
      var bias = biases[i];
      var card = el('div', 'bias-card');
      card.appendChild(el('p', 'bias-name', bias.name));
      card.appendChild(el('p', 'bias-science', bias.science));
      card.appendChild(el('p', 'bias-role', '本剧本中的作用：' + (bias.role || '（本情景下无特定角色说明）')));
      card.appendChild(el('p', 'bias-steps', '见于第 ' + bias.relatedSteps.join('、') + ' 步'));
      container.appendChild(card);
    }
  }

  // 元信息行：命中规则数 + 兜底状态
  function renderMeta(container, meta) {
    var text = '命中规则 ' + meta.matchedRuleCount + ' 条';
    if (meta.fallbackUsed) {
      text += ' ｜ 已启用通用兜底推演';
    }
    container.textContent = text;
  }

  function renderReport(report) {
    var outScenario = document.getElementById('out-scenario');
    var outAnalysis = document.getElementById('out-analysis');
    var outMeta = document.getElementById('out-meta');
    // 清空旧结果（textContent 置空），无刷新重渲染
    outScenario.textContent = '';
    outAnalysis.textContent = '';
    outMeta.textContent = '';
    renderScenario(outScenario, report.scenario, biasNameMap());
    renderAnalysis(outAnalysis, report.analysis.biases);
    renderMeta(outMeta, report.meta);
  }

  function run() {
    renderReport(LeekSim.engine.evaluate(readInput()));
  }

  function boot() {
    run(); // 首屏缺省值自动推演一次
    for (var key in SELECT_IDS) {
      if (Object.prototype.hasOwnProperty.call(SELECT_IDS, key)) {
        var elSelect = document.getElementById(SELECT_IDS[key]);
        if (elSelect) {
          elSelect.addEventListener('change', run);
        }
      }
    }
    var btn = document.getElementById('btn-run');
    if (btn) {
      btn.addEventListener('click', run);
    }
  }

  ui.readInput = readInput;
  ui.renderReport = renderReport;
  ui.run = run;

  document.addEventListener('DOMContentLoaded', boot);
})();
