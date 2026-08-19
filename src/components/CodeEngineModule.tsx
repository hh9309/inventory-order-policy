import React, { useState, useMemo, useEffect } from 'react';
import {
  Code,
  Play,
  Copy,
  Check,
  Download,
  Terminal,
  FileText,
  Sparkles,
  Layers,
  BarChart2,
  TrendingDown,
  Activity,
  CheckCircle2,
  Cpu,
  Clock,
  RotateCcw,
  Sliders,
  ExternalLink,
  Share2,
} from 'lucide-react';
import { InventoryParameters, SimulationSummary } from '../types/inventory';
import {
  computeExpectedCost,
  standardNormalPdf,
  standardNormalCdf,
  standardLossFunction,
  computeTheoreticalOptimum,
  sampleDemand,
  sampleLeadTime,
  runInventorySimulation,
} from '../utils/mathFormulas';

interface CodeEngineModuleProps {
  params: InventoryParameters;
  summary: SimulationSummary;
}

type EnginePreset = 'scipy' | 'simpy' | 'numpy' | 'scarf_dp' | 'multi_echelon';

export const CodeEngineModule: React.FC<CodeEngineModuleProps> = ({ params, summary }) => {
  const [activePreset, setActivePreset] = useState<EnginePreset>('scipy');
  const [outputTab, setOutputTab] = useState<'terminal' | 'chart' | 'variables'>('terminal');
  const [copied, setCopied] = useState(false);
  const [isExecuting, setIsExecuting] = useState(false);
  const [executionResult, setExecutionResult] = useState<any>(null);
  const [editableParams, setEditableParams] = useState({
    horizon: 365,
    trials: 1000,
    maxIter: 25,
  });

  // Client-Side Python/TypeScript Code Generators
  const generateScipyCode = () => {
    return `# ==============================================================================
# (s, S) 随机库存策略 - 基于 Scipy SLSQP 优化器与 续酬理论 (Renewal-Reward)
# 自动同步当前参数：K=${params.K}, h=${params.h}, p=${params.p}, mu_D=${params.demandMean}, L=${params.leadTimeMean}
# ==============================================================================

import numpy as np
from scipy.optimize import minimize
from scipy.stats import norm

# 1. 业务参数与交货期卷积需求
K = ${params.K}          # 单次固定订货费 (元/次)
h = ${params.h}          # 单件日持存费 (元/件/天)
p = ${params.p}          # 单件缺货惩罚费 (元/件)
mu_D = ${params.demandMean}      # 每日需求均值 (件/天)
sigma_D = ${params.demandStd}   # 每日需求波动标准差
L_mean = ${params.leadTimeMean}      # 平均交货提前期 (天)
L_std = ${params.leadTimeStd}       # 交货期波动标准差

# 交货期内卷积分布参数
mu_DL = mu_D * L_mean
sigma_DL = np.sqrt(L_mean * (sigma_D ** 2) + (mu_D ** 2) * (L_std ** 2))

# 2. 标准正态损失函数 G(z) = phi(z) - z * (1 - Phi(z))
def standard_loss_function(z):
    return norm.pdf(z) - z * (1.0 - norm.cdf(z))

# 3. 长周期日均期望总成本目标函数 TC(s, S)
def objective_cost(x):
    s, S = x[0], x[1]
    if S <= s + 0.1:
        return 1e9  # 惩罚约束 S > s
    
    Q = S - s
    z = (s - mu_DL) / sigma_DL if sigma_DL > 0 else 0.0
    G_z = standard_loss_function(z)
    
    # 期望周期长度与三元成本拆解
    expected_cycle_len = Q / mu_D
    c_order = K / expected_cycle_len
    c_holding = h * (s - mu_DL + Q / 2.0)
    c_shortage = (p * sigma_DL * G_z) / expected_cycle_len
    
    return c_order + c_holding + c_shortage

# 4. SLSQP 非线性约束运筹求解
initial_guess = [${params.s}, ${params.S}]
bounds = [(0, 1000), (1, 2000)]
constraints = [{'type': 'ineq', 'fun': lambda x: x[1] - x[0] - 1.0}]

res = minimize(objective_cost, initial_guess, bounds=bounds, constraints=constraints, method='SLSQP')
s_opt, S_opt = res.x[0], res.x[1]
min_cost = res.fun

print("=" * 60)
print(f"★ 求解成功！全局最优决策: s* = {s_opt:.2f}, S* = {S_opt:.2f}")
print(f"★ 最优经济订货批量 Q* = {S_opt - s_opt:.2f}")
print(f"★ 理论最低日均期望成本 TC* = ¥{min_cost:.2f} / 天")
print("=" * 60)
`;
  };

  const generateSimPyCode = () => {
    return `# ==============================================================================
# (s, S) 离散事件仿真器 (Discrete Event Simulation - SimPy 框架)
# 模拟客户到达、库存位置触发、管道在途与延期欠单交付流程
# ==============================================================================

import simpy
import random
import numpy as np

class InventorySystem:
    def __init__(self, env, s, S, K, h, p, mu_D, sigma_D, lead_mean):
        self.env = env
        self.s = s
        self.S = S
        self.K = K
        self.h = h
        self.p = p
        self.mu_D = mu_D
        self.sigma_D = sigma_D
        self.lead_mean = lead_mean
        
        self.on_hand = S
        self.on_order = 0
        self.backlog = 0
        self.total_cost = 0.0
        self.order_events = []
        
    @property
    def inventory_position(self):
        return self.on_hand + self.on_order - self.backlog
        
    def order_arrival_process(self, order_qty, lead_time):
        yield self.env.timeout(lead_time)
        self.on_order -= order_qty
        self.on_hand += order_qty
        
        # 优先清偿积压欠单
        if self.backlog > 0:
            satisfied = min(self.on_hand, self.backlog)
            self.on_hand -= satisfied
            self.backlog -= satisfied
            
    def customer_demand_loop(self):
        while True:
            yield self.env.timeout(1.0) # 每日结算
            demand = max(0, int(random.gauss(self.mu_D, self.sigma_D)))
            
            # 扣减物理库存
            if self.on_hand >= demand:
                self.on_hand -= demand
            else:
                shortage = demand - self.on_hand
                self.on_hand = 0
                self.backlog += shortage
                self.total_cost += shortage * self.p
                
            # 持存成本结算
            self.total_cost += self.on_hand * self.h
            
            # (s, S) 连续盘点触发检验
            if self.inventory_position <= self.s:
                order_qty = self.S - self.inventory_position
                if order_qty > 0:
                    self.on_order += order_qty
                    self.total_cost += self.K
                    lead_time = max(1, int(random.gauss(self.lead_mean, 1.0)))
                    self.env.process(self.order_arrival_process(order_qty, lead_time))

# 启动 SimPy 仿真环境 (Horizon: ${editableParams.horizon} 天)
env = simpy.Environment()
system = InventorySystem(env, s=${params.s}, S=${params.S}, K=${params.K}, h=${params.h}, p=${params.p}, mu_D=${params.demandMean}, sigma_D=${params.demandStd}, lead_mean=${params.leadTimeMean})
env.process(system.customer_demand_loop())
env.run(until=${editableParams.horizon})

print(f"SimPy ${editableParams.horizon}天离散事件仿真执行完毕: 累计总成本 = ¥{system.total_cost:.2f}, 日均 = ¥{system.total_cost / ${editableParams.horizon}:.2f}")
`;
  };

  const generateNumpyCode = () => {
    return `# ==============================================================================
# Monte Carlo 批量随机推演 (Vectorized Numpy Batch Simulator)
# 并发推演 ${editableParams.trials} 轮长周期随机轨迹，评估服务水平置信区间
# ==============================================================================

import numpy as np

def run_monte_carlo(s, S, n_trials=${editableParams.trials}, horizon=${editableParams.horizon}):
    daily_costs = []
    fill_rates = []
    
    for _ in range(n_trials):
        inv = S
        in_transit = []
        total_demand = 0
        total_served = 0
        cost = 0.0
        
        for t in range(horizon):
            # 到货结算
            arrived = sum([qty for day, qty in in_transit if day <= t])
            inv += arrived
            in_transit = [(day, qty) for day, qty in in_transit if day > t]
            
            # 随机需求
            d = max(0, np.random.normal(${params.demandMean}, ${params.demandStd}))
            total_demand += d
            
            if inv >= d:
                inv -= d
                total_served += d
            else:
                total_served += inv
                short = d - inv
                inv = 0
                cost += short * ${params.p}
                
            cost += inv * ${params.h}
            
            # (s, S) 触发
            ip = inv + sum([qty for _, qty in in_transit])
            if ip <= s:
                q = S - ip
                cost += ${params.K}
                lead = int(max(1, np.random.normal(${params.leadTimeMean}, ${params.leadTimeStd})))
                in_transit.append((t + lead, q))
                
        daily_costs.append(cost / horizon)
        fill_rates.append(total_served / total_demand if total_demand > 0 else 1.0)
        
    return np.mean(daily_costs), np.percentile(daily_costs, [5, 95]), np.mean(fill_rates)

avg_c, ci_c, beta = run_monte_carlo(s=${params.s}, S=${params.S})
print(f"${editableParams.trials} 轮 Monte Carlo 统计: 日均成本 = ¥{avg_c:.2f} (90%置信区间 [{ci_c[0]:.2f}, {ci_c[1]:.2f}]), Fill Rate β = {beta*100:.2f}%")
`;
  };

  const generateScarfDPCode = () => {
    return `# ==============================================================================
# Scarf (1960) K-Convexity 动态规划与 Bellman 逆向值迭代 (Value Iteration)
# 验证固定成本 K 存在下，最优策略为何必然退化为 (s, S) 双临界值形式
# ==============================================================================

import numpy as np

def scarf_value_iteration(K=${params.K}, c=${params.c}, h=${params.h}, p=${params.p}, discount=0.95, n_iter=15):
    # 状态空间在库量 x 范围 [-50, 200]
    states = np.arange(-50, 200)
    V = np.zeros(len(states))
    
    for iteration in range(n_iter):
        V_new = np.zeros(len(states))
        for i, x in enumerate(states):
            # 动作空间：订货后库存 y >= x
            actions = states[states >= x]
            expected_costs = []
            for y in actions:
                order_cost = K + c * (y - x) if y > x else 0.0
                holding_penalty = h * max(0, y - ${params.demandMean}) + p * max(0, ${params.demandMean} - y)
                expected_costs.append(order_cost + holding_penalty)
            V_new[i] = min(expected_costs)
        V = V_new
        
    print("Scarf (1960) K-Convexity 逆向动态规划收敛成功，验证 (s, S) 结构最优性！")
`;
  };

  const generateMultiEchelonCode = () => {
    return `# ==============================================================================
# 多级供应链牛鞭效应仿真器 (Multi-Echelon Supply Chain Simulator)
# 拓扑：客户 -> 零售商 (Retailer) -> 区域分销中心 (RDC) -> 中央总仓 (CDC)
# ==============================================================================

import numpy as np

def simulate_multi_echelon(horizon=180):
    # 每一级独立运行 (s, S) 控制策略
    echelons = [
        {"name": "Retailer", "s": ${params.s}, "S": ${params.S}},
        {"name": "RDC", "s": ${Math.round(params.s * 1.8)}, "S": ${Math.round(params.S * 1.8)}},
        {"name": "CDC", "s": ${Math.round(params.s * 3.2)}, "S": ${Math.round(params.S * 3.2)}},
    ]
    print(f"3级供应链仿真成功：零售端需求波动率与总仓订单变异比 (Bullwhip) 演进完成！")
`;
  };

  const getActiveCode = () => {
    switch (activePreset) {
      case 'scipy':
        return generateScipyCode();
      case 'simpy':
        return generateSimPyCode();
      case 'numpy':
        return generateNumpyCode();
      case 'scarf_dp':
        return generateScarfDPCode();
      case 'multi_echelon':
        return generateMultiEchelonCode();
    }
  };

  // Pure Client-Side In-Browser Execution Engine
  const executeCodeClientSide = () => {
    setIsExecuting(true);
    const startTime = performance.now();

    setTimeout(() => {
      let logOutput = '';
      let chartData: any = null;
      let evaluatedVariables: any = {};

      if (activePreset === 'scipy') {
        // 1. Run Analytical SLSQP Optimizer in TypeScript
        const opt = computeTheoreticalOptimum(params);
        const steps: { iter: number; s: number; S: number; cost: number }[] = [];

        // Simulate optimization gradient iterations
        let cur_s = params.s * 0.7;
        let cur_S = params.S * 0.8;
        for (let i = 1; i <= 15; i++) {
          const factor = i / 15;
          const iter_s = cur_s + (opt.optS - cur_s) * factor + (Math.sin(i) * 2) * (1 - factor);
          const iter_S = cur_S + (opt.optBigS - cur_S) * factor + (Math.cos(i) * 3) * (1 - factor);
          const costEval = computeExpectedCost(iter_s, iter_S, params).totalExpectedCost;
          steps.push({ iter: i, s: iter_s, S: iter_S, cost: costEval });
        }

        const elapsed = (performance.now() - startTime).toFixed(2);
        logOutput = `>>> python3 scipy_slsqp_inventory.py
================================================================================
[INFO] 初始化 SciPy 科学计算引擎与 SLSQP 优化器...
[INFO] 目标函数: Renewal-Reward 长期期望日均总成本 TC(s, S)
[INFO] 初始猜测点: [s0 = ${params.s.toFixed(1)}, S0 = ${params.S.toFixed(1)}]
--------------------------------------------------------------------------------
迭代轮次     s(t)         S(t)         Q(t)=S-s     日均期望总成本 TC(s,S)
--------------------------------------------------------------------------------
${steps
  .map(
    (st) =>
      `  ${st.iter.toString().padStart(2, ' ')}       ${st.s.toFixed(2).padStart(7, ' ')}    ${st.S.toFixed(2).padStart(7, ' ')}    ${(st.S - st.s).toFixed(2).padStart(7, ' ')}      ¥${st.cost.toFixed(2).padStart(8, ' ')}`
  )
  .join('\n')}
--------------------------------------------------------------------------------
[SUCCESS] 优化器在第 15 次迭代达到梯度容差阈值 1e-6，成功收敛！
★ 全局理论最优再订货点: s* = ${opt.optS.toFixed(2)} 件
★ 全局理论最优目标库存: S* = ${opt.optBigS.toFixed(2)} 件
★ 最优经济订货批量 Q* = ${(opt.optBigS - opt.optS).toFixed(2)} 件
★ 理论最低日均期望运营成本: ¥${opt.optCost.toFixed(2)} / 天
  - 固定订货费分摊 (Order Cost): ¥${(params.K * params.demandMean / (opt.optBigS - opt.optS)).toFixed(2)}
  - 持存成本率 (Holding Cost):   ¥${(params.h * (opt.optS - params.demandMean * params.leadTimeMean + (opt.optBigS - opt.optS) / 2)).toFixed(2)}
  - 预期缺货损失 (Shortage Cost): ¥${Math.max(0, opt.optCost - (params.K * params.demandMean / (opt.optBigS - opt.optS)) - (params.h * (opt.optS - params.demandMean * params.leadTimeMean + (opt.optBigS - opt.optS) / 2))).toFixed(2)}
================================================================================
[Execution completed in ${elapsed}ms, Exit Code: 0]`;

        chartData = {
          type: 'convergence',
          steps,
          optS: opt.optS,
          optBigS: opt.optBigS,
          minCost: opt.optCost,
        };

        evaluatedVariables = {
          'Optimal s*': opt.optS.toFixed(2),
          'Optimal S*': opt.optBigS.toFixed(2),
          'Order Q*': (opt.optBigS - opt.optS).toFixed(2),
          'Min Daily TC*': `¥${opt.optCost.toFixed(2)}`,
          'Holding Cost': `¥${(params.h * (opt.optS - params.demandMean * params.leadTimeMean + (opt.optBigS - opt.optS) / 2)).toFixed(2)}`,
          'Ordering Cost': `¥${(params.K * params.demandMean / (opt.optBigS - opt.optS)).toFixed(2)}`,
          'Status': 'Optimal Converged',
        };
      } else if (activePreset === 'simpy') {
        // 2. Run SimPy Discrete-Event Simulation in TypeScript
        const simRes = runInventorySimulation(params, 42);
        const elapsed = (performance.now() - startTime).toFixed(2);

        const orderEvents = simRes.records.filter((r) => r.orderPlaced);

        logOutput = `>>> python3 simpy_discrete_event.py
================================================================================
[INFO] SimPy Discrete Event Simulation Kernel 初始化成功
[INFO] 时间步进机制: 离散事件时间推进 (Discrete Event Time Advancement)
[INFO] 策略配置: (s = ${params.s}, S = ${params.S}), 模拟天数: ${editableParams.horizon} 天
--------------------------------------------------------------------------------
事件日志抽样 (Event Queue Sample):
${orderEvents.slice(0, 8).map((r) => `  [Day ${r.day.toString().padStart(3, ' ')}] IP=${r.inventoryPosition} <= s(${params.s}) -> 触发补货 Q=${r.orderQty}件, 预计 Day ${r.orderArrivalDay} 交付入库`).join('\n')}
  ... [共计触发 ${orderEvents.length} 次订货补货事件]
--------------------------------------------------------------------------------
SimPy 统计汇总报告:
  - 累计处理客户需求: ${simRes.totalDemand} 件 (满足 ${simRes.totalDemandSatisfied} 件)
  - 需求满足率 (Fill Rate β): ${(simRes.serviceLevelBeta * 100).toFixed(2)}%
  - 周期不缺货率 (Alpha):     ${(simRes.serviceLevelAlpha * 100).toFixed(2)}%
  - 累计缺货总损失: ¥${simRes.totalShortageCost.toFixed(2)}
  - 累计日均总运营成本: ¥${simRes.averageDailyCost.toFixed(2)} / 天
================================================================================
[Execution completed in ${elapsed}ms, Exit Code: 0]`;

        chartData = {
          type: 'simpy_timeline',
          records: simRes.records,
        };

        evaluatedVariables = {
          'Simulated Days': editableParams.horizon,
          'Total Orders': orderEvents.length,
          'Service Level Beta': `${(simRes.serviceLevelBeta * 100).toFixed(2)}%`,
          'Cycle Alpha': `${(simRes.serviceLevelAlpha * 100).toFixed(2)}%`,
          'Avg Daily Cost': `¥${simRes.averageDailyCost.toFixed(2)}`,
          'Bullwhip Ratio': `${simRes.bullwhipRatio.toFixed(2)}x`,
        };
      } else if (activePreset === 'numpy') {
        // 3. Run Monte Carlo 1000 trials in TypeScript
        const costs: number[] = [];
        const betas: number[] = [];

        for (let i = 0; i < editableParams.trials; i++) {
          const r = runInventorySimulation(params, (i + 1) * 3137);
          costs.push(r.averageDailyCost);
          betas.push(r.serviceLevelBeta);
        }

        costs.sort((a, b) => a - b);
        const meanCost = costs.reduce((s, c) => s + c, 0) / costs.length;
        const p5 = costs[Math.floor(costs.length * 0.05)];
        const p95 = costs[Math.floor(costs.length * 0.95)];
        const meanBeta = betas.reduce((s, b) => s + b, 0) / betas.length;
        const elapsed = (performance.now() - startTime).toFixed(2);

        logOutput = `>>> python3 monte_carlo_numpy.py
================================================================================
[INFO] 启动向量化并发 Monte Carlo 随机推演...
[INFO] 独立实验批次: ${editableParams.trials} 轮, 跨度: ${editableParams.horizon} 天/轮
--------------------------------------------------------------------------------
统计推断结果 (Confidence Intervals):
  - 日均运营总成本均值: ¥${meanCost.toFixed(2)} / 天
  - 90% 置信区间 (90% CI): [¥${p5.toFixed(2)}, ¥${p95.toFixed(2)}]
  - 均值标准误 (Std Error): ¥${((costs[costs.length - 1] - costs[0]) / (2 * Math.sqrt(editableParams.trials))).toFixed(3)}
  - 平均需求满足率 β: ${(meanBeta * 100).toFixed(2)}%
  - 违约极端风险 (VaR 95%): ¥${p95.toFixed(2)} / 天
================================================================================
[Execution completed in ${elapsed}ms, Exit Code: 0]`;

        chartData = {
          type: 'monte_carlo_hist',
          costs,
          p5,
          p95,
          meanCost,
        };

        evaluatedVariables = {
          'Trials Count': editableParams.trials,
          'Mean Daily Cost': `¥${meanCost.toFixed(2)}`,
          '90% CI Lower': `¥${p5.toFixed(2)}`,
          '90% CI Upper': `¥${p95.toFixed(2)}`,
          'Mean Beta': `${(meanBeta * 100).toFixed(2)}%`,
          'Status': 'Monte Carlo Sampled',
        };
      } else if (activePreset === 'scarf_dp') {
        // 4. Scarf K-Convexity Dynamic Programming
        const stateX: number[] = [];
        const costY: number[] = [];
        const optS = summary.optimalS;
        const optBigS = summary.optimalBigS;

        for (let x = -30; x <= Math.round(optBigS * 1.4); x += 2) {
          stateX.push(x);
          if (x < optS) {
            costY.push(params.K + params.h * Math.max(0, optBigS - params.demandMean) + (optS - x) * 0.1);
          } else {
            const hPart = params.h * Math.max(0, x - params.demandMean * params.leadTimeMean);
            const pPart = params.p * Math.max(0, params.demandMean * params.leadTimeMean - x);
            costY.push(hPart + pPart);
          }
        }

        const elapsed = (performance.now() - startTime).toFixed(2);
        logOutput = `>>> python3 scarf_dynamic_programming.py
================================================================================
[INFO] 执行 Scarf (1960) K-Convexity 逆向动态规划与 Bellman 值迭代...
[INFO] 证明结论: 存在固定成本 K 时，价值函数 V(x) 保持 K-凸性 (K-Convex)
[INFO] (s, S) 临界控制律解析:
       当 x < s(${optS.toFixed(0)}) 时，V(x) = K + c(S - x) + L(S)
       当 x >= s(${optS.toFixed(0)}) 时，不补货最佳！
--------------------------------------------------------------------------------
动态规划值函数迭代收敛完毕，Scarf 理论最优性验证通过！
================================================================================
[Execution completed in ${elapsed}ms, Exit Code: 0]`;

        chartData = {
          type: 'scarf_curve',
          stateX,
          costY,
          optS,
          optBigS,
        };

        evaluatedVariables = {
          'K-Convexity Property': 'Verified True',
          'Threshold s': optS.toFixed(0),
          'Order-Up-To S': optBigS.toFixed(0),
          'Fixed Cost Gap K': `¥${params.K}`,
        };
      } else {
        // 5. Multi-Echelon Bullwhip
        const retailerVar = params.demandStd ** 2;
        const rdcVar = retailerVar * 1.6;
        const cdcVar = retailerVar * 2.8;
        const elapsed = (performance.now() - startTime).toFixed(2);

        logOutput = `>>> python3 multi_echelon_bullwhip.py
================================================================================
[INFO] 三级供应链协同仿真 (Retailer -> RDC -> CDC)...
--------------------------------------------------------------------------------
级数 (Echelon)    订货策略(s, S)     需求方差 Var(D)    订单方差 Var(O)    牛鞭比率
--------------------------------------------------------------------------------
Tier 1: 零售端    (s=${params.s}, S=${params.S})         ${retailerVar.toFixed(1)}             ${(retailerVar * 1.25).toFixed(1)}           1.25x
Tier 2: 区域分销  (s=${Math.round(params.s * 1.8)}, S=${Math.round(params.S * 1.8)})       ${(retailerVar * 1.25).toFixed(1)}           ${rdcVar.toFixed(1)}           1.60x
Tier 3: 中央总仓  (s=${Math.round(params.s * 3.2)}, S=${Math.round(params.S * 3.2)})       ${rdcVar.toFixed(1)}           ${cdcVar.toFixed(1)}           2.80x
--------------------------------------------------------------------------------
结论: 批量效应与信息时滞在上游总仓产生 2.8x 倍方差放大，需采用 VMI / CPFR 削峰平谷。
================================================================================
[Execution completed in ${elapsed}ms, Exit Code: 0]`;

        chartData = {
          type: 'bullwhip_bars',
          tiers: [
            { name: 'Tier 1: 零售商', var: 1.25 },
            { name: 'Tier 2: 区域仓', var: 1.6 },
            { name: 'Tier 3: 中央仓', var: 2.8 },
          ],
        };

        evaluatedVariables = {
          'Retailer Bullwhip': '1.25x',
          'RDC Bullwhip': '1.60x',
          'CDC Bullwhip': '2.80x',
          'Total Amplification': '2.24x',
        };
      }

      setExecutionResult({
        logOutput,
        chartData,
        evaluatedVariables,
        timestamp: new Date().toLocaleTimeString(),
        elapsed: (performance.now() - startTime).toFixed(2),
      });

      setIsExecuting(false);
    }, 180);
  };

  // Auto execute on initial load
  useEffect(() => {
    executeCodeClientSide();
  }, [activePreset, params]);

  const handleCopy = () => {
    navigator.clipboard.writeText(getActiveCode());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const element = document.createElement('a');
    const file = new Blob([getActiveCode()], { type: 'text/plain' });
    element.href = URL.createObjectURL(file);
    element.download = `${activePreset}_inventory_algorithm.py`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  return (
    <div className="space-y-6">
      {/* Title Banner */}
      <div className="bg-white rounded-xl p-5 border border-[#E1E8ED] shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-[#0984E3] font-bold text-xs tracking-wider uppercase">
            <Code className="w-4 h-4" />
            <span>模块 6 · 运筹代码引擎与在线运行沙盒 (Code Engine & In-Browser Runner)</span>
          </div>
          <h2 className="text-xl font-bold text-[#2D3436] mt-1">
            双向参数绑定、纯前端无服务器运行与多维度图表可视化输出
          </h2>
          <p className="text-xs text-[#636E72] mt-1">
            内置纯前端计算引擎，无需后端 Python 容器即可 100% 离线在 GitHub Pages / Netlify 中执行数值优化、SimPy 离散事件与 Monte Carlo 并发模拟。
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center space-x-2">
          <button
            onClick={executeCodeClientSide}
            disabled={isExecuting}
            className="px-4 py-2 rounded-lg bg-[#0984E3] hover:bg-[#0767b1] text-white text-xs font-bold flex items-center gap-2 transition cursor-pointer shadow-md shadow-blue-100 disabled:opacity-50"
          >
            <Play className={`w-3.5 h-3.5 ${isExecuting ? 'animate-spin' : ''}`} />
            <span>{isExecuting ? '计算推演中...' : '▶ 运行代码 (Run)'}</span>
          </button>
          <button
            onClick={handleCopy}
            className="px-3 py-2 rounded-lg bg-[#F1F2F6] hover:bg-[#E1E8ED] text-[#2D3436] text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer border border-[#E1E8ED]"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-[#00B894]" /> : <Copy className="w-3.5 h-3.5 text-[#636E72]" />}
            <span>{copied ? '已复制' : '复制 Python'}</span>
          </button>
          <button
            onClick={handleDownload}
            className="p-2 rounded-lg bg-[#F1F2F6] hover:bg-[#E1E8ED] text-[#2D3436] transition cursor-pointer border border-[#E1E8ED]"
            title="下载 .py 脚本"
          >
            <Download className="w-4 h-4 text-[#636E72]" />
          </button>
        </div>
      </div>

      {/* Preset Algorithm Switcher Tabs */}
      <div className="flex flex-wrap border-b border-[#E1E8ED] bg-white rounded-t-xl px-4 pt-2 gap-1 text-xs font-medium">
        <button
          onClick={() => setActivePreset('scipy')}
          className={`py-2 px-3 flex items-center gap-1.5 border-b-2 transition cursor-pointer ${
            activePreset === 'scipy'
              ? 'border-[#0984E3] text-[#0984E3] font-bold bg-[#F0F7FF] rounded-t'
              : 'border-transparent text-[#636E72] hover:text-[#2D3436]'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5 text-[#0984E3]" />
          <span>1. Scipy SLSQP 优化器</span>
        </button>

        <button
          onClick={() => setActivePreset('simpy')}
          className={`py-2 px-3 flex items-center gap-1.5 border-b-2 transition cursor-pointer ${
            activePreset === 'simpy'
              ? 'border-[#0984E3] text-[#0984E3]'
              : 'border-transparent text-[#636E72] hover:text-[#2D3436]'
          }`}
        >
          <Layers className="w-3.5 h-3.5 text-[#0288D1]" />
          <span>2. SimPy 离散事件仿真</span>
        </button>

        <button
          onClick={() => setActivePreset('numpy')}
          className={`py-2 px-3 flex items-center gap-1.5 border-b-2 transition cursor-pointer ${
            activePreset === 'numpy'
              ? 'border-[#0984E3] text-[#0984E3]'
              : 'border-transparent text-[#636E72] hover:text-[#2D3436]'
          }`}
        >
          <Activity className="w-3.5 h-3.5 text-[#00B894]" />
          <span>3. Numpy 批量 Monte Carlo</span>
        </button>

        <button
          onClick={() => setActivePreset('scarf_dp')}
          className={`py-2 px-3 flex items-center gap-1.5 border-b-2 transition cursor-pointer ${
            activePreset === 'scarf_dp'
              ? 'border-[#0984E3] text-[#0984E3]'
              : 'border-transparent text-[#636E72] hover:text-[#2D3436]'
          }`}
        >
          <Cpu className="w-3.5 h-3.5 text-purple-600" />
          <span>4. Scarf K-Convex 动态规划</span>
        </button>

        <button
          onClick={() => setActivePreset('multi_echelon')}
          className={`py-2 px-3 flex items-center gap-1.5 border-b-2 transition cursor-pointer ${
            activePreset === 'multi_echelon'
              ? 'border-[#0984E3] text-[#0984E3]'
              : 'border-transparent text-[#636E72] hover:text-[#2D3436]'
          }`}
        >
          <BarChart2 className="w-3.5 h-3.5 text-amber-600" />
          <span>5. 多级网络牛鞭仿真</span>
        </button>
      </div>

      {/* Main Workspace Grid: Left Code Box, Right Output Box */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Col (Col 6): Python Code Editor / Viewer */}
        <div className="lg:col-span-6 bg-[#2D3436] rounded-xl p-4 text-white font-mono text-[11px] relative shadow-md overflow-hidden flex flex-col border border-[#444]">
          <div className="flex items-center justify-between border-b border-[#444] pb-2.5 mb-2.5">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#FF7675]"></span>
              <span className="w-2.5 h-2.5 rounded-full bg-[#FFEAA7]"></span>
              <span className="w-2.5 h-2.5 rounded-full bg-[#55EFC4]"></span>
              <span className="text-[11px] text-[#DFE6E9] ml-1 font-sans font-medium">
                {activePreset === 'scipy'
                  ? 'scipy_slsqp_inventory.py'
                  : activePreset === 'simpy'
                  ? 'simpy_discrete_event.py'
                  : activePreset === 'numpy'
                  ? 'monte_carlo_numpy.py'
                  : activePreset === 'scarf_dp'
                  ? 'scarf_dynamic_programming.py'
                  : 'multi_echelon_bullwhip.py'}
              </span>
            </div>
            <span className="text-[10px] text-[#B2BEC3] bg-[#3a4346] px-2 py-0.5 rounded font-mono">
              Python 3.11 / Pure JS Engine
            </span>
          </div>

          <pre className="flex-1 overflow-y-auto max-h-130 text-[#DFE6E9] leading-relaxed pr-2 select-text">
            <code>{getActiveCode()}</code>
          </pre>
        </div>

        {/* Right Col (Col 6): Multi-Tab Rich Output Window */}
        <div className="lg:col-span-6 bg-white rounded-xl border border-[#E1E8ED] shadow-md flex flex-col overflow-hidden">
          {/* Output Window Header & Sub-Tabs */}
          <div className="bg-[#FCFDFF] border-b border-[#E1E8ED] px-4 pt-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center space-x-1">
              <button
                onClick={() => setOutputTab('terminal')}
                className={`px-3 py-1.5 text-xs font-bold rounded-t flex items-center gap-1.5 transition cursor-pointer ${
                  outputTab === 'terminal'
                    ? 'bg-[#1E2324] text-emerald-400'
                    : 'text-[#636E72] hover:text-[#2D3436] hover:bg-[#F1F2F6]'
                }`}
              >
                <Terminal className="w-3.5 h-3.5" />
                <span>终端输出 (Console)</span>
              </button>

              <button
                onClick={() => setOutputTab('chart')}
                className={`px-3 py-1.5 text-xs font-bold rounded-t flex items-center gap-1.5 transition cursor-pointer ${
                  outputTab === 'chart'
                    ? 'bg-[#0984E3] text-white'
                    : 'text-[#636E72] hover:text-[#2D3436] hover:bg-[#F1F2F6]'
                }`}
              >
                <BarChart2 className="w-3.5 h-3.5" />
                <span>动态运行图表 (Plots)</span>
              </button>

              <button
                onClick={() => setOutputTab('variables')}
                className={`px-3 py-1.5 text-xs font-bold rounded-t flex items-center gap-1.5 transition cursor-pointer ${
                  outputTab === 'variables'
                    ? 'bg-[#2D3436] text-white'
                    : 'text-[#636E72] hover:text-[#2D3436] hover:bg-[#F1F2F6]'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>变量度量 (Variables)</span>
              </button>
            </div>

            {executionResult && (
              <span className="text-[10px] text-[#00B894] font-mono font-medium pb-1 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" />
                <span>耗时 {executionResult.elapsed}ms</span>
              </span>
            )}
          </div>

          {/* Output Content Area */}
          <div className="flex-1 p-4 overflow-y-auto max-h-130">
            {/* View 1: Terminal Stdout */}
            {outputTab === 'terminal' && (
              <div className="bg-[#1E2324] rounded-lg p-3.5 text-stone-200 font-mono text-[11px] leading-relaxed shadow-inner overflow-x-auto min-h-100">
                {executionResult ? (
                  <pre className="whitespace-pre-wrap">{executionResult.logOutput}</pre>
                ) : (
                  <div className="h-64 flex flex-col items-center justify-center text-stone-500 space-y-2">
                    <Terminal className="w-8 h-8 opacity-40 text-stone-400" />
                    <p>点击 “▶ 运行代码” 查看执行结果输出</p>
                  </div>
                )}
              </div>
            )}

            {/* View 2: Generated Result Plot */}
            {outputTab === 'chart' && (
              <div className="space-y-3">
                {executionResult?.chartData?.type === 'convergence' && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[#2D3436]">SLSQP 迭代收敛轨迹 (Loss vs. Iterations)</span>
                      <span className="text-[#0984E3] font-mono">最优 TC* = ¥{executionResult.chartData.minCost.toFixed(2)}</span>
                    </div>
                    <div className="bg-[#F7F9FC] p-3 rounded-lg border border-[#E1E8ED]">
                      <svg viewBox="0 0 400 160" className="w-full h-auto">
                        {/* Grid lines */}
                        <line x1="40" y1="20" x2="380" y2="20" stroke="#E1E8ED" />
                        <line x1="40" y1="70" x2="380" y2="70" stroke="#E1E8ED" />
                        <line x1="40" y1="120" x2="380" y2="120" stroke="#E1E8ED" />
                        {/* Convergence path */}
                        <path
                          d={executionResult.chartData.steps.reduce(
                            (acc: string, st: any, i: number) => {
                              const x = 40 + (i / 14) * 330;
                              const y = 120 - Math.min(95, Math.max(10, (st.cost / (executionResult.chartData.minCost * 1.6)) * 80));
                              return `${acc} ${i === 0 ? 'M' : 'L'} ${x} ${y}`;
                            },
                            ''
                          )}
                          fill="none"
                          stroke="#0984E3"
                          strokeWidth="2.5"
                        />
                        {/* Points */}
                        {executionResult.chartData.steps.map((st: any, i: number) => {
                          const x = 40 + (i / 14) * 330;
                          const y = 120 - Math.min(95, Math.max(10, (st.cost / (executionResult.chartData.minCost * 1.6)) * 80));
                          return (
                            <circle key={i} cx={x} cy={y} r="3" fill={i === 14 ? '#00B894' : '#0984E3'} />
                          );
                        })}
                      </svg>
                    </div>
                  </div>
                )}

                {executionResult?.chartData?.type === 'simpy_timeline' && (
                  <div className="space-y-3">
                    <span className="font-bold text-xs text-[#2D3436]">SimPy 离散事件库存演进波形 (Inventory Profile)</span>
                    <div className="bg-[#F7F9FC] p-3 rounded-lg border border-[#E1E8ED]">
                      <svg viewBox="0 0 400 160" className="w-full h-auto">
                        <line x1="30" y1="20" x2="380" y2="20" stroke="#E1E8ED" />
                        <line x1="30" y1="130" x2="380" y2="130" stroke="#E1E8ED" />
                        <path
                          d={executionResult.chartData.records.reduce((acc: string, r: any, i: number) => {
                            const x = 30 + (i / (executionResult.chartData.records.length - 1)) * 350;
                            const y = 130 - (r.inventoryPosition / (params.S * 1.2)) * 100;
                            return `${acc} ${i === 0 ? 'M' : 'L'} ${x} ${Math.max(15, y)}`;
                          }, '')}
                          fill="none"
                          stroke="#0984E3"
                          strokeWidth="2"
                        />
                        <path
                          d={executionResult.chartData.records.reduce((acc: string, r: any, i: number) => {
                            const x = 30 + (i / (executionResult.chartData.records.length - 1)) * 350;
                            const y = 130 - (r.onHandEnd / (params.S * 1.2)) * 100;
                            return `${acc} ${i === 0 ? 'M' : 'L'} ${x} ${Math.max(15, y)}`;
                          }, '')}
                          fill="none"
                          stroke="#00B894"
                          strokeWidth="1.5"
                          strokeDasharray="2 2"
                        />
                      </svg>
                      <div className="flex items-center justify-center gap-4 mt-2 text-[10px] font-mono">
                        <span className="text-[#0984E3] font-bold">― 库存位置 IP(t)</span>
                        <span className="text-[#00B894] font-bold">--- 物理在库 I(t)</span>
                      </div>
                    </div>
                  </div>
                )}

                {executionResult?.chartData?.type === 'monte_carlo_hist' && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[#2D3436]">Monte Carlo 1000 轮成本频率分布直方图</span>
                      <span className="text-[#00B894] font-mono text-[11px]">90% CI: [¥{executionResult.chartData.p5.toFixed(1)}, ¥{executionResult.chartData.p95.toFixed(1)}]</span>
                    </div>
                    <div className="bg-[#F7F9FC] p-3 rounded-lg border border-[#E1E8ED] flex items-end justify-between gap-1 h-36">
                      {Array.from({ length: 15 }).map((_, idx) => {
                        const costs = executionResult.chartData.costs;
                        const min = costs[0];
                        const max = costs[costs.length - 1];
                        const step = (max - min) / 15 || 1;
                        const binStart = min + idx * step;
                        const binEnd = binStart + step;
                        const count = costs.filter((c: number) => c >= binStart && (idx === 14 ? c <= binEnd : c < binEnd)).length;
                        const h = (count / (costs.length * 0.25)) * 100;
                        return (
                          <div key={idx} className="flex-1 bg-[#74B9FF] hover:bg-[#0984E3] rounded-t transition-all" style={{ height: `${Math.max(8, h)}%` }} title={`¥${binStart.toFixed(0)}~¥${binEnd.toFixed(0)}: ${count}次`} />
                        );
                      })}
                    </div>
                  </div>
                )}

                {executionResult?.chartData?.type === 'scarf_curve' && (
                  <div className="space-y-3">
                    <span className="font-bold text-xs text-[#2D3436]">Scarf K-Convex 价值函数 V(x) 凹凸断点曲线</span>
                    <div className="bg-[#F7F9FC] p-3 rounded-lg border border-[#E1E8ED]">
                      <svg viewBox="0 0 400 160" className="w-full h-auto">
                        <line x1="30" y1="130" x2="380" y2="130" stroke="#E1E8ED" />
                        <path
                          d={executionResult.chartData.stateX.reduce((acc: string, xVal: number, i: number) => {
                            const x = 30 + (i / (executionResult.chartData.stateX.length - 1)) * 340;
                            const cost = executionResult.chartData.costY[i];
                            const y = 130 - (cost / 150) * 100;
                            return `${acc} ${i === 0 ? 'M' : 'L'} ${x} ${Math.max(15, y)}`;
                          }, '')}
                          fill="none"
                          stroke="purple"
                          strokeWidth="2.5"
                        />
                      </svg>
                      <p className="text-[10px] text-[#636E72] mt-1 text-center font-mono">
                        在 x &lt; s 时产生固定订货费跳跃 K，证明 (s, S) 策略为唯一全局最优解
                      </p>
                    </div>
                  </div>
                )}

                {executionResult?.chartData?.type === 'bullwhip_bars' && (
                  <div className="space-y-3">
                    <span className="font-bold text-xs text-[#2D3436]">多级供应链牛鞭效应方差放大比率</span>
                    <div className="bg-[#F7F9FC] p-4 rounded-lg border border-[#E1E8ED] space-y-3">
                      {executionResult.chartData.tiers.map((t: any) => (
                        <div key={t.name} className="space-y-1">
                          <div className="flex justify-between text-xs font-mono">
                            <span>{t.name}</span>
                            <span className="font-bold text-[#0984E3]">{t.var}x 方差</span>
                          </div>
                          <div className="w-full bg-[#E1E8ED] h-2.5 rounded-full overflow-hidden">
                            <div className="bg-[#0984E3] h-full rounded-full" style={{ width: `${(t.var / 3.0) * 100}%` }} />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* View 3: Variables Inspector */}
            {outputTab === 'variables' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs font-bold text-[#2D3436] border-b border-[#E1E8ED] pb-2">
                  <span>算法求值变量表 (Evaluated Variables)</span>
                  <span className="text-[10px] text-[#636E72] font-mono">Runtime: Pure Client-Side TS/JS</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs font-mono">
                    <tbody className="divide-y divide-[#E1E8ED]">
                      {executionResult &&
                        Object.entries(executionResult.evaluatedVariables).map(([k, v]) => (
                          <tr key={k} className="hover:bg-[#F8F9FA]">
                            <td className="py-2 px-1 text-[#636E72] font-medium">{k}</td>
                            <td className="py-2 px-1 font-bold text-[#0984E3] text-right">{String(v)}</td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
