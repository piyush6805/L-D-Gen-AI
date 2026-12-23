import mongoose from 'mongoose';
const { Schema } = mongoose;
export const Rubric = mongoose.model('Rubric', new Schema({
  title: { type: String, required: true, maxlength: 120 },
  criteria: { type: [{ name: { type: String, required: true }, description: { type: String, required: true }, _id: false }],
    validate: v => v.length > 0 },
  assignmentInstructions: { type: String, required: true, maxlength: 10000 },
}, { timestamps: true }));
export const Submission = mongoose.model('Submission', new Schema({
  rubricId: { type: Schema.Types.ObjectId, ref: 'Rubric', required: true },
  projectName: { type: String, required: true, maxlength: 120 },
  summary: { type: String, required: true, maxlength: 15000 },
  codeExcerpt: { type: String, default: '', maxlength: 25000 },
  status: { type: String, enum: ['pending', 'reviewed'], default: 'pending' },
}, { timestamps: true }));
export const Review = mongoose.model('ProjectReview', new Schema({
  submissionId: { type: Schema.Types.ObjectId, ref: 'Submission', required: true },
  draftFeedback: { type: String, required: true, maxlength: 50000 },
  finalFeedback: { type: String, maxlength: 50000 },
  status: { type: String, enum: ['draft', 'approved'], default: 'draft' },
}, { timestamps: true }));
