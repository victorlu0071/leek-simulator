/* LeekSim 引擎层：规则求值器（纯函数，零 DOM、零网络、零依赖）
 *
 * 挂载点：root.LeekSim.engine，暴露 normalize(input) 与 evaluate(input)。
 *
 * evaluate 五步流程（定案）：
 *   1. 归一化：枚举白名单校验 + 缺省值补全；flat + trending 语义矛盾折叠为 flat + ranging；
 *      调用 LeekSim.data.model.buildLabels 附加派生标签供模板插值。
 *   2. 全量匹配：遍历 LeekSim.data.rules，收集 when(ctx) === true 的命中集。
 *   3. 分槽归并：stage 同 slot 取 priority 最高者（平手取 id 字典序小者，行为确定）；
 *      modifier 全部生效，按 priority 升序（平手按 id 升序）依次应用——
 *      slot 为 'append' 者追加为独立步骤；slot 省略者合并进 mid 步骤
 *      （reason 措辞片段追加、ruleIds/biasIds 合并去重，不产生新步骤）。
 *   4. 组装输出：initial → mid → final → appended，step 从 1 连续编号；
 *      每步 counter 与 leek 同节点产生（结构性 1:1）；按偏差聚合心理剖析区。
 *   5. 兜底：任一 slot 无命中时用 FALLBACK_TEMPLATES 填充（ruleIds 为 ['FALLBACK']，
 *      biasIds 为空数组），并置 meta.fallbackUsed = true。
 *
 * 输出 schema（定案）：
 *   { input, scenario: [{ step, stage, stageLabel, leek, counter, reason, ruleIds, biasIds }],
 *     analysis: { biases: [{ biasId, name, science, role, triggeredByRuleIds, relatedSteps }] },
 *     meta: { matchedRuleCount, fallbackUsed } }
 *
 * 加载方式（全局契约）：经典 script 标签 + 全局命名空间，禁止 import/export。
 */
(function () {
  var root = typeof window !== 'undefined' ? window : globalThis;
  var LeekSim = root.LeekSim || (root.LeekSim = {});
  var engine = LeekSim.engine || (LeekSim.engine = {});

  var STAGE_SLOTS = ['initial', 'mid', 'final'];
  var STAGE_LABELS = {
    initial: '初期反应',
    mid: '情绪演变',
    final: '末期动作',
    appended: '追加动作'
  };

  // 兜底步骤模板（引擎内置，不住 rules.js；通用观察文案，保证边界组合不留空）
  var FALLBACK_TEMPLATES = {
    initial: {
      leek: '该输入组合在行情初期无特定规则命中，按一般行为模式观察：散户多以观望与小仓试探为主，决策受既有锚点（成本价、历史价）影响。',
      counter: '无特定剧本时回到通用纪律：任何参与都先写明买入依据、退出条件与仓位上限，三者缺一不动手。',
      reason: '兜底步骤：输入组合未命中该阶段的具体规则，输出通用观察以保证剧本完整。'
    },
    mid: {
      leek: '该输入组合在情绪演变阶段无特定规则命中，按一般行为模式观察：持仓盈亏状态主导行为，盈利者急于兑现，亏损者倾向于回避与等待。',
      counter: '定期检查的是买入逻辑是否仍然成立，而不是账面盈亏数字；逻辑失效执行退出，逻辑成立写下复核日期。',
      reason: '兜底步骤：输入组合未命中该阶段的具体规则，输出通用观察以保证剧本完整。'
    },
    final: {
      leek: '该输入组合在末期动作阶段无特定规则命中，按一般行为模式观察：长期无反馈消磨纪律，决策质量下降，极端动作（清仓或满仓）多发生在此阶段。',
      counter: '任何极端动作（一次性清仓、满仓加码）都先拆分为预先定义的几笔执行，避免在情绪极值点完成全部交易。',
      reason: '兜底步骤：输入组合未命中该阶段的具体规则，输出通用观察以保证剧本完整。'
    }
  };

  function hasOwn(obj, key) {
    return Object.prototype.hasOwnProperty.call(obj, key);
  }

  // 枚举白名单校验：合法原样返回，非法或缺省回退为缺省值
  function pickEnum(value, allowed, fallback) {
    return allowed.indexOf(value) >= 0 ? value : fallback;
  }

  function normalize(input) {
    // 显式守卫（对齐 evaluate 对 rules/biases 的防御策略）：缺 model 时归一化无合法输出，直接抛出可读错误
    var model = LeekSim.data && LeekSim.data.model;
    if (!model) {
      throw new Error('LeekSim.data.model 未加载：请先引入 src/data/model.js');
    }
    var ENUMS = model.ENUMS;
    input = input || {};
    var factors = input.factors || {};
    var ctx = {
      trend: pickEnum(input.trend, ENUMS.trend, 'flat'),
      pattern: pickEnum(input.pattern, ENUMS.pattern, 'ranging'),
      duration: pickEnum(input.duration, ENUMS.duration, 'mid'),
      magnitude: pickEnum(input.magnitude, ENUMS.magnitude, 'mid'),
      factors: {
        sentiment: pickEnum(factors.sentiment, ENUMS.sentiment, 'neutral'),
        volume: pickEnum(factors.volume, ENUMS.volume, 'flat'),
        position: pickEnum(factors.position, ENUMS.position, 'none')
      }
    };
    // flat + trending 语义矛盾，归一化层折叠为 flat + ranging（RESEARCH 第三节定案）
    if (ctx.trend === 'flat' && ctx.pattern === 'trending') {
      ctx.pattern = 'ranging';
    }
    var labels = model.buildLabels(ctx);
    for (var key in labels) {
      if (hasOwn(labels, key)) {
        ctx[key] = labels[key];
      }
    }
    return ctx;
  }

  function uniquePush(arr, values) {
    for (var i = 0; i < values.length; i++) {
      if (arr.indexOf(values[i]) === -1) {
        arr.push(values[i]);
      }
    }
  }

  // stage 同 slot 归并：priority 降序、平手 id 字典序升序，取第一条（行为确定，不依赖数组顺序）
  function pickStageRule(candidates) {
    var sorted = candidates.slice().sort(function (a, b) {
      if (a.priority !== b.priority) {
        return b.priority - a.priority;
      }
      return a.id < b.id ? -1 : (a.id > b.id ? 1 : 0);
    });
    return sorted[0] || null;
  }

  function makeStep(stage, frag, ruleIds, biasIds) {
    return {
      step: 0, // 组装时统一编号
      stage: stage,
      stageLabel: STAGE_LABELS[stage],
      leek: frag.leek,
      counter: frag.counter,
      reason: frag.reason,
      ruleIds: ruleIds,
      biasIds: biasIds
    };
  }

  // 偏差角色文案的情景类别：持仓浮盈用 position_profit，浮亏/深亏用 position_loss，其余按 trend 类别
  function roleCategory(ctx) {
    var position = ctx.factors.position;
    if (position === 'profit') {
      return 'position_profit';
    }
    if (position === 'loss' || position === 'deep_loss') {
      return 'position_loss';
    }
    return ctx.trend;
  }

  function evaluate(input) {
    var rules = LeekSim.data.rules || [];
    var biasesLib = LeekSim.data.biases || [];
    var ctx = normalize(input);

    // 第 2 步：全量匹配
    var matched = [];
    for (var i = 0; i < rules.length; i++) {
      if (rules[i].when(ctx) === true) {
        matched.push(rules[i]);
      }
    }

    // 第 3 步：分槽归并
    var stepsByStage = {};
    var fallbackUsed = false;
    for (var s = 0; s < STAGE_SLOTS.length; s++) {
      var slot = STAGE_SLOTS[s];
      var candidates = [];
      for (var m = 0; m < matched.length; m++) {
        if (matched[m].layer === 'stage' && matched[m].slot === slot) {
          candidates.push(matched[m]);
        }
      }
      var winner = pickStageRule(candidates);
      if (winner) {
        stepsByStage[slot] = makeStep(slot, winner.template(ctx), [winner.id], winner.biasIds.slice());
      } else {
        fallbackUsed = true;
        stepsByStage[slot] = makeStep(slot, FALLBACK_TEMPLATES[slot], ['FALLBACK'], []);
      }
    }

    // modifier 全部生效，按 priority 升序（平手 id 升序）依次应用
    var modifiers = [];
    for (var k = 0; k < matched.length; k++) {
      if (matched[k].layer === 'modifier') {
        modifiers.push(matched[k]);
      }
    }
    modifiers.sort(function (a, b) {
      if (a.priority !== b.priority) {
        return a.priority - b.priority;
      }
      return a.id < b.id ? -1 : (a.id > b.id ? 1 : 0);
    });

    var appended = [];
    for (var n = 0; n < modifiers.length; n++) {
      var mod = modifiers[n];
      var frag = mod.template(ctx);
      if (mod.slot === 'append') {
        appended.push(makeStep('appended', frag, [mod.id], mod.biasIds.slice()));
      } else {
        // 无 slot 的 modifier：合并进 mid 步骤（措辞片段 + 追溯字段合并去重，不产生新步骤）
        var midStep = stepsByStage.mid;
        if (frag.reason) {
          midStep.reason = midStep.reason + ' ' + frag.reason;
        }
        uniquePush(midStep.ruleIds, [mod.id]);
        uniquePush(midStep.biasIds, mod.biasIds);
      }
    }

    // 第 4 步：组装输出，initial → mid → final → appended，step 从 1 连续编号
    var scenario = [stepsByStage.initial, stepsByStage.mid, stepsByStage.final].concat(appended);
    for (var t = 0; t < scenario.length; t++) {
      scenario[t].step = t + 1;
    }

    // 心理剖析区：按偏差聚合（按首次出现顺序），relatedSteps 为触发该偏差的步骤编号
    var analysisBiases = [];
    for (var u = 0; u < scenario.length; u++) {
      var step = scenario[u];
      for (var v = 0; v < step.biasIds.length; v++) {
        var biasId = step.biasIds[v];
        var entry = null;
        for (var w = 0; w < analysisBiases.length; w++) {
          if (analysisBiases[w].biasId === biasId) {
            entry = analysisBiases[w];
            break;
          }
        }
        if (!entry) {
          var biasDef = null;
          for (var x = 0; x < biasesLib.length; x++) {
            if (biasesLib[x].id === biasId) {
              biasDef = biasesLib[x];
              break;
            }
          }
          entry = {
            biasId: biasId,
            name: biasDef ? biasDef.name : biasId,
            science: biasDef ? biasDef.science : '',
            role: '',
            triggeredByRuleIds: [],
            relatedSteps: []
          };
          analysisBiases.push(entry);
        }
        if (entry.relatedSteps.indexOf(step.step) === -1) {
          entry.relatedSteps.push(step.step);
        }
        uniquePush(entry.triggeredByRuleIds, step.ruleIds);
      }
    }
    var category = roleCategory(ctx);
    for (var y = 0; y < analysisBiases.length; y++) {
      var def = null;
      for (var z = 0; z < biasesLib.length; z++) {
        if (biasesLib[z].id === analysisBiases[y].biasId) {
          def = biasesLib[z];
          break;
        }
      }
      if (def && def.roles && typeof def.roles[category] === 'string') {
        analysisBiases[y].role = def.roles[category];
      }
    }

    return {
      input: {
        trend: ctx.trend,
        pattern: ctx.pattern,
        duration: ctx.duration,
        magnitude: ctx.magnitude,
        factors: {
          sentiment: ctx.factors.sentiment,
          volume: ctx.factors.volume,
          position: ctx.factors.position
        }
      },
      scenario: scenario,
      analysis: { biases: analysisBiases },
      meta: {
        matchedRuleCount: matched.length,
        fallbackUsed: fallbackUsed
      }
    };
  }

  engine.normalize = normalize;
  engine.evaluate = evaluate;
})();
