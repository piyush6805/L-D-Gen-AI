// Assignment 01. The first two helpers are for the synthetic trace only.
export function statelessHistory() { return []; }
export function createSharedArrayDemo() {
  const messages = [];
  return { history: () => [...messages], append: pair => messages.push(...pair) };
}
export function createMemoryStore() {
  const conversations = new Map();
  return {
    async history(id) { return [...(conversations.get(id) || [])]; },
    async append(id, pair) { conversations.set(id, [...(conversations.get(id) || []), ...pair]); },
    async clear(id) { conversations.delete(id); },
  };
}

// Serialize turns for the same ID in this process. Different IDs can proceed independently.
export function createTurnQueue() {
  const pending = new Map();
  return async (id, work) => {
    const prior = pending.get(id) || Promise.resolve();
    const next = prior.catch(() => {}).then(work);
    pending.set(id, next);
    try { return await next; } finally { if (pending.get(id) === next) pending.delete(id); }
  };
}
