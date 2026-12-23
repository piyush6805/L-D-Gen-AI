import 'dotenv/config';
import mongoose from 'mongoose';
import { createApp } from './app.js';
if (!process.env.MONGO_URI) throw new Error('Set MONGO_URI in .env.');
try {
  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 5000 });
} catch {
  console.error('MongoDB unavailable. Persistent requests will return HTTP 500.');
}
const port = Number(process.env.PORT || 8007);
const server = createApp().listen(port, () => console.log('Week 3 API listening on ' + port));
async function stop() { server.close(); await mongoose.disconnect(); }
process.once('SIGINT', stop);
process.once('SIGTERM', stop);
