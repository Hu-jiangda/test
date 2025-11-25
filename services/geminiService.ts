
import { GoogleGenAI } from "@google/genai";
import { InventoryItem } from '../types';

export const analyzeInventory = async (inventory: InventoryItem[], language: 'zh' | 'en'): Promise<string> => {
  try {
    const apiKey = process.env.API_KEY;
    if (!apiKey) throw new Error("未找到 API Key");

    const ai = new GoogleGenAI({ apiKey });
    
    // 为提示词准备数据摘要
    const dataSummary = JSON.stringify(inventory.map(i => ({
      name: i.name,
      qty: i.quantity,
      cat: i.category
    })));

    const prompt = language === 'zh' 
      ? `作为一位专业的仓库管理专家，请分析以下库存数据 (JSON格式)。请指出任何异常（如库存过低或过高），并给出3条简短的优化建议。不要使用Markdown格式，直接返回纯文本。数据: ${dataSummary}`
      : `As a warehouse management expert, analyze the following inventory data (JSON). Identify anomalies (low/high stock) and provide 3 short optimization tips. Return plain text only. Data: ${dataSummary}`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    return response.text || "无法获取分析结果。";
  } catch (error) {
    console.error("Gemini 分析错误:", error);
    return language === 'zh' ? "AI分析服务暂时不可用。" : "AI Analysis temporarily unavailable.";
  }
};