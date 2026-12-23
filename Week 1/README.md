# AI Engineering Week 1

Week 1 contains six independent backend assignments. Assignment 01 is in the
**AI Customer Support Assistant** folder. Assignments 02–06 share the Express server
and runtime here. Each assignment has its own entry in a numbered folder.

| Assignment | Endpoint | Implementation |
| --- | --- | --- |
| 01 Customer support | `POST /support/reply` | AICredits client in the support folder |
| 02 Interview feedback | `POST /interview/evaluate` | LangChain chat model and rubric |
| 03 Career research | `POST /career/analyze` | LangChain agent and Tavily |
| 04 University helpdesk | `POST /helpdesk/chat` | Agent with university lookup tool |
| 05 Expense assistant | `POST /expenses/chat` | Agent with four calculation tools |
| 06 Shopping advisor | `POST /shopping/chat` | Agent with catalogue tools and Tavily |

## Setup

Use Node.js 20 or later. From this folder run `npm ci`. Also run `npm ci` in the
**AI Customer Support Assistant** subfolder, which has its own dependencies.

Copy `.env.example` to `.env` in this folder. Set `AICREDITS_API_KEY` and
`AICREDITS_BASE_URL` to your gateway credentials. `AICREDITS_MODEL` defaults to
`openai/gpt-6-luna`. Set
`TAVILY_API_KEY` for web research in assignments 03 and 06. Keep keys in the
ignored local environment files. Assignment 01 uses its own `.env` with
the same AICredits settings.

Run `npm start` here for assignments 02–06 on port 3001. Run `npm start` in the
01 folder for assignment 01 on port 3000. Set `PORT` in each environment file to
change the port.

## Request examples

Send JSON with `Content-Type: application/json`. Each successful endpoint returns
an object containing a single `response` string. Invalid fields return HTTP 400.
An upstream model failure or empty answer returns HTTP 502.

| Endpoint | Example body |
| --- | --- |
| `/support/reply` | `{"customerName":"Test Customer","complaint":"My item arrived damaged","tone":"professional"}` |
| `/interview/evaluate` | `{"topic":"JavaScript","difficulty":"beginner","question":"What is a closure?","candidateAnswer":"A function retains access to its lexical environment."}` |
| `/career/analyze` | `{"targetRole":"Backend Developer","currentSkills":["Node.js"],"experienceLevel":"Fresher","location":"India"}` |
| `/helpdesk/chat` | `{"prompt":"When are exams and fees due?"}` |
| `/expenses/chat` | `{"prompt":"How much budget remains?"}` |
| `/shopping/chat` | `{"prompt":"Recommend an available 16GB laptop within INR 60,000."}` |

Interview requests can include `referenceAnswer`. Career requests can include
`weeksAvailable` from 1 to 52. Expense and catalogue data are fictional and read
only. The shopping bundle tool checks stock and computes totals in JavaScript.

## Verification

Run `npm test` for local HTTP, validation, calculation and tool execution checks.
These tests use scripted models and a simulated search tool. They exercise the
LangChain agent runtime and real custom tools, but do not verify model reasoning
or live Tavily results. Tool logs show actual local tool execution.

Run `npm run test:live` to start temporary servers and send at least five sample
requests per assignment. Run `npm run test:live -- 04` to check one assignment.
The script writes responses and tool logs to `evidence/live-results.json`.
Live calls may incur provider charges. Review the
responses for factual accuracy, appropriate tool selection and source relevance
before submission. The script's preliminary checks do not replace that review.
Run `npm run evidence:screenshots` to render response excerpts and tool logs
from the live results as screenshots using Edge or Chrome on Windows.

The model receives user inputs and search results as data. Prompt instructions
guide its behavior, and generated answers still need review. Search links are
checked against URLs returned by the search tool.
