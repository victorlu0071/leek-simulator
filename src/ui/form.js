/* LeekSim 表单层：FIELDS 配置表驱动的表单构建/读取/重置 + run() 编排
 *
 * 加载方式（全局契约）：经典 script 标签，禁止 ES 模块语法。
 * 挂载点：root.LeekSim.ui.form；挂载无条件执行，typeof document 守卫仅包裹
 * DOMContentLoaded 注册（node require 冒烟环境不触碰 DOM，供 02-02 stub 测试复用）。
 *
 * 数据源契约：option 一律由 LeekSim.data.model.ENUMS[key] × LABELS[key] 生成
 * （value=枚举英文值，文案=中文标签），禁止硬编码 option 文案；
 * 字段级中文标签（"大盘趋势"等）不在数据层，硬编码于 FIELDS 是唯一允许处。
 *
 * 默认值约定：统一走 select.value = field.def 赋值，不给 option 设选中属性。
 * 事件契约：任一 select change → run()（即时推演）；「重新推演」click → run()；
 * 「重置为默认值」click → reset() + run()；boot 末尾自动 run() 一次（首屏自动推演）。
 * 回写契约：推演后用 evaluate 返回的规范化 input 同步 select.value（静默，不触发 change、无视觉反馈，D6）。
 *
 * 渲染依赖序：本文件须在 src/ui/results.js 之后加载（run 调用其渲染函数，顺序即契约）。
 */
(function () {
  var root = typeof window !== 'undefined' ? window : globalThis;
  var LeekSim = root.LeekSim || (root.LeekSim = {});
  var ui = LeekSim.ui || (LeekSim.ui = {});

  // 7 个市场变量字段配置表（D2/D4，UI-SPEC C2；默认值锁定为中性叙事默认）
  var FIELDS = [
    { key: 'trend', id: 'sel-trend', label: '大盘趋势', def: 'up' },
    { key: 'pattern', id: 'sel-pattern', label: '行情形态', def: 'trending' },
    { key: 'duration', id: 'sel-duration', label: '持续时间', def: 'mid' },
    { key: 'magnitude', id: 'sel-magnitude', label: '涨跌幅度', def: 'mid' },
    { key: 'sentiment', id: 'sel-sentiment', label: '市场情绪', def: 'neutral' },
    { key: 'volume', id: 'sel-volume', label: '成交量', def: 'flat' },
    { key: 'position', id: 'sel-position', label: '个人持仓状态', def: 'none' }
  ];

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

  // 由 FIELDS 配置表生成 7 个字段 + C3 按钮行；option 由 ENUMS × LABELS 数据驱动
  function buildForm(mountEl) {
    var model = LeekSim.data.model;
    for (var i = 0; i < FIELDS.length; i++) {
      var field = FIELDS[i];
      var fieldEl = el('div', 'field');
      if (field.key === 'position') {
        fieldEl.className = 'field field-span'; // ≥560px 时「个人持仓状态」跨两列
      }
      var label = el('label', null, field.label);
      label.setAttribute('for', field.id); // label for/id 一一关联（可访问性硬性条款）
      var select = el('select');
      select.id = field.id;
      var values = model.ENUMS[field.key];
      for (var j = 0; j < values.length; j++) {
        var value = values[j];
        var option = el('option', null, model.LABELS[field.key][value]);
        option.value = value;
        select.appendChild(option);
      }
      select.value = field.def; // 默认值统一走 value 赋值
      fieldEl.appendChild(label);
      fieldEl.appendChild(select);
      mountEl.appendChild(fieldEl);
    }
    // C3 按钮行：主按钮「重新推演」+ 次按钮「重置为默认值」
    var actions = el('div', 'button-row');
    var btnRun = el('button', 'btn btn-primary', '重新推演');
    btnRun.id = 'btn-run';
    btnRun.type = 'button';
    var btnReset = el('button', 'btn btn-secondary', '重置为默认值');
    btnReset.id = 'btn-reset';
    btnReset.type = 'button';
    actions.appendChild(btnRun);
    actions.appendChild(btnReset);
    mountEl.appendChild(actions);
  }

  // 从 7 个 select 读取 value，组装 evaluate 输入契约（factors 嵌套）
  function readInput() {
    function valueOf(id) {
      var node = document.getElementById(id);
      return node ? node.value : undefined;
    }
    return {
      trend: valueOf('sel-trend'),
      pattern: valueOf('sel-pattern'),
      duration: valueOf('sel-duration'),
      magnitude: valueOf('sel-magnitude'),
      factors: {
        sentiment: valueOf('sel-sentiment'),
        volume: valueOf('sel-volume'),
        position: valueOf('sel-position')
      }
    };
  }

  // 恢复默认值：遍历 FIELDS 重新赋 select.value，不重建 DOM
  function reset() {
    for (var i = 0; i < FIELDS.length; i++) {
      var node = document.getElementById(FIELDS[i].id);
      if (node) {
        node.value = FIELDS[i].def;
      }
    }
  }

  // 回写（D6 静默纪律）：把 evaluate 返回的规范化 input 同步回 7 个 select，
  // 使「所见即所得」——引擎 normalize 折叠（如 flat+trending → flat+ranging）时
  // 表单显示实际生效值。程序化 value 赋值不触发 change（浏览器与 stub 语义一致），
  // 禁止手动派发 change 事件，禁止任何动画/高亮/提示（03-UI-SPEC D6）。
  // 取值规则：前 4 键在 input 顶层，后 3 键在 input.factors 内（normalize 七键恒存在）。
  function syncSelects(input) {
    for (var i = 0; i < FIELDS.length; i++) {
      var v = input[FIELDS[i].key] !== undefined ? input[FIELDS[i].key] : input.factors[FIELDS[i].key];
      var node = document.getElementById(FIELDS[i].id);
      if (node) {
        node.value = v;
      }
    }
  }

  function getContainers() {
    return {
      scenario: document.getElementById('out-scenario'),
      counter: document.getElementById('out-counter'),
      analysis: document.getElementById('out-analysis'),
      meta: document.getElementById('out-meta')
    };
  }

  // 编排：evaluate → 回写 select → renderReport；异常时清空结果区渲染错误条（唯一 destructive 分支）
  function run() {
    var containers = getContainers();
    var results = LeekSim.ui.results;
    try {
      var report = LeekSim.engine.evaluate(readInput());
      syncSelects(report.input); // 回写：所见即所得（静默，D6）
      results.renderReport(containers, report);
    } catch (err) {
      // I-06：容器全缺时静默吞掉（已无更多可做的兜底），不二次抛错
      if (containers.scenario) {
        containers.scenario.textContent = '';
        containers.counter.textContent = '';
        containers.analysis.textContent = '';
        containers.meta.textContent = '';
        results.renderError(containers.scenario);
      }
    }
  }

  // boot：建表单、绑事件（change 即时推演 / 按钮）、首屏自动推演一次
  function boot() {
    buildForm(document.getElementById('form-root'));
    for (var i = 0; i < FIELDS.length; i++) {
      var select = document.getElementById(FIELDS[i].id);
      if (select) {
        select.addEventListener('change', run);
      }
    }
    document.getElementById('btn-run').addEventListener('click', run);
    document.getElementById('btn-reset').addEventListener('click', function () {
      reset();
      run();
    });
    run();
  }

  ui.form = {
    FIELDS: FIELDS,
    buildForm: buildForm,
    readInput: readInput,
    reset: reset,
    run: run,
    boot: boot
  };

  if (typeof document === 'undefined') {
    return; // node 冒烟环境：仅完成命名空间挂载，不注册 DOM 事件
  }
  document.addEventListener('DOMContentLoaded', boot);
})();
