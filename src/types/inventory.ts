export type DemandDistributionType = 'poisson' | 'normal' | 'uniform' | 'gamma';
export type ReviewPolicyType = 'continuous' | 'periodic';
export type ShortageHandlingType = 'backorder' | 'lost_sales';

export interface InventoryParameters {
  s: number; // Reorder point (再订货点)
  S: number; // Order-up-to level (目标最大库存)
  K: number; // Fixed ordering cost (单次固定订货费/启动费)
  c: number; // Unit purchase/production cost (单位采购费)
  h: number; // Unit holding cost per period (单位周期持存费)
  p: number; // Unit stockout penalty cost (单位缺货/惩罚费)
  leadTimeMean: number; // Average lead time (平均交货时滞)
  leadTimeStd: number; // Lead time standard deviation (交货期波动)
  demandType: DemandDistributionType;
  demandMean: number; // Period demand mean (周期需求均值 mu)
  demandStd: number; // Period demand std dev (周期需求标准差 sigma)
  reviewMode: ReviewPolicyType; // Continuous (s,S) vs Periodic (T,s,S)
  reviewPeriod: number; // Review period T (周期盘点间隔)
  shortageHandling: ShortageHandlingType;
  simulationDays: number;
  initialInventory: number;
}

export interface DailySimulationRecord {
  day: number;
  demand: number;
  onHandStart: number;
  onHandEnd: number;
  inventoryPosition: number;
  onOrder: number;
  orderPlaced: boolean;
  orderQty: number;
  orderArrivalDay: number;
  shortageUnits: number;
  lostSalesUnits: number;
  backlogUnits: number;
  holdingCost: number;
  orderingCost: number;
  shortageCost: number;
  purchasingCost: number;
  totalDailyCost: number;
  reviewTriggered: boolean;
}

export interface SimulationSummary {
  records: DailySimulationRecord[];
  totalDays: number;
  totalDemand: number;
  totalDemandSatisfied: number;
  totalOrdersPlaced: number;
  totalUnitsOrdered: number;
  totalStockoutEvents: number;
  totalStockoutUnits: number;
  totalStockoutDays: number;
  
  // Costs
  totalHoldingCost: number;
  totalOrderingCost: number;
  totalShortageCost: number;
  totalPurchasingCost: number;
  totalCost: number;
  averageDailyCost: number;
  
  // Operational Metrics
  serviceLevelAlpha: number; // Type 1: Cycle non-stockout probability (周期不缺货率)
  serviceLevelBeta: number; // Type 2: Fill Rate (需求满足率)
  averageOnHand: number;
  averageInventoryPosition: number;
  safetyStock: number; // s - mu_D * L
  safetyFactorZ: number; // (s - mu_D * L) / (sigma_L)
  inventoryTurnover: number; // 年化/总周转率
  bullwhipRatio: number; // Var(Orders) / Var(Demand)
  
  // Optimization Reference
  optimalS: number;
  optimalBigS: number;
  optimalExpectedCost: number;
}

export interface CaseStudyPreset {
  id: string;
  name: string;
  category: string;
  tag: string;
  iconName: string;
  description: string;
  context: string;
  challenges: string[];
  recommendedStrategy: string;
  params: InventoryParameters;
  highlights: { label: string; value: string }[];
}

export type ActiveModuleId =
  | 'modeling'
  | 'watertank'
  | 'stochastic'
  | 'sensitivity'
  | 'cases'
  | 'code'
  | 'ai'
  | 'knowledge';

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  content: string;
  timestamp: string;
  isFallback?: boolean;
}
