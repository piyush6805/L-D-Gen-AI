import { readFile, writeFile, mkdir, mkdtemp, rm, access } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const run = promisify(execFile);
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const evidence = JSON.parse(await readFile(join(root, 'evidence/live-results.json'), 'utf8'));
const candidates = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
];
let browser;
for (const path of candidates) {
  try { await access(path); browser = path; break; } catch {}
}
if (!browser) throw new Error('Install Edge or Chrome to generate screenshots.');
const output = join(root, 'evidence/screenshots');
await mkdir(output, { recursive: true });
const temp = await mkdtemp(join(tmpdir(), 'week1-evidence-'));
const escape = value => String(value).replace(/[&<>"']/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
try {
  for (const id of ['01', '02', '03', '04', '05', '06']) {
    const rows = evidence.filter(item => item.assignment === id);
    if (!rows.length) continue;
    const cards = rows.map((item, index) => '<article><h2>Request ' + (index + 1) +
      ' · HTTP ' + item.status + '</h2><pre>' + escape(JSON.stringify(item.request)) +
      '</pre><p>' + escape(String(item.response.response ?? JSON.stringify(item.response)).slice(0, 650)) +
      '</p><small>' + escape((item.toolLog ?? []).join(' | ')) + '</small></article>').join('');
    const html = '<!doctype html><meta charset="utf-8"><style>body{font:17px Segoe UI,sans-serif;background:#eef2f6;color:#172536;margin:32px}h1{font-size:30px}article{background:white;border:1px solid #cbd5e1;border-radius:8px;padding:14px 20px;margin:12px 0}h2{font-size:20px;margin:0 0 8px}pre,p,small{white-space:pre-wrap;overflow-wrap:anywhere}pre{font-size:14px;color:#345}p{margin:8px 0}small{color:#456}</style><h1>Week 1 · Assignment ' +
      id + '</h1><p>Live endpoint responses · excerpts. Full responses are in live-results.json.</p>' + cards;
    const file = join(temp, id + '.html');
    await writeFile(file, html);
    await run(browser, ['--headless', '--disable-gpu', '--hide-scrollbars',
      '--user-data-dir=' + join(temp, 'profile-' + id), '--window-size=1400,4200',
      '--screenshot=' + join(output, id + '.png'), pathToFileURL(file).href],
    { windowsHide: true, timeout: 60000 });
    console.log('Saved screenshot', id);
  }
} finally {
  if (dirname(temp) === tmpdir() && temp.startsWith(join(tmpdir(), 'week1-evidence-'))) {
    await rm(temp, { recursive: true, force: true }).catch(() => {});
  }
}
