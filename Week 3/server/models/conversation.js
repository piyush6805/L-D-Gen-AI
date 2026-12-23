import mongoose from 'mongoose';
export const Conversation = mongoose.model('Conversation', new mongoose.Schema({
  _id: { type: String, required: true },
  title: { type: String, required: true, maxlength: 100 },
}, { timestamps: true, bufferCommands: false }));
export const Message = mongoose.model('Message', new mongoose.Schema({
  conversationId: { type: String, required: true },
  role: { type: String, enum: ['user', 'assistant'], required: true },
  content: { type: String, required: true },
}, { timestamps: true, bufferCommands: false }));
Message.schema.index({ conversationId: 1, createdAt: 1, _id: 1 });
