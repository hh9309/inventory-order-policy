import React, { useState } from 'react';
import {
  Briefcase,
  ShoppingBag,
  Activity,
  Store,
  Wrench,
  Fuel,
  Network,
  ArrowRight,
  CheckCircle2,
  Zap,
  Sparkles,
  Layers,
  TrendingUp,
} from 'lucide-react';
import { CaseStudyPreset, InventoryParameters } from '../types/inventory';
import { CASE_STUDIES } from '../utils/casesData';
import { InlineMath, MathText } from './MathText';

interface CaseStudiesModuleProps {
  selectedCaseId: string;
  onSelectCase: (casePreset: CaseStudyPreset) => void;
  currentParams: InventoryParameters;
}

export const CaseStudiesModule: React.FC<CaseStudiesModuleProps> = ({
  selectedCaseId,
  onSelectCase,
  currentParams,
}) => {
  const [multiEchelonMode, setMultiEchelonMode] = useState<'decentralized' | 'echelon_synced'>(
    'decentralized'
  );

  const getCaseIcon = (iconName: string) => {
    switch (iconName) {
      case 'ShoppingBag':
        return ShoppingBag;
      case 'Activity':
        return Activity;
      case 'Store':
        return Store;
      case 'Wrench':
        return Wrench;
      case 'Fuel':
        return Fuel;
      case 'Network':
        return Network;
      default:
        return Briefcase;
    }
  };

  return (
    <div className="space-y-6">
      {/* Title Banner */}
      <div className="bg-white rounded-xl p-5 border border-[#E1E8ED] shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-[#0984E3] font-bold text-xs tracking-wider uppercase">
            <Briefcase className="w-4 h-4" />
            <span>模块 5 · 经典行业应用案例库 (Six Industrial Benchmarks)</span>
          </div>
          <h2 className="text-xl font-bold text-[#2D3436] mt-1">
            六大真实产业场景预设与多级供应链 (Echelon Stock) 仿真
          </h2>
          <p className="text-xs text-[#636E72] mt-1">
            一键载入不同业务场景下的成本结构与随机参数，验证从电商极度波动到医药冷链零容忍缺货的多样化策略适配。
          </p>
        </div>

        <div className="px-3 py-1 bg-[#E1F5FE] text-[#0288D1] rounded text-xs font-semibold uppercase">
          6 Industrial Benchmarks Loaded
        </div>
      </div>

      {/* 6 Cases Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {CASE_STUDIES.map((c) => {
          const Icon = getCaseIcon(c.iconName);
          const isSelected = selectedCaseId === c.id;

          return (
            <div
              key={c.id}
              onClick={() => onSelectCase(c)}
              className={`p-5 rounded-xl border transition-all cursor-pointer flex flex-col justify-between space-y-4 ${
                isSelected
                  ? 'bg-[#F0F7FF] border-[#0984E3] ring-1 ring-[#0984E3] shadow-sm'
                  : 'bg-white border-[#E1E8ED] hover:border-[#0984E3] shadow-xs'
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <div
                      className={`p-2 rounded-lg ${
                        isSelected ? 'bg-[#0984E3] text-white' : 'bg-[#F1F2F6] text-[#2D3436]'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <span className="text-xs font-mono font-bold text-[#636E72]">
                      案例 {c.id.toUpperCase()}
                    </span>
                  </div>
                  {isSelected && (
                    <span className="px-2 py-0.5 rounded bg-[#E1F5FE] text-[#0288D1] text-[10px] font-bold">
                      当前激活
                    </span>
                  )}
                </div>

                <h3 className="text-sm font-bold text-[#2D3436]">{c.name}</h3>
                <p className="text-xs text-[#636E72] leading-relaxed line-clamp-3">{c.description}</p>
              </div>

              {/* Parameter Badges */}
              <div className="pt-2 border-t border-[#E1E8ED] space-y-2">
                <div className="grid grid-cols-2 gap-1.5 text-[11px] font-mono text-[#636E72]">
                  <div>
                    预设 <InlineMath math="s" />: <strong className="text-[#0984E3]">{c.params.s}</strong>
                  </div>
                  <div>
                    预设 <InlineMath math="S" />: <strong className="text-[#0984E3]">{c.params.S}</strong>
                  </div>
                  <div>
                    订货费 <InlineMath math="K" />: <strong>¥{c.params.K}</strong>
                  </div>
                  <div>
                    持存费 <InlineMath math="h" />: <strong>¥{c.params.h}</strong>
                  </div>
                  <div>
                    缺货费 <InlineMath math="p" />: <strong className="text-[#E74C3C]">¥{c.params.p}</strong>
                  </div>
                  <div>
                    交货期 <InlineMath math="L" />: <strong>{c.params.leadTimeMean}天</strong>
                  </div>
                </div>

                <div className="bg-white/80 p-2 rounded border border-[#E1E8ED] text-[10px] text-[#2D3436]">
                  <strong>推荐策略：</strong> <MathText text={c.recommendedStrategy} as="span" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Case 6 Special Feature: Multi-Echelon Supply Chain & Bullwhip Visualizer */}
      <div className="bg-white rounded-xl p-6 border border-[#E1E8ED] shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between border-b border-[#E1E8ED] pb-3 gap-3">
          <div>
            <h3 className="text-base font-bold text-[#2D3436] flex items-center gap-2">
              <Network className="w-5 h-5 text-[#0984E3]" />
              案例 6 进阶：多级供应链中心仓-前置仓网络与牛鞭效应抑制
            </h3>
            <p className="text-xs text-[#636E72] mt-0.5">
              Two-Echelon Inventory Network (Central DC & 5 Front Distribution Centers)
            </p>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={() => setMultiEchelonMode('decentralized')}
              className={`px-3 py-1 rounded text-xs font-semibold cursor-pointer transition ${
                multiEchelonMode === 'decentralized'
                  ? 'bg-[#2D3436] text-white'
                  : 'bg-[#F1F2F6] text-[#2D3436] hover:bg-[#E1E8ED]'
              }`}
            >
              各仓独立订货 (分散式)
            </button>
            <button
              onClick={() => setMultiEchelonMode('echelon_synced')}
              className={`px-3 py-1 rounded text-xs font-semibold cursor-pointer transition ${
                multiEchelonMode === 'echelon_synced'
                  ? 'bg-[#0984E3] text-white shadow-xs'
                  : 'bg-[#F1F2F6] text-[#2D3436] hover:bg-[#E1E8ED]'
              }`}
            >
              级库存同步控制 (Echelon Stock)
            </button>
          </div>
        </div>

        {/* Multi-echelon flow diagram */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
          {/* Supplier */}
          <div className="md:col-span-3 bg-[#F7F9FC] p-4 rounded-xl border border-[#E1E8ED] text-center space-y-1">
            <span className="text-[10px] text-[#636E72] font-mono">Tier-1 供应商</span>
            <div className="font-bold text-xs text-[#2D3436]">全国总供应基地</div>
            <div className="text-[11px] font-mono text-[#0984E3] pt-1">交货延迟 L = 7天</div>
          </div>

          <div className="md:col-span-1 flex justify-center text-[#636E72]">
            <ArrowRight className="w-5 h-5" />
          </div>

          {/* Central CDC */}
          <div className="md:col-span-3 bg-[#E1F5FE] p-4 rounded-xl border border-[#B3E5FC] text-center space-y-1">
            <span className="text-[10px] text-[#0288D1] font-mono font-bold">一级节点 (Echelon 1)</span>
            <div className="font-bold text-xs text-[#0984E3]">大区中心总仓 (CDC)</div>
            <div className="text-[11px] font-mono text-[#2D3436]">
              {multiEchelonMode === 'echelon_synced' ? '全局同步 s=400, S=1200' : '独立缓冲 s=250, S=800'}
            </div>
          </div>

          <div className="md:col-span-1 flex justify-center text-[#636E72]">
            <ArrowRight className="w-5 h-5" />
          </div>

          {/* 5 FDCs */}
          <div className="md:col-span-4 bg-[#F7F9FC] p-4 rounded-xl border border-[#E1E8ED] space-y-2 text-xs font-mono">
            <div className="flex justify-between items-center">
              <span className="font-bold text-[#2D3436]">下游 5 个前置仓 (FDC)</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#E1F5FE] text-[#0288D1]">
                30分钟即时履约
              </span>
            </div>
            <div className="grid grid-cols-5 gap-1 text-center pt-1">
              {['前置仓A', '前置仓B', '前置仓C', '前置仓D', '前置仓E'].map((name, i) => (
                <div key={i} className="bg-white p-1.5 rounded border border-[#E1E8ED] text-[10px]">
                  <div className="text-[#636E72]">{name}</div>
                  <div className="font-bold text-[#0984E3]">s={Math.round(currentParams.s / 5)}</div>
                </div>
              ))}
            </div>
            <p className="text-[10px] text-[#636E72] pt-1 font-sans">
              {multiEchelonMode === 'echelon_synced'
                ? '✅ 采用级库存同步订货：上游中心仓直接依据末端消费真实需求汇总下单，避免方差放大。'
                : '❌ 各仓独立订货：末端订单脉冲向上游叠加，导致中心仓面临数十倍的需求突发性洪峰。'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
