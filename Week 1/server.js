import 'dotenv/config';
import { createApp } from './src/app.js';

const port = Number(process.env.PORT || 3001);
createApp().listen(port, () => console.log('Week 1 API listening on http://localhost:' + port));
