import { InventoryParameters } from '../types/inventory';

export function generateScipyOptimizeCode(params: InventoryParameters): string {
  return `"""
(s, S) 库存策略运筹优化求解器 - Scipy Optimize 引擎
基于 Arrow-Harris-Marschak 续酬理论 (Renewal-Reward Theory) 期望总成本最小化求解
"""

import numpy as np
from scipy.optimize import minimize
from scipy.stats import norm

# ==================== 供应链输入参数 ====================
K = ${params.K}           # 固定订货费 (元/次)
c = ${params.c}           # 单位商品采购费 (元/件)
h = ${params.h}           # 单位持存费 (元/件/天)
p = ${params.p}           # 缺货惩罚费 (元/件)
L = ${params.leadTimeMean}           # 平均交货期 (天)
sigma_L = ${params.leadTimeStd}     # 交货期标准差 (天)

mu_D = ${params.demandMean}        # 日均需求量 (件/天)
sigma_D = ${params.demandStd}     # 需求日波动标准差 (件)

# 计算交货期总需求分布 (均值与方差卷积)
mu_DL = mu_D * L
sigma_DL = np.sqrt(L * (sigma_D ** 2) + (mu_D ** 2) * (sigma_L ** 2))

def standard_loss_function(z):
    """标准正态损失函数 G(z) = phi(z) - z * (1 - Phi(z))"""
    return norm.pdf(z) - z * (1.0 - norm.cdf(z))

def expected_total_cost(x):
    """
    计算给定决策变量 x = [s, S] 时的长周期期望日均总成本 TC(s, S)
    """
    s_val, S_val = x[0], x[1]
    Q = max(0.1, S_val - s_val)  # 补货目标跨度 (订货批量)
    
    # 1. 期望补货周期长度 E[T] = Q / mu_D
    E_cycle = Q / mu_D
    
    # 2. 周期平均持存库存 (安全库存 + 批量平均值)
    # SS = s - mu_DL
    avg_inventory = max(0.0, (s_val - mu_DL) + Q / 2.0)
    holding_cost_rate = h * avg_inventory
    
    # 3. 周期固定订货分摊费用率 = K / E[T]
    order_cost_rate = K / E_cycle
    
    # 4. 周期期望缺货损失率 = p * E[Shortage] / E[T]
    z = (s_val - mu_DL) / sigma_DL
    expected_shortage_per_cycle = sigma_DL * standard_loss_function(z)
    shortage_cost_rate = (p * expected_shortage_per_cycle) / E_cycle
    
    # 期望日均总成本
    tc = holding_cost_rate + order_cost_rate + shortage_cost_rate
    return tc

# ==================== 初始猜测值与优化约束 ====================
# 基于经典经济订货批量 (EOQ) 与临界分位数作为初始启发值
EOQ_init = np.sqrt((2 * K * mu_D) / h)
critical_ratio = p / (p + h)
z_init = norm.ppf(critical_ratio)
s_init = mu_DL + z_init * sigma_DL
S_init = s_init + EOQ_init

x0 = [s_init, S_init]
bounds = [(0, None), (1, None)]
constraints = [{'type': 'ineq', 'fun': lambda x: x[1] - x[0] - 1.0}]  # S >= s + 1

# 求解最优全局参数 (s*, S*)
result = minimize(
    expected_total_cost,
    x0,
    method='SLSQP',
    bounds=bounds,
    constraints=constraints,
    options={'ftol': 1e-6, 'disp': False}
)

opt_s = result.x[0]
opt_S = result.x[1]
min_cost = result.fun

print("=" * 60)
print(f" (s, S) 全局最优策略求解结果 (Scipy Optimize)")
print("=" * 60)
print(f"最优再订货点 s*        : {opt_s:.2f} (建议取整: {round(opt_s)})")
print(f"最优目标库存 S*        : {opt_S:.2f} (建议取整: {round(opt_S)})")
print(f"最优订货批量 Q* (S - s): {opt_S - opt_s:.2f}")
print(f"最优期望日均总成本 TC* : ¥{min_cost:.2f} / 天")
print(f"安全库存 SS*           : {opt_s - mu_DL:.2f} 件 (安全系数 z = {(opt_s - mu_DL) / sigma_DL:.2f})")
print("=" * 60)
`;
}

export function generateSimPyCode(params: InventoryParameters): string {
  return `"""
(s, S) 供应链离散事件仿真器 - SimPy 引擎
高精度模拟顾客随机需求到达、在途交货期时滞、库存监控与补货事件
"""

import random
import simpy
import numpy as np

# ==================== 仿真环境参数配置 ====================
SIMULATION_DAYS = ${params.simulationDays || 90}
REVIEW_MODE = "${params.reviewMode}"  # 'continuous' 或 'periodic'
REVIEW_PERIOD = ${params.reviewPeriod}       # 定期盘点间隔 T (天)

s = ${params.s}                      # 再订货点
S = ${params.S}                      # 目标最高库存
K = ${params.K}                      # 单次固定订货费
c = ${params.c}                      # 单位采购成本
h = ${params.h}                      # 单位持存费
p = ${params.p}                      # 单位缺货惩罚
LEAD_TIME_MEAN = ${params.leadTimeMean}
LEAD_TIME_STD = ${params.leadTimeStd}
DEMAND_MEAN = ${params.demandMean}
DEMAND_STD = ${params.demandStd}

class InventorySystem:
    def __init__(self, env):
        self.env = env
        self.on_hand = ${params.initialInventory}
        self.on_order = 0
        self.backlog = 0
        
        # 统计指标
        self.total_demand = 0
        self.satisfied_demand = 0
        self.total_orders = 0
        self.total_units_ordered = 0
        self.holding_cost = 0.0
        self.ordering_cost = 0.0
        self.shortage_cost = 0.0
        self.purchasing_cost = 0.0
        
        # 启动每日时钟与盘点进程
        self.env.process(self.daily_process())

    @property
    def inventory_position(self):
        """库存位置 IP = 现有库存 + 在途库存 - 缺货积压"""
        return self.on_hand + self.on_order - self.backlog

    def daily_process(self):
        while True:
            current_day = int(self.env.now)
            
            # 1. 产生今日顾客随机需求 (按设定分布抽样)
            daily_demand = max(0, int(np.random.normal(DEMAND_MEAN, DEMAND_STD)))
            self.total_demand += daily_demand
            
            # 2. 满足需求或记录缺货
            if self.on_hand >= daily_demand:
                self.satisfied_demand += daily_demand
                self.on_hand -= daily_demand
            else:
                self.satisfied_demand += max(0, self.on_hand)
                shortage = daily_demand - max(0, self.on_hand)
                self.on_hand = 0
                self.backlog += shortage
                self.shortage_cost += shortage * p
            
            # 3. 计算当日持存成本
            self.holding_cost += self.on_hand * h
            
            # 4. 盘点与触发订货
            is_review = True if REVIEW_MODE == 'continuous' else (current_day % REVIEW_PERIOD == 0)
            if is_review and self.inventory_position <= s:
                order_qty = S - self.inventory_position
                if order_qty > 0:
                    self.env.process(self.place_order(order_qty))
            
            # 推进 1 个工作日 (24小时)
            yield self.env.timeout(1)

    def place_order(self, qty):
        """向供应商下达补货订单并等待交货时滞 L"""
        self.total_orders += 1
        self.total_units_ordered += qty
        self.ordering_cost += K
        self.purchasing_cost += qty * c
        self.on_order += qty
        
        # 抽样实际交货期
        actual_lead_time = max(1, int(np.random.normal(LEAD_TIME_MEAN, LEAD_TIME_STD)))
        yield self.env.timeout(actual_lead_time)
        
        # 货物到港入库
        self.on_order -= qty
        if self.backlog > 0:
            if qty >= self.backlog:
                self.on_hand += (qty - self.backlog)
                self.backlog = 0
            else:
                self.backlog -= qty
        else:
            self.on_hand += qty

# 运行 SimPy 仿真
env = simpy.Environment()
system = InventorySystem(env)
env.run(until=SIMULATION_DAYS)

# 输出仿真报告
total_cost = system.holding_cost + system.ordering_cost + system.shortage_cost + system.purchasing_cost
beta_fill_rate = (system.satisfied_demand / system.total_demand) * 100 if system.total_demand > 0 else 100.0

print(f"SimPy 离散事件仿真运行结束 ({SIMULATION_DAYS} 天):")
print(f"- 累计总需求量       : {system.total_demand} 件")
print(f"- 服务水平 Beta(满足率): {beta_fill_rate:.2f}%")
print(f"- 累计订货次数       : {system.total_orders} 次")
print(f"- 持存总成本         : ¥{system.holding_cost:.2f}")
print(f"- 固定订货总成本     : ¥{system.ordering_cost:.2f}")
print(f"- 缺货惩罚总成本     : ¥{system.shortage_cost:.2f}")
print(f"- 日均总运营成本     : ¥{total_cost / SIMULATION_DAYS:.2f} / 天")
`;
}

export function generateNumpyMonteCarloCode(params: InventoryParameters): string {
  return `"""
(s, S) 蒙特卡洛批量仿真器 (NumPy 向量化加速引擎)
执行 1,000 次独立供应链生命周期仿真，计算成本概率分布与置信区间
"""

import numpy as np

N_RUNS = 1000
DAYS = ${params.simulationDays || 90}

s = ${params.s}
S = ${params.S}
K = ${params.K}
h = ${params.h}
p = ${params.p}
L_mean = ${params.leadTimeMean}
d_mean = ${params.demandMean}
d_std = ${params.demandStd}

print(f"开始执行 {N_RUNS} 轮 Monte Carlo 独立仿真 (每轮 {DAYS} 天)...")

costs_distribution = []
fill_rates = []

for run in range(N_RUNS):
    on_hand = ${params.initialInventory}
    on_order_queue = []  # [(arrival_day, qty)]
    
    total_demand = 0
    satisfied = 0
    holding_c = 0
    ordering_c = 0
    shortage_c = 0
    
    for day in range(1, DAYS + 1):
        # 1. 货物入库
        arrived = sum(q for arr_day, q in on_order_queue if arr_day == day)
        on_order_queue = [(arr_day, q) for arr_day, q in on_order_queue if arr_day > day]
        on_hand += arrived
        
        # 2. 需求抽样
        demand = max(0, int(np.random.normal(d_mean, d_std)))
        total_demand += demand
        
        if on_hand >= demand:
            satisfied += demand
            on_hand -= demand
        else:
            satisfied += max(0, on_hand)
            shortage = demand - max(0, on_hand)
            on_hand = 0
            shortage_c += shortage * p
            
        holding_c += on_hand * h
        
        # 3. 补货判断
        on_order_qty = sum(q for _, q in on_order_queue)
        ip = on_hand + on_order_qty
        if ip <= s:
            order_qty = max(0, S - ip)
            if order_qty > 0:
                ordering_c += K
                lead_t = max(1, int(np.random.normal(L_mean, 1.0)))
                on_order_queue.append((day + lead_t, order_qty))
                
    run_total_cost = holding_c + ordering_c + shortage_c
    costs_distribution.append(run_total_cost / DAYS)
    fill_rates.append(satisfied / total_demand if total_demand > 0 else 1.0)

mean_cost = np.mean(costs_distribution)
p05_cost = np.percentile(costs_distribution, 5)
p95_cost = np.percentile(costs_distribution, 95)
mean_beta = np.mean(fill_rates) * 100

print("=" * 60)
print(f"1,000 轮蒙特卡洛仿真统计概览:")
print(f"- 期望日均总成本 (均值)   : ¥{mean_cost:.2f}")
print(f"- 90% 置信区间 (P5 ~ P95) : [¥{p05_cost:.2f}, ¥{p95_cost:.2f}]")
print(f"- 平均满足率 Beta (均值)  : {mean_beta:.2f}%")
print("=" * 60)
`;
}
