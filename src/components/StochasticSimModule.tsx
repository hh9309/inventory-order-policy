import React, { useState, useMemo, useEffect } from 'react';
import {
  Activity,
  BarChart3,
  TrendingUp,
  ShieldCheck,
  RotateCcw,
  Sparkles,
  Layers,
  ArrowUpRight,
  PieChart,
  HelpCircle,
  Play,
  Pause,
  SkipForward,
  ChevronLeft,
  ChevronRight,
  Sliders,
  DollarSign,
  AlertTriangle,
  Info,
} from 'lucide-react';
import { InventoryParameters, SimulationSummary, DailySimulationRecord } from '../types/inventory';
import { runInventorySimulation } from '../utils/mathFormulas';
import { MathText, InlineMath } from './MathText';

interface StochasticSimModuleProps {
  params: InventoryParameters;
  summary: SimulationSummary;
  onRerunSimulation: () => void;
}

export const StochasticSimModule: React.FC<StochasticSimModuleProps> = ({
  params,
  summary,
  onRerunSimulation,
}) => {
  const [selectedDayIndex, setSelectedDayIndex] = useState<number | null>(null);
  const [batchSimRuns, setBatchSimRuns] = useState<{ cost: number; beta: number; alpha: number }[] | null>(null);
  const [isBatchRunning, setIsBatchRunning] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<'trajectory' | 'cost_curve' | 'table'>('trajectory');
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [tablePage, setTablePage] = useState<number>(0);
  const pageSize = 15;

  const records = summary.records || [];
  const totalDays = records.length;

  // Auto-play animation through timeline
  useEffect(() => {
    let timer: any;
    if (isPlaying && totalDays > 0) {
      timer = setInterval(() => {
        setSelectedDayIndex((prev) => {
          if (prev === null || prev >= totalDays - 1) {
            return 0;
          }
          return prev + 1;
        });
      }, 120);
    }
    return () => clearInterval(timer);
  }, [isPlaying, totalDays]);

  // Run 100-batch Monte Carlo distribution test
  const handleRunBatchMonteCarlo = () => {
    setIsBatchRunning(true);
    setTimeout(() => {
      const results: { cost: number; beta: number; alpha: number }[] = [];
      for (let i = 0; i < 100; i++) {
        const res = runInventorySimulation(params, (i + 1) * 7919);
        results.push({
          cost: res.averageDailyCost,
          beta: res.serviceLevelBeta,
          alpha: res.serviceLevelAlpha,
        });
      }
      setBatchSimRuns(results.sort((a, b) => a.cost - b.cost));
      setIsBatchRunning(false);
    }, 120);
  };

  // SVG Chart Geometry
  const svgWidth = 800;
  const svgHeight = 260;
  const padding = { top: 25, right: 35, bottom: 35, left: 55 };
  const chartWidth = svgWidth - padding.left - padding.right;
  const chartHeight = svgHeight - padding.top - padding.bottom;

  const maxVal = Math.max(
    params.S * 1.15,
    ...records.map((r) => Math.max(r.inventoryPosition || 0, r.onHandEnd || 0, (r.demand || 0) * 1.8))
  );

  const getX = (index: number) => padding.left + (index / Math.max(1, records.length - 1)) * chartWidth;
  const getY = (val: number) => padding.top + chartHeight - (Math.max(0, val) / Math.max(1, maxVal)) * chartHeight;

  // Build SVG Path for Inventory Position and On Hand
  const ipPath = useMemo(() => {
    if (records.length === 0) return '';
    return records.reduce((acc, r, i) => `${acc} ${i === 0 ? 'M' : 'L'} ${getX(i)} ${getY(r.inventoryPosition)}`, '');
  }, [records, maxVal]);

  const onHandPath = useMemo(() => {
    if (records.length === 0) return '';
    return records.reduce((acc, r, i) => `${acc} ${i === 0 ? 'M' : 'L'} ${getX(i)} ${getY(r.onHandEnd)}`, '');
  }, [records, maxVal]);

  // Selected Day Record
  const activeRecord: DailySimulationRecord | undefined =
    selectedDayIndex !== null && records[selectedDayIndex]
      ? records[selectedDayIndex]
      : records[records.length - 1];

  // Cumulative cost series for cost curve tab
  const cumulativeCostData = useMemo(() => {
    let cumHolding = 0;
    let cumOrdering = 0;
    let cumShortage = 0;
    return records.map((r) => {
      cumHolding += r.holdingCost;
      cumOrdering += r.orderingCost;
      cumShortage += r.shortageCost;
      return {
        day: r.day,
        cumHolding,
        cumOrdering,
        cumShortage,
        cumTotal: cumHolding + cumOrdering + cumShortage,
      };
    });
  }, [records]);

  const maxCumCost = cumulativeCostData.length > 0
    ? Math.max(1, cumulativeCostData[cumulativeCostData.length - 1].cumTotal * 1.1)
    : 1000;

  const getCostY = (val: number) => padding.top + chartHeight - (val / maxCumCost) * chartHeight;

  return (
    <div className="space-y-6">
      {/* Module Title Banner */}
      <div className="bg-white rounded-xl p-5 border border-[#E1E8ED] shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-[#0984E3] font-bold text-xs tracking-wider uppercase">
            <Activity className="w-4 h-4" />
            <span>模块 3 · 随机需求与 Monte Carlo 离散事件仿真 (Stochastic Simulation)</span>
          </div>
          <h2 className="text-xl font-bold text-[#2D3436] mt-1">
            泊松/正态随机需求演化、在途时滞波动与全生命周期运营指标
          </h2>
          <p className="text-xs text-[#636E72] mt-0.5">
            采用离散事件时间推进法，高保真还原每日顾客随机抽样、订货触发、在途交货期时滞与缺货损失。
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onRerunSimulation}
            className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-[#2D3436] hover:bg-[#1E2324] text-white flex items-center gap-1.5 transition cursor-pointer shadow-xs"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>重新随机抽样仿真</span>
          </button>
          <button
            onClick={handleRunBatchMonteCarlo}
            disabled={isBatchRunning}
            className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-[#E1F5FE] hover:bg-[#B3E5FC] text-[#0288D1] border border-[#B3E5FC] flex items-center gap-1.5 transition cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#0984E3]" />
            <span>{isBatchRunning ? '100轮批处理计算中...' : '100次批量蒙特卡洛'}</span>
          </button>
        </div>
      </div>

      {/* Live Operational Metrics KPIs (6 Slices) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {/* Metric 1: Beta Fill Rate */}
        <div className="bg-white p-3.5 rounded-xl border border-[#E1E8ED] shadow-xs space-y-1">
          <span className="text-[11px] text-[#636E72] font-medium flex items-center gap-1">
            <InlineMath math="\beta" /> <span>需求满足率 (Fill Rate)</span>
          </span>
          <div className="text-xl font-bold font-mono text-[#0984E3]">
            {(summary.serviceLevelBeta * 100).toFixed(1)}%
          </div>
          <div className="text-[10px] text-[#636E72] font-mono">
            {summary.totalDemand - summary.totalStockoutUnits} / {summary.totalDemand} 件
          </div>
        </div>

        {/* Metric 2: Alpha Cycle Service Level */}
        <div className="bg-white p-3.5 rounded-xl border border-[#E1E8ED] shadow-xs space-y-1">
          <span className="text-[11px] text-[#636E72] font-medium flex items-center gap-1">
            <InlineMath math="\alpha" /> <span>周期不缺货率</span>
          </span>
          <div className="text-xl font-bold font-mono text-[#2D3436]">
            {(summary.serviceLevelAlpha * 100).toFixed(1)}%
          </div>
          <div className="text-[10px] text-[#636E72] font-mono">
            无缺货天数 {params.simulationDays - summary.totalStockoutDays} / {params.simulationDays}
          </div>
        </div>

        {/* Metric 3: Safety Stock */}
        <div className="bg-white p-3.5 rounded-xl border border-[#E1E8ED] shadow-xs space-y-1">
          <span className="text-[11px] text-[#636E72] font-medium flex items-center gap-1">
            <span>安全库存 SS</span> (<InlineMath math={`z=${summary.safetyFactorZ.toFixed(2)}`} />)
          </span>
          <div className="text-xl font-bold font-mono text-[#00B894]">
            {(params.s - params.demandMean * params.leadTimeMean).toFixed(1)} <span className="text-xs">件</span>
          </div>
          <div className="text-[10px] text-[#636E72] font-mono">
            交货期需求 {(params.demandMean * params.leadTimeMean).toFixed(0)} 件
          </div>
        </div>

        {/* Metric 4: Bullwhip Effect Ratio */}
        <div className="bg-white p-3.5 rounded-xl border border-[#E1E8ED] shadow-xs space-y-1">
          <span className="text-[11px] text-[#636E72] font-medium">牛鞭效应比率 (Bullwhip)</span>
          <div className="text-xl font-bold font-mono text-purple-700">
            {summary.bullwhipRatio.toFixed(2)}x
          </div>
          <div className="text-[10px] text-[#636E72] font-mono">
            <InlineMath math="\text{Var}(O) / \text{Var}(D)" />
          </div>
        </div>

        {/* Metric 5: Average Daily Cost */}
        <div className="bg-white p-3.5 rounded-xl border border-[#E1E8ED] shadow-xs space-y-1">
          <span className="text-[11px] text-[#636E72] font-medium">仿真日均总成本</span>
          <div className="text-xl font-bold font-mono text-[#2D3436]">
            ¥{summary.averageDailyCost.toFixed(1)}
          </div>
          <div className="text-[10px] text-[#00B894] font-mono">
            理论最优 ¥{summary.optimalExpectedCost.toFixed(1)}
          </div>
        </div>

        {/* Metric 6: Total Backlog & Orders */}
        <div className="bg-white p-3.5 rounded-xl border border-[#E1E8ED] shadow-xs space-y-1">
          <span className="text-[11px] text-[#636E72] font-medium">累计订货 / 缺货</span>
          <div className="text-xl font-bold font-mono text-[#E74C3C]">
            {summary.records.filter((r) => r.orderPlaced).length} <span className="text-xs text-[#636E72]">次</span> / {summary.totalStockoutUnits} <span className="text-xs text-[#636E72]">件</span>
          </div>
          <div className="text-[10px] text-[#636E72] font-mono">
            缺货损失 ¥{summary.totalShortageCost.toFixed(0)}
          </div>
        </div>
      </div>

      {/* Main Multi-Tab View (Trajectory / Cost Breakdown / Daily Record Table) */}
      <div className="bg-white rounded-xl border border-[#E1E8ED] shadow-xs overflow-hidden">
        {/* Navigation Sub-Tabs */}
        <div className="flex flex-wrap items-center justify-between border-b border-[#E1E8ED] px-4 pt-2 bg-[#FCFDFF] gap-2">
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setActiveTab('trajectory')}
              className={`px-3 py-2 text-xs font-semibold border-b-2 transition cursor-pointer ${
                activeTab === 'trajectory'
                  ? 'border-[#0984E3] text-[#0984E3]'
                  : 'border-transparent text-[#636E72] hover:text-[#2D3436]'
              }`}
            >
              1. 动态轨迹序列 (Trajectory)
            </button>
            <button
              onClick={() => setActiveTab('cost_curve')}
              className={`px-3 py-2 text-xs font-semibold border-b-2 transition cursor-pointer ${
                activeTab === 'cost_curve'
                  ? 'border-[#0984E3] text-[#0984E3]'
                  : 'border-transparent text-[#636E72] hover:text-[#2D3436]'
              }`}
            >
              2. 累计三元成本累积曲线 (Cumulative Costs)
            </button>
            <button
              onClick={() => setActiveTab('table')}
              className={`px-3 py-2 text-xs font-semibold border-b-2 transition cursor-pointer ${
                activeTab === 'table'
                  ? 'border-[#0984E3] text-[#0984E3]'
                  : 'border-transparent text-[#636E72] hover:text-[#2D3436]'
              }`}
            >
              3. 逐日离散仿真数据明细表 (Daily Logs)
            </button>
          </div>

          {/* Time playback controls */}
          <div className="flex items-center space-x-2 pb-2">
            <button
              onClick={() => setIsPlaying(!isPlaying)}
              className="px-2.5 py-1 rounded bg-[#F1F2F6] hover:bg-[#E1E8ED] text-xs text-[#2D3436] font-medium flex items-center gap-1 transition cursor-pointer"
            >
              {isPlaying ? <Pause className="w-3 h-3 text-[#E74C3C]" /> : <Play className="w-3 h-3 text-[#0984E3]" />}
              <span>{isPlaying ? '暂停回放' : '动态演播'}</span>
            </button>
            <button
              onClick={() => {
                setSelectedDayIndex((prev) => (prev === null ? 0 : Math.min(totalDays - 1, prev + 5)));
              }}
              className="p-1 rounded bg-[#F1F2F6] hover:bg-[#E1E8ED] text-[#2D3436] text-xs transition cursor-pointer"
              title="前进5天"
            >
              <SkipForward className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Tab Content 1: Dynamic Multi-Layer Trajectory Curve */}
        {activeTab === 'trajectory' && (
          <div className="p-5 space-y-4">
            {/* Chart Legends */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
              <div className="flex items-center space-x-4">
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-0.5 bg-[#0984E3]"></span>
                  <span className="text-[#2D3436]">库存位置 IP(t)</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-0.5 bg-[#00B894]"></span>
                  <span className="text-[#2D3436]">物理在库 I(t)</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-0.5 border-t border-dashed border-[#E74C3C]"></span>
                  <span className="text-[#E74C3C]">再订货点 s={params.s}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-0.5 border-t border-dashed border-[#00B894]"></span>
                  <span className="text-[#00B894]">目标库存 S={params.S}</span>
                </div>
              </div>
              <span className="text-[#636E72]">跨度: {params.simulationDays} 天</span>
            </div>

            {/* SVG Time Series Curve */}
            <div className="relative w-full overflow-x-auto bg-[#F7F9FC] rounded-lg border border-[#E1E8ED] p-2">
              <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="w-full h-auto select-none">
                {/* Grid Horizontal Lines */}
                {[0, 0.25, 0.5, 0.75, 1].map((ratio, i) => {
                  const val = Math.round(maxVal * ratio);
                  const y = getY(val);
                  return (
                    <g key={i}>
                      <line
                        x1={padding.left}
                        y1={y}
                        x2={svgWidth - padding.right}
                        y2={y}
                        stroke="#E1E8ED"
                        strokeWidth="1"
                      />
                      <text x={padding.left - 8} y={y + 3} textAnchor="end" fontSize="9" fill="#636E72" fontFamily="monospace">
                        {val}
                      </text>
                    </g>
                  );
                })}

                {/* Reorder Point s Reference Line */}
                <line
                  x1={padding.left}
                  y1={getY(params.s)}
                  x2={svgWidth - padding.right}
                  y2={getY(params.s)}
                  stroke="#E74C3C"
                  strokeWidth="1.5"
                  strokeDasharray="4 4"
                />

                {/* Target Stock S Reference Line */}
                <line
                  x1={padding.left}
                  y1={getY(params.S)}
                  x2={svgWidth - padding.right}
                  y2={getY(params.S)}
                  stroke="#00B894"
                  strokeWidth="1.5"
                  strokeDasharray="4 4"
                />

                {/* Demand Bar Column (subtle gray background spikes) */}
                {records.map((r, i) => {
                  const x = getX(i);
                  const barH = (r.demand / Math.max(1, maxVal)) * chartHeight;
                  const barY = padding.top + chartHeight - barH;
                  return (
                    <rect
                      key={i}
                      x={x - 1}
                      y={barY}
                      width="2"
                      height={barH}
                      fill="#DFE6E9"
                      opacity="0.6"
                    />
                  );
                })}

                {/* IP(t) Path */}
                <path d={ipPath} fill="none" stroke="#0984E3" strokeWidth="2.5" />

                {/* OnHand(t) Path */}
                <path d={onHandPath} fill="none" stroke="#00B894" strokeWidth="1.8" strokeDasharray="1 1" />

                {/* Order Placed Pulse Markers */}
                {records.map((r, i) => {
                  if (r.orderPlaced && r.orderQty > 0) {
                    const cx = getX(i);
                    const cy = getY(r.inventoryPosition);
                    return (
                      <g key={i}>
                        <circle cx={cx} cy={cy} r="4" fill="#0984E3" stroke="#fff" strokeWidth="1.5" />
                        <text x={cx} y={cy - 7} textAnchor="middle" fontSize="8" fill="#0984E3" fontWeight="bold">
                          +{r.orderQty}
                        </text>
                      </g>
                    );
                  }
                  return null;
                })}

                {/* Interactive hover line on selected day */}
                {selectedDayIndex !== null && (
                  <line
                    x1={getX(selectedDayIndex)}
                    y1={padding.top}
                    x2={getX(selectedDayIndex)}
                    y2={svgHeight - padding.bottom}
                    stroke="#2D3436"
                    strokeWidth="1.5"
                    strokeDasharray="2 2"
                  />
                )}
              </svg>

              {/* Interactive Scrubbing Slider under the chart */}
              <div className="pt-2 px-6 flex items-center justify-between text-xs font-mono text-[#636E72]">
                <span>第 1 天</span>
                <input
                  type="range"
                  min={0}
                  max={Math.max(0, records.length - 1)}
                  value={selectedDayIndex !== null ? selectedDayIndex : records.length - 1}
                  onChange={(e) => setSelectedDayIndex(parseInt(e.target.value))}
                  className="w-2/3 accent-[#0984E3] cursor-pointer"
                />
                <span>第 {records.length} 天</span>
              </div>
            </div>

            {/* Selected Day Telemetry Box */}
            {activeRecord && (
              <div className="bg-[#FCFDFF] p-4 rounded-xl border border-[#E1E8ED] flex flex-wrap items-center justify-between gap-4 text-xs font-mono">
                <div className="flex items-center space-x-2">
                  <span className="px-2 py-0.5 bg-[#0984E3] text-white font-bold rounded text-[11px]">
                    第 {activeRecord.day} 天遥测
                  </span>
                  <span className="text-[#2D3436]">
                    当日需求 D={activeRecord.demand} 件 | 满足={activeRecord.demand - activeRecord.shortageUnits} 件
                  </span>
                </div>
                <div className="flex items-center space-x-4 text-[#2D3436]">
                  <span>物理在库: <strong className="text-[#00B894]">{activeRecord.onHandEnd}</strong></span>
                  <span>在途订单: <strong className="text-[#0984E3]">{activeRecord.onOrder}</strong></span>
                  <span>缺货欠单: <strong className="text-[#E74C3C]">{activeRecord.backlogUnits}</strong></span>
                  <span>综合 IP: <strong className="text-[#0984E3]">{activeRecord.inventoryPosition}</strong></span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tab Content 2: Cumulative Cost Trajectory Curve */}
        {activeTab === 'cost_curve' && (
          <div className="p-5 space-y-4">
            <div className="flex items-center justify-between text-xs font-mono">
              <div className="flex items-center space-x-4">
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-0.5 bg-[#2D3436]"></span>
                  <span>累计总运营成本 TC(t)</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-0.5 bg-[#00B894]"></span>
                  <span>持存成本 C_hold</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-0.5 bg-[#0984E3]"></span>
                  <span>订货费用 C_order</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-0.5 bg-[#E74C3C]"></span>
                  <span>缺货损失 C_short</span>
                </div>
              </div>
              <span className="text-[#636E72]">最终总成本: ¥{summary.totalCost.toFixed(1)}</span>
            </div>

            <div className="relative w-full overflow-x-auto bg-[#F7F9FC] rounded-lg border border-[#E1E8ED] p-2">
              <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="w-full h-auto select-none">
                {/* Y-axis grid */}
                {[0, 0.25, 0.5, 0.75, 1].map((ratio, i) => {
                  const val = Math.round(maxCumCost * ratio);
                  const y = getCostY(val);
                  return (
                    <g key={i}>
                      <line x1={padding.left} y1={y} x2={svgWidth - padding.right} y2={y} stroke="#E1E8ED" strokeWidth="1" />
                      <text x={padding.left - 8} y={y + 3} textAnchor="end" fontSize="9" fill="#636E72" fontFamily="monospace">
                        ¥{val}
                      </text>
                    </g>
                  );
                })}

                {/* Total Cost Curve */}
                <path
                  d={cumulativeCostData.reduce((acc, r, i) => `${acc} ${i === 0 ? 'M' : 'L'} ${getX(i)} ${getCostY(r.cumTotal)}`, '')}
                  fill="none"
                  stroke="#2D3436"
                  strokeWidth="2.5"
                />

                {/* Holding Cost Curve */}
                <path
                  d={cumulativeCostData.reduce((acc, r, i) => `${acc} ${i === 0 ? 'M' : 'L'} ${getX(i)} ${getCostY(r.cumHolding)}`, '')}
                  fill="none"
                  stroke="#00B894"
                  strokeWidth="1.8"
                />

                {/* Ordering Cost Curve */}
                <path
                  d={cumulativeCostData.reduce((acc, r, i) => `${acc} ${i === 0 ? 'M' : 'L'} ${getX(i)} ${getCostY(r.cumOrdering)}`, '')}
                  fill="none"
                  stroke="#0984E3"
                  strokeWidth="1.8"
                />

                {/* Shortage Cost Curve */}
                <path
                  d={cumulativeCostData.reduce((acc, r, i) => `${acc} ${i === 0 ? 'M' : 'L'} ${getX(i)} ${getCostY(r.cumShortage)}`, '')}
                  fill="none"
                  stroke="#E74C3C"
                  strokeWidth="1.8"
                  strokeDasharray="2 2"
                />
              </svg>
            </div>
          </div>
        )}

        {/* Tab Content 3: Daily Records Table */}
        {activeTab === 'table' && (
          <div className="p-4 space-y-3">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left font-mono">
                <thead className="bg-[#F1F2F6] text-[#2D3436] font-bold border-b border-[#E1E8ED]">
                  <tr>
                    <th className="p-2">天数</th>
                    <th className="p-2">期初在库</th>
                    <th className="p-2">当日需求</th>
                    <th className="p-2">满足/缺货</th>
                    <th className="p-2">期末在库</th>
                    <th className="p-2">在途订单</th>
                    <th className="p-2">综合 IP</th>
                    <th className="p-2">触发订货</th>
                    <th className="p-2">当日成本</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E1E8ED]">
                  {records.slice(tablePage * pageSize, (tablePage + 1) * pageSize).map((r) => (
                    <tr key={r.day} className="hover:bg-[#F8F9FA]">
                      <td className="p-2 font-bold text-[#0984E3]">Day {r.day}</td>
                      <td className="p-2">{r.onHandStart}</td>
                      <td className="p-2 text-[#2D3436]">{r.demand}</td>
                      <td className="p-2">
                        <span className="text-[#00B894]">{r.demand - r.shortageUnits}</span>
                        {r.shortageUnits > 0 && <span className="text-[#E74C3C] ml-1">(-{r.shortageUnits})</span>}
                      </td>
                      <td className="p-2 font-semibold text-[#00B894]">{r.onHandEnd}</td>
                      <td className="p-2 text-[#0984E3]">{r.onOrder}</td>
                      <td className="p-2 font-bold text-[#2D3436]">{r.inventoryPosition}</td>
                      <td className="p-2">
                        {r.orderPlaced ? (
                          <span className="px-1.5 py-0.5 bg-[#E1F5FE] text-[#0288D1] rounded font-bold">
                            +{r.orderQty} 件
                          </span>
                        ) : (
                          <span className="text-[#B2BEC3]">-</span>
                        )}
                      </td>
                      <td className="p-2 font-semibold text-[#2D3436]">¥{r.totalDailyCost.toFixed(1)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex items-center justify-between pt-2 border-t border-[#E1E8ED] text-xs">
              <span className="text-[#636E72]">
                第 {tablePage * pageSize + 1} - {Math.min(records.length, (tablePage + 1) * pageSize)} 条，共 {records.length} 天
              </span>
              <div className="flex items-center space-x-1">
                <button
                  onClick={() => setTablePage((prev) => Math.max(0, prev - 1))}
                  disabled={tablePage === 0}
                  className="px-2 py-1 bg-[#F1F2F6] hover:bg-[#E1E8ED] disabled:opacity-40 rounded text-[#2D3436]"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <span className="px-2 font-mono">
                  {tablePage + 1} / {Math.ceil(records.length / pageSize)}
                </span>
                <button
                  onClick={() => setTablePage((prev) => Math.min(Math.ceil(records.length / pageSize) - 1, prev + 1))}
                  disabled={tablePage >= Math.ceil(records.length / pageSize) - 1}
                  className="px-2 py-1 bg-[#F1F2F6] hover:bg-[#E1E8ED] disabled:opacity-40 rounded text-[#2D3436]"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Batch Monte Carlo Results Distribution Panel */}
      {batchSimRuns && batchSimRuns.length > 0 && (
        <div className="bg-white rounded-xl p-5 border border-[#E1E8ED] shadow-xs space-y-3">
          <div className="flex flex-wrap items-center justify-between border-b border-[#E1E8ED] pb-2 gap-2">
            <h3 className="font-bold text-xs text-[#2D3436] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#0984E3]" />
              100 次 Monte Carlo 独立运行长周期日均成本概率分布 (Histogram)
            </h3>
            <div className="flex items-center space-x-3 text-[10px] text-[#636E72] font-mono">
              <span>均值: ¥{(batchSimRuns.reduce((s, r) => s + r.cost, 0) / batchSimRuns.length).toFixed(1)}</span>
              <span>
                90% 置信区间: [¥{(batchSimRuns[Math.floor(batchSimRuns.length * 0.05)]?.cost || 0).toFixed(1)}, ¥{(batchSimRuns[Math.floor(batchSimRuns.length * 0.95)]?.cost || 0).toFixed(1)}]
              </span>
            </div>
          </div>

          <div className="grid grid-cols-10 gap-1 h-20 items-end bg-[#F7F9FC] p-2 rounded-lg border border-[#E1E8ED]">
            {Array.from({ length: 10 }).map((_, binIdx) => {
              const minCost = batchSimRuns[0]?.cost || 0;
              const maxCost = batchSimRuns[batchSimRuns.length - 1]?.cost || 100;
              const binSize = (maxCost - minCost) / 10 || 1;
              const binStart = minCost + binIdx * binSize;
              const binEnd = binStart + binSize;
              const count = batchSimRuns.filter((v) => v.cost >= binStart && (binIdx === 9 ? v.cost <= binEnd : v.cost < binEnd)).length;
              const heightPct = (count / 35) * 100;

              return (
                <div key={binIdx} className="flex flex-col items-center h-full justify-end group relative">
                  <div
                    className="w-full bg-[#74B9FF] hover:bg-[#0984E3] rounded-t transition-all cursor-pointer"
                    style={{ height: `${Math.max(10, heightPct)}%` }}
                  />
                  <div className="absolute -top-7 bg-[#2D3436] text-white px-1.5 py-0.5 rounded text-[9px] font-mono hidden group-hover:block z-10 whitespace-nowrap shadow-md">
                    ¥{binStart.toFixed(0)}~¥{binEnd.toFixed(0)}: {count}次
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
