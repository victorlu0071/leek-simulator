/* LeekSim 结果渲染层：纯渲染函数树（C4 剧本 / C5 建议 / C6 剖析 / C7 meta / 错误条）
 *
 * 加载方式（全局契约）：经典 script 标签，禁止 import/export。
 * 挂载点：root.LeekSim.ui.results；挂载无条件执行，全部 DOM 访问推迟到函数调用期
 * （node require 冒烟环境无 document，仅完成命名空间挂载即可，供 02-02 stub 测试复用）。
 *
 * 签名契约：渲染函数一律 (container, data) 形态，不读表单、不调引擎。
 * 重渲染方式：容器 textContent = '' 清空 → appendChild 重建，无加载态无动画。
 *
 * 安全红线：动态内容一律 createElement + textContent 注入，
 * 禁止任何形式的 HTML 字符串拼接渲染（XSS 威胁模型高优先级项）。
 * 网络红线：本文件不发起任何网络请求（零外部 API，MODL-03）。
 */
(function () {
  var root = typeof window !== 'undefined' ? window : globalThis;
  var LeekSim = root.LeekSim || (root.LeekSim = {});
  var ui = LeekSim.ui || (LeekSim.ui = {});

  // 动态文本唯一注入通道：textContent
  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) {
      node.className = className;
    }
    if (typeof text === 'string') {
      node.textContent = text;
    }
    return node;
  }

  // biasId → 中文名映射（数据源：LeekSim.data.biases，唯一映射来源）
  function biasNameMap() {
    var map = {};
    var lib = (LeekSim.data && LeekSim.data.biases) || [];
    for (var i = 0; i < lib.length; i++) {
      map[lib[i].id] = lib[i].name;
    }
    return map;
  }

  // C4 韭菜剧本段：步骤卡片（步骤标题 / 偏差 chip / 正文 / 推演说明 / 依据行恒可见）
  function renderScenario(container, scenario, names) {
    if (!scenario || !scenario.length) {
      // 防御：scenario 意外为空数组（理论上不可达）
      container.appendChild(el('p', 'empty-line', '本次推演未产生剧本步骤，请调整变量后重试。'));
      return;
    }
    for (var i = 0; i < scenario.length; i++) {
      var step = scenario[i];
      var card = el('div', 'scenario-step');
      card.appendChild(el('p', 'step-title', '第 ' + step.step + ' 步｜' + step.stageLabel));
      if (step.biasIds && step.biasIds.length) {
        // biasIds 非空才渲染 chip 行；biasId 查不到中文名回退原始字符串
        var chips = el('div', 'bias-chips');
        for (var j = 0; j < step.biasIds.length; j++) {
          var id = step.biasIds[j];
          chips.appendChild(el('span', 'bias-chip', (names && names[id]) || id));
        }
        card.appendChild(chips);
      }
      card.appendChild(el('p', 'step-leek', step.leek));
      card.appendChild(el('p', 'step-reason', step.reason));
      card.appendChild(el('p', 'trace-line', '依据：' + step.ruleIds.join('、')));
      container.appendChild(card);
    }
  }

  // C5 反向操作建议段：与剧本步骤 1:1 独立成段（剧本卡片不内嵌 counter）
  function renderCounter(container, scenario) {
    if (!scenario || !scenario.length) {
      container.appendChild(el('p', 'empty-line', '本次推演未产生剧本步骤，请调整变量后重试。'));
      return;
    }
    for (var i = 0; i < scenario.length; i++) {
      var step = scenario[i];
      var item = el('div', 'counter-item');
      item.appendChild(el('p', 'counter-ref', '对应第 ' + step.step + ' 步'));
      item.appendChild(el('p', 'counter-text', '反向操作：' + step.counter));
      container.appendChild(item);
    }
  }

  // C6 心理机制剖析段：偏差卡片（科普 + 剧中角色 + 双向关联行）
  function renderAnalysis(container, biases) {
    if (!biases || !biases.length) {
      container.appendChild(el('p', 'empty-line', '本输入组合未命中特定心理偏差规则。'));
      return;
    }
    for (var i = 0; i < biases.length; i++) {
      var bias = biases[i];
      var card = el('div', 'bias-card');
      card.appendChild(el('p', 'bias-name', bias.name));
      card.appendChild(el('p', 'bias-science', bias.science));
      // role 为空/undefined 时显示防御性文案
      card.appendChild(el('p', 'bias-role', '本剧本中的作用：' + (bias.role || '（本情景下无特定角色说明）')));
      if (bias.relatedSteps && bias.relatedSteps.length) {
        card.appendChild(el('p', 'bias-steps', '见于第 ' + bias.relatedSteps.join('、') + ' 步'));
      }
      container.appendChild(card);
    }
  }

  // C7 meta 行：命中规则数 + 兜底状态
  function renderMeta(container, meta) {
    var text = '命中规则 ' + meta.matchedRuleCount + ' 条';
    if (meta.fallbackUsed) {
      text += ' ｜ 已启用通用兜底推演';
    }
    container.textContent = text;
  }

  // 错误条：evaluate 抛异常时的唯一 destructive 使用处
  function renderError(container) {
    container.appendChild(el('p', 'error-bar', '推演出现异常，请点击「重置为默认值」后重试。'));
  }

  // 总控：containers 为 { scenario, counter, analysis, meta } 四容器引用
  function renderReport(containers, report) {
    containers.scenario.textContent = '';
    containers.counter.textContent = '';
    containers.analysis.textContent = '';
    containers.meta.textContent = '';
    renderScenario(containers.scenario, report.scenario, biasNameMap());
    renderCounter(containers.counter, report.scenario);
    renderAnalysis(containers.analysis, report.analysis.biases);
    renderMeta(containers.meta, report.meta);
  }

  ui.results = {
    el: el,
    biasNameMap: biasNameMap,
    renderScenario: renderScenario,
    renderCounter: renderCounter,
    renderAnalysis: renderAnalysis,
    renderMeta: renderMeta,
    renderError: renderError,
    renderReport: renderReport
  };
})();
