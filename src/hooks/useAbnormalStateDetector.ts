import { useMemo } from 'react';
import { InventoryParameters } from '../types/inventory';

export interface AbnormalStateDetectionResult {
  isBelowSafetyStock: boolean;
  isStockout: boolean;
  deficit: number;
  safetyStock: number;
  margin: number;
  alert: {
    isTriggered: boolean;
    level: 'normal' | 'warning' | 'critical';
    title: string;
    description: string;
    colorClass: string;
    dotColor: string;
    pingColor: string;
  };
}

/**
 * 异常状态检测自定义钩子 (useAbnormalStateDetector)
 * 实时监控水箱物理水位是否跌破理论安全库存 (Safety Stock)，
 * 当跌破时驱动非侵入式脉冲闪烁告警指示灯与状态诊断。
 */
export function useAbnormalStateDetector({
  currentWaterLevel,
  safetyStock,
  backlog = 0,
  params,
}: {
  currentWaterLevel: number;
  safetyStock: number;
  backlog?: number;
  params: InventoryParameters;
}): AbnormalStateDetectionResult {
  const isBelowSafetyStock = currentWaterLevel < safetyStock;
  const isStockout = currentWaterLevel <= 0 || backlog > 0;
  const deficit = Math.max(0, safetyStock - currentWaterLevel);
  const margin = currentWaterLevel - safetyStock;

  const alert = useMemo(() => {
    if (isStockout) {
      return {
        isTriggered: true,
        level: 'critical' as const,
        title: '库存告罄 / 缺货欠单',
        description: `现有水位 0 升，缺货欠单 ${backlog.toFixed(0)} 升 (服务水平受损)`,
        colorClass: 'text-rose-700 bg-rose-50/95 border-rose-300 shadow-rose-200 ring-1 ring-rose-300',
        dotColor: 'bg-rose-600',
        pingColor: 'bg-rose-500',
      };
    }
    if (isBelowSafetyStock) {
      return {
        isTriggered: true,
        level: 'warning' as const,
        title: '跌破安全库存底线',
        description: `水位 ${currentWaterLevel.toFixed(0)} 升 < 安全线 ${safetyStock.toFixed(0)} 升 (消耗缓冲 -${deficit.toFixed(0)} 升)`,
        colorClass: 'text-amber-800 bg-amber-50/95 border-amber-300 shadow-amber-200 ring-1 ring-amber-300',
        dotColor: 'bg-amber-500',
        pingColor: 'bg-amber-400',
      };
    }
    return {
      isTriggered: false,
      level: 'normal' as const,
      title: '状态受控',
      description: `水位高于安全底线 (${safetyStock.toFixed(0)} 升)，安全缓冲充裕`,
      colorClass: 'text-emerald-700 bg-emerald-50/90 border-emerald-200 shadow-emerald-100 ring-1 ring-emerald-200',
      dotColor: 'bg-emerald-500',
      pingColor: 'bg-emerald-400',
    };
  }, [isBelowSafetyStock, isStockout, currentWaterLevel, safetyStock, backlog, deficit]);

  return {
    isBelowSafetyStock,
    isStockout,
    deficit,
    safetyStock,
    margin,
    alert,
  };
}
