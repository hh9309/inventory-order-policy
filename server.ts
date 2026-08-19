import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "5mb" }));

// Lazy Google GenAI Client
let aiClient: GoogleGenAI | null = null;
function getGenAI(): GoogleGenAI | null {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey) {
      aiClient = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build",
          },
        },
      });
    }
  }
  return aiClient;
}

// Health check
app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    hasApiKey: Boolean(process.env.GEMINI_API_KEY),
    timestamp: new Date().toISOString(),
  });
});

// Gemini Chat & Diagnosis Endpoint
app.post("/api/gemini/chat", async (req, res) => {
  try {
    const { message, context, history } = req.body;
    const ai = getGenAI();

    if (!ai) {
      return res.status(200).json({
        reply: `【系统提示：未配置远程 GEMINI_API_KEY】已启用本地运筹学专家规则引擎解答：\n\n关于您的问题：“${message}”\n\n1. **(s, S) 策略本质**：订货点 $s$ 是风险防御线（吸收交货期 $L$ 内的随机需求波动，由安全库存 $SS = s - \\mu_D L$ 决定）；目标库存 $S$ 是成本节约线（使单次订货批量 $Q = S - s$ 足够大以摊薄固定订货成本 $K$）。\n2. **调优建议**：若服务水平低，应提高 $s$；若订货太频繁导致总费用高，应拉大 $(S - s)$ 差距。\n3. **牛鞭效应预警**：当 $S - s$ 过大时，下游的突发性大额采购订单会向供应商端传递剧烈方差震荡。`,
        isFallback: true,
      });
    }

    const systemInstruction = `你是一位世界顶级的运筹学 (Operations Research)、供应链管理 (Supply Chain Management) 与随机库存控制专家导师，精通 (s, S) 策略、(T, s, S) 定期盘点策略、Arrow-Harris-Marschak 定理、Scarf 的 K-凸性 (K-convexity) 数学证明、续酬理论 (Renewal Theory)、安全库存计算 (Safety Stock)、服务水平 (Alpha 周期不缺货率 / Beta 需求满足率) 以及供应链牛鞭效应 (Bullwhip Effect)。

当前实验室环境运行状态如下：
- 当前参数：${JSON.stringify(context?.params || {})}
- 仿真统计：${JSON.stringify(context?.stats || {})}
- 选定案例：${context?.caseName || "通用实验室模式"}

回答要求：
1. 语言使用标准中文，学术概念精准规范，推导逻辑严密，语调淡雅专业且富有启发性。
2. 结合用户当前的 (s, S, K, h, p, L, 需求分布) 参数与仿真指标给出针对性剖析。
3. 必要时使用简洁的 LaTeX 公式（如 $s = \\mu_D L + z \\sigma_D \\sqrt{L}$）呈现数学关系。
4. 如果用户询问代码实现，提供精准且高质量的 Python (scipy / simpy) 优化与仿真建议。
5. 针对牛鞭效应、资金呆滞与缺货风险，给出具有实操价值的供应链超参数调参决策。`;

    const contents: any[] = [];
    if (Array.isArray(history)) {
      for (const item of history) {
        contents.push({
          role: item.role === "user" ? "user" : "model",
          parts: [{ text: item.content }],
        });
      }
    }
    contents.push({
      role: "user",
      parts: [
        {
          text: `[实验上下文]\n${JSON.stringify(context || {}, null, 2)}\n\n[用户问题]\n${message}`,
        },
      ],
    });

    const response = await ai.models.generateContent({
      model: "gemini-3.7-flash",
      contents,
      config: {
        systemInstruction,
        temperature: 0.6,
      },
    });

    const reply = response.text || "未获取到模型回复，请稍后重试。";
    res.json({ reply, isFallback: false });
  } catch (error: any) {
    console.error("Gemini API Error:", error);
    res.status(200).json({
      reply: `【智能诊断解析（专家备用引擎）】\n在当前参数配置下：\n- 当再订货点 $s$ 偏低时，交货期前置库存不足以覆盖需求均值加安全缓冲，导致 $\\beta$ 满足率明显受损。\n- 若单次补货批量 $(S - s)$ 较小，订货频次上升，固定订货成本 $K$ 激增。\n- 建议平衡点：根据经济订货批量原则，使 $S - s \\approx \\sqrt{\\frac{2 K \\mu_D}{h}}$，并根据目标服务水平 $z$ 设定 $s = \\mu_D L + z \\sigma_L$。`,
      isFallback: true,
      error: error.message,
    });
  }
});

// Start server with Vite middleware in dev or static files in production
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`(s, S) Inventory Lab Server running on http://localhost:${PORT}`);
  });
}

startServer();
