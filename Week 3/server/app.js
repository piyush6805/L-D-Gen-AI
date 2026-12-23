import express from 'express';
import { createMemoryStore, createTurnQueue } from './milestones/memory.js';
import { persistentStore } from './services/persistent.js';
import { invokeTutor, modelMessages, turnMessages } from './services/tutor.js';

const validId = id => typeof id === 'string' && /^[a-zA-Z0-9_-]{1,100}$/.test(id);
const validPrompt = p => typeof p === 'string' && p.trim().length > 0 && p.trim().length <= 15000;
export function createApp({ invoke = invokeTutor, database = persistentStore } = {}) {
  const app = express(), memory = createMemoryStore(), ramQueue = createTurnQueue(), dbQueue = createTurnQueue();
  app.use(express.json({ limit: '32kb' }));
  app.use((req, res, next) => {
    const origin = req.headers.origin;
    if (origin && origin === (process.env.CLIENT_ORIGIN || 'http://localhost:5174')) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,DELETE,OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    }
    if (req.method === 'OPTIONS') return res.sendStatus(204);
    next();
  });
  app.get('/', (req, res) => res.json({ status: 'ok' }));
  function chat(store, queue) {
    return async (req, res) => {
      const { conversationId, prompt } = req.body || {};
      if (!validId(conversationId) || !validPrompt(prompt)) return res.status(400).json({ error: 'Invalid conversation ID or prompt.' });
      return queue(conversationId, async () => {
        const history = await store.history(conversationId);
        let response;
        try { response = await invoke(modelMessages(history, prompt.trim())); }
        catch { return res.status(502).json({ error: 'Tutor generation failed.' }); }
        if (typeof response !== 'string' || !response.trim()) return res.status(502).json({ error: 'Tutor returned an empty response.' });
        await store.append(conversationId, turnMessages(prompt.trim(), response.trim()));
        return res.json({ conversationId, response: response.trim() });
      });
    };
  }
  app.post('/api/tutor/chat', chat(memory, ramQueue));
  app.delete('/api/tutor/conversations/:id', async (req, res) => {
    if (!validId(req.params.id)) return res.status(400).json({ error: 'Invalid conversation ID.' });
    await ramQueue(req.params.id, () => memory.clear(req.params.id));
    return res.status(204).end();
  });
  app.post('/api/ai/chat', chat(database, dbQueue));
  app.get('/api/conversations', async (req, res) => res.json(await database.list()));
  app.get('/api/conversations/:id/messages', async (req, res) => {
    if (!validId(req.params.id)) return res.status(400).json({ error: 'Invalid conversation ID.' });
    if (!await database.exists(req.params.id)) return res.status(404).json({ error: 'Conversation not found.' });
    return res.json({ conversationId: req.params.id, messages: await database.history(req.params.id) });
  });
  app.use((err, req, res, next) => {
    if (err instanceof SyntaxError || err?.type === 'entity.too.large') return res.status(400).json({ error: 'Invalid JSON request.' });
    console.error('[database or server]', err.name);
    return res.status(500).json({ error: 'Database or server error.' });
  });
  return app;
}
