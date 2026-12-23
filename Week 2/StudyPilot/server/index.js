import "dotenv/config";
import express from "express";
import cors from "cors";
import { connectDB } from "./config/db.js";
import goals from "./routes/goals.js";
import plans from "./routes/plans.js";
import ai from "./routes/ai.js";
import interview from './features/interview/routes.js';
import review from './features/review/routes.js';
import { errors } from './utils/http.js';
const app = express();
app.use(cors({ origin: process.env.CLIENT_ORIGIN || "http://localhost:5173" }));
app.use(express.json({ limit: "100kb" }));
app.get("/", (req, res) => res.json({ message: "StudyPilot API is running" }));
app.use("/api/goals", goals);
app.use("/api/plans", plans);
app.use("/api/ai", ai);
app.use('/api', interview);
app.use('/api', review);
app.use((req, res) => res.status(404).json({ error: "Route not found" }));
app.use(errors);
try {
  await connectDB();
  app.listen(process.env.PORT || 8006, () =>
    console.log("API listening on", process.env.PORT || 8006),
  );
} catch (err) {
  console.error("Database startup failed:", err.name);
  process.exit(1);
}
