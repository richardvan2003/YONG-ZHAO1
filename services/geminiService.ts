
import { GoogleGenAI, Type } from "@google/genai";
import { SYSTEM_INSTRUCTION, TRADING_APHORISMS } from "../constants";
import { ImageFile, ReportLanguage, StructuredAnalysisData } from "../types";

const LANGUAGE_PROMPTS: Record<ReportLanguage, string> = {
  'zh-TW': '使用繁體中文。嚴格執行 TREND ANALYSIS 模式。禁止中英重複定義。',
  'zh-CN': '使用简体中文。严格执行 TREND ANALYSIS 模式。禁止中英重复定义。',
  'en': 'Use English. Strictly follow the TREND ANALYSIS pattern.',
  'es': 'Use español.',
  'ja': '日本語。',
  'ko': '한국어。'
};

export const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const base64String = (reader.result as string).split(',')[1];
      resolve(base64String);
    };
    reader.onerror = (error) => reject(error);
  });
};

export const extractMarketDataFromImages = async (images: ImageFile[]): Promise<Partial<StructuredAnalysisData>> => {
  if (images.length === 0) return {};
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const imageParts = images.map(img => ({ inlineData: { mimeType: img.mimeType, data: img.base64 } }));
    
    const extractionPrompt = `
作為做市商終端專家，從截圖中提取 SPX 市場數據。
提取目標：Spot Price, Zero Gamma, Drive Point, Major Wall, Flip Point, Delta Flow。
特別關注：K線形態趨勢、週期位置、日內高低點數值。
只返回 JSON。
`;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: { parts: [ ...imageParts, { text: extractionPrompt } ] },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            spot_price: { type: Type.STRING },
            zero_gamma: { type: Type.STRING },
            drive_point: { type: Type.STRING },
            call_wall: { type: Type.STRING },
            put_wall: { type: Type.STRING },
            flip_point: { type: Type.STRING },
            visual_k_trend: { type: Type.STRING },
            delta_flow_snapshot: {
              type: Type.OBJECT,
              properties: {
                m1: { type: Type.STRING }, m3: { type: Type.STRING }, m5: { type: Type.STRING }, m15: { type: Type.STRING }
              }
            }
          }
        }
      }
    });

    const parsed = response.text ? JSON.parse(response.text) : {};
    Object.keys(parsed).forEach(key => { if (parsed[key] === "null" || parsed[key] === null) delete parsed[key]; });
    return parsed;
  } catch (error) {
    console.error("OCR 提取失敗:", error);
    return {};
  }
};

export const analyzeGexChart = async (
  images: ImageFile[], 
  userPrompt: string = "",
  language: ReportLanguage = 'zh-TW',
  ocrData?: Partial<StructuredAnalysisData>
): Promise<string> => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const langInstruction = LANGUAGE_PROMPTS[language];
    const randomAphorism = TRADING_APHORISMS[Math.floor(Math.random() * TRADING_APHORISMS.length)];
    
    const sessionInfo = `[TIMESTAMP: ${new Date().toISOString()}]`;

    const context = `
${sessionInfo}
[SPX 實時數據鏈路 - 做市商終端]
- 現價: ${ocrData?.spot_price || "N/A"}
- GEX 結構: 0G(${ocrData?.zero_gamma || "N/A"}), Drive(${ocrData?.drive_point || "N/A"}), Wall(${ocrData?.call_wall || "N/A"}), Flip(${ocrData?.flip_point || "N/A"})
- 資金流 (Tide): 1m(${ocrData?.delta_flow_snapshot?.m1 || "N/A"}), 5m(${ocrData?.delta_flow_snapshot?.m5 || "N/A"})
- 視覺分析目標: K線趨勢、週期位置、日內高低點、VIX 波動率、Delta 流向、期貨大單/Darkpool 異常。
`;

    const promptText = `
${langInstruction}
${context}

[戰略評估指令]
market maker的决策交易员，对视觉监控数据进行细致分析和评估，特别是K线的交易趋势和周期变化，你做出深度思考，并对Odte, 1DTE，Vix 波动率，Delta ，以及期货市场的大单，darkpool等进行综合评估考虑，用MM的角度做出综合评估和决策，抓住重点异常变化，依據日内高点变化，當前流動性和資金流與 GEX 結構之協同狀態（Gamma 的 Drive ，Wall和 Flip 点位的变化），抓住SPX日内期权交易的重大异常变化，依据日内高低点变化，当前流动性和资金流与 GEX 结构之协同状态（Gamma 的 Drive ，Wall和 Flip 点位的变化），进行高胜率高盈亏比的对冲交易设计（做市商视角）高胜率高盈亏比的对冲交易设计，（MM视角）的对冲策略，并输出精简报告。

5. **JSON 規範**：在報告後附帶一個 \`\`\`json 區塊，必須包含 spot_price, zero_gamma, call_wall, put_wall, drive_point, flip_point, market_tone, contrarian_status, anti_harvest_alert (包含 triggered, severity, conditions 數組, mm_counter_strategies 數組, logic_desc), gamma_drive_zone (包含 start_price, end_price, intensity, description), strategies。
6. **語言優化**：預設中文，禁止中英定義重複。
> ${randomAphorism}
`;

    const imageParts = images.map(img => ({ inlineData: { mimeType: img.mimeType, data: img.base64 } }));
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        temperature: 0.1,
      },
      contents: { parts: [...imageParts, { text: promptText }] }
    });

    return response.text ? response.text.trim() : "SPX 鏈路異常。";
  } catch (error) {
    console.error("MM Analysis Failure:", error);
    throw error;
  }
};

export const parseGeminiResponse = (rawText: string): { markdown: string; data: StructuredAnalysisData | null } => {
  const jsonRegex = /```json\n([\s\S]*?)\n```/;
  const match = rawText.match(jsonRegex);
  if (match && match[1]) {
    try {
      const data = JSON.parse(match[1]) as StructuredAnalysisData;
      return { markdown: rawText.replace(match[0], '').trim(), data };
    } catch (e) {
      return { markdown: rawText, data: null };
    }
  }
  return { markdown: rawText, data: null };
};
