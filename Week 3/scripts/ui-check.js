import 'dotenv/config';
import 'dotenv/config';
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import mongoose from 'mongoose';
import { Conversation, Message } from '../server/models/conversation.js';

const uri = new URL(process.env.MONGO_URI);
if (!['localhost', '127.0.0.1'].includes(uri.hostname)) throw new Error('Use local MongoDB.');
uri.pathname = '/ld_gen_ai_week3_ui_test';
const children = [], ids = new Set(), requests = [], checks = [];
const env = { ...process.env, MONGO_URI: uri.toString(), PORT: '18017', VITE_API_TARGET: 'http://127.0.0.1:18017' };
function start(args) {
  const child = spawn(process.execPath, args, { env, stdio: ['ignore', 'pipe', 'pipe'] });
  child.stdout.resume(); child.stderr.resume(); children.push(child);
}
async function ready(url) {
  for (let i = 0; i < 100; i++) {
    try { if ((await fetch(url)).ok) return; } catch {}
    await new Promise(r => setTimeout(r, 200));
  }
  throw new Error('Server did not start.');
}
let browser, passed = false;
try {
  await mongoose.connect(uri.toString());
  start(['server/index.js']);
  start(['node_modules/vite/bin/vite.js', '--config', 'client/vite.config.js', '--port', '5175']);
  await Promise.all([ready('http://127.0.0.1:18017/'), ready('http://localhost:5175/')]);
  browser = await chromium.launch({ executablePath: process.env.CHROME_PATH ||
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: true });
  const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
  page.setDefaultTimeout(60000);
  page.on('request', req => {
    if (req.method() === 'POST' && /\/api\/(tutor|ai)\/chat$/.test(req.url())) {
      const data = req.postDataJSON(); ids.add(data.conversationId);
      requests.push({ endpoint: new URL(req.url()).pathname, conversationId: data.conversationId, prompt: data.prompt });
    }
  });
  await mkdir('evidence/screenshots', { recursive: true });
  await page.goto('http://localhost:5175');
  assert.equal(await page.getByRole('button', { name: 'Send', exact: true }).isDisabled(), true);
  checks.push('Empty input cannot be sent');
  async function send(prompt) {
    const before = await page.locator('article.assistant').count();
    await page.getByLabel('Message').fill(prompt);
    await page.getByRole('button', { name: 'Send', exact: true }).click();
    await page.locator('article.assistant').nth(before).waitFor();
  }
  const a = 'My preferred language is JavaScript. ' + randomUUID().slice(0, 8);
  const b = 'My preferred language is Python. ' + randomUUID().slice(0, 8);
  await send(a);
  await page.getByRole('button', { name: 'New chat' }).click();
  await send(b);
  await send('Which language did I prefer?');
  assert.match(await page.locator('article.assistant').last().innerText(), /python/i);
  checks.push('New chat uses a separate ID and recalls its own language');
  await page.getByRole('button', { name: a, exact: true }).click();
  await page.route('**/api/tutor/chat', async route => {
    await new Promise(resolve => setTimeout(resolve, 800)); await route.continue();
  });
  const sending = send('Which language did I prefer?');
  await page.getByRole('button', { name: 'Thinking…' }).waitFor();
  assert.equal(await page.getByRole('button', { name: b, exact: true }).isDisabled(), true);
  await sending;
  await page.unroute('**/api/tutor/chat');
  assert.equal(requests[0].conversationId, requests[3].conversationId);
  assert.equal(requests[1].conversationId, requests[2].conversationId);
  assert.notEqual(requests[0].conversationId, requests[1].conversationId);
  assert.match(await page.locator('article.assistant').last().innerText(), /javascript/i);
  checks.push('Switching restores the original transcript and ID', 'Switching is disabled during a request');
  await page.getByRole('button', { name: b, exact: true }).click();
  assert.match(await page.locator('article.user').first().innerText(), /Python/i);
  await page.getByRole('button', { name: a, exact: true }).click();
  await page.screenshot({ path: 'evidence/screenshots/02-map-chat.png', fullPage: true });
  await page.route('**/api/tutor/chat', route => route.fulfill({
    status: 502, contentType: 'application/json', body: JSON.stringify({ error: 'Tutor generation failed.' }),
  }));
  await page.getByLabel('Message').fill('Simulated failure');
  await page.getByRole('button', { name: 'Send', exact: true }).click();
  await page.getByRole('alert').waitFor();
  assert.equal(await page.locator('article.assistant').count(), 2);
  checks.push('A 502 displays an error without an assistant reply');
  await page.unroute('**/api/tutor/chat');
  await page.reload();
  assert.equal(await page.locator('article.assistant').count(), 0);
  checks.push('Map chat list resets on refresh');
  await page.getByRole('button', { name: 'Persistent history' }).click();
  const saved = 'Explain closures with a small example. ' + randomUUID().slice(0, 8);
  await send(saved);
  await page.reload();
  await page.getByRole('button', { name: 'Persistent history' }).click();
  await page.getByRole('button', { name: saved, exact: true }).click();
  await page.locator('article.assistant').first().waitFor();
  checks.push('Persistent chat reopens after refresh');
  await page.screenshot({ path: 'evidence/screenshots/03-persistent-chat.png', fullPage: true });
  passed = true;
  console.log('Browser checks passed.');
} finally {
  await browser?.close();
  for (const child of children) child.kill();
  if (mongoose.connection.readyState === 1) {
    await Message.deleteMany({ conversationId: { $in: [...ids] } });
    await Conversation.deleteMany({ _id: { $in: [...ids] } });
    await mongoose.disconnect();
  }
  await mkdir('evidence', { recursive: true });
  await writeFile('evidence/browser-check.json', JSON.stringify({ passed, checks, requests }, null, 2) + '\n');
}
