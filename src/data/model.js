/* LeekSim 数据层：市场变量枚举与标签模型
 *
 * 加载方式（全局契约）：经典 script 标签 + 全局命名空间，禁止 import/export。
 * 同一文件既可被浏览器 script 标签加载，也可被 node require() 用于冒烟测试。
 * 挂载点：root.LeekSim.data.model
 */
(function () {
  var root = typeof window !== 'undefined' ? window : globalThis;
  var LeekSim = root.LeekSim || (root.LeekSim = {});
  var data = LeekSim.data || (LeekSim.data = {});

  // 市场变量全枚举常量（定案，规则条件与表单 select 的唯一合法值来源）
  var ENUMS = {
    trend: ['up', 'down', 'flat'],
    pattern: ['trending', 'ranging'],
    duration: ['short', 'mid', 'long'],
    magnitude: ['small', 'mid', 'large'],
    sentiment: ['euphoric', 'neutral', 'fearful'],
    volume: ['expanding', 'flat', 'shrinking'],
    position: ['profit', 'breakeven', 'loss', 'deep_loss', 'none']
  };

  // 每个枚举值的中文标签（供模板插值与演示页 select 复用）
  var LABELS = {
    trend: {
      up: '上涨',
      down: '下跌',
      flat: '震荡'
    },
    pattern: {
      trending: '单边持续',
      ranging: '反复震荡'
    },
    duration: {
      short: '数周',
      mid: '数月',
      long: '一年以上'
    },
    magnitude: {
      small: '小幅（约 5% 以内）',
      mid: '中幅（约 10%-25%）',
      large: '大幅（约 30% 以上）'
    },
    sentiment: {
      euphoric: '亢奋',
      neutral: '中性',
      fearful: '恐慌'
    },
    volume: {
      expanding: '放量',
      flat: '平量',
      shrinking: '缩量'
    },
    position: {
      profit: '浮盈',
      breakeven: '盈亏平衡',
      loss: '浮亏',
      deep_loss: '深度浮亏',
      none: '空仓'
    }
  };

  // 由归一化 ctx 派生中文标签对象，供模板插值使用。
  // 输入 { trend, pattern, duration, magnitude, factors: { sentiment, volume, position } }，
  // 返回 { trendLabel, patternLabel, durationLabel, magnitudeLabel, sentimentLabel, volumeLabel, positionLabel }。
  // 未知值回退为原始字符串，不抛异常（引擎归一化层负责兜底）。
  function buildLabels(ctx) {
    ctx = ctx || {};
    var factors = ctx.factors || {};
    function label(group, value) {
      var map = LABELS[group];
      return (map && Object.prototype.hasOwnProperty.call(map, value)) ? map[value] : String(value);
    }
    return {
      trendLabel: label('trend', ctx.trend),
      patternLabel: label('pattern', ctx.pattern),
      durationLabel: label('duration', ctx.duration),
      magnitudeLabel: label('magnitude', ctx.magnitude),
      sentimentLabel: label('sentiment', factors.sentiment),
      volumeLabel: label('volume', factors.volume),
      positionLabel: label('position', factors.position)
    };
  }

  data.model = {
    ENUMS: ENUMS,
    LABELS: LABELS,
    buildLabels: buildLabels
  };
})();
