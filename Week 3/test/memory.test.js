import test from 'node:test';
import assert from 'node:assert/strict';
import { createMemoryStore, createSharedArrayDemo, statelessHistory, createTurnQueue } from '../server/milestones/memory.js';
import { createApp } from '../server/app.js';
import { modelMessages, turnMessages } from '../server/services/tutor.js';

async function withApp(options, run) {
  const server = createApp(options).listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  const base = 'http://127.0.0.1:' + server.address().port;
  const call = async (path, method, body) => {
    const res = await fetch(base + path, { method, headers: { 'content-type': 'application/json' },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
    return { status: res.status, body: res.status === 204 ? null : await res.json() };
  };
  try { await run(call); } finally { await new Promise(resolve => server.close(resolve)); }
}

test('stateless and shared array stages expose the difference', () => {
  assert.deepEqual(statelessHistory(), []);
  const shared = createSharedArrayDemo();
  shared.append(turnMessages('A prefers JavaScript', 'Noted'));
  assert.equal(shared.history()[0].content, 'A prefers JavaScript');
  assert.equal(modelMessages(shared.history(), 'B question').length, 4);
});
test('Map histories are isolated, copied and cleared individually', async () => {
  const store = createMemoryStore();
  await store.append('A', turnMessages('JavaScript', 'Noted'));
  await store.append('B', turnMessages('Python', 'Noted'));
  const copy = await store.history('A'); copy.pop();
  assert.equal((await store.history('A')).length, 2);
  await store.clear('A');
  assert.deepEqual(await store.history('A'), []);
  assert.equal((await store.history('B'))[0].content, 'Python');
  assert.deepEqual(await createMemoryStore().history('B'), []);
});
test('same-ID work is serialized and failures release the queue', async () => {
  const queue = createTurnQueue(), order = [];
  const first = queue('A', async () => { order.push(1); throw new Error('failed'); });
  const second = queue('A', async () => { order.push(2); });
  await assert.rejects(first); await second; assert.deepEqual(order, [1, 2]);
});
test('chat sends ordered context once, isolates IDs and stores only successful turns', async () => {
  const calls = [];
  await withApp({ invoke: async messages => {
    calls.push(messages);
    if (messages.at(-1).content === 'fail') throw new Error('provider');
    if (messages.at(-1).content === 'empty') return ' ';
    return 'Tutor reply';
  } }, async call => {
    const send = (id, prompt) => call('/api/tutor/chat', 'POST', { conversationId: id, prompt });
    assert.equal((await send('A', 'JavaScript')).status, 200);
    assert.equal((await send('B', 'Python')).status, 200);
    assert.equal((await send('A', 'Which language?')).status, 200);
    assert.deepEqual(calls[2].slice(1).map(m => m.content), ['JavaScript', 'Tutor reply', 'Which language?']);
    assert.equal((await send('A', 'fail')).status, 502);
    assert.equal((await send('A', 'empty')).status, 502);
    await send('A', 'Again');
    assert.equal(calls.at(-1).length, 6);
    assert.equal((await call('/api/tutor/conversations/A', 'DELETE')).status, 204);
    await send('A', 'Fresh'); assert.equal(calls.at(-1).length, 2);
    await send('B', 'Again'); assert.equal(calls.at(-1)[1].content, 'Python');
    assert.equal((await send('bad id', 'Hello')).status, 400);
    assert.equal((await send('A', ' ')).status, 400);
  });
});
test('persistent failures remain distinct from provider failures', async () => {
  const database = { history: async () => { throw new Error('database'); },
    list: async () => { throw new Error('database'); }, exists: async () => false };
  await withApp({ database, invoke: async () => { throw new Error('provider'); } }, async call => {
    assert.equal((await call('/api/ai/chat', 'POST', { conversationId: 'A', prompt: 'Hi' })).status, 500);
    assert.equal((await call('/api/conversations', 'GET')).status, 500);
    assert.equal((await call('/api/conversations/A/messages', 'GET')).status, 404);
    assert.equal((await call('/api/conversations/bad%20id/messages', 'GET')).status, 400);
  });
});
