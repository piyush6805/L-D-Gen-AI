import 'dotenv/config';
import OpenAI from 'openai';

const apiKey = process.env.AICREDITS_API_KEY;
const baseURL = process.env.AICREDITS_BASE_URL;
if (!apiKey || !baseURL) {
  console.error('Set AICREDITS_API_KEY and AICREDITS_BASE_URL locally.');
  process.exitCode = 1;
} else {
  try {
    const client = new OpenAI({ apiKey, baseURL, maxRetries: 1 });
    const result = await client.chat.completions.create({
      model: process.env.AICREDITS_MODEL || 'openai/gpt-6-luna',
      messages: [{ role: 'user', content: 'Reply with OK.' }],
    });
    if (!result.choices[0]?.message?.content?.trim()) throw new Error('Empty response');
    console.log('AICredits connectivity succeeded.');
  } catch (error) {
    console.error('AICredits connectivity failed. Status:', error?.status ?? error?.name ?? 'unknown');
    process.exitCode = 1;
  }
}
