import React from 'react';
import {
  Layers,
  Droplets,
  Activity,
  Sliders,
  Briefcase,
  Code,
  Sparkles,
  BookOpen,
  ShieldCheck,
  DollarSign,
  Zap,
} from 'lucide-react';
import { ActiveModuleId, CaseStudyPreset, InventoryParameters, SimulationSummary } from '../types/inventory';
import { CASE_STUDIES } from '../utils/casesData';
import { InlineMath, MathText } from './MathText';

interface HeaderProps {
  activeModule: ActiveModuleId;
  setActiveModule: (mod: ActiveModuleId) => void;
  params: InventoryParameters;
  summary: SimulationSummary;
  selectedCaseId: string;
  onSelectCase: (casePreset: CaseStudyPreset) => void;
  isAiDrawerOpen: boolean;
  setIsAiDrawerOpen: (open: boolean) => void;
  onApplyOptimum: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeModule,
  setActiveModule,
  params,
  summary,
  selectedCaseId,
  onSelectCase,
  isAiDrawerOpen,
  setIsAiDrawerOpen,
  onApplyOptimum,
}) => {
  const modules: { id: ActiveModuleId; name: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'modeling', name: '1. 建模基础', icon: Layers },
    { id: 'watertank', name: '2. 水箱动画', icon: Droplets },
    { id: 'stochastic', name: '3. 概率仿真', icon: Activity },
    { id: 'sensitivity', name: '4. 2D参数演播', icon: Sliders },
    { id: 'cases', name: '5. 六大案例', icon: Briefcase },
    { id: 'code', name: '6. 代码引擎', icon: Code },
    { id: 'knowledge', name: '7. 知识导引', icon: BookOpen },
    { id: 'ai', name: '8. AI实时诊断', icon: Sparkles },
  ];

  const isNearOptimum =
    Math.abs(params.s - summary.optimalS) <= 2 && Math.abs(params.S - summary.optimalBigS) <= 5;

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-[#E1E8ED] shadow-xs">
      {/* Top Banner: Title & Key Live Status Badges */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-lg bg-[#0984E3] text-white flex items-center justify-center font-mono font-bold text-sm shadow-xs">
            (s, S)
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-[#0984E3]">
                (s, S) 库存策略与供应链控制实验室
              </h1>
              <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded bg-[#E1F5FE] text-[#0288D1] text-[11px] font-semibold">
                运筹学与随机控制
              </span>
            </div>
            <p className="text-[11px] text-[#636E72] uppercase tracking-widest mt-0.5">
              Inventory Management Operations Research Lab · Ver. 4.0.2
            </p>
          </div>
        </div>

        {/* Live Status Badges */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {/* Active (s, S) Badge */}
          <div className="flex items-center px-3 py-1 bg-[#F1F2F6] text-[#2D3436] rounded text-xs font-mono font-medium border border-[#E1E8ED]">
            <span className="text-[#636E72] mr-1.5">当前:</span>
            <span className="font-bold text-[#0984E3]"><InlineMath math={`s=${params.s}`} /></span>
            <span className="mx-1 text-[#B2BEC3]">/</span>
            <span className="font-bold text-[#0984E3]"><InlineMath math={`S=${params.S}`} /></span>
          </div>

          {/* Optimal Badge */}
          <div className="flex items-center px-3 py-1 bg-[#E1F5FE] text-[#0288D1] rounded text-xs font-mono font-medium border border-[#B3E5FC]">
            <span className="text-[#0288D1] mr-1.5">最优解:</span>
            <span className="font-bold"><InlineMath math={`s^*=${summary.optimalS}`} /></span>
            <span className="mx-1 text-[#81D4FA]">/</span>
            <span className="font-bold"><InlineMath math={`S^*=${summary.optimalBigS}`} /></span>
            {!isNearOptimum && (
              <button
                onClick={onApplyOptimum}
                title="一键应用理论最优参数 (s*, S*)"
                className="ml-2 px-1.5 py-0.5 rounded bg-[#0984E3] hover:bg-[#0767b1] text-white font-sans text-[10px] flex items-center gap-0.5 transition cursor-pointer"
              >
                <Zap className="w-2.5 h-2.5" />
                应用
              </button>
            )}
          </div>

          {/* Beta Service Level */}
          <div
            className={`flex items-center px-2.5 py-1 rounded text-xs font-mono font-medium border ${
              summary.serviceLevelBeta >= 0.95
                ? 'bg-[#E8F8F5] text-[#00B894] border-[#A3E4D7]'
                : summary.serviceLevelBeta >= 0.85
                ? 'bg-[#FFF9EB] text-[#D35400] border-[#FFEAA7]'
                : 'bg-[#FDEDEC] text-[#E74C3C] border-[#F5B7B1]'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5 mr-1" />
            <span className="flex items-center gap-0.5">
              <InlineMath math="\beta" /> 满足率: {(summary.serviceLevelBeta * 100).toFixed(1)}%
            </span>
          </div>

          {/* Daily Expected Cost */}
          <div className="flex items-center px-2.5 py-1 bg-[#F1F2F6] text-[#2D3436] rounded text-xs font-mono border border-[#E1E8ED]">
            <DollarSign className="w-3.5 h-3.5 text-[#636E72] mr-0.5" />
            <span>日均 <InlineMath math="TC" />: ¥{summary.averageDailyCost.toFixed(1)}</span>
          </div>

          {/* Case Selector Dropdown at Far Right (Directly above Tab 8) */}
          <div className="flex items-center">
            <select
              value={selectedCaseId}
              onChange={(e) => {
                const target = CASE_STUDIES.find((c) => c.id === e.target.value);
                if (target) onSelectCase(target);
              }}
              className="px-3 py-1.5 rounded-lg bg-white border border-[#0984E3]/40 text-[#0984E3] font-semibold text-xs focus:outline-none focus:ring-1 focus:ring-[#0984E3] cursor-pointer shadow-xs hover:border-[#0984E3] transition"
              title="切换经典行业案例"
            >
              {CASE_STUDIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Navigation Geometric Slices (Grid divide-x) */}
      <nav className="border-t border-[#E1E8ED] bg-white shrink-0">
        <div className="max-w-7xl mx-auto grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 divide-x divide-[#E1E8ED] text-center text-[13px] font-medium">
          {modules.map((mod) => {
            const Icon = mod.icon;
            const isActive = activeModule === mod.id;
            return (
              <button
                key={mod.id}
                onClick={() => setActiveModule(mod.id)}
                className={`py-2.5 px-2 flex items-center justify-center gap-1.5 transition cursor-pointer text-xs ${
                  isActive
                    ? 'text-[#0984E3] border-b-2 border-[#0984E3] bg-[#F0F7FF] font-semibold'
                    : 'text-[#636E72] hover:bg-[#F8F9FA] hover:text-[#2D3436]'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-[#0984E3]' : 'text-[#636E72]'}`} />
                <span className="truncate">{mod.name}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </header>
  );
};
