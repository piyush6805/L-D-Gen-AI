import 'dotenv/config';
import mongoose from 'mongoose';
import StudyGoal from '../models/StudyGoal.js';
import { InterviewProfile } from '../features/interview/models.js';
import { Rubric } from '../features/review/models.js';
await mongoose.connect(process.env.MONGO_URI);
try {
  const deadline = new Date();
  deadline.setUTCDate(deadline.getUTCDate() + 4);
  deadline.setUTCHours(0, 0, 0, 0);
  await StudyGoal.updateOne({ subject: 'React demo' }, { $set: {
    subject: 'React demo', topics: ['Hooks', 'Routing', 'Redux'], deadline, hoursPerDay: 1.5, proficiency: 'Beginner',
  } }, { upsert: true });
  for (const profile of [
    { role: 'Frontend Developer', experienceLevel: 'Intermediate', topics: ['JavaScript', 'React', 'Browser APIs'] },
    { role: 'Backend Developer', experienceLevel: 'Beginner', topics: ['Node.js', 'HTTP'] },
  ]) await InterviewProfile.updateOne({ role: profile.role }, { $setOnInsert: profile }, { upsert: true });
  await Rubric.updateOne({ title: 'Synthetic API rubric' }, { $setOnInsert: {
    title: 'Synthetic API rubric', assignmentInstructions: 'Build a validated JSON API.',
    criteria: [
      { name: 'Functionality', description: 'Routes meet the contract.' },
      { name: 'Validation', description: 'Reject invalid input.' },
      { name: 'Error handling', description: 'Handle failures clearly.' },
      { name: 'Code organization', description: 'Separate responsibilities.' },
    ],
  } }, { upsert: true });
  console.log('Synthetic demo records seeded.');
} finally { await mongoose.disconnect(); }
