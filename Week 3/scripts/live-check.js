import 'dotenv/config';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import mongoose from 'mongoose';
import { Conversation, Message } from '../server/models/conversation.js';

const uri = new URL(process.env.MONGO_URI);
if (!['localhost', '127.0.0.1'].includes(uri.hostname)) throw new Error('Use local MongoDB for live checks.');
uri.pathname = '/ld_gen_ai_week3_test';
const prefix = 'check-' + randomUUID(), ids = [prefix + '-A', prefix + '-B'];
const children = [], results = [];
let passed = false;
function start(port, extra = {}) {
  const child = spawn(process.execPath, ['server/index.js'], {
    env: { ...process.env, MONGO_URI: uri.toString(), PORT: String(port), ...extra },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  child.stdout.resume(); child.stderr.resume(); children.push(child); return child;
}
async function stop(child) {
  if (child.exitCode !== null || child.signalCode) return;
  await new Promise(resolve => { child.once('exit', resolve); child.kill(); });
}
async function ready(port) {
  for (let i = 0; i < 100; i++) {
    try { if ((await fetch('http://127.0.0.1:' + port + '/')).ok) return; } catch {}
    await new Promise(resolve => setTimeout(resolve, 200));
  }
  throw new Error('Server did not start.');
}
async function call(group, port, method, path, body, status) {
  const res = await fetch('http://127.0.0.1:' + port + '/api' + path, {
    method, headers: { 'content-type': 'application/json' }, ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const data = res.status === 204 ? null : await res.json();
  // The list endpoint can contain other local conversations. Keep only test records.
  const safe = path === '/conversations' && Array.isArray(data) ? data.filter(x => ids.includes(x.id)) : data;
  results.push({ group, method, path, request: body, status: res.status, response: safe });
  console.log(group, method, path, res.status);
  assert.equal(res.status, status);
  return data;
}
async function chat(group, port, path, id, prompt, status = 200) {
  return call(group, port, 'POST', path, { conversationId: id, prompt }, status);
}
try {
  await mongoose.connect(uri.toString());
  let server = start(18007);
  await ready(18007);
  await chat('01', 18007, '/tutor/chat', ids[0], 'My preferred language is JavaScript.');
  await chat('01', 18007, '/tutor/chat', ids[1], 'My preferred language is Python.');
  assert.match((await chat('01', 18007, '/tutor/chat', ids[0], 'Which language did I prefer?')).response, /javascript/i);
  assert.match((await chat('01', 18007, '/tutor/chat', ids[1], 'Which language did I prefer?')).response, /python/i);
  await call('01', 18007, 'DELETE', '/tutor/conversations/' + ids[0], undefined, 204);
  const cleared = await chat('01', 18007, '/tutor/chat', ids[0], 'Which language did I prefer?');
  assert.doesNotMatch(cleared.response, /JavaScript|Python/i);
  assert.match((await chat('01', 18007, '/tutor/chat', ids[1], 'Which language did I prefer?')).response, /python/i);
  await chat('01', 18007, '/tutor/chat', 'bad id', 'Hi', 400);
  await chat('01', 18007, '/tutor/chat', ids[0], ' ', 400);

  await chat('03', 18007, '/ai/chat', ids[0], 'My preferred language is JavaScript.');
  await chat('03', 18007, '/ai/chat', ids[1], 'My preferred language is Python.');
  assert.equal(await Message.countDocuments({ conversationId: ids[0] }), 2);
  assert.equal(await Conversation.countDocuments({ _id: ids[0] }), 1);
  await stop(server);
  server = start(18007);
  await ready(18007);
  const ramAfterRestart = await chat('01', 18007, '/tutor/chat', ids[1], 'Which language did I prefer?');
  assert.doesNotMatch(ramAfterRestart.response, /Python/i);
  assert.match((await chat('03', 18007, '/ai/chat', ids[0], 'Which language did I prefer?')).response, /javascript/i);
  assert.equal(await Message.countDocuments({ conversationId: ids[0] }), 4);
  const history = await call('03', 18007, 'GET', '/conversations/' + ids[0] + '/messages', undefined, 200);
  assert.deepEqual(history.messages.map(m => m.role), ['user', 'assistant', 'user', 'assistant']);
  const list = await call('03', 18007, 'GET', '/conversations', undefined, 200);
  assert.equal(list.find(x => x.id === ids[0]).title, 'My preferred language is JavaScript.');
  assert.ok(new Date(list.find(x => x.id === ids[0]).updatedAt) >= new Date(list.find(x => x.id === ids[1]).updatedAt));
  await call('03', 18007, 'GET', '/conversations/unknown/messages', undefined, 404);
  await call('03', 18007, 'GET', '/conversations/bad%20id/messages', undefined, 400);

  start(18008, { AICREDITS_API_KEY: '' }); await ready(18008);
  await chat('01', 18008, '/tutor/chat', ids[0], 'Fail safely', 502);
  await chat('03', 18008, '/ai/chat', ids[0], 'Fail safely', 502);
  assert.equal(await Message.countDocuments({ conversationId: ids[0] }), 4);
  start(18009, { MONGO_URI: 'mongodb://127.0.0.1:1/unavailable' }); await ready(18009);
  await call('03', 18009, 'GET', '/conversations', undefined, 500);
  passed = true;
} finally {
  await Promise.all(children.map(stop));
  if (mongoose.connection.readyState === 1) {
    await Message.deleteMany({ conversationId: { $in: ids } });
    await Conversation.deleteMany({ _id: { $in: ids } });
    await mongoose.disconnect();
  }
  await mkdir('evidence', { recursive: true });
  await writeFile('evidence/live-results.json', JSON.stringify({ passed, results }, null, 2) + '\n');
}
