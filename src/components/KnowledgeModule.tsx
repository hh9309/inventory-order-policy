import React, { useState } from 'react';
import {
  BookOpen,
  GitBranch,
  Sparkles,
  Layers,
  HelpCircle,
  TrendingUp,
  ShieldAlert,
  ArrowRight,
  Info,
  CheckCircle2,
  Cpu,
  Compass,
  FileText,
  Activity,
  Zap,
  Box,
  Scale,
  Award,
  AlertTriangle,
  Lightbulb,
  Workflow,
  BarChart3,
  Flame,
} from 'lucide-react';
import { InventoryParameters, SimulationSummary } from '../types/inventory';
import { MathText, InlineMath, BlockMath } from './MathText';

interface KnowledgeModuleProps {
  params: InventoryParameters;
  summary: SimulationSummary;
}

type TopicKey =
  | 'k_convexity'
  | 'renewal'
  | 'genealogy'
  | 'bullwhip'
  | 'lead_time_variance'
  | 'newsvendor_mapping'
  | 'lean_tps'
  | 'industry_cases';

export const KnowledgeModule: React.FC<KnowledgeModuleProps> = ({ params, summary }) => {
  const [selectedTopic, setSelectedTopic] = useState<TopicKey>('k_convexity');
  const [kParamDemo, setKParamDemo] = useState<number>(params.K);

  // Interactive Decision Tree State for Policy Selection
  const [reviewType, setReviewType] = useState<'continuous' | 'periodic'>('continuous');
  const [orderCostLevel, setOrderCostLevel] = useState<'high' | 'low'>('high');
  const [demandFreq, setDemandFreq] = useState<'lumpy' | 'dense'>('dense');

  const topicsList: { id: TopicKey; name: string; icon: any; tag: string }[] = [
    { id: 'k_convexity', name: '1. K-凸性与贝尔曼方程证明', icon: Scale, tag: '核心理论' },
    { id: 'renewal', name: '2. 续酬定理与马尔可夫再生', icon: Activity, tag: '稳态模型' },
    { id: 'genealogy', name: '3. 策略家族谱系与决策树', icon: GitBranch, tag: '选型路由' },
    { id: 'bullwhip', name: '4. 牛鞭效应机理与平滑抑制', icon: Flame, tag: '多级协同' },
    { id: 'lead_time_variance', name: '5. 随机提前期复合方差与损失函数', icon: BarChart3, tag: '风险测度' },
    { id: 'newsvendor_mapping', name: '6. 报童模型分位数与动态映射', icon: Award, tag: '边际分析' },
    { id: 'lean_tps', name: '7. 丰田看板精益与 (s, S) 跨界对话', icon: Workflow, tag: '精益制造' },
    { id: 'industry_cases', name: '8. 四大高端工业场景实战处方', icon: Box, tag: '行业对齐' },
  ];

  return (
    <div className="space-y-6">
      {/* Title Banner */}
      <div className="bg-white rounded-xl p-5 border border-[#E1E8ED] shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-[#0984E3] font-bold text-xs tracking-wider uppercase">
            <BookOpen className="w-4 h-4" />
            <span>模块 7 · 知识导引与理论全景图谱 (Knowledge Guidance & Operations Genealogy)</span>
          </div>
          <h2 className="text-xl font-bold text-[#2D3436] mt-1 flex items-center gap-2 flex-wrap">
            <MathText text="Arrow-Harris-Marschak 定理、Scarf $K$-凸性证明与运筹策略谱系" as="span" />
          </h2>
          <p className="text-xs text-[#636E72] mt-0.5">
            解构随机库存控制理论 70 年演进史：从固定成本 <InlineMath math="K" /> 诱发的 <InlineMath math="K" />-凸性证明，到续酬过程、复合方差分解与工业级牛鞭抑制。
          </p>
        </div>

        {/* Topic Selector Tabs (Grid layout for clear visibility) */}
        <div className="w-full grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-1.5 bg-[#F1F2F6] p-1.5 rounded-xl text-xs">
          {topicsList.map((t) => {
            const Icon = t.icon;
            const isSelected = selectedTopic === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setSelectedTopic(t.id)}
                className={`p-2 rounded-lg transition cursor-pointer flex flex-col items-center text-center justify-between gap-1 ${
                  isSelected
                    ? 'bg-white font-bold text-[#0984E3] shadow-xs border border-[#0984E3]/20'
                    : 'text-[#636E72] hover:text-[#2D3436] hover:bg-white/50'
                }`}
              >
                <div className="flex items-center gap-1">
                  <Icon className={`w-3.5 h-3.5 ${isSelected ? 'text-[#0984E3]' : 'text-[#636E72]'}`} />
                  <span className="text-[10px] font-mono opacity-80">{t.tag}</span>
                </div>
                <span className="text-[11px] leading-tight line-clamp-2">{t.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Prominent High-Contrast Universal Callout Banner */}
      <div className="p-4 bg-[#FFF9EB] border border-[#FFEAA7] rounded-xl text-xs leading-relaxed text-[#846210] shadow-xs flex items-start gap-3">
        <Lightbulb className="w-5 h-5 text-[#E67E22] shrink-0 mt-0.5" />
        <div className="space-y-1">
          <div className="font-bold text-sm text-[#6D4C00] flex items-center gap-2">
            <MathText text="Arrow-Harris-Marschak (1951) & Scarf (1960) 全局最优性定理" as="span" />
            <span className="px-2 py-0.5 rounded bg-amber-200/60 text-amber-900 text-[10px] font-mono font-bold">
              经典运筹学奠基定理
            </span>
          </div>
          <div className="text-[11px] text-[#7A5808]">
            <MathText text="在单次固定订货成本 $K > 0$ 与严格凸单期费用函数 $L(y)$ 的动态规划随机库存控制问题中，最优订货策略必为 $(s, S)$ 双阈值阶跃型策略，且值函数序列 $v_n(x)$ 在整个状态空间上严格保持 $K$-凸性 ($K$-Convexity)。" />
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 1. K-Convexity & Bellman Equation Topic                                    */}
      {/* ========================================================================= */}
      {selectedTopic === 'k_convexity' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Scarf Theorem Formal Definition */}
            <div className="bg-white rounded-xl p-6 border border-[#E1E8ED] shadow-xs space-y-4">
              <div className="border-b border-[#E1E8ED] pb-3">
                <h3 className="text-base font-bold text-[#2D3436] flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#0984E3]"></span>
                  <MathText text="Scarf (1960) 的 $K$-凸性形式化定义与数学严格证明" as="span" />
                </h3>
                <p className="text-xs text-[#636E72] mt-0.5">
                  The Foundation of Optimal Stochastic Dynamic Programming
                </p>
              </div>

              <p className="text-xs text-[#2D3436] leading-relaxed">
                在经典连续凸优化中，局部极小值即全局极小值。但在供应链订货控制中，由于固定物流调配成本 <InlineMath math="K > 0" /> 的存在，只要触发订货量 <InlineMath math="Q > 0" />，成本就会产生阶跃跳跃，导致目标函数非凸。Herbert Scarf 首次引入了 <strong className="text-[#0984E3]">K-凸函数 (<InlineMath math="K" />-Convex Functions)</strong>，彻底奠定了随机库存控制的数学基石：
              </p>

              {/* KaTeX Mathematical Definition Card */}
              <div className="bg-[#2D3436] text-white p-4 rounded-xl font-mono text-xs shadow-inner space-y-2">
                <div className="text-amber-300 font-semibold flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>定义：实数集上的实值函数 <InlineMath math="f(x)" /> 称为 <InlineMath math="K" />-凸函数，当且仅当对任意 <InlineMath math="x \le y" /> 及 <InlineMath math="a \ge 0" />：</span>
                </div>
                <div className="text-[#81D4FA] text-center py-2 bg-black/30 rounded-lg">
                  <BlockMath math="K + f(x + a) - f(x) \ge a \cdot \frac{f(x) - f(x - b)}{b}, \quad \forall b > 0" />
                </div>
                <div className="text-[#B2BEC3] text-[11px] leading-normal">
                  💡 <strong>几何直观意义</strong>：函数在任意点向右的增量斜率，在计入固定成本 <InlineMath math="K" /> 容限后，始终不小于向左的割线斜率。当 <InlineMath math="K = 0" /> 时，即完全退化为经典凸函数定义。
                </div>
              </div>

              {/* Dynamic Programming Bellman Equation */}
              <div className="bg-[#F7F9FC] p-4 rounded-xl border border-[#E1E8ED] text-xs space-y-3">
                <div className="font-bold text-[#2D3436] flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-[#00B894]" />
                  <span>动态规划贝尔曼递归方程 (Bellman Equation):</span>
                </div>
                <div className="bg-white p-2.5 rounded-lg border border-[#E1E8ED] text-center">
                  <BlockMath math="v_n(x) = \min_{y \ge x} \left\{ K \cdot \mathbb{I}_{\{y > x\}} + c(y - x) + L(y) + \alpha \cdot \mathbb{E}\big[v_{n-1}(y - D)\big] \right\}" />
                </div>
                <p className="text-[#636E72] text-[11px] leading-relaxed">
                  通过数学归纳法可严格证明：若单期期望持有与缺货损失费用 <InlineMath math="L(y)" /> 为凸函数，则任意阶段值函数 <InlineMath math="v_n(x)" /> 均严格继承 <InlineMath math="K" />-凸性，因此全局最优决策必为两阶段阶跃解：当 <InlineMath math="x < s_n" /> 时订货至 <InlineMath math="S_n" />，否则不订货。
                </p>
              </div>
            </div>

            {/* Interactive K -> 0 Degradation Simulator */}
            <div className="bg-white rounded-xl p-6 border border-[#E1E8ED] shadow-xs space-y-4">
              <div className="border-b border-[#E1E8ED] pb-3 flex items-center justify-between">
                <h3 className="text-base font-bold text-[#2D3436] flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#0288D1]"></span>
                  <MathText text="策略退化几何演播：当 $K \to 0$ 时" as="span" />
                </h3>
                <span className="text-xs font-mono text-[#0984E3] font-bold">
                  <MathText text="$(s, S) \to \text{Base-Stock } (S-1, S)$" />
                </span>
              </div>

              <p className="text-xs text-[#2D3436] leading-relaxed">
                拖动下方滑块调节固定订货费用 <InlineMath math="K" />。观察当 <InlineMath math="K" /> 逐渐降低至 0 时，最优决策差额 <InlineMath math="\Delta Q^* = S^* - s^*" /> 如何从大批量集装箱发运收缩为 1（即按件一补一的 Base-Stock 极简策略）：
              </p>

              {/* Slider for K */}
              <div className="p-4 bg-[#F7F9FC] rounded-xl border border-[#E1E8ED] space-y-2">
                <div className="flex justify-between text-xs font-mono">
                  <span className="text-[#636E72] flex items-center gap-1">
                    <span>调节固定订货费</span>
                    <InlineMath math="K" />:
                  </span>
                  <strong className="text-[#0984E3] text-sm">¥{kParamDemo} 元/次</strong>
                </div>
                <input
                  type="range"
                  min={0}
                  max={500}
                  step={10}
                  value={kParamDemo}
                  onChange={(e) => setKParamDemo(parseFloat(e.target.value))}
                  className="w-full accent-[#0984E3] cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-[#636E72] font-mono">
                  <span>0 (JIT无批次摩擦)</span>
                  <span>250 (中等发运费)</span>
                  <span>500 (超大集装箱调配费)</span>
                </div>
              </div>

              {/* Dynamic Graphic Representation */}
              {(() => {
                const demoQ = Math.max(1, Math.round(Math.sqrt((2 * kParamDemo * params.demandMean) / Math.max(0.01, params.h))));
                const demoS = Math.round(params.demandMean * params.leadTimeMean + 1.65 * params.demandStd * Math.sqrt(params.leadTimeMean));
                const demoBigS = demoS + demoQ;

                return (
                  <div className="bg-[#FCFDFF] p-4 rounded-xl border border-[#E1E8ED] space-y-3">
                    <div className="grid grid-cols-3 gap-2 text-center text-xs font-mono">
                      <div className="bg-white p-2.5 rounded-lg border border-[#E1E8ED]">
                        <div className="text-[#636E72] text-[10px]">
                          <MathText text="模拟再订货点 $s$" />
                        </div>
                        <div className="font-bold text-[#0984E3] text-sm mt-0.5">{demoS}</div>
                      </div>
                      <div className="bg-white p-2.5 rounded-lg border border-[#E1E8ED]">
                        <div className="text-[#636E72] text-[10px]">
                          <MathText text="模拟目标库存 $S$" />
                        </div>
                        <div className="font-bold text-[#0984E3] text-sm mt-0.5">{demoBigS}</div>
                      </div>
                      <div className="bg-white p-2.5 rounded-lg border border-[#E1E8ED]">
                        <div className="text-[#636E72] text-[10px]">
                          <MathText text="经济批量 $\Delta Q$" />
                        </div>
                        <div className="font-bold text-[#00B894] text-sm mt-0.5">{demoQ} 件</div>
                      </div>
                    </div>

                    <div className="text-[11px] text-[#636E72] leading-relaxed p-3 bg-white rounded-lg border border-[#E1E8ED]">
                      {kParamDemo === 0 ? (
                        <div className="text-[#00B894] font-medium space-y-1">
                          <div className="font-bold flex items-center gap-1">
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>当前 K = 0 (零订货摩擦力)</span>
                          </div>
                          <div>策略退化为按件精准补货的 <strong>Base-Stock 策略 (S-1, S)</strong>，完全消除批量库存积压，实现纯 JIT 极简流。</div>
                        </div>
                      ) : (
                        <div>
                          <strong>当前 K = ¥{kParamDemo}</strong>：因每次发运需支付固定发运费，必须积攒至经济批量 <InlineMath math={`\\Delta Q = ${demoQ}`} /> 件方能摊薄单件运费成本。
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 2. Renewal-Reward Theory & Markov Regeneration                             */}
      {/* ========================================================================= */}
      {selectedTopic === 'renewal' && (
        <div className="bg-white rounded-xl p-6 border border-[#E1E8ED] shadow-xs space-y-6">
          <div className="border-b border-[#E1E8ED] pb-3">
            <h3 className="text-base font-bold text-[#2D3436] flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#00B894]"></span>
              <MathText text="初等续酬定理 (Renewal-Reward Theorem) 与稳态长周期日均成本推导" as="span" />
            </h3>
            <p className="text-xs text-[#636E72] mt-0.5">
              Strict Mathematical Derivation of Long-Run Infinite-Horizon Average Total Cost
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="bg-[#F7F9FC] p-4 rounded-xl border border-[#E1E8ED] space-y-2">
              <span className="font-bold text-[#2D3436] flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#00B894]"></span>
                <span>1. 马尔可夫再生点 (Regeneration)</span>
              </span>
              <p className="text-[#636E72] leading-relaxed">
                在 <InlineMath math="(s, S)" /> 策略下，每当补货订单到货将库存位置 <InlineMath math="IP" /> 填满至 <InlineMath math="S" /> 的时刻，系统在未来的演化与过去的轨迹<strong>条件独立</strong>，构成经典再生循环。
              </p>
            </div>

            <div className="bg-[#F7F9FC] p-4 rounded-xl border border-[#E1E8ED] space-y-2">
              <span className="font-bold text-[#2D3436] flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#0984E3]"></span>
                <span>2. 强大数定律渐近收敛 (SLLN)</span>
              </span>
              <div className="bg-white p-2.5 rounded-lg border border-[#E1E8ED] text-center">
                <BlockMath math="\lim_{t \to \infty} \frac{C(t)}{t} = \frac{\mathbb{E}[C_{\text{cycle}}]}{\mathbb{E}[T_{\text{cycle}}]}" />
              </div>
            </div>

            <div className="bg-[#F7F9FC] p-4 rounded-xl border border-[#E1E8ED] space-y-2">
              <span className="font-bold text-[#2D3436] flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                <span>3. 期望补货周期长度</span>
              </span>
              <div className="bg-white p-2.5 rounded-lg border border-[#E1E8ED] text-center">
                <BlockMath math="\mathbb{E}[T_{\text{cycle}}] = \frac{S - s}{\mu_D}" />
              </div>
            </div>
          </div>

          {/* Detailed Analytical Decomposition Table */}
          <div className="p-5 bg-[#FCFDFF] rounded-xl border border-[#E1E8ED] space-y-3">
            <h4 className="font-bold text-xs text-[#2D3436] flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[#0984E3]" />
              <MathText text="日均总成本 $TC(s, S)$ 三元解析分量分解公式" as="span" />
            </h4>

            <div className="bg-white p-3.5 rounded-lg border border-[#E1E8ED] overflow-x-auto text-center">
              <BlockMath math="TC(s, S) = \underbrace{\frac{K \cdot \mu_D}{S - s}}_{\text{固定订货费率}} + \underbrace{h \left( s - \mu_D \mu_L + \frac{S - s}{2} \right)}_{\text{持存保管费率}} + \underbrace{\frac{p \cdot \sigma_{DL} \cdot G\left(\frac{s - \mu_D \mu_L}{\sigma_{DL}}\right) \cdot \mu_D}{S - s}}_{\text{缺货惩罚损失费率}}" />
            </div>

            <p className="text-[11px] text-[#636E72] leading-relaxed">
              其中 <InlineMath math="G(z) = \phi(z) - z(1 - \Phi(z))" /> 为标准正态单位损失函数。<InlineMath math="TC(s, S)" /> 分别对 <InlineMath math="s" /> 与 <InlineMath math="S" /> 求偏导数并令其为 0，即可精准解析推导理论最优解 <InlineMath math="(s^*, S^*)" />。这也是为什么离散仿真引擎在运行足够天数后，成本数值会严格收敛于该理论解析极值。
            </p>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 3. Policy Genealogy & Interactive Decision Tree                           */}
      {/* ========================================================================= */}
      {selectedTopic === 'genealogy' && (
        <div className="space-y-6">
          {/* Policy Genealogy Table */}
          <div className="bg-white rounded-xl p-6 border border-[#E1E8ED] shadow-xs space-y-4">
            <div className="border-b border-[#E1E8ED] pb-3">
              <h3 className="text-base font-bold text-[#2D3436] flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#0984E3]"></span>
                <MathText text="经典供应链库存控制策略家族全景谱系 (Inventory Policy Genealogy)" as="span" />
              </h3>
              <p className="text-xs text-[#636E72] mt-0.5">
                Continuous vs Periodic Review, Fixed vs Variable Order Batch Comparison
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono border-collapse">
                <thead>
                  <tr className="bg-[#F7F9FC] text-[#2D3436] border-b border-[#E1E8ED]">
                    <th className="p-2.5 font-bold">策略代号</th>
                    <th className="p-2.5 font-bold">盘点机制</th>
                    <th className="p-2.5 font-bold">订货触发条件</th>
                    <th className="p-2.5 font-bold">订货数量 Q</th>
                    <th className="p-2.5 font-bold">适用商业环境与运筹属性</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E1E8ED] text-[#2D3436]">
                  <tr className="bg-[#F0F7FF] font-semibold">
                    <td className="p-2.5 text-[#0984E3]">
                      <MathText text="$(s, S)$" />
                    </td>
                    <td className="p-2.5">连续盘点 (Continuous)</td>
                    <td className="p-2.5">
                      <MathText text="$IP \le s$" />
                    </td>
                    <td className="p-2.5">
                      <MathText text="$S - IP$" />
                    </td>
                    <td className="p-2.5 font-sans">高固定发运费 <InlineMath math="K" />、需求高波动的企业核心物料 (<strong>运筹全局最优解</strong>)</td>
                  </tr>
                  <tr>
                    <td className="p-2.5 font-bold text-[#2D3436]">
                      <MathText text="$(s, Q) / (R, Q)$" />
                    </td>
                    <td className="p-2.5">连续盘点</td>
                    <td className="p-2.5">
                      <MathText text="$IP \le s$" />
                    </td>
                    <td className="p-2.5">
                      <MathText text="固定批量 $Q^*$" />
                    </td>
                    <td className="p-2.5 font-sans">整车发运、标准托盘包装箱规限制等不可变批量场景</td>
                  </tr>
                  <tr>
                    <td className="p-2.5 font-bold text-purple-700">
                      <MathText text="$(T, s, S)$" />
                    </td>
                    <td className="p-2.5">
                      <MathText text="定期盘点 (周期 $T$)" />
                    </td>
                    <td className="p-2.5">
                      <MathText text="在盘点日且 $IP \le s$" />
                    </td>
                    <td className="p-2.5">
                      <MathText text="$S - IP$" />
                    </td>
                    <td className="p-2.5 font-sans">大型超市周度统一采购、供应商联合干线路线配送</td>
                  </tr>
                  <tr>
                    <td className="p-2.5 font-bold text-emerald-700">
                      <MathText text="$(T, S) / (R, S)$" />
                    </td>
                    <td className="p-2.5">
                      <MathText text="定期盘点 (周期 $T$)" />
                    </td>
                    <td className="p-2.5">每个盘点日强制订货</td>
                    <td className="p-2.5">
                      <MathText text="$S - IP$" />
                    </td>
                    <td className="p-2.5 font-sans">便利店每日生鲜日配、固定巡线补货与短保质期生鲜品</td>
                  </tr>
                  <tr>
                    <td className="p-2.5 font-bold text-amber-700">
                      <MathText text="$(S-1, S) \text{ Base-Stock}$" />
                    </td>
                    <td className="p-2.5">连续盘点</td>
                    <td className="p-2.5">每发生一次需求即触发</td>
                    <td className="p-2.5">1 件 (一补一)</td>
                    <td className="p-2.5 font-sans">高货值航空发动机备件、极高单价医疗器械 (<InlineMath math="K \approx 0" />)</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Interactive Decision Tree Widget */}
          <div className="bg-white rounded-xl p-6 border border-[#E1E8ED] shadow-xs space-y-4">
            <div className="flex items-center space-x-2 text-[#0984E3] font-bold text-xs tracking-wider uppercase">
              <Compass className="w-4 h-4" />
              <span>交互式策略选型决策树 (Interactive Policy Selection Tree)</span>
            </div>
            <h4 className="font-bold text-sm text-[#2D3436]">
              根据您的真实业务约束，智能路由推荐最适库存控制策略
            </h4>

            {/* Questions Selection Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              {/* Question 1: Review Type */}
              <div className="p-3.5 bg-[#F7F9FC] rounded-xl border border-[#E1E8ED] space-y-2">
                <label className="font-bold text-[#2D3436] block">1. 仓库信息化与盘点频率</label>
                <div className="space-y-1.5">
                  <button
                    onClick={() => setReviewType('continuous')}
                    className={`w-full p-2 rounded-lg text-left border transition cursor-pointer ${
                      reviewType === 'continuous'
                        ? 'bg-[#0984E3] text-white border-[#0984E3] font-bold'
                        : 'bg-white text-[#636E72] border-[#E1E8ED] hover:border-[#B2BEC3]'
                    }`}
                  >
                    📡 实时联网 / WMS 连续盘点
                  </button>
                  <button
                    onClick={() => setReviewType('periodic')}
                    className={`w-full p-2 rounded-lg text-left border transition cursor-pointer ${
                      reviewType === 'periodic'
                        ? 'bg-[#0984E3] text-white border-[#0984E3] font-bold'
                        : 'bg-white text-[#636E72] border-[#E1E8ED] hover:border-[#B2BEC3]'
                    }`}
                  >
                    📅 固定周期 / 周度或日度定期盘点
                  </button>
                </div>
              </div>

              {/* Question 2: Ordering Cost Level */}
              <div className="p-3.5 bg-[#F7F9FC] rounded-xl border border-[#E1E8ED] space-y-2">
                <label className="font-bold text-[#2D3436] block">
                  <MathText text="2. 单次固定发运费用 $K$" />
                </label>
                <div className="space-y-1.5">
                  <button
                    onClick={() => setOrderCostLevel('high')}
                    className={`w-full p-2 rounded-lg text-left border transition cursor-pointer ${
                      orderCostLevel === 'high'
                        ? 'bg-[#0984E3] text-white border-[#0984E3] font-bold'
                        : 'bg-white text-[#636E72] border-[#E1E8ED] hover:border-[#B2BEC3]'
                    }`}
                  >
                    🚚 高额固定发运费 (集装箱/包车/清关)
                  </button>
                  <button
                    onClick={() => setOrderCostLevel('low')}
                    className={`w-full p-2 rounded-lg text-left border transition cursor-pointer ${
                      orderCostLevel === 'low'
                        ? 'bg-[#0984E3] text-white border-[#0984E3] font-bold'
                        : 'bg-white text-[#636E72] border-[#E1E8ED] hover:border-[#B2BEC3]'
                    }`}
                  >
                    ⚡ 近乎零成本 (快递包月/JIT专线)
                  </button>
                </div>
              </div>

              {/* Question 3: Demand Frequency */}
              <div className="p-3.5 bg-[#F7F9FC] rounded-xl border border-[#E1E8ED] space-y-2">
                <label className="font-bold text-[#2D3436] block">3. 需求流速与货值特征</label>
                <div className="space-y-1.5">
                  <button
                    onClick={() => setDemandFreq('dense')}
                    className={`w-full p-2 rounded-lg text-left border transition cursor-pointer ${
                      demandFreq === 'dense'
                        ? 'bg-[#0984E3] text-white border-[#0984E3] font-bold'
                        : 'bg-white text-[#636E72] border-[#E1E8ED] hover:border-[#B2BEC3]'
                    }`}
                  >
                    🛒 密集连续流 / 中低单价快消品
                  </button>
                  <button
                    onClick={() => setDemandFreq('lumpy')}
                    className={`w-full p-2 rounded-lg text-left border transition cursor-pointer ${
                      demandFreq === 'lumpy'
                        ? 'bg-[#0984E3] text-white border-[#0984E3] font-bold'
                        : 'bg-white text-[#636E72] border-[#E1E8ED] hover:border-[#B2BEC3]'
                    }`}
                  >
                    ✈️ 间歇稀疏慢动 / 超高单价关键备件
                  </button>
                </div>
              </div>
            </div>

            {/* Recommendation Result Card */}
            {(() => {
              let recommendedPolicy = '(s, S)';
              let explanation = '';
              let badgeColor = 'bg-[#0984E3]';

              if (reviewType === 'continuous') {
                if (orderCostLevel === 'high') {
                  recommendedPolicy = '(s, S) 连续双阈值最优策略';
                  explanation = '在实时连续监控下，高额固定发运费要求系统必须在触发再订货点 s 时一次性订满至 S 以平摊物流固定成本，这是数学证明的全局最优解。';
                  badgeColor = 'bg-[#0984E3]';
                } else {
                  if (demandFreq === 'lumpy') {
                    recommendedPolicy = '(S-1, S) Base-Stock 一补一基准库存策略';
                    explanation = '固定发运费极低且物料货值极高、需求离散稀疏，每次消耗 1 件即立即向供应链上游触发 1 件补货，完全消除批量库存积压。';
                    badgeColor = 'bg-amber-600';
                  } else {
                    recommendedPolicy = '(s, S) 或 (s, Q) 连续盘点批量策略';
                    explanation = '若存在托盘箱规等物理约束采用 (s, Q)，若无包装箱规限制则采用 (s, S) 灵活订货。';
                    badgeColor = 'bg-emerald-600';
                  }
                }
              } else {
                if (orderCostLevel === 'high') {
                  recommendedPolicy = '(T, s, S) 定期双阈值策略';
                  explanation = '在固定的盘点周期 T 到达时，检查库存位置是否低于 s。只有低于 s 时才下达大订单补充至 S，有效过滤非必要的发运开销。';
                  badgeColor = 'bg-purple-600';
                } else {
                  recommendedPolicy = '(T, S) 定期强制补足策略 (Periodic Order-up-to)';
                  explanation = '适用于生鲜每日配送或供应商固定巡线补货，每个周期 T 到达时强制下达订单将库存补足到目标水平 S。';
                  badgeColor = 'bg-indigo-600';
                }
              }

              return (
                <div className="p-4 bg-[#F0F7FF] rounded-xl border border-[#0984E3]/30 flex items-start gap-3">
                  <div className={`p-2 rounded-lg text-white font-bold text-xs ${badgeColor} shrink-0`}>
                    推荐策略
                  </div>
                  <div className="space-y-1">
                    <h5 className="font-bold text-sm text-[#0984E3]">{recommendedPolicy}</h5>
                    <p className="text-xs text-[#2D3436] leading-relaxed">{explanation}</p>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 4. Bullwhip Effect & Smoothing                                            */}
      {/* ========================================================================= */}
      {selectedTopic === 'bullwhip' && (
        <div className="bg-white rounded-xl p-6 border border-[#E1E8ED] shadow-xs space-y-6">
          <div className="border-b border-[#E1E8ED] pb-3">
            <h3 className="text-base font-bold text-[#2D3436] flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#E74C3C]"></span>
              <MathText text="$(s, S)$ 策略与供应链牛鞭效应 (Bullwhip Effect) 数学机理与平滑控制" as="span" />
            </h3>
            <p className="text-xs text-[#636E72] mt-0.5">
              Forrester (1961) & Lee-Padmanabhan-Whang (1997) 供应链方差放大定律
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs text-[#2D3436] leading-relaxed">
            <div className="space-y-3">
              <h4 className="font-bold text-[#2D3436] flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-[#E74C3C]" />
                <MathText text="牛鞭效应产生机理与方差放大公式：" as="span" />
              </h4>
              <p>
                当终端客户需求方差为 <InlineMath math="\sigma_D^2" /> 时，采用 <InlineMath math="(s, S)" /> 策略的下游企业因为只有在 <InlineMath math="IP \le s" /> 时才会突然向供应商下达大小为 <InlineMath math="S - IP" /> 的大额订单，导致采购订单呈现<strong>离散脉冲爆发特征</strong>。
              </p>
              <div className="bg-[#2D3436] text-white p-3.5 rounded-xl font-mono text-xs shadow-inner text-center">
                <BlockMath math="\frac{\mathrm{Var}(\text{Order})}{\mathrm{Var}(\text{Demand})} = 1 + \frac{2 L}{p} + \frac{2 L^2}{p^2} + \dots \ge 1.0" />
              </div>
              <p className="text-[#636E72] text-[11px]">
                上游供应商为了应对下游剧烈的订单方差，被迫建立数倍的安全库存，造成全链条严重的资金占用与呆滞报废。
              </p>
            </div>

            <div className="space-y-3">
              <h4 className="font-bold text-[#2D3436] flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#0984E3]" />
                <span>现代供应链抑制与平滑策略：</span>
              </h4>
              <ul className="space-y-2">
                <li className="p-2.5 rounded-lg bg-[#E1F5FE] border border-[#B3E5FC]">
                  <strong className="text-[#0288D1]">1. 级库存控制 (Echelon Stock):</strong> 上游直接根据全链末端 POS 真实流速统一触发补货，穿透各级信息孤岛。
                </li>
                <li className="p-2.5 rounded-lg bg-[#F7F9FC] border border-[#E1E8ED]">
                  <strong>2. VMI 供应商管理库存:</strong> 供应商接管客户库存决策权，通过高频小批次连续配送消除离散阶跃。
                </li>
                <li className="p-2.5 rounded-lg bg-[#F7F9FC] border border-[#E1E8ED]">
                  <strong>3. 缩短交货时滞 L:</strong> 将供应商交货期减半，可使订单方差放大系数呈二次方级数衰减！
                </li>
                <li className="p-2.5 rounded-lg bg-[#F7F9FC] border border-[#E1E8ED]">
                  <strong>4. CPFR 协同规划、预测与补货:</strong> 建立跨企业透明信息共享池，杜绝配额博弈与虚假膨胀。
                </li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 5. Lead Time Demand Variance & Loss Function                              */}
      {/* ========================================================================= */}
      {selectedTopic === 'lead_time_variance' && (
        <div className="bg-white rounded-xl p-6 border border-[#E1E8ED] shadow-xs space-y-6">
          <div className="border-b border-[#E1E8ED] pb-3">
            <h3 className="text-base font-bold text-[#2D3436] flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#0984E3]"></span>
              <MathText text="随机提前期复合方差分解、正态损失积分 $G(z)$ 与双重服务水平" as="span" />
            </h3>
            <p className="text-xs text-[#636E72] mt-0.5">
              Compound Variance of Lead-Time Demand, Normal Loss Integrals and Service Metrics
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
            {/* Total Variance Decomposition */}
            <div className="space-y-4 bg-[#F7F9FC] p-5 rounded-xl border border-[#E1E8ED]">
              <h4 className="font-bold text-[#2D3436] flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-[#0984E3]" />
                <MathText text="全方差分解公式 (Law of Total Variance):" as="span" />
              </h4>

              <p className="text-[#636E72] leading-relaxed">
                当每日需求 <InlineMath math="D \sim (\mu_D, \sigma_D)" /> 与供应商提前期 <InlineMath math="L \sim (\mu_L, \sigma_L)" /> 均为随机变量时，提前期内的累计需求总量的期望与方差为：
              </p>

              <div className="bg-white p-3.5 rounded-lg border border-[#E1E8ED] space-y-2 text-center font-mono">
                <BlockMath math="\mathbb{E}[D_L] = \mu_D \cdot \mu_L" />
                <BlockMath math="\sigma_{DL}^2 = \mathrm{Var}(D_L) = \mu_L \cdot \sigma_D^2 + \mu_D^2 \cdot \sigma_L^2" />
              </div>

              <div className="p-3 bg-amber-50 rounded-lg border border-amber-200 text-[#846210] leading-relaxed">
                🚨 <strong>核心洞见</strong>：注意第二项 <InlineMath math="\mu_D^2 \cdot \sigma_L^2" />！提前期的波动 <InlineMath math="\sigma_L" /> 是以日均需求的<strong>二次方</strong>为乘数放大的！因此在工业界中，压缩供应商交货期方差对降低安全库存的贡献，往往远胜于预测需求本身。
              </div>
            </div>

            {/* Normal Loss Function G(z) */}
            <div className="space-y-4 bg-[#F7F9FC] p-5 rounded-xl border border-[#E1E8ED]">
              <h4 className="font-bold text-[#2D3436] flex items-center gap-1.5">
                <BarChart3 className="w-4 h-4 text-[#00B894]" />
                <MathText text="标准正态单位损失积分函数 $G(z)$:" as="span" />
              </h4>

              <div className="bg-white p-3 rounded-lg border border-[#E1E8ED] text-center font-mono">
                <BlockMath math="G(z) = \int_z^\infty (t - z)\phi(t)dt = \phi(z) - z\big(1 - \Phi(z)\big)" />
              </div>

              <p className="text-[#636E72] leading-relaxed">
                每个补货周期内的预期缺货件数精准等于：
              </p>

              <div className="bg-white p-2.5 rounded-lg border border-[#E1E8ED] text-center font-mono">
                <BlockMath math="\mathbb{E}\big[(D_L - s)^+\big] = \sigma_{DL} \cdot G\left( \frac{s - \mu_D \mu_L}{\sigma_{DL}} \right)" />
              </div>

              <div className="space-y-1.5 pt-1">
                <div className="font-bold text-[#2D3436]">双重服务水平严格区分：</div>
                <div className="text-[11px] text-[#636E72]">
                  • <strong>一类服务水平 (<InlineMath math="\alpha" />)</strong>：周期不发生缺货的概率 <InlineMath math="\alpha = \Phi(z)" />。<br />
                  • <strong>二类服务水平 (<InlineMath math="\beta" /> / Fill Rate)</strong>：满足客户订单件数的比例 <InlineMath math="\beta = 1 - \frac{\sigma_{DL} G(z)}{S - s}" />。
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 6. Newsvendor Mapping & Marginal Analysis                                 */}
      {/* ========================================================================= */}
      {selectedTopic === 'newsvendor_mapping' && (
        <div className="bg-white rounded-xl p-6 border border-[#E1E8ED] shadow-xs space-y-6">
          <div className="border-b border-[#E1E8ED] pb-3">
            <h3 className="text-base font-bold text-[#2D3436] flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#0984E3]"></span>
              <MathText text="经典报童模型 (Newsvendor) 临界分位数与 $(s, S)$ 策略的内在映射" as="span" />
            </h3>
            <p className="text-xs text-[#636E72] mt-0.5">
              Marginal Economic Analysis from Single-Period Critical Fractile to Multi-Period (s, S)
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs text-[#2D3436] leading-relaxed">
            <div className="space-y-3 bg-[#F7F9FC] p-5 rounded-xl border border-[#E1E8ED]">
              <h4 className="font-bold text-[#2D3436] flex items-center gap-1.5">
                <Scale className="w-4 h-4 text-[#0984E3]" />
                <span>经典报童模型边际成本平衡：</span>
              </h4>
              <p>
                考虑单周期订货决策：多订 1 件的超额持存损失为 <InlineMath math="C_o = h" />，少订 1 件的缺货损失为 <InlineMath math="C_u = p" />。最优服务概率必满足临界分位数 (Critical Fractile)：
              </p>
              <div className="bg-white p-3 rounded-lg border border-[#E1E8ED] text-center font-mono">
                <BlockMath math="CR^* = \frac{C_u}{C_u + C_o} = \frac{p}{p + h} \implies \Phi(z^*) = \frac{p}{p + h}" />
              </div>
              <p className="text-[#636E72] text-[11px]">
                当缺货惩罚 <InlineMath math="p \gg h" /> 时，<InlineMath math="CR^* \to 1.0" />，安全因子 <InlineMath math="z^*" /> 急剧上升，拉高再订货点 <InlineMath math="s" />。
              </p>
            </div>

            <div className="space-y-3 bg-[#F7F9FC] p-5 rounded-xl border border-[#E1E8ED]">
              <h4 className="font-bold text-[#2D3436] flex items-center gap-1.5">
                <ArrowRight className="w-4 h-4 text-[#00B894]" />
                <MathText text="向多阶段连续 $(s, S)$ 策略的跃迁演化：" as="span" />
              </h4>
              <p>
                在多阶段动态系统中，未售出的库存不会彻底报废，而是会结转至下一阶段。因此：
              </p>
              <ul className="space-y-2 text-[#636E72]">
                <li className="p-2 bg-white rounded border border-[#E1E8ED]">
                  <strong>1. 再订货点 s 的锚定</strong>：通过报童分位数锁定提前期风险缓冲底线 <InlineMath math="s^* = \mu_{DL} + z^* \cdot \sigma_{DL}" />。
                </li>
                <li className="p-2 bg-white rounded border border-[#E1E8ED]">
                  <strong>2. 目标库存 S 的拓展</strong>：在 <InlineMath math="s^*" /> 之上叠加由固定订货费 <InlineMath math="K" /> 决定的 EOQ 经济订货批量 <InlineMath math="S^* = s^* + \sqrt{\frac{2 K \mu_D}{h}}" />。
                </li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 7. Lean Manufacturing / TPS vs Operations Research                         */}
      {/* ========================================================================= */}
      {selectedTopic === 'lean_tps' && (
        <div className="bg-white rounded-xl p-6 border border-[#E1E8ED] shadow-xs space-y-6">
          <div className="border-b border-[#E1E8ED] pb-3">
            <h3 className="text-base font-bold text-[#2D3436] flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#00B894]"></span>
              <MathText text="丰田精益生产方式 (TPS/Kanban) 与运筹学 $(s, S)$ 策略的跨界深度对话" as="span" />
            </h3>
            <p className="text-xs text-[#636E72] mt-0.5">
              Intersection of Lean Just-In-Time Philosophy and Stochastic Dynamic Programming
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="p-4 bg-[#F7F9FC] rounded-xl border border-[#E1E8ED] space-y-2">
              <div className="font-bold text-[#2D3436] flex items-center gap-1.5">
                <Workflow className="w-4 h-4 text-[#0984E3]" />
                <span>看板系统 (Kanban) 的运筹本质</span>
              </div>
              <p className="text-[#636E72] leading-relaxed">
                丰田看板循环在数学上等价于广义的 <InlineMath math="(s, S)" /> 控制：看板总张数限制了最大在制品上限 <InlineMath math="WIP_{\max} = S" />，料箱空箱即触发拉动发运。
              </p>
            </div>

            <div className="p-4 bg-[#F7F9FC] rounded-xl border border-[#E1E8ED] space-y-2">
              <div className="font-bold text-[#2D3436] flex items-center gap-1.5">
                <Zap className="w-4 h-4 text-amber-500" />
                <MathText text="SMED 快速换模与 $K \to 0$" />
              </div>
              <p className="text-[#636E72] leading-relaxed">
                精益制造通过快速换模 (SMED) 消除设备切换时间，本质上是在运筹学上将单次订货切换成本 <InlineMath math="K \to 0" />，从而使最优批量 <InlineMath math="\Delta Q \to 1" />，实现单件流。
              </p>
            </div>

            <div className="p-4 bg-[#F7F9FC] rounded-xl border border-[#E1E8ED] space-y-2">
              <div className="font-bold text-[#2D3436] flex items-center gap-1.5">
                <Cpu className="w-4 h-4 text-purple-600" />
                <span>工业 4.0 数字孪生与实时控制</span>
              </div>
              <p className="text-[#636E72] leading-relaxed">
                现代 RFID 与物联网使得盘点时滞完全消除，传统定期盘点 <InlineMath math="(T, S)" /> 全面演进为基于 AI 动态自适应预测的连续盘点 <InlineMath math="(s_t, S_t)" />。
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 8. Four Industrial Scenarios                                              */}
      {/* ========================================================================= */}
      {selectedTopic === 'industry_cases' && (
        <div className="bg-white rounded-xl p-6 border border-[#E1E8ED] shadow-xs space-y-6">
          <div className="border-b border-[#E1E8ED] pb-3">
            <h3 className="text-base font-bold text-[#2D3436] flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#0984E3]"></span>
              <MathText text="四大高端工业与新经济场景实战策略与处方对照" as="span" />
            </h3>
            <p className="text-xs text-[#636E72] mt-0.5">
              Empirical Prescriptions Across High-Tech, Aviation, Fresh Grocery and Heavy Industry
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            {/* Case 1 */}
            <div className="p-4 bg-[#F0F7FF] rounded-xl border border-[#0984E3]/30 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm text-[#0984E3]">1. 半导体晶圆厂光刻胶冷链</span>
                <span className="px-2 py-0.5 rounded bg-[#0984E3] text-white text-[10px] font-mono">
                  高货值·严苛保质期
                </span>
              </div>
              <p className="text-[#2D3436] leading-relaxed">
                <strong>运筹特征</strong>：单瓶价值昂贵，断供导致停线损失极其惨烈 (<InlineMath math="p \gg h" />)。但物料具有严格 90 天冷冻有效期。
              </p>
              <div className="p-2.5 bg-white rounded-lg border border-[#E1E8ED] text-[#636E72] font-mono text-[11px]">
                💡 处方：采用高再订货点 <InlineMath math="s" /> 确保 <InlineMath math="\beta \ge 99.8\%" />，同时小批量 <InlineMath math="S - s" /> 高频配送，避免超期报废。
              </div>
            </div>

            {/* Case 2 */}
            <div className="p-4 bg-[#FFF9EB] rounded-xl border border-[#FFEAA7] space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm text-[#D35400]">2. 民航飞机航材备件 (AOG)</span>
                <span className="px-2 py-0.5 rounded bg-[#D35400] text-white text-[10px] font-mono">
                  间歇泊松·极端惩罚
                </span>
              </div>
              <p className="text-[#2D3436] leading-relaxed">
                <strong>运筹特征</strong>：飞机停飞 (Aircraft on Ground) 损失每小时数万美元。年故障需求仅几次。
              </p>
              <div className="p-2.5 bg-white rounded-lg border border-[#E1E8ED] text-[#636E72] font-mono text-[11px]">
                💡 处方：采用经典的 <InlineMath math="(S-1, S)" /> 基准库存一补一策略，在核心枢纽航站配置战略安全储备。
              </div>
            </div>

            {/* Case 3 */}
            <div className="p-4 bg-[#E8F8F5] rounded-xl border border-[#A3E4D7] space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm text-[#00B894]">3. 新零售生鲜冷链日配</span>
                <span className="px-2 py-0.5 rounded bg-[#00B894] text-white text-[10px] font-mono">
                  日度定期·高损耗
                </span>
              </div>
              <p className="text-[#2D3436] leading-relaxed">
                <strong>运筹特征</strong>：每日夜间统一盘点配送，次日傍晚降价清仓。
              </p>
              <div className="p-2.5 bg-white rounded-lg border border-[#E1E8ED] text-[#636E72] font-mono text-[11px]">
                💡 处方：采用 <InlineMath math="(T=1, S)" /> 每日定期订购至目标水平策略，结合次日天气与节假日动态调整 <InlineMath math="S_t" />。
              </div>
            </div>

            {/* Case 4 */}
            <div className="p-4 bg-[#F5EEF8] rounded-xl border border-[#D7BDE2] space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm text-purple-700">4. 重工装备集装箱远洋采购</span>
                <span className="px-2 py-0.5 rounded bg-purple-700 text-white text-[10px] font-mono">
                  超高运费·大提前期
                </span>
              </div>
              <p className="text-[#2D3436] leading-relaxed">
                <strong>运筹特征</strong>：单次包船订舱费极其昂贵 (<InlineMath math="K \gg h" />)，且交货周期长达 30~60 天。
              </p>
              <div className="p-2.5 bg-white rounded-lg border border-[#E1E8ED] text-[#636E72] font-mono text-[11px]">
                💡 处方：采用标准大批量 <InlineMath math="(s, S)" /> 策略，将订货批量 <InlineMath math="\Delta Q = S - s" /> 与整箱柜容严格对齐。
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
