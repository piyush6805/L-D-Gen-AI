import { Conversation, Message } from '../models/conversation.js';
export const persistentStore = {
  async history(id) {
    const rows = await Message.find({ conversationId: id }).sort({ createdAt: 1, _id: 1 }).lean();
    return rows.map(({ role, content }) => ({ role, content }));
  },
  async append(id, pair) {
    await Conversation.updateOne({ _id: id }, { $setOnInsert: { title: pair[0].content.slice(0, 100) } }, { upsert: true });
    await Message.insertMany(pair.map(m => ({ conversationId: id, ...m })));
    await Conversation.updateOne({ _id: id }, { $set: { updatedAt: new Date() } });
  },
  async list() {
    const rows = await Conversation.find().sort({ updatedAt: -1, _id: 1 }).lean();
    return rows.map(({ _id, title, updatedAt }) => ({ id: _id, title, updatedAt }));
  },
  async exists(id) { return Boolean(await Conversation.exists({ _id: id })); },
};
