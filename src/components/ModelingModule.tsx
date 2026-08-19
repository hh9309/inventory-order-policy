import React, { useState } from 'react';
import {
  Layers,
  HelpCircle,
  TrendingDown,
  Clock,
  ShieldAlert,
  ArrowRight,
  Info,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';
import { InventoryParameters, SimulationSummary } from '../types/inventory';
import { computeExpectedCost } from '../utils/mathFormulas';
import { MathText, InlineMath, BlockMath } from './MathText';

interface ModelingModuleProps {
  params: InventoryParameters;
  summary: SimulationSummary;
}

export const ModelingModule: React.FC<ModelingModuleProps> = ({ params, summary }) => {
  const [selectedSymbol, setSelectedSymbol] = useState<string | null>('s');

  const costBreakdown = computeExpectedCost(params.s, params.S, params);
  const totalTheoreticalCost = costBreakdown.totalExpectedCost;

  const symbolDetails: Record<
    string,
    { name: string; value: string; unit: string; formula: string; explanation: string; impact: string }
  > = {
    s: {
      name: '再订货点 (Reorder Point s)',
      value: `${params.s}`,
      unit: '件',
      formula: 's = \\mu_D \\cdot L + SS',
      explanation: '库存位置触及或跌破该警戒线时，系统必须立即向供应商触发补货指令。用于防御交货期 L 内的随机需求波动。',
      impact: `当前安全库存 SS = ${(params.s - params.demandMean * params.leadTimeMean).toFixed(1)} 件 (安全系数 z = ${summary.safetyFactorZ.toFixed(2)})。`,
    },
    S: {
      name: '目标最高库存 (Order-Up-To Level S)',
      value: `${params.S}`,
      unit: '件',
      formula: 'S = s + Q^*',
      explanation: '补货触发后将库存位置填满至的目标上限。其与 s 的差额 (S - s) 决定了平均订货批量，用于摊薄固定订货成本 K。',
      impact: `当前单次订货目标批量 Q = ${params.S - params.s} 件，平均补货周期 E[T] = ${((params.S - params.s) / params.demandMean).toFixed(1)} 天。`,
    },
    K: {
      name: '单次固定订货费 (Fixed Order Cost K)',
      value: `¥${params.K}`,
      unit: '元/次',
      formula: 'C_{order} = K \\cdot \\frac{\\mu_D}{S - s}',
      explanation: '无论订货数量多少均需支付的固定物流发运、报关、调度或换模成本。驱动批量经济性。',
      impact: `贡献日均订货费用 ¥${costBreakdown.orderComponent.toFixed(2)} (${((costBreakdown.orderComponent / totalTheoreticalCost) * 100).toFixed(1)}%)。`,
    },
    h: {
      name: '单位持存成本 (Unit Holding Cost h)',
      value: `¥${params.h}`,
      unit: '元/件/天',
      formula: 'C_{hold} = h \\cdot \\left( s - \\mu_D L + \\frac{S - s}{2} \\right)',
      explanation: '单件商品在库房多存放一天的资金占用利息、仓租、保险、损耗与温控折旧费。',
      impact: `贡献日均持存费用 ¥${costBreakdown.holdingComponent.toFixed(2)} (${((costBreakdown.holdingComponent / totalTheoreticalCost) * 100).toFixed(1)}%)。`,
    },
    p: {
      name: '单位缺货惩罚费 (Stockout Penalty Cost p)',
      value: `¥${params.p}`,
      unit: '元/件',
      formula: 'C_{short} = p \\cdot \\frac{\\sigma_{DL} G(z) \\mu_D}{S - s}',
      explanation: '当发生缺货时所面临的违约赔偿金、客户流失估值或产线停机损失。',
      impact: `贡献日均缺货损失 ¥${costBreakdown.shortageComponent.toFixed(2)} (${((costBreakdown.shortageComponent / totalTheoreticalCost) * 100).toFixed(1)}%)。`,
    },
    L: {
      name: '交货时滞 (Lead Time L)',
      value: `${params.leadTimeMean} ± ${params.leadTimeStd}`,
      unit: '天',
      formula: 'L \\sim \\mathcal{N}(\\mu_L, \\sigma_L^2)',
      explanation: '从下达采购订单到货物实际入库上架可供销售的时间延迟。L 的方差会直接加剧缺货风险。',
      impact: `交货期内期望总需求 = ${(params.demandMean * params.leadTimeMean).toFixed(1)} 件。`,
    },
    IP: {
      name: '库存位置 (Inventory Position IP)',
      value: `${summary.records.length > 0 ? summary.records[summary.records.length - 1].inventoryPosition : params.initialInventory}`,
      unit: '件',
      formula: 'IP(t) = I(t) + IO(t) - B(t)',
      explanation: '现有物理库存 (On-hand) + 在途已订未到 (On-order) - 缺货积压 (Backlog)。(s,S) 策略决策的真正控制标的。',
      impact: '避免在货物仍在途时重复盲目下单引发库存严重超标。',
    },
    Gz: {
      name: '标准损失函数 (Standard Loss Function G(z))',
      value: 'G(z) = φ(z) - z(1-Φ(z))',
      unit: '纯数',
      formula: '\\mathbb{E}[\\max(0, D_L - s)] = \\sigma_{DL} G(z)',
      explanation: '衡量正态分布右尾部超越安全红线 s 的单边期望缺货量积分，是推导解析缺货成本的核心工具。',
      impact: `当前安全系数 z = ${summary.safetyFactorZ.toFixed(2)}，周期单次期望缺货极小。`,
    },
  };

  return (
    <div className="space-y-6">
      {/* Module Title Banner */}
      <div className="bg-white rounded-xl p-6 border border-[#E1E8ED] shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-[#0984E3] font-bold text-xs tracking-wider uppercase">
            <Layers className="w-4 h-4" />
            <span>模块 1 · 精细化运筹建模 (Mathematical Foundations)</span>
          </div>
          <h2 className="text-xl font-bold text-[#2D3436] mt-1 flex items-center gap-2 flex-wrap">
            <MathText text="$(s, S)$ 随机库存策略形式化定义与长周期期望成本推导" as="span" />
          </h2>
          <p className="text-xs text-[#636E72] mt-1 max-w-3xl">
            <MathText text="形式化定义现有物理库存 $I(t)$、净库存 $NI(t)$、在途库存 $IO(t)$ 与库存位置 $IP(t)$，建立动态状态转移方程，并基于 Renewal-Reward 续酬理论展开总期望成本 $TC(s, S)$ 的严格数学拆解。" />
          </p>
        </div>

        {/* Quick Theory Badge */}
        <div className="bg-[#F7F9FC] p-3 rounded-lg border border-[#E1E8ED] text-xs font-mono shrink-0">
          <div className="text-[#636E72] text-[10px] uppercase font-bold">理论最优解参考</div>
          <div className="text-[#0984E3] font-bold text-sm">
            <InlineMath math={`s^* = ${summary.optimalS}`} />, <InlineMath math={`S^* = ${summary.optimalBigS}`} />
          </div>
          <div className="text-[#2D3436] text-[11px] mt-0.5">
            最优日均 <InlineMath math="TC^*" /> ≈ ¥{summary.optimalExpectedCost.toFixed(1)} / 天
          </div>
        </div>
      </div>

      {/* Slices Grid: 4 Core Theoretical Pillars */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Card 1: 状态空间与库存位置定义 */}
        <div className="bg-white rounded-xl p-5 border border-[#E1E8ED] shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-[#E1E8ED] pb-3">
            <h3 className="text-sm font-bold text-[#2D3436] flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#0984E3]"></span>
              <MathText text="1. 状态空间与库存位置 (Inventory Position $IP$)" as="span" />
            </h3>
            <span className="text-[11px] font-mono text-[#636E72]">Formal Definitions</span>
          </div>

          <div className="space-y-3 text-xs text-[#2D3436]">
            <p className="leading-relaxed">
              <MathText text="在包含交货延迟 $L$ 的多期随机库存系统中，若决策者仅依据物理库存 $I(t)$ 决策，会导致在货品在途期间产生**重复虚假缺货下单**。因此，决策变量必须绑定在**库存位置 (Inventory Position, $IP$)**：" />
            </p>

            {/* Formula Block */}
            <div className="bg-[#2D3436] text-white p-3.5 rounded-lg font-mono text-sm shadow-inner flex items-center justify-between">
              <span className="text-[#81D4FA] font-bold">
                <InlineMath math="IP(t) = I(t) + IO(t) - B(t)" />
              </span>
              <span className="text-[10px] text-[#B2BEC3] font-sans">关键状态标的</span>
            </div>

            <div className="grid grid-cols-3 gap-2 text-[11px] font-mono text-center">
              <div className="bg-[#F7F9FC] p-2 rounded border border-[#E1E8ED]">
                <div className="text-[#636E72]">
                  <MathText text="物理库存 $I(t)$" />
                </div>
                <div className="font-bold text-[#0984E3] mt-0.5">{summary.averageOnHand.toFixed(0)} 件 (均值)</div>
              </div>
              <div className="bg-[#F7F9FC] p-2 rounded border border-[#E1E8ED]">
                <div className="text-[#636E72]">
                  <MathText text="在途库存 $IO(t)$" />
                </div>
                <div className="font-bold text-[#00B894] mt-0.5">{((params.demandMean * params.leadTimeMean)).toFixed(0)} 件 (期望)</div>
              </div>
              <div className="bg-[#F7F9FC] p-2 rounded border border-[#E1E8ED]">
                <div className="text-[#636E72]">
                  <MathText text="缺货积压 $B(t)$" />
                </div>
                <div className="font-bold text-[#E74C3C] mt-0.5">{summary.totalStockoutUnits} 件 (累计)</div>
              </div>
            </div>

            {/* State Transition Matrix */}
            <div className="border border-[#E1E8ED] rounded-lg p-3.5 bg-[#F7F9FC] space-y-2">
              <div className="font-semibold text-[#2D3436] text-xs flex items-center gap-1.5">
                <ArrowRight className="w-3.5 h-3.5 text-[#0984E3]" />
                <span>动态状态转移方程 (Discrete Time Transitions):</span>
              </div>
              <div className="font-mono text-[11px] space-y-1.5 text-[#2D3436] bg-white p-2.5 rounded border border-[#E1E8ED]">
                <div><InlineMath math="IP(t) = IP(t-1) + Q(t) - D(t)" /></div>
                <div><InlineMath math="I(t) = \max\Big(0, \; I(t-1) + \text{Arrival}(t) - D(t)\Big)" /></div>
                <div><InlineMath math="B(t) = \max\Big(0, \; B(t-1) + D(t) - I(t-1) - \text{Arrival}(t)\Big)" /></div>
              </div>
            </div>
          </div>
        </div>

        {/* Card 2: 决策动作映射与触发规则 */}
        <div className="bg-white rounded-xl p-5 border border-[#E1E8ED] shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-[#E1E8ED] pb-3">
            <h3 className="text-sm font-bold text-[#2D3436] flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#0288D1]"></span>
              <MathText text="2. $(s, S)$ 策略决策动作映射" as="span" />
            </h3>
            <span className="text-[11px] font-mono text-[#636E72]">Policy Action Rule</span>
          </div>

          <div className="space-y-3 text-xs text-[#2D3436]">
            <p className="leading-relaxed">
              <MathText text="在每个盘点时刻 $t$，决策函数 $Q(IP(t))$ 的解析形式为二元阶跃映射：" />
            </p>

            <div className="bg-[#2D3436] text-white p-4 rounded-lg font-mono text-xs shadow-inner leading-relaxed">
              <div className="text-[#81D4FA] font-bold mb-1">
                <InlineMath math="Q(IP) =" />
              </div>
              <div className="pl-4 space-y-1 text-emerald-300">
                <div>• <InlineMath math="S - IP" />, &nbsp;&nbsp; 当 <InlineMath math="IP \le s" /> (触发大额补货)</div>
                <div className="text-rose-300">• <InlineMath math="0" />, &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; 当 <InlineMath math="IP > s" /> (不采取订货动作)</div>
              </div>
            </div>

            <div className="p-3 bg-[#E1F5FE] rounded-lg border border-[#B3E5FC] text-[11px] text-[#0288D1] leading-relaxed">
              <strong>运筹控制本质：</strong> <MathText text="$(s, S)$ 策略本质上构成了**脉冲式非线性状态反馈控制器**。阈值 $s$ 负责控制**订货频率与抗缺货安全裕度**，而极差 $(S - s)$ 则决定了**每次订货的经济批量**。" />
            </div>

            {/* Current Evaluation Box */}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 bg-[#F7F9FC] rounded-lg border border-[#E1E8ED]">
                <div className="text-[#636E72] text-[10px]">
                  <MathText text="当前订货批量 $\Delta Q$" />
                </div>
                <div className="text-base font-bold font-mono text-[#0984E3] mt-0.5">
                  {params.S - params.s} 件
                </div>
                <div className="text-[10px] text-[#636E72] mt-0.5">最优推荐批量: {summary.optimalBigS - summary.optimalS} 件</div>
              </div>
              <div className="p-3 bg-[#F7F9FC] rounded-lg border border-[#E1E8ED]">
                <div className="text-[#636E72] text-[10px]">当前安全库存 SS</div>
                <div className="text-base font-bold font-mono text-[#2D3436] mt-0.5">
                  {(params.s - params.demandMean * params.leadTimeMean).toFixed(1)} 件
                </div>
                <div className="text-[10px] text-[#636E72] mt-0.5">防御期望交货期需求: {(params.demandMean * params.leadTimeMean).toFixed(0)} 件</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Card 3: 续酬理论初等展开 (Renewal-Reward Decomposition) */}
      <div className="bg-white rounded-xl p-6 border border-[#E1E8ED] shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-[#E1E8ED] pb-3">
          <div>
            <h3 className="text-base font-bold text-[#2D3436] flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#0984E3]"></span>
              <MathText text="3. 初等续酬定理与长周期日均期望成本函数 $TC(s, S)$ 展开" as="span" />
            </h3>
            <p className="text-xs text-[#636E72] mt-0.5">
              Renewal Theory & Long-Run Average Expected Cost Formulation
            </p>
          </div>
          <span className="text-xs text-[#636E72] font-mono">
            <InlineMath math="\mathbb{E}[C] / \mathbb{E}[T]" />
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Formula */}
          <div className="lg:col-span-2 space-y-3 text-xs text-[#2D3436]">
            <p className="leading-relaxed">
              <MathText text="由于库存过程在每次将 $IP$ 补满至 $S$ 时发生**随机再生 (Regeneration)**，根据初等续酬定理（Renewal-Reward Theorem），无限期长跑日均期望总成本等于单个再生周期的期望总费用除以期望周期长度：" />
            </p>

            {/* Formula Block */}
            <div className="bg-[#2D3436] text-white p-4 rounded-lg font-mono text-sm shadow-inner leading-relaxed overflow-x-auto">
              <div className="text-amber-300 font-semibold mb-2">
                <BlockMath math="TC(s, S) = \frac{\mathbb{E}[\text{Cycle Cost}]}{\mathbb{E}[T_{\text{cycle}}]} = \frac{K + \mathbb{E}[\text{Holding}] + \mathbb{E}[\text{Stockout}]}{\frac{S - s}{\mu_D}}" />
              </div>
              <div className="text-[#DFE6E9] text-xs border-t border-[#444] pt-2 space-y-1.5">
                <div>
                  = <span className="text-[#81D4FA] font-bold"><InlineMath math="\frac{K \cdot \mu_D}{S - s}" /></span> &nbsp;
                  <span className="text-[#B2BEC3]">(固定订货分摊率)</span>
                </div>
                <div>
                  + <span className="text-sky-300 font-bold"><InlineMath math="h \cdot \left( s - \mu_D L + \frac{S - s}{2} \right)" /></span> &nbsp;
                  <span className="text-[#B2BEC3]">(平均持存费用率)</span>
                </div>
                <div>
                  + <span className="text-rose-300 font-bold"><InlineMath math="\frac{p \cdot \sigma_{DL} \cdot G\left(\frac{s - \mu_D L}{\sigma_{DL}}\right) \cdot \mu_D}{S - s}" /></span> &nbsp;
                  <span className="text-[#B2BEC3]">(期望缺货损失率)</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 pt-1">
              <div className="bg-[#E1F5FE] border border-[#B3E5FC] p-2.5 rounded-lg text-center">
                <div className="text-[10px] text-[#0288D1] font-bold">订货成本贡献</div>
                <div className="text-sm font-bold font-mono text-[#0984E3] mt-0.5">
                  ¥{costBreakdown.orderComponent.toFixed(2)}/天
                </div>
                <div className="text-[10px] text-[#636E72]">
                  占比 {((costBreakdown.orderComponent / totalTheoreticalCost) * 100).toFixed(1)}%
                </div>
              </div>
              <div className="bg-[#E8F8F5] border border-[#A3E4D7] p-2.5 rounded-lg text-center">
                <div className="text-[10px] text-[#00B894] font-bold">持存成本贡献</div>
                <div className="text-sm font-bold font-mono text-[#00B894] mt-0.5">
                  ¥{costBreakdown.holdingComponent.toFixed(2)}/天
                </div>
                <div className="text-[10px] text-[#636E72]">
                  占比 {((costBreakdown.holdingComponent / totalTheoreticalCost) * 100).toFixed(1)}%
                </div>
              </div>
              <div className="bg-[#FDEDEC] border border-[#F5B7B1] p-2.5 rounded-lg text-center">
                <div className="text-[10px] text-[#E74C3C] font-bold">缺货惩罚贡献</div>
                <div className="text-sm font-bold font-mono text-[#E74C3C] mt-0.5">
                  ¥{costBreakdown.shortageComponent.toFixed(2)}/天
                </div>
                <div className="text-[10px] text-[#636E72]">
                  占比 {((costBreakdown.shortageComponent / totalTheoreticalCost) * 100).toFixed(1)}%
                </div>
              </div>
            </div>
          </div>

          {/* Interactive Symbol Inspector Sidebar */}
          <div className="bg-[#FCFDFF] p-4 rounded-lg border border-[#E1E8ED] flex flex-col justify-between space-y-3">
            <div>
              <div className="flex items-center justify-between border-b border-[#E1E8ED] pb-2 mb-3">
                <span className="text-xs font-bold text-[#2D3436] flex items-center gap-1">
                  <Info className="w-3.5 h-3.5 text-[#0984E3]" />
                  公式变量探针 (Inspector)
                </span>
                <span className="text-[10px] text-[#636E72]">点击下方符号</span>
              </div>

              {/* Symbol Buttons */}
              <div className="flex flex-wrap gap-1.5 mb-3">
                {Object.keys(symbolDetails).map((sym) => (
                  <button
                    key={sym}
                    onClick={() => setSelectedSymbol(sym)}
                    className={`px-2.5 py-1 rounded text-xs font-mono font-bold cursor-pointer transition ${
                      selectedSymbol === sym
                        ? 'bg-[#0984E3] text-white shadow-xs'
                        : 'bg-white text-[#2D3436] border border-[#E1E8ED] hover:bg-[#F1F2F6]'
                    }`}
                  >
                    {sym}
                  </button>
                ))}
              </div>

              {/* Selected Symbol Card */}
              {selectedSymbol && symbolDetails[selectedSymbol] && (
                <div className="space-y-2 bg-white p-3 rounded-lg border border-[#E1E8ED] text-xs">
                  <div className="flex justify-between items-center font-bold">
                    <span className="text-[#0984E3]">{symbolDetails[selectedSymbol].name}</span>
                    <span className="font-mono text-[#2D3436] bg-[#F1F2F6] px-1.5 py-0.5 rounded text-[11px]">
                      {symbolDetails[selectedSymbol].value} {symbolDetails[selectedSymbol].unit}
                    </span>
                  </div>
                  <div className="text-[11px] font-mono text-[#636E72] bg-[#F7F9FC] p-2 rounded text-center">
                    <InlineMath math={symbolDetails[selectedSymbol].formula} />
                  </div>
                  <p className="text-[11px] text-[#2D3436] leading-relaxed">
                    {symbolDetails[selectedSymbol].explanation}
                  </p>
                  <p className="text-[10px] text-[#00B894] font-medium pt-1 border-t border-[#E1E8ED]">
                    {symbolDetails[selectedSymbol].impact}
                  </p>
                </div>
              )}
            </div>

            <div className="text-[10px] text-[#636E72] italic bg-[#F7F9FC] p-2 rounded border border-[#E1E8ED]">
              💡 提示：在左侧滑块调节参数时，解析公式分解与仿真 Monte Carlo 结果将实时响应同步。
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
