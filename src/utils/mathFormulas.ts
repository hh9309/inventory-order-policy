import { InventoryParameters, SimulationSummary, DailySimulationRecord } from '../types/inventory';

// Standard Normal PDF
export function standardNormalPdf(x: number): number {
  return (1 / Math.sqrt(2 * Math.PI)) * Math.exp(-0.5 * x * x);
}

// Standard Normal CDF approximation (Abramowitz & Stegun formula 26.2.17)
export function standardNormalCdf(x: number): number {
  const b1 = 0.319381530;
  const b2 = -0.356563782;
  const b3 = 1.781477937;
  const b4 = -1.821255978;
  const b5 = 1.330274429;
  const p = 0.2316419;
  const c2 = 0.3989422804014327; // 1 / sqrt(2*pi)

  if (x >= 0) {
    const t = 1.0 / (1.0 + p * x);
    return 1.0 - c2 * Math.exp(-x * x / 2.0) * t * (t * (t * (t * (t * b5 + b4) + b3) + b2) + b1);
  } else {
    const t = 1.0 / (1.0 - p * x);
    return c2 * Math.exp(-x * x / 2.0) * t * (t * (t * (t * (t * b5 + b4) + b3) + b2) + b1);
  }
}

// Inverse Standard Normal CDF (Quantile function)
export function inverseNormalCdf(p: number): number {
  if (p <= 0 || p >= 1) return 0;
  // Rational approximation by Beasley-Springer-Moro
  const a = [
    -3.969683028665376e+01,  2.209460984245205e+02,
    -2.759285104469687e+02,  1.383577518672690e+02,
    -3.066479806614716e+01,  2.506628277459239e+00
  ];
  const b = [
    -5.447609879822406e+01,  1.615858368580409e+02,
    -1.556989798598866e+02,  6.680131188771972e+01,
    -1.328068155288572e+01
  ];
  const c = [
    -7.784894002430293e-03, -3.223964580411365e-01,
    -2.400758277161838e+00, -2.549732539343734e+00,
     4.374664141464968e+00,  2.938163982698783e+00
  ];
  const d = [
     7.784695709041462e-03,  3.224671290700398e-01,
     2.445134137142996e+00,  3.754408661907416e+00
  ];

  const q = p - 0.5;
  if (Math.abs(q) <= 0.42) {
    const r = q * q;
    return q * (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) /
               (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1.0);
  } else {
    let r = p < 0.5 ? p : 1.0 - p;
    r = Math.log(-Math.log(r));
    let x = c[0] + r * (c[1] + r * (c[2] + r * (c[3] + r * (c[4] + r * c[5]))));
    let y = 1.0 + r * (d[0] + r * (d[1] + r * (d[2] + r * d[3])));
    let z = x / y;
    return p < 0.5 ? -z : z;
  }
}

// Standard Unit Loss Function G(z) = phi(z) - z * (1 - Phi(z))
export function standardLossFunction(z: number): number {
  return standardNormalPdf(z) - z * (1.0 - standardNormalCdf(z));
}

// Random Number Generators
export function sampleNormal(mean: number, std: number): number {
  // Box-Muller transform
  let u1 = Math.random();
  let u2 = Math.random();
  while (u1 === 0) u1 = Math.random();
  const z0 = Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
  const val = mean + z0 * std;
  return Math.max(0, val);
}

export function samplePoisson(lambda: number): number {
  if (lambda <= 0) return 0;
  if (lambda < 30) {
    // Knuth's algorithm
    const L = Math.exp(-lambda);
    let k = 0;
    let p = 1.0;
    do {
      k++;
      p *= Math.random();
    } while (p > L);
    return Math.max(0, k - 1);
  } else {
    // Gaussian approximation for large lambda
    return Math.max(0, Math.round(sampleNormal(lambda, Math.sqrt(lambda))));
  }
}

export function sampleUniform(mean: number, std: number): number {
  const width = std * Math.sqrt(12);
  const min = Math.max(0, mean - width / 2);
  const max = mean + width / 2;
  return min + Math.random() * (max - min);
}

export function sampleDemand(params: InventoryParameters): number {
  let val = 0;
  switch (params.demandType) {
    case 'poisson':
      val = samplePoisson(params.demandMean);
      break;
    case 'normal':
      val = Math.round(sampleNormal(params.demandMean, params.demandStd));
      break;
    case 'uniform':
      val = Math.round(sampleUniform(params.demandMean, params.demandStd));
      break;
    default:
      val = Math.round(sampleNormal(params.demandMean, params.demandStd));
  }
  return Math.max(0, val);
}

export function sampleLeadTime(mean: number, std: number): number {
  if (std <= 0) return Math.max(1, Math.round(mean));
  const val = Math.round(sampleNormal(mean, std));
  return Math.max(1, val);
}

// Run Full Discrete Event Simulation
export function runInventorySimulation(params: InventoryParameters, seed?: number): SimulationSummary {
  const days = params.simulationDays || 120;
  const records: DailySimulationRecord[] = [];
  
  let onHand = params.initialInventory;
  let backlog = 0;
  
  // Outstanding incoming orders: array of { arrivalDay, quantity }
  const inTransitOrders: { arrivalDay: number; quantity: number }[] = [];
  
  let totalDemand = 0;
  let totalDemandSatisfied = 0;
  let totalOrdersPlaced = 0;
  let totalUnitsOrdered = 0;
  let totalStockoutEvents = 0;
  let totalStockoutUnits = 0;
  let totalStockoutDays = 0;
  
  let totalHoldingCost = 0;
  let totalOrderingCost = 0;
  let totalShortageCost = 0;
  let totalPurchasingCost = 0;

  const orderQuantitiesList: number[] = [];
  const demandList: number[] = [];

  for (let day = 1; day <= days; day++) {
    const onHandStart = onHand;

    // 1. Process Arrivals scheduled for today
    let newlyArrivedUnits = 0;
    for (let i = inTransitOrders.length - 1; i >= 0; i--) {
      if (inTransitOrders[i].arrivalDay === day) {
        newlyArrivedUnits += inTransitOrders[i].quantity;
        inTransitOrders.splice(i, 1);
      }
    }
    
    // Add arrivals to on-hand inventory
    if (params.shortageHandling === 'backorder' && backlog > 0) {
      if (newlyArrivedUnits >= backlog) {
        onHand += (newlyArrivedUnits - backlog);
        totalDemandSatisfied += backlog;
        backlog = 0;
      } else {
        backlog -= newlyArrivedUnits;
        totalDemandSatisfied += newlyArrivedUnits;
      }
    } else {
      onHand += newlyArrivedUnits;
    }

    // 2. Realize Customer Demand for today
    const currentDemand = sampleDemand(params);
    demandList.push(currentDemand);
    totalDemand += currentDemand;

    let satisfiedToday = 0;
    let shortageToday = 0;

    if (onHand >= currentDemand) {
      satisfiedToday = currentDemand;
      onHand -= currentDemand;
    } else {
      satisfiedToday = Math.max(0, onHand);
      shortageToday = currentDemand - satisfiedToday;
      onHand = 0;

      if (params.shortageHandling === 'backorder') {
        backlog += shortageToday;
      }
    }

    totalDemandSatisfied += satisfiedToday;
    if (shortageToday > 0) {
      totalStockoutEvents++;
      totalStockoutUnits += shortageToday;
      totalStockoutDays++;
    }

    // 3. Compute In-Transit On-Order Units and Inventory Position
    const onOrderUnits = inTransitOrders.reduce((sum, item) => sum + item.quantity, 0);
    const inventoryPosition = onHand + onOrderUnits - (params.shortageHandling === 'backorder' ? backlog : 0);

    // 4. Check Reorder Trigger Condition
    let orderPlaced = false;
    let orderQty = 0;
    let orderArrivalDay = 0;
    let isReviewTime = true;

    if (params.reviewMode === 'periodic') {
      isReviewTime = day % Math.max(1, params.reviewPeriod) === 0;
    }

    if (isReviewTime && inventoryPosition <= params.s) {
      // Reorder triggered: target is to bring Inventory Position up to S
      orderQty = Math.max(0, Math.round(params.S - inventoryPosition));
      if (orderQty > 0) {
        orderPlaced = true;
        const actualLeadTime = sampleLeadTime(params.leadTimeMean, params.leadTimeStd);
        orderArrivalDay = day + actualLeadTime;
        inTransitOrders.push({ arrivalDay: orderArrivalDay, quantity: orderQty });

        totalOrdersPlaced++;
        totalUnitsOrdered += orderQty;
        orderQuantitiesList.push(orderQty);
      }
    }

    // 5. Daily Costs Calculation
    const holdingCost = onHand * params.h;
    const orderingCost = orderPlaced ? params.K : 0;
    const shortageCost = (params.shortageHandling === 'backorder' ? (backlog * params.p) : (shortageToday * params.p));
    const purchasingCost = orderPlaced ? (orderQty * params.c) : 0;
    const totalDailyCost = holdingCost + orderingCost + shortageCost + purchasingCost;

    totalHoldingCost += holdingCost;
    totalOrderingCost += orderingCost;
    totalShortageCost += shortageCost;
    totalPurchasingCost += purchasingCost;

    records.push({
      day,
      demand: currentDemand,
      onHandStart,
      onHandEnd: onHand,
      inventoryPosition,
      onOrder: onOrderUnits,
      orderPlaced,
      orderQty,
      orderArrivalDay,
      shortageUnits: shortageToday,
      lostSalesUnits: params.shortageHandling === 'lost_sales' ? shortageToday : 0,
      backlogUnits: backlog,
      holdingCost,
      orderingCost,
      shortageCost,
      purchasingCost,
      totalDailyCost,
      reviewTriggered: isReviewTime,
    });
  }

  const totalCost = totalHoldingCost + totalOrderingCost + totalShortageCost + totalPurchasingCost;
  const averageDailyCost = days > 0 ? totalCost / days : 0;
  const serviceLevelBeta = totalDemand > 0 ? totalDemandSatisfied / totalDemand : 1.0;
  const serviceLevelAlpha = days > 0 ? (days - totalStockoutDays) / days : 1.0;
  
  const avgOnHand = records.reduce((sum, r) => sum + r.onHandEnd, 0) / Math.max(1, days);
  const avgIP = records.reduce((sum, r) => sum + r.inventoryPosition, 0) / Math.max(1, days);
  
  const leadTimeDemandMean = params.demandMean * params.leadTimeMean;
  const leadTimeDemandStd = Math.sqrt(
    params.leadTimeMean * (params.demandStd ** 2) + (params.demandMean ** 2) * (params.leadTimeStd ** 2)
  );
  const safetyStock = params.s - leadTimeDemandMean;
  const safetyFactorZ = leadTimeDemandStd > 0 ? safetyStock / leadTimeDemandStd : 0;
  
  // Turnover = Total units consumed / Average on-hand
  const inventoryTurnover = avgOnHand > 0 ? (totalDemandSatisfied / avgOnHand) * (365 / days) : 0;

  // Bullwhip Ratio = Var(Orders) / Var(Demand)
  const varDemand = calculateVariance(demandList);
  const varOrders = calculateVariance(orderQuantitiesList.length > 0 ? orderQuantitiesList : [0]);
  const bullwhipRatio = varDemand > 0 ? (varOrders / varDemand) : 1.0;

  // Analytical Optimum
  const { optS, optBigS, optCost } = computeTheoreticalOptimum(params);

  return {
    records,
    totalDays: days,
    totalDemand,
    totalDemandSatisfied,
    totalOrdersPlaced,
    totalUnitsOrdered,
    totalStockoutEvents,
    totalStockoutUnits,
    totalStockoutDays,
    totalHoldingCost,
    totalOrderingCost,
    totalShortageCost,
    totalPurchasingCost,
    totalCost,
    averageDailyCost,
    serviceLevelAlpha,
    serviceLevelBeta,
    averageOnHand: avgOnHand,
    averageInventoryPosition: avgIP,
    safetyStock,
    safetyFactorZ,
    inventoryTurnover,
    bullwhipRatio,
    optimalS: optS,
    optimalBigS: optBigS,
    optimalExpectedCost: optCost,
  };
}

function calculateVariance(arr: number[]): number {
  if (arr.length <= 1) return 0;
  const mean = arr.reduce((a, b) => a + b, 0) / arr.length;
  const sumSq = arr.reduce((a, b) => a + (b - mean) ** 2, 0);
  return sumSq / (arr.length - 1);
}

// Analytical Expected Cost Calculation TC(s, S) via Renewal Theory
export function computeExpectedCost(s: number, S: number, params: InventoryParameters): {
  totalExpectedCost: number;
  holdingComponent: number;
  orderComponent: number;
  shortageComponent: number;
} {
  const muD = Math.max(0.1, params.demandMean);
  const sigmaD = Math.max(0.1, params.demandStd);
  const L = Math.max(0.1, params.leadTimeMean);
  const sigmaL = Math.max(0, params.leadTimeStd);

  // Variance of lead time demand
  const sigmaDL = Math.sqrt(L * (sigmaD ** 2) + (muD ** 2) * (sigmaL ** 2));
  const muDL = muD * L;

  const Q = Math.max(1, S - s);
  
  // Cycle length expectation (Renewal theory)
  const E_cycle = Q / muD;

  // Fixed order cost rate per unit time
  const orderCostRate = params.K / E_cycle;

  // Average holding inventory = (S + s)/2 - muDL or safety stock + Q/2
  const expectedAverageInventory = Math.max(0, (s - muDL) + Q / 2);
  const holdingCostRate = params.h * expectedAverageInventory;

  // Expected shortage per cycle using normal unit loss function G(z)
  const z = sigmaDL > 0 ? (s - muDL) / sigmaDL : 10;
  const expectedShortagePerCycle = sigmaDL * standardLossFunction(z);
  const shortageCostRate = (params.p * expectedShortagePerCycle) / E_cycle;

  const totalExpectedCost = orderCostRate + holdingCostRate + shortageCostRate;

  return {
    totalExpectedCost,
    holdingComponent: holdingCostRate,
    orderComponent: orderCostRate,
    shortageComponent: shortageCostRate,
  };
}

// Optimal (s*, S*) calculation
export function computeTheoreticalOptimum(params: InventoryParameters): {
  optS: number;
  optBigS: number;
  optCost: number;
} {
  const muD = Math.max(0.1, params.demandMean);
  const sigmaD = Math.max(0.1, params.demandStd);
  const L = Math.max(0.1, params.leadTimeMean);
  const sigmaL = Math.max(0, params.leadTimeStd);

  const sigmaDL = Math.sqrt(L * (sigmaD ** 2) + (muD ** 2) * (sigmaL ** 2));
  const muDL = muD * L;

  // 1. Classical EOQ batch sizing
  const EOQ = Math.max(5, Math.round(Math.sqrt((2 * params.K * muD) / Math.max(0.01, params.h))));

  // 2. Optimal safety factor z via critical fractile / newsboy ratio: p / (p + h)
  const criticalFractile = Math.min(0.999, Math.max(0.5, params.p / (params.p + params.h)));
  const zOpt = inverseNormalCdf(criticalFractile);

  const optS = Math.round(muDL + zOpt * sigmaDL);
  const optBigS = Math.round(optS + EOQ);

  const { totalExpectedCost } = computeExpectedCost(optS, optBigS, params);

  return {
    optS: Math.max(0, optS),
    optBigS: Math.max(optS + 1, optBigS),
    optCost: totalExpectedCost,
  };
}
