/* LeekSim 数据层：韭菜行为规则库
 *
 * 声明式规则对象数组，挂载点：root.LeekSim.data.rules。
 * 规则 schema（定案）：{ id, layer, slot, priority, biasIds, when(ctx), template(ctx) }
 *   - id：stage 规则 R-{TREND}-{特征}-{SLOT}；modifier 规则 M-{因子}-{值}；全局唯一
 *   - layer：'stage'（剧本骨架）| 'modifier'（补充因子修正）
 *   - slot：stage 取 'initial'|'mid'|'final'；modifier 取 'append'（追加步骤）或省略
 *     （省略 = 合并进 mid 步骤的措辞与追溯字段，不产生新步骤）
 *   - priority：显式数值。stage 同 slot 竞争取最高（基线 10，更具体者 20）；
 *     modifier 按升序依次应用（措辞合并 20，追加步骤 30，长期下跌 40）
 *   - biasIds：只取 biases.js 的 5 个定案 id
 *   - when(ctx)：只与 ctx 枚举值比较，不做数值计算
 *   - template(ctx)：返回 { leek, counter, reason } 三个中文字符串；
 *     counter 必须落到具体可执行动作，禁止空洞股评腔
 *
 * 加载方式（全局契约）：经典 script 标签 + 全局命名空间，禁止 import/export。
 * 调性红线：严肃推演；不出现特定市场制度词汇（当日回转、幅度限制类表述）；文案不含 HTML 标签。
 */
(function () {
  var root = typeof window !== 'undefined' ? window : globalThis;
  var LeekSim = root.LeekSim || (root.LeekSim = {});
  var data = LeekSim.data || (LeekSim.data = {});

  data.rules = [
    /* ============ Stage 规则：通用骨架（priority 10，仅看 trend） ============ */
    {
      id: 'R-UP-INITIAL',
      layer: 'stage',
      slot: 'initial',
      priority: 10,
      biasIds: ['anchoring'],
      when: function (ctx) { return ctx.trend === 'up'; },
      template: function (ctx) {
        return {
          leek: '上涨趋势确立初期，多数散户处于观望状态：担心买在短期高点，只敢用极小仓位试探，或继续等待想象中的回调上车机会。',
          counter: '若经独立判断决定参与，应在初期按计划建立仓位，而不是等涨幅验证了所有人的判断后才行动；不参与者应写下不参与的依据，避免日后被涨幅说服。',
          reason: '上涨初期不确定性最高，散户倾向等待更多信息确认，而确认的代价是更高的买入价格。'
        };
      }
    },
    {
      id: 'R-UP-MID',
      layer: 'stage',
      slot: 'mid',
      priority: 10,
      biasIds: ['herding', 'overconfidence'],
      when: function (ctx) { return ctx.trend === 'up'; },
      template: function (ctx) {
        return {
          leek: '随着' + ctx.magnitudeLabel + '涨幅累积，观望者开始动摇：前期没买被解读为自己看错了，于是在已经上涨一段之后追入，仓位比初期计划的更重。',
          counter: '把问题从现在还能不能买换成当前价格的风险收益比是否仍满足买入标准；不满足时，已经错过的部分不属于你，不接受情绪压力下的追价。',
          reason: '踏空痛苦随涨幅累积，买入触发点从价值判断切换为情绪压力。'
        };
      }
    },
    {
      id: 'R-UP-FINAL',
      layer: 'stage',
      slot: 'final',
      priority: 10,
      biasIds: ['overconfidence'],
      when: function (ctx) { return ctx.trend === 'up'; },
      template: function (ctx) {
        return {
          leek: '行情末段，早期入场者的浮盈被归因于自己的判断力，仓位加到最重，对风险的讨论被视为踏空者的酸话。',
          counter: '在情绪最热的阶段执行的是预先写好的减仓清单而非加仓清单：卖出条件触发时机械执行，不与市场辩论。',
          reason: '连续盈利诱发过度自信，仓位峰值往往出现在价格峰值附近。'
        };
      }
    },
    {
      id: 'R-DOWN-INITIAL',
      layer: 'stage',
      slot: 'initial',
      priority: 10,
      biasIds: ['loss_aversion'],
      when: function (ctx) { return ctx.trend === 'down'; },
      template: function (ctx) {
        return {
          leek: '下跌初期，浮亏头寸被默认持有：只要不卖就没亏成为心理防线，止损计划被搁置，取而代之的是对反弹的预期。',
          counter: '止损应在买入前写成书面规则或条件；浮亏出现后要回答的问题不是会不会反弹，而是如果现在空仓，会不会以当前价格买入。',
          reason: '损失厌恶使确认亏损的心理成本高于继续持有，止损被系统性推迟。'
        };
      }
    },
    {
      id: 'R-DOWN-MID',
      layer: 'stage',
      slot: 'mid',
      priority: 10,
      biasIds: ['loss_aversion', 'anchoring'],
      when: function (ctx) { return ctx.trend === 'down'; },
      template: function (ctx) {
        return {
          leek: '持续下跌中，持有者减少看盘频率，用长期持有、价值投资重新包装被动套牢，回避一切确认亏损的动作。',
          counter: '区分主动长期持有与被动套牢：能用当前信息复述仍持有该头寸的理由（而非买入时的理由）才算前者，否则执行预先设定的退出规则。',
          reason: '回避确认亏损与成本价锚定共同作用，套牢被叙事重新定义为策略。'
        };
      }
    },
    {
      id: 'R-DOWN-FINAL',
      layer: 'stage',
      slot: 'final',
      priority: 10,
      biasIds: ['loss_aversion', 'herding'],
      when: function (ctx) { return ctx.trend === 'down'; },
      template: function (ctx) {
        return {
          leek: '深度套牢后账户被搁置，投资者对市场失去信心，在底部区域不再做任何决策；部分人在最恐慌的放量下跌中一次性割出。',
          counter: '在最想彻底离场的时候，把全部卖出降级为按预案分批处理；彻底不看账户不是风控，只是停止接收反馈。',
          reason: '长期亏损耗尽心理承受力，决策从坚持直接跳到放弃，跳过所有中间选项。'
        };
      }
    },
    {
      id: 'R-FLAT-INITIAL',
      layer: 'stage',
      slot: 'initial',
      priority: 10,
      biasIds: ['overconfidence'],
      when: function (ctx) { return ctx.trend === 'flat'; },
      template: function (ctx) {
        return {
          leek: '横盘初期，无方向的市场被解读为机会在个股，散户开始高频寻找题材与消息，交易频率明显上升。',
          counter: '震荡市中先统计自己过去一个季度交易次数与净收益的关系；没有明确优势时，减少操作本身就是正收益决策。',
          reason: '控制错觉使做点什么看起来优于等待，换手成本在不知不觉中累积。'
        };
      }
    },
    {
      id: 'R-FLAT-MID',
      layer: 'stage',
      slot: 'mid',
      priority: 10,
      biasIds: ['disposition_effect'],
      when: function (ctx) { return ctx.trend === 'flat'; },
      template: function (ctx) {
        return {
          leek: '震荡持续，每次小幅盈利都被迅速兑现，小幅亏损则留着等回本，账户在反复买卖的自我感觉良好中被交易成本摊薄。',
          counter: '对每一笔短线交易预先写明买入理由、退出价位与时间上限；到期未触发就退出，不把短线做成长线。',
          reason: '处置效应在震荡市中表现为卖盈持亏的高频循环：盈利单拿不住，亏损单放不下。'
        };
      }
    },
    {
      id: 'R-FLAT-FINAL',
      layer: 'stage',
      slot: 'final',
      priority: 10,
      biasIds: ['overconfidence', 'herding'],
      when: function (ctx) { return ctx.trend === 'flat'; },
      template: function (ctx) {
        return {
          leek: '横盘末期，频繁交易者账面原地踏步，部分人因浪费时间而在区间突破前夕清仓离场，或在最后一次假突破中重仓追入。',
          counter: '区间末端降低仓位而非加码押注方向；突破是否成立由事先定义的确认条件判断，不由单次波动幅度判断。',
          reason: '长期无反馈消磨纪律，决策质量在区间末端最低，而那恰好是方向选择的前夜。'
        };
      }
    },

    /* ============ Stage 规则：关键情景专属（priority 20，压过通用骨架） ============ */
    {
      id: 'R-UP-LARGE-INITIAL',
      layer: 'stage',
      slot: 'initial',
      priority: 20,
      biasIds: ['anchoring', 'overconfidence'],
      when: function (ctx) { return ctx.trend === 'up' && ctx.pattern === 'trending' && ctx.magnitude === 'large'; },
      template: function (ctx) {
        return {
          leek: '单边大涨初期，散户的典型反应是怀疑：把急涨解读为炒作与诱多，坚信会回调，拒绝参与或仅象征性建仓。',
          counter: '判断是否参与应基于独立的买入标准而非涨幅本身；涨幅大不是回避的理由，正如跌幅大不是买入的理由，两者都是锚定历史价格的变体。',
          reason: '历史价格锚定使人把已经涨了误认为所以贵了，初期的观望是锚定而非谨慎。'
        };
      }
    },
    {
      id: 'R-UP-LARGE-MID',
      layer: 'stage',
      slot: 'mid',
      priority: 20,
      biasIds: ['herding'],
      when: function (ctx) { return ctx.trend === 'up' && ctx.pattern === 'trending' && ctx.magnitude === 'large'; },
      template: function (ctx) {
        return {
          leek: '大涨中段，周围的盈利截图与亢奋叙事形成信息瀑布，最初的怀疑者陆续投降，在涨幅最大的阶段追入，买入理由从分析变成别人都在赚。',
          counter: '把信息来源与决策依据分开：别人都在买不构成任何买入逻辑；追入前写出这笔交易独立的看空情形，写不出就不买。',
          reason: '羊群效应在放量亢奋中接管决策，价格本身被当作正确性的证明。'
        };
      }
    },
    {
      id: 'R-UP-LARGE-FINAL',
      layer: 'stage',
      slot: 'final',
      priority: 20,
      biasIds: ['overconfidence', 'herding'],
      when: function (ctx) { return ctx.trend === 'up' && ctx.pattern === 'trending' && ctx.magnitude === 'large'; },
      template: function (ctx) {
        return {
          leek: '大涨末段，连续正确强化了我看懂了这轮行情的自信，仓位推到满仓并叠加杠杆，止损被取消，因为回调被当作上车机会。',
          counter: '杠杆决策只能基于压力测试——若回撤到某一幅度我是否被迫平仓——而不能基于对行情的信心；末段要执行的是分批兑现计划，而不是最后一次加仓。',
          reason: '过度自信在盈利反馈中自我强化，风险敞口在情绪顶点达到最大。'
        };
      }
    },
    {
      id: 'R-DOWN-LARGE-INITIAL',
      layer: 'stage',
      slot: 'initial',
      priority: 20,
      biasIds: ['anchoring', 'loss_aversion'],
      when: function (ctx) { return ctx.trend === 'down' && ctx.pattern === 'trending' && ctx.magnitude === 'large'; },
      template: function (ctx) {
        return {
          leek: '单边大跌初期，浮亏迅速扩大，持有者以已经跌了这么多、还能跌到哪去拒绝止损，把持仓当成必须等回本的义务。',
          counter: '下跌幅度不构成支撑：检查当前基本面与买入逻辑是否仍成立；若不成立，亏损不会因等待自动修复，先执行预先设定的退出规则。',
          reason: '近期高点锚定把跌幅误读为便宜，损失厌恶把止损推迟到无法承受为止。'
        };
      }
    },
    {
      id: 'R-DOWN-LARGE-MID',
      layer: 'stage',
      slot: 'mid',
      priority: 20,
      biasIds: ['anchoring', 'overconfidence'],
      when: function (ctx) { return ctx.trend === 'down' && ctx.pattern === 'trending' && ctx.magnitude === 'large'; },
      template: function (ctx) {
        return {
          leek: '大跌中段，抄底叙事兴起，持有者与空仓者都把摊低成本当作主动操作：每跌一段加一笔，均价不断下移，仓位不断放大。',
          counter: '摊低成本改变的是账面均价，不是头寸质量；每一笔加仓都应通过独立检验——假设没有既有持仓，这笔资金此刻是否仍会买入。',
          reason: '成本价锚定驱动摊薄行为，账面均价的下降制造更接近解套的幻觉。'
        };
      }
    },
    {
      id: 'R-DOWN-LARGE-FINAL',
      layer: 'stage',
      slot: 'final',
      priority: 20,
      biasIds: ['herding', 'loss_aversion'],
      when: function (ctx) { return ctx.trend === 'down' && ctx.pattern === 'trending' && ctx.magnitude === 'large'; },
      template: function (ctx) {
        return {
          leek: '大跌末段，放量恐慌盘涌出，最顽固的持有者在情绪极值点一次性割出，卖出理由从估值变成我受不了了。',
          counter: '决定卖出的是预案中的条件，不是情绪强度；若必须在恐慌中操作，把一次性清仓拆成预先定义的几笔，避免在群体情绪的最低点完成全部交易。',
          reason: '恐慌中的卖出是羊群踩踏的镜像：价格本身成为卖出信号，割在群体情绪的极值点。'
        };
      }
    },
    {
      id: 'R-UP-SMALL-MID',
      layer: 'stage',
      slot: 'mid',
      priority: 20,
      biasIds: ['disposition_effect'],
      when: function (ctx) { return ctx.trend === 'up' && ctx.pattern === 'trending' && ctx.magnitude === 'small'; },
      template: function (ctx) {
        return {
          leek: '温和上涨中，持仓者在小有浮盈时迅速兑现、落袋为安，随后看着价格继续上行，又在更高位置追回。',
          counter: '卖出应基于头寸的未来预期而非账面已有盈利；若趋势判断未变，退出点位由事先设定的目标触发，而不是赚了一点的感觉。',
          reason: '处置效应使盈利被过早实现、机会被让渡，随后的追高又把成本抬回市场。'
        };
      }
    },
    {
      id: 'R-DOWN-RANGING-MID',
      layer: 'stage',
      slot: 'mid',
      priority: 20,
      biasIds: ['anchoring', 'disposition_effect'],
      when: function (ctx) { return ctx.trend === 'down' && ctx.pattern === 'ranging'; },
      template: function (ctx) {
        return {
          leek: '下跌后的反复震荡中，持有者把全部希望寄托于回到成本价：每次反弹接近买入价就急切卖出，恰好卖在修复行情的起点。',
          counter: '成本价与市场的未来走势无关；卖出决策应回答当前价格往后看、持有与卖出哪个期望更优，而不是我回本了吗。',
          reason: '成本价锚与处置效应合谋，解套即抛让投资者系统性地卖在行情起点。'
        };
      }
    },
    {
      id: 'R-UP-RANGING-MID',
      layer: 'stage',
      slot: 'mid',
      priority: 20,
      biasIds: ['overconfidence', 'anchoring'],
      when: function (ctx) { return ctx.trend === 'up' && ctx.pattern === 'ranging'; },
      template: function (ctx) {
        return {
          leek: '震荡偏强的市场里，散户自信能精准做波段：涨了追、跌了割，每一次操作都有理由，年末一算却跑输简单持有。',
          counter: '先完整记录十笔波段操作的结果，再评估自己是否具备波段优势；没有证据前默认不具备，用持有代替操作。',
          reason: '过度自信把随机波动误认为可把握的规律，交易成本与两头挨打持续侵蚀收益。'
        };
      }
    },

    /* ============ Modifier 规则：无 slot = 合并进 mid 步骤的措辞与追溯（priority 20） ============ */
    {
      id: 'M-SENTIMENT-EUPHORIC',
      layer: 'modifier',
      priority: 20,
      biasIds: ['herding', 'overconfidence'],
      when: function (ctx) { return ctx.factors.sentiment === 'euphoric'; },
      template: function (ctx) {
        return {
          leek: '',
          counter: '',
          reason: '市场情绪亢奋放大了上述倾向：周围的盈利叙事与乐观预期构成信息瀑布，独立判断被群体共识替代，自信与仓位同步膨胀。'
        };
      }
    },
    {
      id: 'M-SENTIMENT-FEARFUL',
      layer: 'modifier',
      priority: 20,
      biasIds: ['herding', 'loss_aversion'],
      when: function (ctx) { return ctx.factors.sentiment === 'fearful'; },
      template: function (ctx) {
        return {
          leek: '',
          counter: '',
          reason: '市场恐慌情绪下，价格本身成为决策依据：群体性抛售压力使持有者怀疑一切既有逻辑，风险承受力在最低点被击穿。'
        };
      }
    },
    {
      id: 'M-SENTIMENT-NEUTRAL',
      layer: 'modifier',
      priority: 20,
      biasIds: ['anchoring'],
      when: function (ctx) { return ctx.factors.sentiment === 'neutral'; },
      template: function (ctx) {
        return {
          leek: '',
          counter: '',
          reason: '情绪中性意味着缺乏群体共识可依，决策权重向个人锚点（成本价、历史价）倾斜，波动更容易被围绕锚点解读。'
        };
      }
    },
    {
      id: 'M-VOLUME-EXPANDING',
      layer: 'modifier',
      priority: 20,
      biasIds: ['herding'],
      when: function (ctx) { return ctx.factors.volume === 'expanding'; },
      template: function (ctx) {
        return {
          leek: '',
          counter: '',
          reason: '放量确认了群体参与度的上升：交易拥挤度提高，羊群效应权重加大，趋势在短期内自我强化，也更容易突然反转。'
        };
      }
    },
    {
      id: 'M-VOLUME-SHRINKING',
      layer: 'modifier',
      priority: 20,
      biasIds: ['anchoring'],
      when: function (ctx) { return ctx.factors.volume === 'shrinking'; },
      template: function (ctx) {
        return {
          leek: '',
          counter: '',
          reason: '缩量意味着分歧减小、关注度下降：个体对锚点的依赖更强，清淡行情中散户更容易以成本价为唯一参照做被动决策。'
        };
      }
    },
    {
      id: 'M-VOLUME-FLAT',
      layer: 'modifier',
      priority: 20,
      biasIds: ['anchoring', 'disposition_effect'],
      when: function (ctx) { return ctx.factors.volume === 'flat'; },
      template: function (ctx) {
        return {
          leek: '',
          counter: '',
          reason: '量能平稳表明缺乏新增群体信号，行情依赖存量博弈维持，羊群效应暂时让位于个体化的锚定与处置行为。'
        };
      }
    },
    {
      id: 'M-DURATION-SHORT',
      layer: 'modifier',
      priority: 20,
      biasIds: ['overconfidence'],
      when: function (ctx) { return ctx.duration === 'short'; },
      template: function (ctx) {
        return {
          leek: '',
          counter: '',
          reason: '行情持续时间尚短，投资者倾向把数周的波动线性外推为趋势，并把短期结果迅速归因于自己的判断能力。'
        };
      }
    },
    {
      id: 'M-DURATION-LONG',
      layer: 'modifier',
      priority: 20,
      biasIds: ['overconfidence', 'anchoring'],
      when: function (ctx) { return ctx.duration === 'long' && ctx.trend !== 'down'; },
      template: function (ctx) {
        return {
          leek: '',
          counter: '',
          reason: '时间拉长后早期价格成为强锚：投资者用曾经到过的价格衡量贵贱，并用叙事维持长期未兑现的预期。'
        };
      }
    },

    /* ============ Modifier 规则：slot = 'append'，追加剧本步骤（priority 30/40） ============ */
    {
      id: 'M-POSITION-PROFIT',
      layer: 'modifier',
      slot: 'append',
      priority: 30,
      biasIds: ['disposition_effect', 'overconfidence'],
      when: function (ctx) { return ctx.factors.position === 'profit'; },
      template: function (ctx) {
        return {
          leek: '持仓浮盈背景下，账面利润变成心理负担：稍有回撤就担心利润回吐，提前兑现的冲动贯穿全程；同时浮盈被归因于自己的判断，下一步操作更大胆。',
          counter: '对浮盈头寸执行条件化止盈而非感觉止盈：退出条件写死（预先定义的趋势破坏或回撤幅度），条件未触发就持有；加仓前先问，若没有前期浮盈，这笔钱是否仍会投入。',
          reason: '处置效应与过度自信在浮盈中最活跃：过早收割正确头寸，同时放大下一笔赌注。'
        };
      }
    },
    {
      id: 'M-POSITION-BREAKEVEN',
      layer: 'modifier',
      slot: 'append',
      priority: 30,
      biasIds: ['disposition_effect', 'anchoring'],
      when: function (ctx) { return ctx.factors.position === 'breakeven'; },
      template: function (ctx) {
        return {
          leek: '持仓在成本线附近，投资者对价格波动异常敏感：每次接近成本价都触发要不要先出来的纠结，微盈即走的概率显著高于其他状态。',
          counter: '盈亏平衡只是你个人账户的记账线，对市场没有任何意义；按头寸自身的预期决定去留，而不是按别从赚钱变亏钱的恐惧决定。',
          reason: '成本价锚定在盈亏平衡点附近最强，处置效应使微盈被急于兑现。'
        };
      }
    },
    {
      id: 'M-POSITION-LOSS',
      layer: 'modifier',
      slot: 'append',
      priority: 30,
      biasIds: ['loss_aversion'],
      when: function (ctx) { return ctx.factors.position === 'loss'; },
      template: function (ctx) {
        return {
          leek: '持仓浮亏背景下，所有市场信息都被用来论证再等等：止损计划被无限推迟，注意力转向搜集利好以支撑继续持有。',
          counter: '浮亏中只做一件事：核对买入逻辑是否仍成立。成立则按原计划持有并写下复核日期，不成立则执行退出；不新增摊薄操作，不把希望当依据。',
          reason: '损失厌恶在浮亏中主导决策：确认亏损被等同于承认错误，于是一再回避。'
        };
      }
    },
    {
      id: 'M-POSITION-DEEP-LOSS',
      layer: 'modifier',
      slot: 'append',
      priority: 30,
      biasIds: ['loss_aversion', 'anchoring'],
      when: function (ctx) { return ctx.factors.position === 'deep_loss'; },
      template: function (ctx) {
        return {
          leek: '深度浮亏下，投资者进入装死状态：不再看盘、拒绝讨论该头寸，同时把摊低成本当作唯一的积极动作，越跌越补。',
          counter: '深亏头寸按固定顺序处理：先判断若无持仓是否愿意现价买入——是，则按独立预算补仓而非情绪化摊薄；否，则制定分批退出计划。最不允许的动作是既不处理也不复盘。',
          reason: '成本价锚与损失厌恶在深亏中耦合最强：均价幻觉驱动摊薄，回避机制冻结决策。'
        };
      }
    },
    {
      id: 'M-POSITION-NONE',
      layer: 'modifier',
      slot: 'append',
      priority: 30,
      biasIds: ['herding'],
      when: function (ctx) { return ctx.factors.position === 'none'; },
      template: function (ctx) {
        if (ctx.trend === 'up') {
          return {
            leek: '空仓面对上涨，踏空焦虑逐日累积：再不上车就来不及了取代买入标准，最终在情绪而非分析的驱动下追入。',
            counter: '空仓是一种合法头寸；若独立判断值得参与，按买入标准建立第一笔仓并预设加仓与放弃条件，而不是因为别人都赚了而一次性重仓。',
            reason: '空仓状态下的踏空焦虑会替代独立判断成为买入动机。'
          };
        }
        if (ctx.trend === 'down') {
          return {
            leek: '空仓面对下跌，投资者产生捡便宜的冲动：把跌幅当作折扣，急于证明自己能抄到底。',
            counter: '空仓者的优势是选择权：只有独立买点出现才动用，跌幅本身不是买点；维护观察清单与触发条件，条件之外一律不动。',
            reason: '空仓状态下的抄底冲动会替代独立判断成为买入动机。'
          };
        }
        return {
          leek: '空仓面对横盘，手痒成为主要风险：在没有方向的市场里硬找机会，为了参与而参与。',
          counter: '没有交易信号时，空仓等待本身就是操作；把精力用于完善观察清单，而不是制造交易。',
          reason: '空仓状态下的参与冲动会替代独立判断成为买入动机。'
        };
      }
    },
    {
      id: 'M-DURATION-LONG-DOWN',
      layer: 'modifier',
      slot: 'append',
      priority: 40,
      biasIds: ['loss_aversion'],
      when: function (ctx) { return ctx.duration === 'long' && ctx.trend === 'down'; },
      template: function (ctx) {
        return {
          leek: '超过一年的下跌耗尽了所有叙事：持有者从等反弹退化为麻木躺平，既不止损也不复盘，账户被实质遗弃。',
          counter: '长期下跌后需要的不是更多耐心而是正式复核：定一个日期，用当前信息重新做一遍持有或退出的决定；不做决定本身也是一个决定，而且通常是最差的那个。',
          reason: '长期浮亏使损失厌恶从拒绝止损演变为拒绝思考，决策机能彻底关闭。'
        };
      }
    }
  ];
})();
