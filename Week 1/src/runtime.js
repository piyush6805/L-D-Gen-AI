import 'dotenv/config';
import { ChatOpenAI } from '@langchain/openai';
import { createAgent } from 'langchain';
import { tool } from '@langchain/core/tools';
import { tavily } from '@tavily/core';
import { z } from 'zod';

export const nonBlank = z.string().trim().min(1);
export const promptSchema = z.object({ prompt: nonBlank });

let model;
export function getModel() {
  if (!model) {
    const apiKey = process.env.AICREDITS_API_KEY;
    const baseURL = process.env.AICREDITS_BASE_URL;
    if (!apiKey || !baseURL) throw new Error('AICredits is not configured');
    model = new ChatOpenAI({
      apiKey,
      configuration: { baseURL },
      model: process.env.AICREDITS_MODEL || 'openai/gpt-6-luna',
      temperature: 0.2,
      maxRetries: 1,
    });
  }
  return model;
}

export function textContent(message) {
  if (typeof message?.content === 'string') return message.content.trim();
  if (Array.isArray(message?.content)) {
    return message.content.filter(part => part?.type === 'text')
      .map(part => part.text ?? '').join('\n').trim();
  }
  return '';
}

export function finalAgentText(result) {
  const last = result?.messages?.at(-1);
  const type = last?._getType?.() ?? last?.type;
  if (type !== 'ai' || last.tool_calls?.length) throw new Error('Missing final AI message');
  const text = textContent(last);
  if (!text) throw new Error('Empty AI message');
  return text;
}

export function toolMessages(result, name) {
  return (result?.messages ?? []).filter(message =>
    (message._getType?.() ?? message.type) === 'tool' && (!name || message.name === name));
}

// Only allow links that appeared in the actual search results.
export function verifySearchLinks(text, result) {
  const urls = new Set();
  for (const message of toolMessages(result, 'tavily_search')) {
    try {
      const data = JSON.parse(textContent(message));
      for (const item of data.results ?? []) if (item.url) urls.add(item.url);
    } catch { /* A failed search provides no evidence. */ }
  }
  const cited = text.match(/https?:\/\/[^\s<>"')\]]+/g) ?? [];
  if (cited.some(url => !urls.has(url.replace(/[.,;:!?]+$/, '')))) {
    throw new Error('Response contains an unverified source URL');
  }
  return urls;
}

export function cleanSearchLinks(text, result) {
  const urls = verifySearchLinks('', result);
  const allowed = url => urls.has(url.replace(/[.,;:!?]+$/, ''));
  const cleaned = text
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, (whole, label, url) => allowed(url) ? whole : label)
    .replace(/https?:\/\/[^\s<>"')\]]+/g, url => allowed(url) ? url : '');
  return { text: cleaned, urls };
}

export function makeAgent(systemPrompt, tools) {
  return createAgent({ model: getModel(), tools, systemPrompt });
}

export async function invokeAgent(agent, data) {
  return agent.invoke(
    { messages: [{ role: 'user', content: JSON.stringify(data) }] },
    { recursionLimit: 18 },
  );
}

// The callback runs only when LangChain actually executes the tool.
export function loggedTool(name, description, schema, execute) {
  return tool(async input => {
    console.info('[tool]', name, JSON.stringify(input));
    return JSON.stringify(await execute(input));
  }, { name, description, schema });
}

export function makeSearchTool() {
  let search;
  return loggedTool('tavily_search', 'Search the web for current public evidence. Input a focused search query.',
    z.object({ query: nonBlank }), async ({ query }) => {
      const key = process.env.TAVILY_API_KEY;
      if (!key) return { error: 'Search is not configured.' };
      try {
        search ??= tavily({ apiKey: key });
        const result = await search.search(query, { maxResults: 5, searchDepth: 'advanced' });
        return { results: (result.results ?? []).map(({ title, url, content }) => ({ title, url, content })) };
      } catch {
        return { error: 'Search failed or returned no results.' };
      }
    });
}

// Validate before creating or invoking any model or tool.
export function endpoint(app, path, schema, handler) {
  app.post(path, async (req, res) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid request fields.' });
    try {
      const response = await handler(parsed.data);
      if (typeof response !== 'string' || !response.trim()) throw new Error('Empty response');
      return res.json({ response: response.trim() });
    } catch (error) {
      const known = ['Search was not executed', 'Response contains an unverified source URL',
        'No policy lookup', 'No expense tool executed', 'Missing final AI message', 'Empty AI message', 'Empty response'];
      console.error('[upstream]', path, known.includes(error?.message)
        ? error.message : error?.status ?? error?.code ?? error?.name ?? 'Error');
      return res.status(502).json({ error: 'Unable to complete the request right now.' });
    }
  });
}

export function installErrors(app) {
  app.use((error, req, res, next) => {
    if (error?.type === 'entity.too.large') return res.status(413).json({ error: 'Request body is too large.' });
    if (error instanceof SyntaxError && 'body' in error) return res.status(400).json({ error: 'Invalid JSON.' });
    return res.status(500).json({ error: 'Internal server error.' });
  });
}
