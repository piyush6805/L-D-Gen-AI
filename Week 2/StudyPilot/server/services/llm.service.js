import 'dotenv/config';
import { ChatOpenAI } from '@langchain/openai';
import { HttpError } from '../utils/http.js';

let model;
export async function generateText(system, data) {
  try {
    const apiKey = process.env.AICREDITS_API_KEY;
    const baseURL = process.env.AICREDITS_BASE_URL;
    if (!apiKey || !baseURL) throw new Error('Provider not configured');
    model ??= new ChatOpenAI({
      apiKey, configuration: { baseURL }, model: process.env.AICREDITS_MODEL || 'openai/gpt-6-luna',
      temperature: 0.2, maxRetries: 1,
    });
    const result = await model.invoke([
      { role: 'system', content: system },
      { role: 'user', content: JSON.stringify(data) },
    ]);
    const text = typeof result.content === 'string' ? result.content.trim() : '';
    if (!text) throw new Error('Empty response');
    console.info('[ai] generation completed');
    return text;
  } catch {
    throw new HttpError(502, 'AI generation failed. Please try again.');
  }
}
export const llm = {
  async invoke(messages) {
    const system = messages.filter(m => m.role === 'system').map(m => m.content).join('\n');
    return { text: await generateText(system, messages.filter(m => m.role !== 'system')) };
  },
};
