import 'dotenv/config';
import { mkdir, writeFile } from 'node:fs/promises';
import { statelessHistory, createSharedArrayDemo, createMemoryStore } from '../server/milestones/memory.js';
import { modelMessages, turnMessages, invokeTutor } from '../server/services/tutor.js';

// Only fixed synthetic prompts are used in this demonstration.
const evidence = [];
async function run(stage, history, prompt) {
  const messages = modelMessages(history, prompt);
  const response = await invokeTutor(messages);
  evidence.push({ stage, modelInput: messages, response });
  return turnMessages(prompt, response);
}
await run('stateless first', statelessHistory(), 'My preferred language is JavaScript.');
await run('stateless follow-up', statelessHistory(), 'Which language did I prefer?');
const shared = createSharedArrayDemo();
shared.append(await run('shared array A', shared.history(), 'My preferred language is JavaScript.'));
shared.append(await run('shared array B sees A', shared.history(), 'My preferred language is Python.'));
const map = createMemoryStore();
await map.append('A', await run('map A', await map.history('A'), 'My preferred language is JavaScript.'));
await map.append('B', await run('map B', await map.history('B'), 'My preferred language is Python.'));
await map.append('A', await run('map A follow-up', await map.history('A'), 'Which language did I prefer?'));
await mkdir('evidence', { recursive: true });
await writeFile('evidence/memory-trace.json', JSON.stringify(evidence, null, 2) + '\n');
console.log('Saved synthetic stateless, shared-array and Map model inputs and responses.');
