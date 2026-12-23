import express from 'express';
import { installErrors } from './runtime.js';
import { registerInterview } from '../02-interview-feedback/index.js';
import { registerCareer } from '../03-career-research/index.js';
import { registerHelpdesk } from '../04-university-helpdesk/index.js';
import { registerExpenses } from '../05-expense-assistant/index.js';
import { registerShopping } from '../06-shopping-advisor/index.js';

export function createApp(options = {}) {
  const app = express();
  app.use(express.json({ limit: '32kb' }));
  registerInterview(app, options.interview);
  registerCareer(app, options.career);
  registerHelpdesk(app, options.helpdesk);
  registerExpenses(app, options.expenses);
  registerShopping(app, options.shopping);
  installErrors(app);
  return app;
}
