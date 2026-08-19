import React, { useState, useEffect, useRef } from 'react';
import {
  Droplets,
  Play,
  Pause,
  RotateCcw,
  FastForward,
  AlertTriangle,
  CheckCircle2,
  ArrowDownCircle,
  Zap,
  Radio,
  Clock,
  Layers,
  Sparkles,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { InventoryParameters, SimulationSummary } from '../types/inventory';
import { sampleDemand, sampleLeadTime } from '../utils/mathFormulas';
import { MathText, InlineMath } from './MathText';
import { useAbnormalStateDetector } from '../hooks/useAbnormalStateDetector';

interface WaterTankModuleProps {
  params: InventoryParameters;
  summary: SimulationSummary;
}

export const WaterTankModule: React.FC<WaterTankModuleProps> = ({ params, summary }) => {
  // Tank Simulation States
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1); // 1x, 2x, 4x
  const [currentDay, setCurrentDay] = useState<number>(1);

  // Water level in tank (On-hand stock)
  const [waterLevel, setWaterLevel] = useState<number>(params.initialInventory);
  // Backlog/Shortage debt
  const [backlog, setBacklog] = useState<number>(0);
  
  // Pipeline in-transit orders: list of { id, arrivalDay, quantity, totalLeadTime }
  const [pipelineOrders, setPipelineOrders] = useState<
    { id: string; arrivalDay: number; quantity: number; totalLeadTime: number }[]
  >([]);

  // Valve state
  const [isValveOpen, setIsValveOpen] = useState<boolean>(false);
  const [isCustomerDraining, setIsCustomerDraining] = useState<boolean>(false);
  const [lastDemand, setLastDemand] = useState<number>(0);
  const [waterLog, setWaterLog] = useState<{ day: number; event: string; type: 'info' | 'order' | 'arrival' | 'shortage' }[]>(
    [{ day: 1, event: `水箱沙盒已就绪，初始水位 I = ${params.initialInventory} 升 (件)`, type: 'info' }]
  );

  // Periodic review comparison state
  const [periodicWaterLevel, setPeriodicWaterLevel] = useState<number>(params.initialInventory);
  const [periodicPipeline, setPeriodicPipeline] = useState<
    { id: string; arrivalDay: number; quantity: number; totalLeadTime: number }[]
  >([]);
  const [periodicBacklog, setPeriodicBacklog] = useState<number>(0);

  // Theoretical Safety Stock: SS = max(0, s - demandMean * leadTimeMean)
  const safetyStock = Math.max(
    0,
    summary.safetyStock !== undefined && !isNaN(summary.safetyStock)
      ? summary.safetyStock
      : params.s - params.demandMean * params.leadTimeMean
  );

  // Dynamic tank scaling: Target S represents the tank's upper operational capacity (anchored at ~85% height),
  // placing both S (full target line) and s (reorder threshold) clearly in the prominent upper half of the water tank.
  const maxTankCapacity = Math.max(params.S / 0.85, (params.s * 1.25) / 0.85, 20);
  const tankHeightPercent = Math.min(100, Math.max(0, (waterLevel / maxTankCapacity) * 100));
  const sHeightPercent = Math.min(95, Math.max(5, (params.s / maxTankCapacity) * 100));
  const SHeightPercent = Math.min(95, Math.max(10, (params.S / maxTankCapacity) * 100));
  const ssHeightPercent = Math.min(95, Math.max(2, (safetyStock / maxTankCapacity) * 100));

  // Abnormal State Detection Hook: real-time monitoring of inventory vs safety stock
  const { alert: abnormalAlert, isBelowSafetyStock, deficit: ssDeficit, margin: ssMargin } =
    useAbnormalStateDetector({
      currentWaterLevel: waterLevel,
      safetyStock,
      backlog,
      params,
    });

  // Inventory Position = waterLevel + sum(pipeline) - backlog
  const inTransitSum = pipelineOrders.reduce((acc, o) => acc + o.quantity, 0);
  const inventoryPosition = waterLevel + inTransitSum - backlog;

  // Periodic review metrics
  const periodicInTransitSum = periodicPipeline.reduce((acc, o) => acc + o.quantity, 0);
  const periodicIP = periodicWaterLevel + periodicInTransitSum - periodicBacklog;

  // Single step animation tick
  const stepSimulation = () => {
    setCurrentDay((prevDay) => {
      const nextDay = prevDay + 1;

      // 1. Process Order Arrivals for Continuous Mode
      let newWater = waterLevel;
      let newBacklog = backlog;
      const arrivingOrders = pipelineOrders.filter((o) => o.arrivalDay <= nextDay);
      const remainingOrders = pipelineOrders.filter((o) => o.arrivalDay > nextDay);

      if (arrivingOrders.length > 0) {
        const totalArrived = arrivingOrders.reduce((sum, o) => sum + o.quantity, 0);
        newWater += totalArrived;
        // Satisfy backlog if any
        if (newBacklog > 0) {
          const satisfied = Math.min(newWater, newBacklog);
          newWater -= satisfied;
          newBacklog -= satisfied;
        }
        setWaterLog((prev) => [
          { day: nextDay, event: `管道注入到货：+${totalArrived} 升 (水箱水位升至 ${newWater.toFixed(0)})`, type: 'arrival' },
          ...prev.slice(0, 20),
        ]);
      }

      // 2. Generate Random Daily Demand
      const demand = sampleDemand(params);
      setLastDemand(demand);
      setIsCustomerDraining(true);
      setTimeout(() => setIsCustomerDraining(false), 300);

      // Drain from continuous tank
      if (newWater >= demand) {
        newWater -= demand;
      } else {
        const shortage = demand - newWater;
        newWater = 0;
        if (params.shortageHandling === 'backorder') {
          newBacklog += shortage;
        }
        setWaterLog((prev) => [
          { day: nextDay, event: `水箱枯竭！需求 ${demand}，缺货 ${shortage} 升 (积压欠单)`, type: 'shortage' },
          ...prev.slice(0, 20),
        ]);
      }

      // 3. Evaluate Continuous Policy Trigger (IP <= s)
      const currentIP = newWater + remainingOrders.reduce((acc, o) => acc + o.quantity, 0) - newBacklog;
      let updatedOrders = [...remainingOrders];

      if (currentIP <= params.s) {
        const orderQty = Math.max(0, params.S - currentIP);
        if (orderQty > 0) {
          const leadTime = sampleLeadTime(params.leadTimeMean, params.leadTimeStd);
          const newOrder = {
            id: `ord-${nextDay}`,
            arrivalDay: nextDay + leadTime,
            quantity: orderQty,
            totalLeadTime: leadTime,
          };
          updatedOrders.push(newOrder);
          setIsValveOpen(true);
          setTimeout(() => setIsValveOpen(false), 500);

          setWaterLog((prev) => [
            {
              day: nextDay,
              event: `浮球触碰再订货线 s=${params.s}！触发补货阀门：订购 ${orderQty} 升 (预计第 ${nextDay + leadTime} 天到达)`,
              type: 'order',
            },
            ...prev.slice(0, 20),
          ]);
        }
      }

      setWaterLevel(newWater);
      setBacklog(newBacklog);
      setPipelineOrders(updatedOrders);

      // 4. Update Periodic Review Comparison Tank
      let pWater = periodicWaterLevel;
      let pBacklog = periodicBacklog;
      const pArriving = periodicPipeline.filter((o) => o.arrivalDay <= nextDay);
      let pRemaining = periodicPipeline.filter((o) => o.arrivalDay > nextDay);

      if (pArriving.length > 0) {
        const pTotal = pArriving.reduce((s, o) => s + o.quantity, 0);
        pWater += pTotal;
        if (pBacklog > 0) {
          const pSat = Math.min(pWater, pBacklog);
          pWater -= pSat;
          pBacklog -= pSat;
        }
      }

      if (pWater >= demand) {
        pWater -= demand;
      } else {
        const pShort = demand - pWater;
        pWater = 0;
        if (params.shortageHandling === 'backorder') {
          pBacklog += pShort;
        }
      }

      // Periodic check: only review on days % reviewPeriod === 0
      const isReviewDay = nextDay % params.reviewPeriod === 0;
      const pCurrentIP = pWater + pRemaining.reduce((acc, o) => acc + o.quantity, 0) - pBacklog;
      if (isReviewDay && pCurrentIP <= params.s) {
        const pOrderQty = Math.max(0, params.S - pCurrentIP);
        if (pOrderQty > 0) {
          const pLead = sampleLeadTime(params.leadTimeMean, params.leadTimeStd);
          pRemaining.push({
            id: `p-ord-${nextDay}`,
            arrivalDay: nextDay + pLead,
            quantity: pOrderQty,
            totalLeadTime: pLead,
          });
        }
      }

      setPeriodicWaterLevel(pWater);
      setPeriodicBacklog(pBacklog);
      setPeriodicPipeline(pRemaining);

      return nextDay;
    });
  };

  // Run timer for playback
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isPlaying) {
      const delay = Math.max(200, 1000 / playbackSpeed);
      interval = setInterval(() => {
        stepSimulation();
      }, delay);
    }
    return () => clearInterval(interval);
  }, [
    isPlaying,
    playbackSpeed,
    waterLevel,
    backlog,
    pipelineOrders,
    periodicWaterLevel,
    periodicBacklog,
    periodicPipeline,
    params,
  ]);

  // Reset sandbox
  const handleResetSandbox = () => {
    setCurrentDay(1);
    setWaterLevel(params.initialInventory);
    setBacklog(0);
    setPipelineOrders([]);
    setPeriodicWaterLevel(params.initialInventory);
    setPeriodicBacklog(0);
    setPeriodicPipeline([]);
    setWaterLog([
      { day: 1, event: `水箱沙盒已重置，初始水位 I = ${params.initialInventory} 升 (件)`, type: 'info' },
    ]);
  };

  // Inject a sudden high demand burst
  const handleBurstDemand = () => {
    const burst = Math.round(params.demandMean * 3.5);
    setWaterLog((prev) => [
      { day: currentDay, event: `⚡ 突发大单消费抽水！瞬时抽取 -${burst} 升`, type: 'shortage' },
      ...prev.slice(0, 20),
    ]);
    setWaterLevel((prev) => Math.max(0, prev - burst));
    setPeriodicWaterLevel((prev) => Math.max(0, prev - burst));
  };

  return (
    <div className="space-y-6">
      {/* Title & Control Bar */}
      <div className="bg-white rounded-xl p-5 border border-[#E1E8ED] shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-[#0984E3] font-bold text-xs tracking-wider uppercase">
            <Droplets className="w-4 h-4" />
            <span>模块 2 · 水箱浮球拟态与双机制沙盒 (Water Tank Sandbox)</span>
          </div>
          <h2 className="text-xl font-bold text-[#2D3436] mt-1 flex items-center gap-1.5 flex-wrap">
            <MathText text="$(s, S)$ 物理流体拟态动力学与连续/定期盘点机制对抗" as="span" />
          </h2>
          <p className="text-xs text-[#636E72] mt-1">
            <MathText text="直观理解水箱水位（现有库存 $I$）、管道在途水流（在途库存 $IO$）与浮球阀门阈值（再订货点 $s$、补满上限 $S$）的实时反馈控制。" />
          </p>
        </div>

        {/* Playback Controls */}
        <div className="flex items-center space-x-2 bg-[#F7F9FC] p-2 rounded-lg border border-[#E1E8ED]">
          <button
            onClick={() => setIsPlaying(!isPlaying)}
            className={`px-3 py-1.5 rounded text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
              isPlaying
                ? 'bg-amber-500 hover:bg-amber-600 text-white'
                : 'bg-[#0984E3] hover:bg-[#0767b1] text-white'
            }`}
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{isPlaying ? '暂停' : '播放'}</span>
          </button>

          <button
            onClick={stepSimulation}
            disabled={isPlaying}
            className="p-1.5 rounded text-[#2D3436] hover:bg-[#E1E8ED] disabled:opacity-40 transition cursor-pointer"
            title="单步推进 1 天"
          >
            <FastForward className="w-4 h-4" />
          </button>

          <button
            onClick={handleResetSandbox}
            className="p-1.5 rounded text-[#636E72] hover:text-[#2D3436] hover:bg-[#E1E8ED] transition cursor-pointer"
            title="重置水箱状态"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          {/* Speed toggles */}
          <div className="flex items-center ml-2 border-l border-[#E1E8ED] pl-2 space-x-1 font-mono text-xs">
            {[1, 2, 4].map((spd) => (
              <button
                key={spd}
                onClick={() => setPlaybackSpeed(spd)}
                className={`px-1.5 py-0.5 rounded cursor-pointer ${
                  playbackSpeed === spd
                    ? 'bg-[#0984E3] text-white font-bold'
                    : 'text-[#636E72] hover:bg-[#E1E8ED]'
                }`}
              >
                {spd}x
              </button>
            ))}
          </div>

          <button
            onClick={handleBurstDemand}
            className="ml-2 px-2 py-1 rounded bg-[#FDEDEC] hover:bg-[#FADBD8] text-[#E74C3C] border border-[#F5B7B1] text-xs font-semibold flex items-center gap-1 cursor-pointer transition"
            title="一键抽取大额需求，检验策略抗震性"
          >
            <Zap className="w-3 h-3 text-[#E74C3C]" />
            <span>模拟突发大单</span>
          </button>
        </div>
      </div>

      {/* Main Tank Simulator Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Col: Main Continuous Tank SVG Animation (7 cols) */}
        <div className="lg:col-span-7 bg-white rounded-xl p-6 border border-[#E1E8ED] shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-[#E1E8ED] pb-3">
            <div className="flex items-center space-x-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#0984E3]"></span>
              <h3 className="font-bold text-sm text-[#2D3436] flex items-center gap-1">
                <MathText text="连续盘点 $(s, S)$ 主水箱沙盒 (Continuous Review Tank)" as="span" />
              </h3>
            </div>
            <div className="flex items-center space-x-2 font-mono text-xs text-[#636E72]">
              <Clock className="w-3.5 h-3.5 text-[#0984E3]" />
              <span>运行时间: 第 <strong className="text-[#2D3436] font-bold text-sm">{currentDay}</strong> 天</span>
            </div>
          </div>

          {/* SVG Tank Canvas */}
          <div className="relative w-full h-84 bg-[#F7F9FC] rounded-lg border border-[#E1E8ED] p-4 flex items-center justify-center overflow-hidden">
            {/* Background Grid Lines */}
            <div className="absolute inset-0 bg-[linear-gradient(to_right,#E1E8ED_1px,transparent_1px),linear-gradient(to_bottom,#E1E8ED_1px,transparent_1px)] bg-[size:24px_24px] opacity-40"></div>

            {/* Non-intrusive Flashing Alert Beacon (Hook-driven: Abnormal State Detector) */}
            <div className="absolute top-3 right-3 z-30 transition-all duration-300 pointer-events-auto">
              {abnormalAlert.isTriggered ? (
                <div
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-full border shadow-md backdrop-blur-md transition-all duration-300 ${abnormalAlert.colorClass}`}
                >
                  {/* Flashing / Pulsing Alert Beacon Indicator Light */}
                  <span className="relative flex h-3 w-3 shrink-0">
                    <span
                      className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${abnormalAlert.pingColor}`}
                    ></span>
                    <span
                      className={`relative inline-flex rounded-full h-3 w-3 animate-pulse shadow-xs ${abnormalAlert.dotColor}`}
                    ></span>
                  </span>
                  <div className="flex flex-col">
                    <span className="text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 font-mono leading-none">
                      <AlertTriangle className="w-3 h-3" />
                      <span>{abnormalAlert.title}</span>
                    </span>
                    <span className="text-[9px] font-mono opacity-90 leading-tight mt-0.5 whitespace-nowrap">
                      {abnormalAlert.description}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/95 border border-emerald-200 text-[10px] font-mono text-emerald-700 shadow-xs backdrop-blur-xs">
                  <span className="relative flex h-2 w-2 shrink-0">
                    <span className="animate-pulse absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-60"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                  </span>
                  <span className="font-medium">安全裕度: +{ssMargin.toFixed(0)} 升</span>
                </div>
              )}
            </div>

            {/* Inflow Supply Pipeline at Top */}
            <div className="absolute top-3 left-1/2 -translate-x-1/2 flex flex-col items-center z-10">
              <div className="text-[10px] font-mono text-[#0288D1] bg-[#E1F5FE] px-2 py-0.5 rounded border border-[#B3E5FC] flex items-center gap-1 shadow-xs">
                <span>供应商注水管道 (交货延迟 L={params.leadTimeMean}天)</span>
                {isValveOpen && (
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
                )}
              </div>
              <div className="w-6 h-6 border-l-2 border-r-2 border-[#B2BEC3] bg-white relative mt-1 flex justify-center">
                {isValveOpen && (
                  <div className="w-2 h-full bg-[#0984E3] animate-pulse"></div>
                )}
              </div>
            </div>

            {/* Main Physical Tank Container */}
            <div className="relative w-48 h-64 border-4 border-[#B2BEC3] border-t-0 rounded-b-xl bg-white/80 backdrop-blur-xs shadow-md overflow-hidden">
              {/* Target S Line */}
              <div
                className="absolute w-full border-t-2 border-dashed border-[#00B894] z-20 transition-all duration-300 pointer-events-none"
                style={{ bottom: `${SHeightPercent}%` }}
              >
                <span className="absolute right-1 -top-3.5 text-[10px] font-mono font-bold text-[#00B894] bg-white/95 px-1.5 py-0.5 rounded shadow-xs border border-[#A3E4D7] flex items-center gap-1">
                  <InlineMath math="S" />
                  <span>满载线={params.S}</span>
                </span>
              </div>

              {/* Reorder Point s Line */}
              <div
                className="absolute w-full border-t-2 border-dashed border-[#E74C3C] z-20 transition-all duration-300 pointer-events-none"
                style={{ bottom: `${sHeightPercent}%` }}
              >
                <span className="absolute right-1 -top-3.5 text-[10px] font-mono font-bold text-[#E74C3C] bg-white/95 px-1.5 py-0.5 rounded shadow-xs border border-[#F5B7B1] flex items-center gap-1">
                  <InlineMath math="s" />
                  <span>警戒线={params.s}</span>
                </span>
              </div>

              {/* Safety Stock Baseline SS Line */}
              {safetyStock > 0 && (
                <div
                  className="absolute w-full border-t border-dashed border-amber-500/80 z-20 transition-all duration-300 pointer-events-none"
                  style={{ bottom: `${ssHeightPercent}%` }}
                >
                  <span className="absolute left-1 -top-3 text-[9px] font-mono font-bold text-amber-700 bg-white/95 px-1 py-0.5 rounded shadow-2xs border border-amber-300 flex items-center gap-0.5">
                    <InlineMath math="SS" />
                    <span>安全线={safetyStock.toFixed(0)}</span>
                  </span>
                </div>
              )}

              {/* Water Body Fill */}
              <div
                className={`absolute bottom-0 left-0 w-full transition-all duration-500 ease-out ${
                  waterLevel <= params.s
                    ? 'bg-gradient-to-t from-rose-500/80 to-rose-400/80'
                    : 'bg-gradient-to-t from-[#0984E3]/80 to-[#74B9FF]/80'
                }`}
                style={{ height: `${tankHeightPercent}%` }}
              >
                {/* Surface ripple */}
                <div className="w-full h-1.5 bg-white/40 animate-pulse"></div>
              </div>

              {/* Floating Ball Sensor Mnemonic */}
              <div
                className="absolute left-1/2 -translate-x-1/2 w-5 h-5 rounded-full bg-amber-400 border-2 border-amber-600 shadow-md z-30 transition-all duration-500 flex items-center justify-center text-[8px] font-bold text-amber-950"
                style={{ bottom: `calc(${tankHeightPercent}% - 10px)` }}
              >
                浮
              </div>

              {/* Water Level Text Overlay */}
              <div className="absolute inset-0 flex flex-col items-center justify-center z-10 pointer-events-none">
                <span className="text-2xl font-bold font-mono text-[#2D3436] drop-shadow-xs">
                  {waterLevel.toFixed(0)}
                </span>
                <span className="text-[10px] font-medium text-[#636E72]">
                  升 / 件 (现有库存 I)
                </span>
              </div>
            </div>

            {/* Customer Outflow Pipe at Bottom */}
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex flex-col items-center z-10">
              <div className="w-6 h-6 border-l-2 border-r-2 border-[#B2BEC3] bg-white relative flex justify-center">
                {isCustomerDraining && (
                  <div className="w-2 h-full bg-[#0984E3] animate-pulse"></div>
                )}
              </div>
              <div className="text-[10px] font-mono text-[#E74C3C] bg-[#FDEDEC] px-2 py-0.5 rounded border border-[#F5B7B1] flex items-center gap-1 shadow-xs mt-1">
                <span>下游顾客抽水: -{lastDemand} 升/天</span>
              </div>
            </div>

            {/* Backlog Alert Badge inside canvas if out of stock */}
            {backlog > 0 && (
              <div className="absolute top-4 right-4 bg-[#FDEDEC] text-[#E74C3C] border border-[#F5B7B1] px-3 py-1.5 rounded-lg text-xs font-mono font-bold flex items-center gap-1.5 animate-bounce shadow-md">
                <AlertTriangle className="w-4 h-4" />
                <span>严重缺货！积压欠单: {backlog} 升</span>
              </div>
            )}
          </div>

          {/* State Variable Metrics Pill Bar */}
          <div className="grid grid-cols-4 gap-3 text-center text-xs font-mono pt-2">
            <div className="p-2.5 bg-[#F7F9FC] rounded-lg border border-[#E1E8ED]">
              <div className="text-[#636E72] text-[10px]">现有水位 I(t)</div>
              <div className="text-base font-bold text-[#0984E3] mt-0.5">{waterLevel.toFixed(0)}</div>
            </div>
            <div className="p-2.5 bg-[#F7F9FC] rounded-lg border border-[#E1E8ED]">
              <div className="text-[#636E72] text-[10px]">在途水流 IO(t)</div>
              <div className="text-base font-bold text-[#00B894] mt-0.5">{inTransitSum}</div>
            </div>
            <div className="p-2.5 bg-[#F7F9FC] rounded-lg border border-[#E1E8ED]">
              <div className="text-[#636E72] text-[10px]">缺货积压 B(t)</div>
              <div className="text-base font-bold text-[#E74C3C] mt-0.5">{backlog}</div>
            </div>
            <div className="p-2.5 bg-[#E1F5FE] rounded-lg border border-[#B3E5FC]">
              <div className="text-[#0288D1] text-[10px] font-bold">综合库存位置 IP</div>
              <div className="text-base font-bold text-[#0984E3] mt-0.5">{inventoryPosition.toFixed(0)}</div>
            </div>
          </div>
        </div>

        {/* Right Col: Comparison with Periodic Review & Event Terminal (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          {/* Periodic Review Comparison Tank Card */}
          <div className="bg-white rounded-xl p-5 border border-[#E1E8ED] shadow-xs space-y-3">
            <div className="flex items-center justify-between border-b border-[#E1E8ED] pb-2">
              <div className="flex items-center space-x-2">
                <span className="w-2.5 h-2.5 rounded-full bg-purple-500"></span>
                <h3 className="font-bold text-xs text-[#2D3436]">
                  定期盘点 $(T, s, S)$ 对照组 (Periodic Review Tank)
                </h3>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200">
                周期 T={params.reviewPeriod} 天
              </span>
            </div>

            <div className="flex items-center gap-4">
              {/* Mini Tank SVG */}
              <div className="relative w-20 h-32 border-2 border-[#B2BEC3] border-t-0 rounded-b-md bg-[#F7F9FC] overflow-hidden shrink-0">
                <div
                  className="absolute bottom-0 left-0 w-full bg-purple-400/80 transition-all duration-300"
                  style={{ height: `${Math.min(100, (periodicWaterLevel / maxTankCapacity) * 100)}%` }}
                />
                <div
                  className="absolute w-full border-t border-dashed border-[#E74C3C]"
                  style={{ bottom: `${sHeightPercent}%` }}
                />
                <div
                  className="absolute w-full border-t border-dashed border-[#00B894]"
                  style={{ bottom: `${SHeightPercent}%` }}
                />
                <div className="absolute inset-0 flex items-center justify-center text-xs font-mono font-bold text-[#2D3436]">
                  {periodicWaterLevel.toFixed(0)}
                </div>
              </div>

              {/* Performance Comparison stats */}
              <div className="text-xs space-y-1.5 flex-1 font-mono">
                <div className="flex justify-between">
                  <span className="text-[#636E72]">定期组水位 I:</span>
                  <span className="font-bold text-purple-700">{periodicWaterLevel.toFixed(0)} 升</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#636E72]">定期组在途 IO:</span>
                  <span className="font-bold text-[#2D3436]">{periodicInTransitSum} 升</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#636E72]">定期组缺货 B:</span>
                  <span className="font-bold text-[#E74C3C]">{periodicBacklog} 升</span>
                </div>
                <p className="text-[10px] text-[#636E72] font-sans leading-tight pt-1 border-t border-[#E1E8ED]">
                  {currentDay % params.reviewPeriod === 0
                    ? '🔔 今天是定期盘点日！触发补货检验。'
                    : `⏳ 距离下次盘点还有 ${params.reviewPeriod - (currentDay % params.reviewPeriod)} 天。`}
                </p>
              </div>
            </div>
          </div>

          {/* Real-time Dynamic Event Log Terminal */}
          <div className="bg-[#2D3436] rounded-xl p-4 text-white font-mono text-xs shadow-inner space-y-2">
            <div className="flex items-center justify-between border-b border-[#444] pb-2 text-[#B2BEC3] text-[10px]">
              <span className="font-bold uppercase tracking-wider">水箱沙盒事件流 (Event Logs)</span>
              <span>实时遥测</span>
            </div>

            <div className="h-44 overflow-y-auto space-y-1.5 pr-1 text-[11px]">
              {waterLog.map((log, i) => (
                <div
                  key={i}
                  className={`p-1.5 rounded leading-tight flex items-start gap-1.5 ${
                    log.type === 'order'
                      ? 'bg-amber-950/60 text-amber-200 border-l-2 border-amber-400'
                      : log.type === 'arrival'
                      ? 'bg-[#0984E3]/20 text-[#81D4FA] border-l-2 border-[#0984E3]'
                      : log.type === 'shortage'
                      ? 'bg-rose-950/60 text-rose-300 border-l-2 border-rose-500 font-bold'
                      : 'text-[#DFE6E9]'
                  }`}
                >
                  <span className="text-[#B2BEC3] shrink-0 font-bold">D{log.day}:</span>
                  <span>{log.event}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
