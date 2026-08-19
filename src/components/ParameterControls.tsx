import React from 'react';
import {
  SlidersHorizontal,
  RotateCcw,
  Zap,
  Sparkles,
  Calendar,
  Layers,
  HelpCircle,
} from 'lucide-react';
import { InventoryParameters, SimulationSummary } from '../types/inventory';
import { InlineMath, MathText } from './MathText';

interface ParameterControlsProps {
  params: InventoryParameters;
  setParams: React.Dispatch<React.SetStateAction<InventoryParameters>>;
  summary: SimulationSummary;
  onApplyOptimum: () => void;
  onResetParams: () => void;
}

export const ParameterControls: React.FC<ParameterControlsProps> = ({
  params,
  setParams,
  summary,
  onApplyOptimum,
  onResetParams,
}) => {
  const updateParam = <K extends keyof InventoryParameters>(key: K, value: InventoryParameters[K]) => {
    setParams((prev) => {
      const next = { ...prev, [key]: value };
      // Enforce S > s invariant
      if (key === 's' && typeof value === 'number' && value >= next.S) {
        next.S = value + 10;
      }
      if (key === 'S' && typeof value === 'number' && value <= next.s) {
        next.s = Math.max(0, value - 10);
      }
      return next;
    });
  };

  return (
    <div className="bg-[#FCFDFF] rounded-xl border border-[#E1E8ED] p-5 shadow-xs space-y-5">
      {/* Header & Action Bar */}
      <div className="flex items-center justify-between border-b border-[#E1E8ED] pb-3">
        <div>
          <h3 className="text-xs font-bold text-[#636E72] uppercase tracking-widest">
            策略参数控制 (Controls)
          </h3>
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={onApplyOptimum}
            className="px-2.5 py-1 rounded text-xs font-semibold bg-[#E1F5FE] hover:bg-[#B3E5FC] text-[#0288D1] border border-[#B3E5FC] flex items-center gap-1 transition cursor-pointer"
            title="将决策参数设置为理论运筹全局最优值"
          >
            <Zap className="w-3 h-3 text-[#0984E3]" />
            <span>最优 (s*, S*)</span>
          </button>
          <button
            onClick={onResetParams}
            className="p-1 rounded text-[#636E72] hover:text-[#2D3436] hover:bg-[#F1F2F6] transition cursor-pointer"
            title="重置为当前案例预设参数"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Primary Decision Variables: s and S */}
      <div className="bg-white rounded-lg p-4 border border-[#E1E8ED] space-y-4 shadow-xs">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-[#2D3436] uppercase tracking-wider flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#0984E3]"></span>
            <span>决策阈值 (<InlineMath math="(s, S)" />)</span>
          </span>
          <span className="text-[11px] text-[#636E72] font-mono">
            订货批量 <InlineMath math="\Delta Q" /> = {params.S - params.s}
          </span>
        </div>

        {/* Slider s */}
        <div className="space-y-1">
          <div className="flex justify-between text-xs">
            <label htmlFor="param-reorder-point" className="text-[#2D3436] font-medium flex items-center gap-1">
              <span>再订货点 (<InlineMath math="s" />)</span>
              <span className="text-[10px] text-[#E74C3C] font-mono">警戒线</span>
            </label>
            <div className="flex items-center space-x-1 font-mono">
              <span className="text-[#636E72] text-[11px]">当前:</span>
              <input
                id="param-reorder-point"
                type="number"
                value={params.s}
                min={0}
                max={params.S - 1}
                onChange={(e) => updateParam('s', Math.max(0, parseInt(e.target.value) || 0))}
                className="w-16 px-1.5 py-0.5 text-right font-bold text-xs rounded border border-[#E1E8ED] bg-[#F7F9FC] text-[#0984E3] focus:outline-none focus:border-[#0984E3]"
              />
            </div>
          </div>
          <input
            type="range"
            min={0}
            max={Math.max(200, params.S * 1.2)}
            value={params.s}
            onChange={(e) => updateParam('s', parseInt(e.target.value))}
            className="w-full accent-[#0984E3] cursor-pointer"
          />
          <div className="flex justify-between text-[10px] text-[#636E72] font-mono">
            <span>0</span>
            <span className="text-[#0984E3] font-medium">最优 <InlineMath math={`s^*=${summary.optimalS}`} /></span>
            <span>{Math.round(Math.max(200, params.S * 1.2))}</span>
          </div>
        </div>

        {/* Slider S */}
        <div className="space-y-1">
          <div className="flex justify-between text-xs">
            <label htmlFor="param-order-up-to" className="text-[#2D3436] font-medium flex items-center gap-1">
              <span>目标库存 (<InlineMath math="S" />)</span>
              <span className="text-[10px] text-[#00B894] font-mono">上限线</span>
            </label>
            <div className="flex items-center space-x-1 font-mono">
              <span className="text-[#636E72] text-[11px]">当前:</span>
              <input
                id="param-order-up-to"
                type="number"
                value={params.S}
                min={params.s + 1}
                max={1500}
                onChange={(e) => updateParam('S', Math.max(params.s + 1, parseInt(e.target.value) || params.s + 1))}
                className="w-16 px-1.5 py-0.5 text-right font-bold text-xs rounded border border-[#E1E8ED] bg-[#F7F9FC] text-[#0984E3] focus:outline-none focus:border-[#0984E3]"
              />
            </div>
          </div>
          <input
            type="range"
            min={params.s + 1}
            max={Math.max(300, params.s + 500)}
            value={params.S}
            onChange={(e) => updateParam('S', parseInt(e.target.value))}
            className="w-full accent-[#0984E3] cursor-pointer"
          />
          <div className="flex justify-between text-[10px] text-[#636E72] font-mono">
            <span>{params.s + 1}</span>
            <span className="text-[#0984E3] font-medium">最优 <InlineMath math={`S^*=${summary.optimalBigS}`} /></span>
            <span>{Math.round(Math.max(300, params.s + 500))}</span>
          </div>
        </div>
      </div>

      {/* Cost Matrix Grid */}
      <div className="bg-white rounded-lg p-4 border border-[#E1E8ED] shadow-xs space-y-3">
        <h3 className="text-xs font-bold text-[#636E72] uppercase tracking-widest">
          成本系数矩阵 (Cost Matrix)
        </h3>
        <div className="grid grid-cols-2 gap-3 text-xs font-mono">
          <div className="p-2 bg-[#F7F9FC] rounded border border-[#E1E8ED]">
            <p className="text-[10px] text-[#636E72] uppercase flex items-center gap-1">
              <span>固定订货费</span> (<InlineMath math="K" />)
            </p>
            <div className="flex items-center justify-between mt-1">
              <span className="font-bold text-[#2D3436]">¥{params.K}</span>
              <input
                type="number"
                value={params.K}
                min={0}
                step={10}
                onChange={(e) => updateParam('K', Math.max(0, parseFloat(e.target.value) || 0))}
                className="w-14 px-1 py-0.5 text-right text-xs rounded border border-[#E1E8ED] bg-white text-[#2D3436]"
              />
            </div>
          </div>

          <div className="p-2 bg-[#F7F9FC] rounded border border-[#E1E8ED]">
            <p className="text-[10px] text-[#636E72] uppercase flex items-center gap-1">
              <span>单位持存费</span> (<InlineMath math="h" />)
            </p>
            <div className="flex items-center justify-between mt-1">
              <span className="font-bold text-[#2D3436]">¥{params.h}</span>
              <input
                type="number"
                value={params.h}
                min={0.01}
                step={0.1}
                onChange={(e) => updateParam('h', Math.max(0.01, parseFloat(e.target.value) || 0.1))}
                className="w-14 px-1 py-0.5 text-right text-xs rounded border border-[#E1E8ED] bg-white text-[#2D3436]"
              />
            </div>
          </div>

          <div className="p-2 bg-[#F7F9FC] rounded border border-[#E1E8ED]">
            <p className="text-[10px] text-[#636E72] uppercase flex items-center gap-1">
              <span>缺货惩罚费</span> (<InlineMath math="p" />)
            </p>
            <div className="flex items-center justify-between mt-1">
              <span className="font-bold text-[#E74C3C]">¥{params.p}</span>
              <input
                type="number"
                value={params.p}
                min={0}
                step={5}
                onChange={(e) => updateParam('p', Math.max(0, parseFloat(e.target.value) || 0))}
                className="w-14 px-1 py-0.5 text-right text-xs rounded border border-[#E1E8ED] bg-white text-[#2D3436]"
              />
            </div>
          </div>

          <div className="p-2 bg-[#F7F9FC] rounded border border-[#E1E8ED]">
            <p className="text-[10px] text-[#636E72] uppercase flex items-center gap-1">
              <span>采购单价</span> (<InlineMath math="c" />)
            </p>
            <div className="flex items-center justify-between mt-1">
              <span className="font-bold text-[#2D3436]">¥{params.c}</span>
              <input
                type="number"
                value={params.c}
                min={0}
                step={1}
                onChange={(e) => updateParam('c', Math.max(0, parseFloat(e.target.value) || 0))}
                className="w-14 px-1 py-0.5 text-right text-xs rounded border border-[#E1E8ED] bg-white text-[#2D3436]"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Stochastic Demand & Lead Time Process */}
      <div className="bg-white rounded-lg p-4 border border-[#E1E8ED] shadow-xs space-y-3">
        <h3 className="text-xs font-bold text-[#636E72] uppercase tracking-widest">
          随机过程 (Stochastic Processes)
        </h3>
        
        <div className="grid grid-cols-2 gap-3 text-xs font-mono">
          <div className="p-2 bg-[#F7F9FC] rounded border border-[#E1E8ED]">
            <p className="text-[10px] text-[#636E72] flex items-center gap-1">
              <span>需求均值</span> (<InlineMath math="\mu_D" />)
            </p>
            <input
              type="number"
              value={params.demandMean}
              min={1}
              step={1}
              onChange={(e) => updateParam('demandMean', Math.max(1, parseFloat(e.target.value) || 1))}
              className="w-full mt-1 px-1.5 py-0.5 text-right font-bold text-xs rounded border border-[#E1E8ED] bg-white text-[#2D3436]"
            />
          </div>

          <div className="p-2 bg-[#F7F9FC] rounded border border-[#E1E8ED]">
            <p className="text-[10px] text-[#636E72] flex items-center gap-1">
              <span>需求波动</span> (<InlineMath math="\sigma_D" />)
            </p>
            <input
              type="number"
              value={params.demandStd}
              min={0}
              step={0.5}
              onChange={(e) => updateParam('demandStd', Math.max(0, parseFloat(e.target.value) || 0))}
              className="w-full mt-1 px-1.5 py-0.5 text-right font-bold text-xs rounded border border-[#E1E8ED] bg-white text-[#2D3436]"
            />
          </div>

          <div className="p-2 bg-[#F7F9FC] rounded border border-[#E1E8ED]">
            <p className="text-[10px] text-[#636E72] flex items-center gap-1">
              <span>交货时滞</span> (<InlineMath math="L" /> 天)
            </p>
            <input
              type="number"
              value={params.leadTimeMean}
              min={1}
              step={1}
              onChange={(e) => updateParam('leadTimeMean', Math.max(1, parseInt(e.target.value) || 1))}
              className="w-full mt-1 px-1.5 py-0.5 text-right font-bold text-xs rounded border border-[#E1E8ED] bg-white text-[#2D3436]"
            />
          </div>

          <div className="p-2 bg-[#F7F9FC] rounded border border-[#E1E8ED]">
            <p className="text-[10px] text-[#636E72] flex items-center gap-1">
              <span>交货波动</span> (<InlineMath math="\sigma_L" />)
            </p>
            <input
              type="number"
              value={params.leadTimeStd}
              min={0}
              step={0.2}
              onChange={(e) => updateParam('leadTimeStd', Math.max(0, parseFloat(e.target.value) || 0))}
              className="w-full mt-1 px-1.5 py-0.5 text-right font-bold text-xs rounded border border-[#E1E8ED] bg-white text-[#2D3436]"
            />
          </div>
        </div>

        {/* Distribution Type Selector */}
        <div className="flex items-center justify-between text-xs pt-1">
          <span className="text-[#636E72] font-medium">分布类型:</span>
          <div className="flex items-center gap-1">
            {(['normal', 'poisson', 'uniform'] as const).map((type) => (
              <button
                key={type}
                onClick={() => updateParam('demandType', type)}
                className={`px-2 py-0.5 rounded text-xs capitalize font-mono cursor-pointer transition ${
                  params.demandType === type
                    ? 'bg-[#0984E3] text-white font-semibold'
                    : 'bg-[#F1F2F6] hover:bg-[#E1E8ED] text-[#2D3436]'
                }`}
              >
                {type === 'normal' ? '正态' : type === 'poisson' ? '泊松' : '均匀'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Review Mode & Shortage Handling */}
      <div className="bg-white rounded-lg p-4 border border-[#E1E8ED] shadow-xs space-y-3">
        <h3 className="text-xs font-bold text-[#636E72] uppercase tracking-widest">
          盘点模式与缺货处理
        </h3>

        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => updateParam('reviewMode', 'continuous')}
            className={`py-1.5 px-2 rounded text-xs font-medium border text-center transition cursor-pointer ${
              params.reviewMode === 'continuous'
                ? 'bg-[#0984E3] text-white border-[#0984E3]'
                : 'bg-[#F7F9FC] hover:bg-[#F1F2F6] text-[#2D3436] border-[#E1E8ED]'
            }`}
          >
            连续盘点 (s, S)
          </button>
          <button
            onClick={() => updateParam('reviewMode', 'periodic')}
            className={`py-1.5 px-2 rounded text-xs font-medium border text-center transition cursor-pointer ${
              params.reviewMode === 'periodic'
                ? 'bg-[#0984E3] text-white border-[#0984E3]'
                : 'bg-[#F7F9FC] hover:bg-[#F1F2F6] text-[#2D3436] border-[#E1E8ED]'
            }`}
          >
            定期盘点 (T, s, S)
          </button>
        </div>

        {params.reviewMode === 'periodic' && (
          <div className="flex items-center justify-between text-xs bg-[#E1F5FE] p-2 rounded border border-[#B3E5FC] font-mono">
            <span className="text-[#0288D1] font-medium">盘点周期 T (天):</span>
            <input
              type="number"
              value={params.reviewPeriod}
              min={1}
              max={30}
              onChange={(e) => updateParam('reviewPeriod', Math.max(1, parseInt(e.target.value) || 1))}
              className="w-14 px-1 py-0.5 text-right font-bold rounded border border-[#B3E5FC] bg-white text-[#0984E3]"
            />
          </div>
        )}

        <div className="flex items-center justify-between text-xs pt-1">
          <span className="text-[#636E72]">缺货模式:</span>
          <div className="flex items-center gap-1">
            <button
              onClick={() => updateParam('shortageHandling', 'backorder')}
              className={`px-2 py-0.5 rounded text-xs cursor-pointer transition ${
                params.shortageHandling === 'backorder'
                  ? 'bg-[#2D3436] text-white font-semibold'
                  : 'bg-[#F1F2F6] hover:bg-[#E1E8ED] text-[#2D3436]'
              }`}
            >
              延期交货
            </button>
            <button
              onClick={() => updateParam('shortageHandling', 'lost_sales')}
              className={`px-2 py-0.5 rounded text-xs cursor-pointer transition ${
                params.shortageHandling === 'lost_sales'
                  ? 'bg-[#2D3436] text-white font-semibold'
                  : 'bg-[#F1F2F6] hover:bg-[#E1E8ED] text-[#2D3436]'
              }`}
            >
              销售流失
            </button>
          </div>
        </div>
      </div>

      {/* AI Live Diagnosis Note Pill from Geometric Balance Design */}
      <div className="p-3.5 bg-[#F1F2F6] rounded-lg border border-[#E1E8ED] space-y-1.5">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-[#00B894] animate-pulse"></div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#2D3436]">
            AI 实时诊断 (Diagnostic Hint)
          </span>
        </div>
        <p className="text-[11px] leading-relaxed italic text-[#636E72]">
          {summary.serviceLevelBeta < 0.9
            ? `"当前再订货点 s=${params.s} 偏低，交货期内缺货风险达到 ${((1 - summary.serviceLevelBeta) * 100).toFixed(1)}%。建议上调 s 至 ${summary.optimalS} 缓冲随机波动。"`
            : summary.averageOnHand > params.S * 0.7
            ? `"当前目标库存 S=${params.S} 较高，资金持存费用占比偏大。建议适度调低 S 以提高周转率。"`
            : `"当前策略运行在健康成本走廊内，满足率 β=${(summary.serviceLevelBeta * 100).toFixed(1)}%，日均总成本处于良好平衡。"`}
        </p>
      </div>
    </div>
  );
};
