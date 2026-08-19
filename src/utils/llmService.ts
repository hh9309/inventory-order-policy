// Client-side LLM service for direct browser execution on GitHub Pages / Netlify

export type LLMModelType = 'gemini-3-flash' | 'deepseek-v4-pro';

export interface LLMConfig {
  selectedModel: LLMModelType;
  geminiApiKey: string;
  deepseekApiKey: string;
  customDeepseekEndpoint?: string;
}

export const DEFAULT_LLM_CONFIG: LLMConfig = {
  selectedModel: 'gemini-3-flash',
  geminiApiKey: '',
  deepseekApiKey: '',
  customDeepseekEndpoint: 'https://api.deepseek.com/chat/completions',
};

const STORAGE_KEY = 'inventory_lab_llm_config';

export function loadLLMConfig(): LLMConfig {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      return { ...DEFAULT_LLM_CONFIG, ...parsed };
    }
  } catch (e) {
    console.error('Failed to load LLM config from localStorage:', e);
  }
  return DEFAULT_LLM_CONFIG;
}

export function saveLLMConfig(config: LLMConfig): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  } catch (e) {
    console.error('Failed to save LLM config to localStorage:', e);
  }
}

export function getActiveApiKey(config: LLMConfig): string {
  if (config.selectedModel === 'gemini-3-flash') {
    return config.geminiApiKey?.trim() || '';
  }
  return config.deepseekApiKey?.trim() || '';
}

export interface LLMPromptContext {
  s: number;
  S: number;
  K: number;
  h: number;
  p: number;
  demandMean: number;
  demandStd: number;
  leadTimeMean: number;
  leadTimeStd: number;
  serviceLevelBeta: number;
  serviceLevelAlpha: number;
  averageDailyCost: number;
  optimalExpectedCost: number;
  totalStockoutUnits: number;
  bullwhipRatio: number;
  optimalS: number;
  optimalBigS: number;
}

export function buildSystemPrompt(ctx: LLMPromptContext): string {
  return `你是由运筹学与供应链管理专家团队打造的 (s, S) 随机库存策略与控制系统 AI 顾问。
当前系统运行在纯浏览器端，已实时接入并读取了最新的库存仿真遥测数据与运筹学续酬理论模型 (Renewal-Reward Theorem)。

【当前系统遥测与业务参数】
- 再订货点 (Reorder Point) s: ${ctx.s} 件
- 目标库存上限 (Order-up-to Level) S: ${ctx.S} 件 (经济批量 ΔQ = ${ctx.S - ctx.s} 件)
- 固定订货费 K: ¥${ctx.K} / 次
- 单位日持存费 h: ¥${ctx.h} / 件 / 天
- 单位缺货惩罚费 p: ¥${ctx.p} / 件
- 每日需求 D: 均值 μ_D = ${ctx.demandMean} 件/天，标准差 σ_D = ${ctx.demandStd}
- 补货交货提前期 L: 均值 μ_L = ${ctx.leadTimeMean} 天，标准差 σ_L = ${ctx.leadTimeStd}

【仿真运行指标】
- 周期需求满足率 (Fill Rate β): ${(ctx.serviceLevelBeta * 100).toFixed(2)}%
- 周期不缺货率 (Alpha): ${(ctx.serviceLevelAlpha * 100).toFixed(2)}%
- 仿真日均总成本 (Daily Total Cost): ¥${ctx.averageDailyCost.toFixed(2)} / 天
- 理论最低日均期望成本 (Theoretical Optimal TC*): ¥${ctx.optimalExpectedCost.toFixed(2)} / 天
- 累计缺货量: ${ctx.totalStockoutUnits} 件
- 供应链订单牛鞭效应比率 (Bullwhip Ratio): ${ctx.bullwhipRatio.toFixed(2)}x

【运筹学解析最优解参考】
- 理论最优再订货点 s*: ${ctx.optimalS} 件
- 理论最优目标库存 S*: ${ctx.optimalBigS} 件 (最优订货批量 Q* = ${ctx.optimalBigS - ctx.optimalS} 件)

【回答原则与格式要求】
1. 用专业、严谨且富有洞察力的供应链运筹学视角，深度剖析用户提出的问题（如缺货根因、持存费与订货费权衡、安全库存 SS 与正态损失函数 G(z)、牛鞭效应抑制等）。
2. 如果你的回答中包含了建议用户调整的具体 (s, S) 参数处方，请在回复正文的最后一行使用以下特定 JSON 格式包裹建议（以便系统一键注入回填仿真引擎）：
<<<JSON_PRESCRIPTION:{"s": 建议数值, "S": 建议数值, "rationale": "简要调整理由"}>>>`;
}

export interface LLMResponseResult {
  text: string;
  suggestedParams?: { s: number; S: number; rationale: string };
  modelUsed: string;
}

export async function callLLM(
  userQuery: string,
  config: LLMConfig,
  ctx: LLMPromptContext,
  chatHistory: { role: 'user' | 'assistant'; content: string }[] = []
): Promise<LLMResponseResult> {
  const apiKey = getActiveApiKey(config);
  if (!apiKey) {
    throw new Error(
      `未检测到 ${config.selectedModel === 'gemini-3-flash' ? 'Gemini' : 'DeepSeek'} API-Key。请点击右上角 ⚙️ 设置图标输入 API-Key 后方可发起大模型调用。`
    );
  }

  const systemPrompt = buildSystemPrompt(ctx);

  if (config.selectedModel === 'gemini-3-flash') {
    // Call Google Gemini API
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;

    const contents = [
      {
        role: 'user',
        parts: [
          {
            text: `${systemPrompt}\n\n以下为当前用户向您的提问：\n${userQuery}`,
          },
        ],
      },
    ];

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents,
        generationConfig: {
          temperature: 0.25,
          maxOutputTokens: 2048,
        },
      }),
    });

    if (!response.ok) {
      let errDetail = response.statusText;
      try {
        const errJson = await response.json();
        if (errJson?.error?.message) {
          errDetail = errJson.error.message;
        }
      } catch (_) {}
      throw new Error(`Gemini API 请求失败 (${response.status}): ${errDetail}`);
    }

    const data = await response.json();
    const rawText =
      data?.candidates?.[0]?.content?.parts?.[0]?.text || '大模型未能返回有效文本。';

    return parseLLMOutput(rawText, 'Gemini 3 Flash (2.5 Flash)');
  } else {
    // Call DeepSeek API
    const endpoint =
      config.customDeepseekEndpoint?.trim() || 'https://api.deepseek.com/chat/completions';

    const messages = [
      { role: 'system', content: systemPrompt },
      ...chatHistory.slice(-4).map((m) => ({ role: m.role, content: m.content })),
      { role: 'user', content: userQuery },
    ];

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages,
        temperature: 0.25,
        max_tokens: 2048,
      }),
    });

    if (!response.ok) {
      let errDetail = response.statusText;
      try {
        const errJson = await response.json();
        if (errJson?.error?.message) {
          errDetail = errJson.error.message;
        }
      } catch (_) {}
      throw new Error(`DeepSeek API 请求失败 (${response.status}): ${errDetail}`);
    }

    const data = await response.json();
    const rawText =
      data?.choices?.[0]?.message?.content || 'DeepSeek 未能返回有效文本。';

    return parseLLMOutput(rawText, 'DeepSeek-V4-Pro (deepseek-chat)');
  }
}

function parseLLMOutput(rawText: string, modelUsed: string): LLMResponseResult {
  let cleanedText = rawText;
  let suggestedParams: { s: number; S: number; rationale: string } | undefined;

  // Check for <<<JSON_PRESCRIPTION:...>>> tag
  const regex = /<<<JSON_PRESCRIPTION:(\{.*?\})>>>/s;
  const match = rawText.match(regex);

  if (match && match[1]) {
    try {
      const parsed = JSON.parse(match[1]);
      if (typeof parsed.s === 'number' && typeof parsed.S === 'number') {
        suggestedParams = {
          s: Math.round(parsed.s),
          S: Math.round(parsed.S),
          rationale: parsed.rationale || '大模型智能分析建议处方',
        };
      }
      cleanedText = rawText.replace(regex, '').trim();
    } catch (e) {
      console.warn('Failed to parse JSON prescription tag:', e);
    }
  }

  return {
    text: cleanedText,
    suggestedParams,
    modelUsed,
  };
}
