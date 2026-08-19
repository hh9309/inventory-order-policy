import React, { useState, useMemo } from 'react';
import {
  Sliders,
  TrendingDown,
  Sparkles,
  Zap,
  Layers,
  HelpCircle,
  BarChart2,
  Move,
} from 'lucide-react';
import { InventoryParameters, SimulationSummary } from '../types/inventory';
import {
  computeExpectedCost,
  standardNormalPdf,
  standardNormalCdf,
} from '../utils/mathFormulas';
import { MathText, InlineMath } from './MathText';

interface Sensitivity2DModuleProps {
  params: InventoryParameters;
  setParams: React.Dispatch<React.SetStateAction<InventoryParameters>>;
  summary: SimulationSummary;
  onApplyOptimum: () => void;
}

export const Sensitivity2DModule: React.FC<Sensitivity2DModuleProps> = ({
  params,
  setParams,
  summary,
  onApplyOptimum,
}) => {
  // 2D Grid Resolution
  const sSteps = 24;
  const SSteps = 24;

  const minS = Math.max(0, Math.round(summary.optimalS * 0.2));
  const maxS = Math.max(minS + 50, Math.round(summary.optimalS * 2.2));

  const minBigS = Math.max(minS + 10, Math.round(summary.optimalBigS * 0.4));
  const maxBigS = Math.max(minBigS + 100, Math.round(summary.optimalBigS * 1.8));

  // Compute 2D Heatmap Grid
  const heatmapGrid = useMemo(() => {
    const grid: { sVal: number; SVal: number; cost: number }[][] = [];
    let minCostFound = Infinity;
    let maxCostFound = -Infinity;

    for (let j = SSteps - 1; j >= 0; j--) {
      const row: { sVal: number; SVal: number; cost: number }[] = [];
      const SVal = minBigS + (j / (SSteps - 1)) * (maxBigS - minBigS);

      for (let i = 0; i < sSteps; i++) {
        const sVal = minS + (i / (sSteps - 1)) * (maxS - minS);

        if (SVal <= sVal) {
          row.push({ sVal, SVal, cost: Infinity });
        } else {
          const { totalExpectedCost } = computeExpectedCost(sVal, SVal, params);
          if (totalExpectedCost < minCostFound) minCostFound = totalExpectedCost;
          if (totalExpectedCost < 10000 && totalExpectedCost > maxCostFound)
            maxCostFound = totalExpectedCost;
          row.push({ sVal, SVal, cost: totalExpectedCost });
        }
      }
      grid.push(row);
    }
    return { grid, minCost: minCostFound, maxCost: Math.min(maxCostFound, minCostFound * 3.5) };
  }, [params, minS, maxS, minBigS, maxBigS]);

  // Helper for Heatmap Color
  const getCellColor = (cost: number) => {
    if (!isFinite(cost)) return 'bg-stone-100';
    const ratio = Math.max(
      0,
      Math.min(1, (cost - heatmapGrid.minCost) / (heatmapGrid.maxCost - heatmapGrid.minCost))
    );

    // Color gradient: optimal dark blue -> cyan -> amber -> rose
    if (ratio < 0.1) return 'bg-[#0984E3] text-white';
    if (ratio < 0.25) return 'bg-[#74B9FF] text-stone-900';
    if (ratio < 0.45) return 'bg-[#81ECEC] text-stone-900';
    if (ratio < 0.7) return 'bg-[#FFEAA7] text-stone-900';
    return 'bg-[#FAB1A0] text-stone-900';
  };

  // 1D Cost Curve across s (holding S fixed at params.S)
  const curveDataAcrossSmallS = useMemo(() => {
    const points: { s: number; orderCost: number; holdCost: number; shortCost: number; totalCost: number }[] = [];
    const count = 30;
    for (let i = 0; i < count; i++) {
      const sVal = Math.max(0, Math.round(minS + (i / (count - 1)) * (params.S - 5 - minS)));
      const res = computeExpectedCost(sVal, params.S, params);
      points.push({
        s: sVal,
        orderCost: res.orderComponent,
        holdCost: res.holdingComponent,
        shortCost: res.shortageComponent,
        totalCost: res.totalExpectedCost,
      });
    }
    return points;
  }, [params, minS]);

  // Lead-time Demand PDF curve data
  const leadTimePdfPoints = useMemo(() => {
    const muL = params.demandMean * params.leadTimeMean;
    const sigmaL = Math.sqrt(
      params.leadTimeMean * Math.pow(params.demandStd, 2) +
        Math.pow(params.demandMean, 2) * Math.pow(params.leadTimeStd, 2)
    );

    const minX = Math.max(0, muL - 3.5 * sigmaL);
    const maxX = muL + 4 * sigmaL;
    const pts: { x: number; pdf: number; isUnderStock: boolean }[] = [];
    const count = 50;

    for (let i = 0; i < count; i++) {
      const x = minX + (i / (count - 1)) * (maxX - minX);
      const z = sigmaL > 0 ? (x - muL) / sigmaL : 0;
      const pdf = sigmaL > 0 ? standardNormalPdf(z) / sigmaL : 0;
      pts.push({
        x,
        pdf,
        isUnderStock: x <= params.s,
      });
    }
    return { pts, muL, sigmaL };
  }, [params]);

  return (
    <div className="space-y-6">
      {/* Title Banner */}
      <div className="bg-white rounded-xl p-6 border border-[#E1E8ED] shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-[#0984E3] font-bold text-xs tracking-wider uppercase">
            <Sliders className="w-4 h-4" />
            <span>模块 4 · (s, S) 参数敏感性与 2D 动态演播 (2D Landscape & Sensitivity)</span>
          </div>
          <h2 className="text-xl font-bold text-[#2D3436] mt-1 flex items-center gap-1.5 flex-wrap">
            <MathText text="$(s, S)$ 2D 成本地形图 (Heatmap) 与边际成本博弈曲线" as="span" />
          </h2>
          <p className="text-xs text-[#636E72] mt-1">
            <MathText text="交互探索决策空间 $(s, S)$ 对总期望成本的非线性影响，直观体验 $K$-凸性所保证的全局唯一下凹最低点。" />
          </p>
        </div>

        <button
          onClick={onApplyOptimum}
          className="px-3.5 py-2 rounded-lg bg-[#0984E3] hover:bg-[#0767b1] text-white text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer shadow-xs shrink-0"
        >
          <Zap className="w-4 h-4 text-sky-200" />
          <span>一键定位全局最优 (<InlineMath math={`s^*=${summary.optimalS}, S^*=${summary.optimalBigS}`} />)</span>
        </button>
      </div>

      {/* Grid: 2D Heatmap (Left) + 1D Curves & PDF Coverage (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: 2D Cost Landscape Heatmap (6 cols) */}
        <div className="lg:col-span-6 bg-white rounded-xl p-5 border border-[#E1E8ED] shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-[#E1E8ED] pb-3">
            <h3 className="font-bold text-sm text-[#2D3436] flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#0984E3]"></span>
              <MathText text="$(s, S)$ 决策空间 2D 成本热力图" as="span" />
            </h3>
            <span className="text-[10px] text-[#636E72] font-mono">
              点击任意网格快速切换策略
            </span>
          </div>

          {/* 2D Heatmap Interactive Matrix */}
          <div className="space-y-2">
            <div className="flex">
              {/* Y Axis Label */}
              <div className="w-8 flex items-center justify-center text-[10px] font-mono text-[#636E72] -rotate-90">
                目标库存 S ↑
              </div>

              {/* Grid Canvas */}
              <div className="flex-1 border border-[#E1E8ED] rounded-lg p-2 bg-[#F7F9FC]">
                <div className="grid grid-rows-24 gap-0.5">
                  {heatmapGrid.grid.map((row, rIdx) => (
                    <div key={rIdx} className="grid grid-cols-24 gap-0.5">
                      {row.map((cell, cIdx) => {
                        const isCurrent =
                          Math.abs(cell.sVal - params.s) < (maxS - minS) / sSteps &&
                          Math.abs(cell.SVal - params.S) < (maxBigS - minBigS) / SSteps;
                        const isOptimal =
                          Math.abs(cell.sVal - summary.optimalS) < (maxS - minS) / sSteps &&
                          Math.abs(cell.SVal - summary.optimalBigS) < (maxBigS - minBigS) / SSteps;

                        return (
                          <div
                            key={cIdx}
                            onClick={() => {
                              if (isFinite(cell.cost)) {
                                setParams((prev) => ({
                                  ...prev,
                                  s: Math.round(cell.sVal),
                                  S: Math.round(cell.SVal),
                                }));
                              }
                            }}
                            className={`h-2.5 rounded-2xs cursor-pointer transition-all relative ${getCellColor(
                              cell.cost
                            )} hover:ring-2 hover:ring-[#0984E3]`}
                            title={`s=${Math.round(cell.sVal)}, S=${Math.round(cell.SVal)} | TC=¥${cell.cost.toFixed(1)}`}
                          >
                            {isCurrent && (
                              <div className="absolute inset-0 ring-2 ring-[#2D3436] rounded-2xs bg-white/40"></div>
                            )}
                            {isOptimal && (
                              <div className="absolute inset-0 ring-2 ring-emerald-500 rounded-2xs flex items-center justify-center text-[7px] text-emerald-900 font-bold">
                                ★
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>

                {/* X Axis Label */}
                <div className="text-center text-[10px] font-mono text-[#636E72] mt-2">
                  再订货点 s → (范围: {minS} ~ {maxS})
                </div>
              </div>
            </div>

            {/* Heatmap Legend */}
            <div className="flex items-center justify-between text-[11px] text-[#636E72] px-2 pt-1 font-mono">
              <div className="flex items-center gap-1">
                <span className="w-3 h-3 rounded bg-[#0984E3]"></span>
                <span>低成本 (优选)</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="w-3 h-3 rounded bg-[#81ECEC]"></span>
                <span>适中</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="w-3 h-3 rounded bg-[#FAB1A0]"></span>
                <span>高成本 (失衡)</span>
              </div>
            </div>
          </div>

          <div className="p-3 bg-[#F7F9FC] rounded-lg border border-[#E1E8ED] text-xs font-mono flex items-center justify-between">
            <div>
              <span className="text-[#636E72]">当前决策点: </span>
              <strong className="text-[#0984E3]">s={params.s}, S={params.S}</strong>
            </div>
            <div>
              <span className="text-[#636E72]">日均期望成本: </span>
              <strong className="text-[#2D3436]">¥{computeExpectedCost(params.s, params.S, params).totalExpectedCost.toFixed(1)}</strong>
            </div>
          </div>
        </div>

        {/* Right: 1D Cost Component Curves & Gaussian PDF Coverage (6 cols) */}
        <div className="lg:col-span-6 space-y-6">
          {/* 1D Cost Component Decomposition Curve */}
          <div className="bg-white rounded-xl p-5 border border-[#E1E8ED] shadow-xs space-y-3">
            <div className="flex items-center justify-between border-b border-[#E1E8ED] pb-2">
              <h3 className="font-bold text-xs text-[#2D3436] flex items-center gap-1.5">
                <TrendingDown className="w-3.5 h-3.5 text-[#0984E3]" />
                <MathText text="1D 边际成本拆解曲线 (沿 $s$ 轴，固定 $S=${params.S})" as="span" />
              </h3>
              <span className="text-[10px] text-[#636E72] font-mono">U-Shaped Optimum</span>
            </div>

            {/* Simple Clean SVG Curve */}
            <div className="h-40 w-full bg-[#F7F9FC] rounded-lg border border-[#E1E8ED] p-2 relative flex items-center justify-center">
              <svg viewBox="0 0 300 120" className="w-full h-full">
                {/* Grid lines */}
                <line x1="20" y1="100" x2="290" y2="100" stroke="#E1E8ED" strokeWidth="1" />
                <line x1="20" y1="10" x2="20" y2="100" stroke="#E1E8ED" strokeWidth="1" />

                {/* Total Cost Curve */}
                <path
                  d={`M ${curveDataAcrossSmallS
                    .map((d, idx) => {
                      const x = 25 + (idx / (curveDataAcrossSmallS.length - 1)) * 260;
                      const maxCost = Math.max(...curveDataAcrossSmallS.map((p) => p.totalCost));
                      const minCost = Math.min(...curveDataAcrossSmallS.map((p) => p.totalCost));
                      const y = 95 - ((d.totalCost - minCost) / (maxCost - minCost || 1)) * 80;
                      return `${x},${y}`;
                    })
                    .join(' L ')}`}
                  fill="none"
                  stroke="#0984E3"
                  strokeWidth="2.5"
                />

                {/* Holding Cost Line (Linear Up) */}
                <path
                  d={`M ${curveDataAcrossSmallS
                    .map((d, idx) => {
                      const x = 25 + (idx / (curveDataAcrossSmallS.length - 1)) * 260;
                      const y = 95 - (d.holdCost / 120) * 70;
                      return `${x},${Math.max(15, y)}`;
                    })
                    .join(' L ')}`}
                  fill="none"
                  stroke="#00B894"
                  strokeWidth="1.5"
                  strokeDasharray="3 3"
                />

                {/* Shortage Cost Line (Steep Down) */}
                <path
                  d={`M ${curveDataAcrossSmallS
                    .map((d, idx) => {
                      const x = 25 + (idx / (curveDataAcrossSmallS.length - 1)) * 260;
                      const y = 95 - (d.shortCost / 200) * 80;
                      return `${x},${Math.min(98, Math.max(10, y))}`;
                    })
                    .join(' L ')}`}
                  fill="none"
                  stroke="#E74C3C"
                  strokeWidth="1.5"
                  strokeDasharray="2 2"
                />

                {/* Current s indicator */}
                <circle
                  cx={
                    25 +
                    (Math.max(0, Math.min(1, (params.s - minS) / (params.S - minS))) * 260)
                  }
                  cy="45"
                  r="4"
                  fill="#0984E3"
                  stroke="#fff"
                  strokeWidth="1.5"
                />
              </svg>
            </div>

            <div className="flex items-center justify-between text-[10px] text-[#636E72] font-mono">
              <span className="flex items-center gap-1 text-[#0984E3] font-bold">
                <span className="w-2 h-0.5 bg-[#0984E3]"></span> 总成本 TC(s)
              </span>
              <span className="flex items-center gap-1 text-[#00B894]">
                <span className="w-2 h-0.5 bg-[#00B894]"></span> 持存费 (递增)
              </span>
              <span className="flex items-center gap-1 text-[#E74C3C]">
                <span className="w-2 h-0.5 bg-[#E74C3C]"></span> 缺货费 (骤降)
              </span>
            </div>
          </div>

          {/* Gaussian Lead Time Demand PDF Coverage */}
          <div className="bg-white rounded-xl p-5 border border-[#E1E8ED] shadow-xs space-y-3">
            <div className="flex items-center justify-between border-b border-[#E1E8ED] pb-2">
              <h3 className="font-bold text-xs text-[#2D3436] flex items-center gap-1.5">
                <BarChart2 className="w-3.5 h-3.5 text-[#0984E3]" />
                <MathText text="交货期内随机需求概率密度 (PDF) 与安全红线截断" as="span" />
              </h3>
              <span className="text-[10px] font-mono text-[#0288D1] bg-[#E1F5FE] px-1.5 py-0.5 rounded">
                <InlineMath math={`D_L \\sim \\mathcal{N}(${leadTimePdfPoints.muL.toFixed(0)}, ${leadTimePdfPoints.sigmaL.toFixed(1)}^2)`} />
              </span>
            </div>

            {/* Normal Distribution Bell SVG */}
            <div className="h-32 w-full bg-[#F7F9FC] rounded-lg border border-[#E1E8ED] p-2 relative flex items-center justify-center">
              <svg viewBox="0 0 300 100" className="w-full h-full">
                {/* PDF Bell curve */}
                <path
                  d={`M 20,90 ${leadTimePdfPoints.pts
                    .map((p, idx) => {
                      const x = 20 + (idx / (leadTimePdfPoints.pts.length - 1)) * 260;
                      const maxPdf = Math.max(...leadTimePdfPoints.pts.map((pt) => pt.pdf));
                      const y = 90 - (p.pdf / (maxPdf || 1)) * 75;
                      return `L ${x},${y}`;
                    })
                    .join(' ')} L 280,90 Z`}
                  fill="#74B9FF"
                  fillOpacity="0.4"
                  stroke="#0984E3"
                  strokeWidth="1.5"
                />

                {/* Reorder Point s line */}
                {(() => {
                  const minX = leadTimePdfPoints.pts[0].x;
                  const maxX = leadTimePdfPoints.pts[leadTimePdfPoints.pts.length - 1].x;
                  const sRatio = Math.max(0, Math.min(1, (params.s - minX) / (maxX - minX)));
                  const lineX = 20 + sRatio * 260;
                  return (
                    <>
                      <line x1={lineX} y1="10" x2={lineX} y2="90" stroke="#E74C3C" strokeWidth="2" strokeDasharray="3 3" />
                      <text x={lineX + 3} y="22" fontSize="9" fill="#E74C3C" fontWeight="bold">
                        s={params.s} (红线)
                      </text>
                    </>
                  );
                })()}
              </svg>
            </div>

            <p className="text-[11px] text-[#636E72] leading-tight">
              <MathText text="红线 $s$ 左侧面积代表**周期内不缺货概率 $\alpha$**，右侧尾部面积即为**缺货风险区**。当需求波动率 $\sigma$ 增大时，曲线变扁平，需将红线右移增加安全库存。" />
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
