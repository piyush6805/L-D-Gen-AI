import mongoose from 'mongoose';
const { Schema } = mongoose;
export const InterviewProfile = mongoose.model('InterviewProfile', new Schema({
  role: { type: String, required: true, trim: true, maxlength: 120 },
  experienceLevel: { type: String, enum: ['Beginner', 'Intermediate', 'Advanced'], required: true },
  topics: { type: [String], required: true, validate: a => a.length > 0 && a.every(t => t.trim()) },
}, { timestamps: true }));
export const PracticeSet = mongoose.model('PracticeSet', new Schema({
  profileId: { type: Schema.Types.ObjectId, ref: 'InterviewProfile', required: true },
  questionsText: { type: String, required: true, maxlength: 50000 },
}, { timestamps: true }));
export const AnswerReview = mongoose.model('AnswerReview', new Schema({
  profileId: { type: Schema.Types.ObjectId, ref: 'InterviewProfile', required: true },
  question: { type: String, required: true, maxlength: 5000 },
  answer: { type: String, required: true, maxlength: 15000 },
  feedback: { type: String, required: true, maxlength: 50000 },
}, { timestamps: true }));
