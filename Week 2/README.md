# AI Engineering Week 2

The three assignments run in one local MERN workspace. StudyPilot extends the
[course starter](https://github.com/mrinal1224/L-D_AI-Batch-2028-B/tree/master/level3/study-pilot-ai).
Interview preparation and project review have separate models, prompts, routes
and React pages under the shared application.

| Assignment | Page | Server module |
| --- | --- | --- |
| 01 Personalized study plan | Plans | server/controllers/plan-preview.js |
| 02 Interview preparation | Interview | server/features/interview |
| 03 Project submission review | Project reviews | server/features/review |

## Run locally

Use Node.js 20 or later and a local MongoDB instance. From **StudyPilot/server**,
run `npm ci`, copy `.env.example` to `.env`, and set your AICredits key and
MongoDB URI. The base URL and model are configurable. Run `npm run seed` to add
synthetic demo goals, profiles and a rubric, then `npm start`.

From **StudyPilot/client**, run `npm ci` and `npm run dev`. Open
http://localhost:5173. Vite proxies API requests to port 8006. Keep the app local
and use synthetic data. There is no authentication or ownership control.

The model uses AICredits through LangChain's OpenAI-compatible chat integration.
Local environment files are ignored by Git.

## API

All paths below start with `/api`. Send JSON for requests with bodies.

| Method and path | Body or result |
| --- | --- |
| POST /goals | subject, topics array, deadline ISO date, hoursPerDay, proficiency |
| POST /plans/preview | goalId; returns days, availableHours, goalVersion and generatedPlan without saving |
| POST /plans/confirm | goalId, goalVersion, edited or original generatedPlan; saves an AI-source plan |
| POST /profiles | role, experienceLevel, topics array |
| GET /profiles | Saved profiles |
| POST /practice/generate | profileId, questionCount from 1 to 10; saves questions |
| POST /practice/review | profileId, question, answer; saves feedback |
| GET /profiles/:id/reviews | Saved answer reviews |
| POST /rubrics | title, criteria array of name and description, assignmentInstructions |
| GET /rubrics | Saved rubrics |
| POST /submissions | rubricId, projectName, summary, optional codeExcerpt |
| GET /submissions | Saved submissions |
| POST /submissions/:id/reviews | Creates a draft from the saved rubric and submission |
| GET /submissions/:id/reviews | Saved drafts and approvals |
| PATCH /reviews/:id/approve | finalFeedback; approves the draft once |

The starter's goal and manual plan CRUD routes remain available. Invalid fields
return 400, missing records 404, stale plans or repeat approvals 409, model
failures 502, and database failures 500.

## Responsibilities

JavaScript computes inclusive UTC days, enforces the 30-day limit, checks goal
versions and validates input. The model drafts schedules, questions and feedback.
The student confirms a plan and the instructor approves review text explicitly.
MongoDB stores approved drafts and histories. The model cannot verify code execution
or repository contents from an excerpt.

## Verification

From the server folder, run `npm run test:integration`. It uses a separate local
MongoDB test database, calls the configured model, checks persistence and error
paths, and removes its own test records. Live calls may incur charges.
The request and response evidence and model call count are in `evidence`.

For browser checks, start the server and client, run `npm run seed` in the server
folder, then run `npm run test:ui` in the client folder. This uses installed Chrome
on Windows or the executable at `CHROME_PATH`. The browser check creates synthetic
demo records and saves screenshots in `evidence/screenshots`.
Run `npm run build` in the client folder to verify the production build.
