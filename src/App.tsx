import React, { useState, useMemo, useCallback } from 'react';
import {
  Layers,
  Droplets,
  Activity,
  Sliders,
  Briefcase,
  Code,
  Sparkles,
  BookOpen,
  SlidersHorizontal,
  ChevronRight,
  ChevronLeft,
  Zap,
} from 'lucide-react';
import {
  ActiveModuleId,
  CaseStudyPreset,
  InventoryParameters,
} from './types/inventory';
import { CASE_STUDIES } from './utils/casesData';
import {
  runInventorySimulation,
  computeTheoreticalOptimum,
} from './utils/mathFormulas';

import { Header } from './components/Header';
import { ParameterControls } from './components/ParameterControls';
import { ModelingModule } from './components/ModelingModule';
import { WaterTankModule } from './components/WaterTankModule';
import { StochasticSimModule } from './components/StochasticSimModule';
import { Sensitivity2DModule } from './components/Sensitivity2DModule';
import { CaseStudiesModule } from './components/CaseStudiesModule';
import { CodeEngineModule } from './components/CodeEngineModule';
import { AiDiagnosisModule } from './components/AiDiagnosisModule';
import { KnowledgeModule } from './components/KnowledgeModule';

export default function App() {
  // Global State
  const defaultCase = CASE_STUDIES[0];
  const [selectedCaseId, setSelectedCaseId] = useState<string>(defaultCase.id);
  const [params, setParams] = useState<InventoryParameters>(defaultCase.params);
  const [activeModule, setActiveModule] = useState<ActiveModuleId>('modeling');
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(true);
  const [isAiDrawerOpen, setIsAiDrawerOpen] = useState<boolean>(false);
  const [simSeed, setSimSeed] = useState<number>(42);

  // Compute Simulation Summary
  const summary = useMemo(() => {
    return runInventorySimulation(params, simSeed);
  }, [params, simSeed]);

  // Handle Case Preset Selection
  const handleSelectCase = (casePreset: CaseStudyPreset) => {
    setSelectedCaseId(casePreset.id);
    setParams(casePreset.params);
    setSimSeed((prev) => prev + 1);
  };

  // Apply Theoretical Optimum (s*, S*)
  const handleApplyOptimum = useCallback(() => {
    setParams((prev) => ({
      ...prev,
      s: summary.optimalS,
      S: summary.optimalBigS,
    }));
  }, [summary.optimalS, summary.optimalBigS]);

  // Apply AI Recommended Params
  const handleApplyAiParams = (new_s: number, new_S: number) => {
    setParams((prev) => ({
      ...prev,
      s: new_s,
      S: new_S,
    }));
  };

  // Reset Params to Current Case Default
  const handleResetParams = () => {
    const currentCase = CASE_STUDIES.find((c) => c.id === selectedCaseId);
    if (currentCase) {
      setParams(currentCase.params);
    }
  };

  // Rerun Simulation with new seed
  const handleRerunSimulation = () => {
    setSimSeed((prev) => prev + 1);
  };

  return (
    <div className="min-h-screen bg-[#F7F9FC] text-[#2D3436] flex flex-col font-sans antialiased selection:bg-[#E1F5FE] selection:text-[#0984E3]">
      {/* Top Fixed Header with Geometric Navigation Slices */}
      <Header
        activeModule={activeModule}
        setActiveModule={(mod) => {
          setActiveModule(mod);
          if (mod === 'ai') setIsAiDrawerOpen(false);
        }}
        params={params}
        summary={summary}
        selectedCaseId={selectedCaseId}
        onSelectCase={handleSelectCase}
        isAiDrawerOpen={isAiDrawerOpen}
        setIsAiDrawerOpen={setIsAiDrawerOpen}
        onApplyOptimum={handleApplyOptimum}
      />

      {/* Main Workspace Layout with Collapsible Control Sidebar */}
      <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left / Sidebar: Parameter Tuning (Col 4 on Desktop when open) */}
          {isSidebarOpen ? (
            <aside className="lg:col-span-4 space-y-4">
              <div className="flex items-center justify-between lg:hidden mb-2">
                <span className="text-xs font-bold text-[#636E72] uppercase tracking-wider">
                  策略参数控制
                </span>
                <button
                  onClick={() => setIsSidebarOpen(false)}
                  className="text-xs text-[#0984E3] hover:underline"
                >
                  收起控制台
                </button>
              </div>
              <ParameterControls
                params={params}
                setParams={setParams}
                summary={summary}
                onApplyOptimum={handleApplyOptimum}
                onResetParams={handleResetParams}
              />
            </aside>
          ) : (
            <div className="lg:col-span-1 hidden lg:block">
              <button
                onClick={() => setIsSidebarOpen(true)}
                className="w-full py-4 bg-white rounded-xl border border-[#E1E8ED] shadow-xs flex flex-col items-center justify-center text-[#636E72] hover:text-[#0984E3] hover:border-[#0984E3] transition cursor-pointer"
                title="展开参数控制台"
              >
                <SlidersHorizontal className="w-4 h-4 mb-2 text-[#0984E3]" />
                <span className="text-[10px] font-semibold [writing-mode:vertical-rl] tracking-widest text-[#2D3436]">
                  展开调谐控制台
                </span>
                <ChevronRight className="w-3.5 h-3.5 mt-2" />
              </button>
            </div>
          )}

          {/* Right / Main Stage: Active Lab Module View */}
          <main
            className={`${
              isSidebarOpen ? 'lg:col-span-8' : 'lg:col-span-11'
            } space-y-6 transition-all duration-300`}
          >
            {/* Collapse / Expand Desktop Toggle Button */}
            {isSidebarOpen && (
              <div className="hidden lg:flex justify-start -mb-3">
                <button
                  onClick={() => setIsSidebarOpen(false)}
                  className="text-[11px] text-[#636E72] hover:text-[#2D3436] flex items-center gap-1 px-2.5 py-1 rounded bg-[#E1E8ED]/60 hover:bg-[#E1E8ED] transition cursor-pointer font-medium"
                >
                  <ChevronLeft className="w-3 h-3" />
                  <span>收起参数侧栏 (全宽视野)</span>
                </button>
              </div>
            )}

            {/* Module 1: 建模基础 */}
            {activeModule === 'modeling' && (
              <ModelingModule params={params} summary={summary} />
            )}

            {/* Module 2: 水箱动画 */}
            {activeModule === 'watertank' && (
              <WaterTankModule params={params} summary={summary} />
            )}

            {/* Module 3: 概率仿真 */}
            {activeModule === 'stochastic' && (
              <StochasticSimModule
                params={params}
                summary={summary}
                onRerunSimulation={handleRerunSimulation}
              />
            )}

            {/* Module 4: 2D参数演播 */}
            {activeModule === 'sensitivity' && (
              <Sensitivity2DModule
                params={params}
                setParams={setParams}
                summary={summary}
                onApplyOptimum={handleApplyOptimum}
              />
            )}

            {/* Module 5: 六大案例 */}
            {activeModule === 'cases' && (
              <CaseStudiesModule
                selectedCaseId={selectedCaseId}
                onSelectCase={handleSelectCase}
                currentParams={params}
              />
            )}

            {/* Module 6: 代码引擎 */}
            {activeModule === 'code' && (
              <CodeEngineModule params={params} summary={summary} />
            )}

            {/* Module 7: AI对话窗口 (Full View) */}
            {activeModule === 'ai' && (
              <AiDiagnosisModule
                params={params}
                summary={summary}
                onApplyRecommendedParams={handleApplyAiParams}
              />
            )}

            {/* Module 8: 知识导引 */}
            {activeModule === 'knowledge' && (
              <KnowledgeModule params={params} summary={summary} />
            )}
          </main>
        </div>
      </div>

      {/* Floating Slide-Over AI Drawer (When triggered from Header in any module) */}
      {isAiDrawerOpen && activeModule !== 'ai' && (
        <div className="fixed inset-0 z-50 overflow-hidden">
          <div
            className="absolute inset-0 bg-[#2D3436]/40 backdrop-blur-xs transition-opacity"
            onClick={() => setIsAiDrawerOpen(false)}
          />
          <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
            <div className="w-screen max-w-xl bg-white shadow-2xl p-6 flex flex-col justify-between overflow-y-auto border-l border-[#E1E8ED]">
              <div className="flex items-center justify-between border-b border-[#E1E8ED] pb-3 mb-4">
                <div className="flex items-center space-x-2">
                  <Sparkles className="w-5 h-5 text-[#0984E3]" />
                  <h3 className="font-bold text-sm text-[#2D3436]">
                    实时参数根因诊断、策略处方与一键闭环回填
                  </h3>
                </div>
                <button
                  onClick={() => setIsAiDrawerOpen(false)}
                  className="text-[#636E72] hover:text-[#2D3436] text-xs px-2 py-1 rounded hover:bg-[#F1F2F6] transition"
                >
                  关闭抽屉 ✕
                </button>
              </div>

              <div className="flex-1">
                <AiDiagnosisModule
                  params={params}
                  summary={summary}
                  onApplyRecommendedParams={(s, S) => {
                    handleApplyAiParams(s, S);
                    setIsAiDrawerOpen(false);
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Geometric Balance High-Contrast Blueprint Footer Status Strip */}
      <footer className="bg-[#0984E3] text-white px-6 sm:px-8 py-2.5 flex flex-col sm:flex-row justify-between items-center text-[11px] shrink-0 font-medium tracking-wide gap-2">
        <div className="flex items-center gap-2 font-mono">
          <span className="inline-block w-2 h-2 rounded-full bg-white animate-pulse"></span>
          <span>状态：离散事件与蒙特卡洛仿真就绪 (Horizon: {params.horizonDays} 天)</span>
        </div>
        <div className="flex flex-wrap items-center gap-6 font-mono text-[11px]">
          <span>周期不缺货率 α: {(summary.serviceLevelAlpha * 100).toFixed(1)}%</span>
          <span>满足率 β: {(summary.serviceLevelBeta * 100).toFixed(1)}%</span>
          <span>总成本: ¥{summary.totalCost.toFixed(2)}</span>
          <span className="opacity-80 font-sans">Scarf (1960) K-Convexity</span>
        </div>
      </footer>
    </div>
  );
}
