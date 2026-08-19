import React, { useState, useRef, useEffect } from 'react';
import {
  MessageSquare,
  Sparkles,
  Send,
  Bot,
  User,
  RotateCcw,
  Zap,
  CheckCircle2,
  AlertCircle,
  TrendingDown,
  ArrowRight,
  Settings,
  Key,
  Eye,
  EyeOff,
  Check,
  X,
  Cpu,
  ShieldAlert,
  ExternalLink,
} from 'lucide-react';
import { InventoryParameters, SimulationSummary } from '../types/inventory';
import { MathText, InlineMath } from './MathText';
import {
  LLMConfig,
  LLMModelType,
  loadLLMConfig,
  saveLLMConfig,
  getActiveApiKey,
  callLLM,
  LLMPromptContext,
} from '../utils/llmService';

interface AiDiagnosisModuleProps {
  params: InventoryParameters;
  summary: SimulationSummary;
  onApplyRecommendedParams: (new_s: number, new_S: number) => void;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  modelBadge?: string;
  suggestedParams?: { s: number; S: number; rationale: string };
  isError?: boolean;
}

export const AiDiagnosisModule: React.FC<AiDiagnosisModuleProps> = ({
  params,
  summary,
  onApplyRecommendedParams,
}) => {
  // LLM Config state
  const [llmConfig, setLlmConfig] = useState<LLMConfig>(loadLLMConfig);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [showApiKey, setShowApiKey] = useState<boolean>(false);
  const [saveSuccessNotice, setSaveSuccessNotice] = useState<boolean>(false);

  // Form states in settings modal
  const [modalModel, setModalModel] = useState<LLMModelType>(llmConfig.selectedModel);
  const [modalGeminiKey, setModalGeminiKey] = useState<string>(llmConfig.geminiApiKey);
  const [modalDeepseekKey, setModalDeepseekKey] = useState<string>(llmConfig.deepseekApiKey);
  const [keyMissingAlert, setKeyMissingAlert] = useState<boolean>(false);

  const activeApiKey = getActiveApiKey(llmConfig);
  const isKeyConfigured = activeApiKey.length > 5;

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: `您好！我是您的 **(s, S) 运筹策略与供应链优化智能顾问**。
我已实时接入当前仿真引擎的遥测数据与 Renewal-Reward 续酬理论模型：
- **当前策略配置**：再订货点 $s = ${params.s}$ 件，目标最高库存 $S = ${params.S}$ 件（经济订货批量 $\\Delta Q = ${params.S - params.s}$ 件）
- **仿真运行表现**：需求满足率 $\\beta = ${(summary.serviceLevelBeta * 100).toFixed(1)}\\%$，日均总成本 $TC = ¥${summary.averageDailyCost.toFixed(1)}$ / 天（理论极小值 $¥${summary.optimalExpectedCost.toFixed(1)}$）
- **交货期与风险**：前置期均值 $\\mu_L = ${params.leadTimeMean}$ 天 (方差 $\\sigma_L = ${params.leadTimeStd}$)，累计缺货 ${summary.totalStockoutUnits} 件，牛鞭效应比率 ${summary.bullwhipRatio.toFixed(2)}x

💡 **提示**：本项目支持纯浏览器端无服务器直接调用。请先点击右上角 **⚙️ 齿轮图标** 配置您的 **Gemini 3 Flash** 或 **DeepSeek-V4-Pro** API-Key。`,
      timestamp: new Date().toLocaleTimeString(),
      modelBadge: '系统初始化',
      suggestedParams: {
        s: summary.optimalS,
        S: summary.optimalBigS,
        rationale: '基于 Renewal-Reward 续酬理论解析推导的最优决策基线',
      },
    },
  ]);

  const [inputQuery, setInputQuery] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  // Open settings modal and sync state
  const handleOpenSettings = () => {
    setModalModel(llmConfig.selectedModel);
    setModalGeminiKey(llmConfig.geminiApiKey);
    setModalDeepseekKey(llmConfig.deepseekApiKey);
    setKeyMissingAlert(false);
    setIsSettingsOpen(true);
  };

  // Save Settings Modal
  const handleSaveSettings = () => {
    const updated: LLMConfig = {
      ...llmConfig,
      selectedModel: modalModel,
      geminiApiKey: modalGeminiKey.trim(),
      deepseekApiKey: modalDeepseekKey.trim(),
    };
    setLlmConfig(updated);
    saveLLMConfig(updated);
    setSaveSuccessNotice(true);
    setTimeout(() => {
      setSaveSuccessNotice(false);
      setIsSettingsOpen(false);
    }, 600);
  };

  // Send Message with client-side API
  const handleSendMessage = async (queryText?: string) => {
    const text = queryText || inputQuery;
    if (!text.trim() || isLoading) return;

    // Check if API key is configured
    const currentKey =
      llmConfig.selectedModel === 'gemini-3-flash'
        ? llmConfig.geminiApiKey
        : llmConfig.deepseekApiKey;

    if (!currentKey || currentKey.trim().length < 5) {
      setKeyMissingAlert(true);
      handleOpenSettings();
      return;
    }

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: new Date().toLocaleTimeString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputQuery('');
    setIsLoading(true);

    const ctx: LLMPromptContext = {
      s: params.s,
      S: params.S,
      K: params.K,
      h: params.h,
      p: params.p,
      demandMean: params.demandMean,
      demandStd: params.demandStd,
      leadTimeMean: params.leadTimeMean,
      leadTimeStd: params.leadTimeStd,
      serviceLevelBeta: summary.serviceLevelBeta,
      serviceLevelAlpha: summary.serviceLevelAlpha,
      averageDailyCost: summary.averageDailyCost,
      optimalExpectedCost: summary.optimalExpectedCost,
      totalStockoutUnits: summary.totalStockoutUnits,
      bullwhipRatio: summary.bullwhipRatio,
      optimalS: summary.optimalS,
      optimalBigS: summary.optimalBigS,
    };

    try {
      const history = messages
        .filter((m) => m.id !== 'welcome' && !m.isError)
        .map((m) => ({ role: m.role, content: m.content }));

      const res = await callLLM(text, llmConfig, ctx, history);

      const aiMsg: ChatMessage = {
        id: `ai-${Date.now()}`,
        role: 'assistant',
        content: res.text,
        timestamp: new Date().toLocaleTimeString(),
        modelBadge: res.modelUsed,
        suggestedParams: res.suggestedParams,
      };

      setMessages((prev) => [...prev, aiMsg]);
    } catch (err: any) {
      const errorMsg: ChatMessage = {
        id: `ai-err-${Date.now()}`,
        role: 'assistant',
        content: `❌ 大模型调用发生错误：\n\n${err.message || String(err)}\n\n💡 请点击右上角 ⚙️ 齿轮图标检查您输入的 API-Key 是否有效，或检查网络连接。`,
        timestamp: new Date().toLocaleTimeString(),
        modelBadge: llmConfig.selectedModel === 'gemini-3-flash' ? 'Gemini API Error' : 'DeepSeek API Error',
        isError: true,
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const presetTopics = [
    {
      title: '🚨 缺货成因深度根因溯源',
      query: '请结合当前参数与仿真遥测，深度诊断当前缺货频发的核心诱因是什么？交货期方差与再订货点 s 设置是否存在严重错配？',
    },
    {
      title: '💰 持存与缺货成本边际优化',
      query: '当前固定订货费 K、持存费 h 与缺货惩罚 p 的成本权重如何？如何调整 (s, S) 达到理论最低日均总成本？',
    },
    {
      title: '🌪️ 牛鞭效应抑制方案',
      query: '当前牛鞭效应比率是否过高？在不大幅增加持存成本的前提下，如何平滑向下游/上游的订单脉冲？',
    },
    {
      title: '🧪 医药冷链零容忍缺货参数调优',
      query: '如果业务场景切换为医院急救药房，要求服务水平 β ≥ 99.5%，给出一组兼顾成本的最优 (s, S) 参数处方。',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Title Banner with Gear Settings Icon on Far Right */}
      <div className="bg-white rounded-xl p-5 border border-[#E1E8ED] shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-[#0984E3] font-bold text-xs tracking-wider uppercase">
            <Sparkles className="w-4 h-4" />
            <span>模块 8 · 智能运筹诊断窗口 (AI 实时诊断 & Root-Cause Prescription)</span>
          </div>
          {/* Exact title requested by user */}
          <h2 className="text-xl font-bold text-[#2D3436] mt-1">
            实时参数根因诊断、策略处方与一键闭环回填
          </h2>
          <p className="text-xs text-[#636E72] mt-1">
            大模型深度融合运筹续酬理论模型，自动读取实时仿真曲线与成本构成，提供专家级供应链调优建议。
          </p>
        </div>

        {/* Right side controls: Model Status Badge + Gear Settings Icon + Reset Chat */}
        <div className="flex items-center space-x-2">
          {/* Active Model Indicator Badge */}
          <div
            onClick={handleOpenSettings}
            className={`px-3 py-1.5 rounded-lg border text-xs font-mono flex items-center gap-1.5 cursor-pointer transition ${
              isKeyConfigured
                ? 'bg-[#E8F8F5] text-[#00B894] border-[#A3E4D7] hover:bg-[#D1F2EB]'
                : 'bg-[#FFF9EB] text-[#D35400] border-[#FFEAA7] hover:bg-[#FEEAA7]'
            }`}
            title="点击切换大模型或配置 API-Key"
          >
            <Cpu className="w-3.5 h-3.5" />
            <span className="font-bold">
              {llmConfig.selectedModel === 'gemini-3-flash' ? 'Gemini 3 Flash' : 'DeepSeek-V4-Pro'}
            </span>
            <span className="text-[10px] opacity-80">
              {isKeyConfigured ? '● 已就绪' : '○ 未填Key'}
            </span>
          </div>

          {/* Small Gear Settings Icon Button on the far right */}
          <button
            onClick={handleOpenSettings}
            className="p-2 rounded-lg bg-[#F7F9FC] hover:bg-[#E1E8ED] text-[#2D3436] border border-[#E1E8ED] transition cursor-pointer shadow-xs"
            title="大模型 API 设置 (选择模型与配置 API-Key)"
          >
            <Settings className="w-4 h-4 text-[#0984E3]" />
          </button>

          {/* Reset chat button */}
          <button
            onClick={() =>
              setMessages([
                {
                  id: `welcome-${Date.now()}`,
                  role: 'assistant',
                  content: '会话已清空。您可以随时提出新的运筹诊断需求。',
                  timestamp: new Date().toLocaleTimeString(),
                  modelBadge: '系统',
                },
              ])
            }
            className="p-2 rounded-lg bg-[#F7F9FC] hover:bg-[#E1E8ED] text-[#636E72] hover:text-[#2D3436] border border-[#E1E8ED] transition cursor-pointer"
            title="清空对话"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Preset Diagnosis Chips */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {presetTopics.map((pt, i) => (
          <button
            key={i}
            onClick={() => handleSendMessage(pt.query)}
            disabled={isLoading}
            className="p-3.5 bg-white hover:bg-[#F0F7FF] rounded-xl border border-[#E1E8ED] hover:border-[#0984E3] text-left transition cursor-pointer shadow-xs disabled:opacity-50 flex flex-col justify-between"
          >
            <div className="font-bold text-xs text-[#2D3436]">{pt.title}</div>
            <div className="text-[10px] text-[#636E72] mt-2 flex items-center gap-1">
              <span>立即发起诊断</span>
              <ArrowRight className="w-3 h-3 text-[#0984E3]" />
            </div>
          </button>
        ))}
      </div>

      {/* Interactive LLM Q&A Chat Dialog (大模型回答问题对话框) */}
      <div className="bg-white rounded-xl border border-[#E1E8ED] shadow-xs flex flex-col h-[560px]">
        {/* Chat Header Bar */}
        <div className="px-4 py-2.5 bg-[#FCFDFF] border-b border-[#E1E8ED] flex items-center justify-between text-xs">
          <div className="flex items-center space-x-2">
            <span className="w-2 h-2 rounded-full bg-[#00B894] animate-pulse"></span>
            <span className="font-bold text-[#2D3436]">运筹大模型问答专家对话窗口</span>
            <span className="text-[#636E72] text-[11px] font-mono">
              [当前驱动: {llmConfig.selectedModel === 'gemini-3-flash' ? 'Google Gemini 3 Flash' : 'DeepSeek-V4-Pro'}]
            </span>
          </div>
          {!isKeyConfigured && (
            <button
              onClick={handleOpenSettings}
              className="text-[#E74C3C] hover:underline font-medium text-[11px] flex items-center gap-1"
            >
              <AlertCircle className="w-3.5 h-3.5" />
              <span>未配置 API-Key，点击配置</span>
            </button>
          )}
        </div>

        {/* Chat Messages Feed */}
        <div className="flex-1 p-5 overflow-y-auto space-y-4">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex gap-3 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {m.role === 'assistant' && (
                <div
                  className={`w-8 h-8 rounded-lg ${
                    m.isError ? 'bg-[#E74C3C]' : 'bg-[#0984E3]'
                  } text-white flex items-center justify-center shrink-0 shadow-xs`}
                >
                  <Bot className="w-4 h-4" />
                </div>
              )}

              <div
                className={`max-w-[85%] rounded-xl p-4 text-xs leading-relaxed space-y-2 ${
                  m.role === 'user'
                    ? 'bg-[#0984E3] text-white shadow-xs'
                    : m.isError
                    ? 'bg-[#FDEDEC] text-[#C0392B] border border-[#F5B7B1]'
                    : 'bg-[#F7F9FC] text-[#2D3436] border border-[#E1E8ED]'
                }`}
              >
                <div className="flex items-center justify-between gap-4 text-[10px] opacity-75 font-mono">
                  <span>
                    {m.role === 'user'
                      ? '供应链决策者'
                      : m.modelBadge || (llmConfig.selectedModel === 'gemini-3-flash' ? 'Gemini 3 Flash' : 'DeepSeek-V4-Pro')}
                  </span>
                  <span>{m.timestamp}</span>
                </div>

                <div className="font-sans text-xs leading-relaxed">
                  <MathText text={m.content} />
                </div>

                {/* AI Suggested Parameter Callout with One-Click Injection */}
                {m.suggestedParams && (
                  <div className="mt-3 p-3 bg-white rounded-lg border border-[#0984E3]/40 shadow-xs space-y-2 text-[#2D3436]">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#0984E3] flex items-center gap-1.5 text-xs">
                        <Zap className="w-3.5 h-3.5 text-amber-500" />
                        AI 处方推荐参数 (Closed-Loop Prescription)
                      </span>
                      <span className="text-[10px] font-mono text-[#636E72]">
                        建议 s*={m.suggestedParams.s}, S*={m.suggestedParams.S}
                      </span>
                    </div>

                    <p className="text-[11px] text-[#636E72]">{m.suggestedParams.rationale}</p>

                    <button
                      onClick={() =>
                        onApplyRecommendedParams(
                          m.suggestedParams!.s,
                          m.suggestedParams!.S
                        )
                      }
                      className="w-full py-1.5 rounded bg-[#0984E3] hover:bg-[#0767b1] text-white font-semibold text-xs transition cursor-pointer flex items-center justify-center gap-1.5 shadow-xs"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>一键将处方参数注入回填当前仿真引擎 (s={m.suggestedParams.s}, S={m.suggestedParams.S})</span>
                    </button>
                  </div>
                )}
              </div>

              {m.role === 'user' && (
                <div className="w-8 h-8 rounded-lg bg-[#2D3436] text-white flex items-center justify-center shrink-0 shadow-xs">
                  <User className="w-4 h-4" />
                </div>
              )}
            </div>
          ))}

          {isLoading && (
            <div className="flex gap-3 justify-start items-center text-xs text-[#636E72] font-mono">
              <div className="w-8 h-8 rounded-lg bg-[#0984E3] text-white flex items-center justify-center shrink-0 animate-pulse">
                <Bot className="w-4 h-4" />
              </div>
              <div className="bg-[#F7F9FC] p-3 rounded-lg border border-[#E1E8ED] flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#0984E3] animate-ping"></span>
                <span>
                  {llmConfig.selectedModel === 'gemini-3-flash'
                    ? 'Google Gemini 3 Flash 正在推演运筹状态空间与损失函数...'
                    : 'DeepSeek-V4-Pro 正在分析库存参数根因与闭环处方...'}
                </span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input Bar */}
        <div className="p-3 border-t border-[#E1E8ED] bg-[#FCFDFF] rounded-b-xl flex gap-2">
          <input
            type="text"
            value={inputQuery}
            onChange={(e) => setInputQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSendMessage();
              }
            }}
            placeholder="向大模型提问，如：'为什么当前缺货率高达 15%？' 或 '在当前前置期方差下如何优化安全库存？'..."
            className="flex-1 bg-white border border-[#E1E8ED] rounded-lg px-3.5 py-2.5 text-xs text-[#2D3436] focus:outline-none focus:border-[#0984E3]"
          />
          <button
            onClick={() => handleSendMessage()}
            disabled={isLoading || !inputQuery.trim()}
            className="px-5 py-2.5 bg-[#0984E3] hover:bg-[#0767b1] text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer disabled:opacity-40 shadow-xs"
          >
            <Send className="w-3.5 h-3.5" />
            <span>发送</span>
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* LLM Settings Modal (大模型设置对话框)                                   */}
      {/* 包含：1. 手工输入API-Key 2. 选择两个大模型 3. 确认大模型                   */}
      {/* ========================================================================= */}
      {isSettingsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 animate-fade-in">
          <div className="bg-white rounded-2xl border border-[#E1E8ED] shadow-2xl max-w-lg w-full overflow-hidden flex flex-col">
            {/* Modal Header */}
            <div className="bg-[#FCFDFF] px-6 py-4 border-b border-[#E1E8ED] flex items-center justify-between">
              <div className="flex items-center space-x-2 text-[#2D3436]">
                <Settings className="w-5 h-5 text-[#0984E3]" />
                <h3 className="font-bold text-sm">大模型 API 与智能问答配置</h3>
              </div>
              <button
                onClick={() => setIsSettingsOpen(false)}
                className="p-1 rounded-lg text-[#636E72] hover:text-[#2D3436] hover:bg-[#F1F2F6] transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-5 text-xs text-[#2D3436] overflow-y-auto max-h-[80vh]">
              {/* Alert if key is missing */}
              {keyMissingAlert && (
                <div className="p-3 bg-[#FDEDEC] border border-[#F5B7B1] rounded-xl flex items-start space-x-2 text-[#C0392B]">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold">请先输入有效的 API-Key</div>
                    <div className="text-[11px] opacity-90">
                      所有大模型调用必须输入 API-Key 后方可在浏览器端发起运筹诊断问答。
                    </div>
                  </div>
                </div>
              )}

              {/* Requirement 2: Choose between 2 LLM models */}
              <div className="space-y-2">
                <label className="font-bold text-xs text-[#2D3436] flex items-center justify-between">
                  <span>2. 选择大模型 (Select LLM Model)</span>
                  <span className="text-[10px] text-[#636E72] font-normal">支持两大主流模型</span>
                </label>

                <div className="grid grid-cols-2 gap-3">
                  {/* Model Option 1: Gemini 3 Flash */}
                  <div
                    onClick={() => setModalModel('gemini-3-flash')}
                    className={`p-3.5 rounded-xl border-2 transition cursor-pointer flex flex-col justify-between ${
                      modalModel === 'gemini-3-flash'
                        ? 'border-[#0984E3] bg-[#F0F7FF]'
                        : 'border-[#E1E8ED] bg-white hover:border-[#B2BEC3]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-[#0984E3]">Gemini 3 Flash</span>
                      {modalModel === 'gemini-3-flash' && (
                        <CheckCircle2 className="w-4 h-4 text-[#0984E3]" />
                      )}
                    </div>
                    <p className="text-[10px] text-[#636E72] mt-1.5 leading-snug">
                      Google 官方最新高敏捷多模态模型，支持复杂长上下文与严谨运筹推理。
                    </p>
                  </div>

                  {/* Model Option 2: DeepSeek-V4-Pro */}
                  <div
                    onClick={() => setModalModel('deepseek-v4-pro')}
                    className={`p-3.5 rounded-xl border-2 transition cursor-pointer flex flex-col justify-between ${
                      modalModel === 'deepseek-v4-pro'
                        ? 'border-[#0984E3] bg-[#F0F7FF]'
                        : 'border-[#E1E8ED] bg-white hover:border-[#B2BEC3]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-purple-700">DeepSeek-V4-Pro</span>
                      {modalModel === 'deepseek-v4-pro' && (
                        <CheckCircle2 className="w-4 h-4 text-[#0984E3]" />
                      )}
                    </div>
                    <p className="text-[10px] text-[#636E72] mt-1.5 leading-snug">
                      深度运筹数学逻辑推理，中文供应链场景适配优异，高响应效率。
                    </p>
                  </div>
                </div>
              </div>

              {/* Requirement 1: Manual Input of API-Key */}
              <div className="space-y-3 pt-1">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-xs text-[#2D3436] flex items-center gap-1.5">
                    <Key className="w-3.5 h-3.5 text-[#0984E3]" />
                    <span>
                      1. 手工输入 API-Key (
                      {modalModel === 'gemini-3-flash' ? 'Gemini API-Key' : 'DeepSeek API-Key'})
                    </span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowApiKey(!showApiKey)}
                    className="text-[11px] text-[#0984E3] hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    {showApiKey ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                    <span>{showApiKey ? '隐藏' : '显示密钥'}</span>
                  </button>
                </div>

                {modalModel === 'gemini-3-flash' ? (
                  <div>
                    <input
                      type={showApiKey ? 'text' : 'password'}
                      value={modalGeminiKey}
                      onChange={(e) => setModalGeminiKey(e.target.value)}
                      placeholder="AIzaSy..."
                      className="w-full bg-white border border-[#E1E8ED] focus:border-[#0984E3] rounded-lg px-3 py-2 text-xs font-mono text-[#2D3436] focus:outline-none"
                    />
                    <div className="flex items-center justify-between mt-1 text-[10px] text-[#636E72]">
                      <span>用于向 Google Generative Language API 发起请求</span>
                      <a
                        href="https://aistudio.google.com/app/apikey"
                        target="_blank"
                        rel="noreferrer"
                        className="text-[#0984E3] hover:underline flex items-center gap-0.5"
                      >
                        <span>获取 Gemini Key</span>
                        <ExternalLink className="w-2.5 h-2.5" />
                      </a>
                    </div>
                  </div>
                ) : (
                  <div>
                    <input
                      type={showApiKey ? 'text' : 'password'}
                      value={modalDeepseekKey}
                      onChange={(e) => setModalDeepseekKey(e.target.value)}
                      placeholder="sk-..."
                      className="w-full bg-white border border-[#E1E8ED] focus:border-[#0984E3] rounded-lg px-3 py-2 text-xs font-mono text-[#2D3436] focus:outline-none"
                    />
                    <div className="flex items-center justify-between mt-1 text-[10px] text-[#636E72]">
                      <span>用于向 DeepSeek 开放平台 API 发起请求</span>
                      <a
                        href="https://platform.deepseek.com/api_keys"
                        target="_blank"
                        rel="noreferrer"
                        className="text-[#0984E3] hover:underline flex items-center gap-0.5"
                      >
                        <span>获取 DeepSeek Key</span>
                        <ExternalLink className="w-2.5 h-2.5" />
                      </a>
                    </div>
                  </div>
                )}
              </div>

              {/* GitHub / Netlify Client-Side Direct Execution Security Notice */}
              <div className="p-3 bg-[#F7F9FC] rounded-xl border border-[#E1E8ED] space-y-1.5">
                <div className="flex items-center space-x-1.5 text-xs font-bold text-[#2D3436]">
                  <ShieldAlert className="w-3.5 h-3.5 text-[#00B894]" />
                  <span>GitHub Pages / 静态托管环境客户端直连保障</span>
                </div>
                <p className="text-[11px] text-[#636E72] leading-relaxed">
                  本项目完全以纯静态客户端方式运行在浏览器中。您的 API-Key 仅加密存储于您当前浏览器的 <code className="bg-white px-1 py-0.5 rounded border border-[#E1E8ED]">localStorage</code> 中，直接在前端向官方 API 发起 HTTPS 请求，绝不会上传至任何中转后端，确保密钥绝对安全。
                </p>
              </div>
            </div>

            {/* Requirement 3: Confirm LLM Settings Modal Footer */}
            <div className="bg-[#FCFDFF] px-6 py-4 border-t border-[#E1E8ED] flex items-center justify-between">
              <span className="text-[11px] text-[#636E72]">
                当前选择: <strong>{modalModel === 'gemini-3-flash' ? 'Gemini 3 Flash' : 'DeepSeek-V4-Pro'}</strong>
              </span>

              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={() => setIsSettingsOpen(false)}
                  className="px-3.5 py-2 rounded-lg bg-[#F1F2F6] hover:bg-[#E1E8ED] text-xs font-semibold text-[#2D3436] transition cursor-pointer"
                >
                  取消
                </button>
                <button
                  type="button"
                  onClick={handleSaveSettings}
                  className="px-5 py-2 rounded-lg bg-[#0984E3] hover:bg-[#0767b1] text-xs font-bold text-white transition cursor-pointer flex items-center gap-1.5 shadow-md shadow-blue-100"
                >
                  {saveSuccessNotice ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-white" />
                      <span>已保存确认！</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>3. 确认大模型与保存设置</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
