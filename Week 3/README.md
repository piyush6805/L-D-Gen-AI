# Week 3 — Coding Tutor

Three progressive assignments on conversation memory, chat switching and MongoDB persistence. The tutor uses LangChain with the configured AICredits OpenAI-compatible provider.

| Assignment | Implementation |
| --- | --- |
| 01 · Memory-enabled tutor | `server/milestones/memory.js` and `/api/tutor/chat`. The trace compares stateless, shared-array and isolated Map inputs. |
| 02 · Multi-chat UI | `client/src/main.jsx`, Map memory mode. New chats get stable UUIDs and switching restores the local transcript. |
| 03 · Persistent history | `server/models/conversation.js`, `server/services/persistent.js` and the Persistent history mode. Saved chats reopen after refresh or server restart. |

## Run locally

Use Node.js 22+, npm and a local MongoDB instance. Copy `.env.example` to `.env` and fill in the AICredits key, base URL and model. Set `MONGO_URI` if MongoDB uses a different address. Keep `.env` private.

```powershell
npm ci
npm start
```

In a second terminal, run `npm run client` from this directory and open `http://localhost:5174`. The Vite proxy forwards API requests to port 8007 by default. If changing `PORT`, set `VITE_API_TARGET` to the matching server URL when starting Vite.

## API

| Method | Path | Behaviour |
| --- | --- | --- |
| POST | `/api/tutor/chat` | Map-backed reply. |
| DELETE | `/api/tutor/conversations/:id` | Clear one Map conversation, returning 204. |
| POST | `/api/ai/chat` | MongoDB-backed reply. |
| GET | `/api/conversations` | List conversations newest first. |
| GET | `/api/conversations/:id/messages` | Retrieve ordered role/content messages. |

Both chat endpoints accept `{"conversationId":"chat-1","prompt":"Explain closures"}` and return `{"conversationId":"chat-1","response":"..."}`. Invalid input returns 400, unknown history returns 404, provider failure returns 502, and database failures return 500.

## Verify

```powershell
npm test
npm run build
npm run test:live
npm run trace
npm run test:ui
```

The live, trace and UI checks call the configured provider and may incur charges. Live and UI checks require local MongoDB and use dedicated test databases, removing their own records afterward. The UI check uses installed Chrome on Windows; set `CHROME_PATH` for another executable. Synthetic results and browser screenshots are in `evidence/`.

## How memory works

Each request includes the system prompt, matching historical messages and the current prompt once. Only successful replies are stored. The shared-array demonstration intentionally mixes synthetic chats. The Map isolates IDs in server RAM and resets on restart. The UI holds its own transcripts until refresh. MongoDB stores conversation metadata and messages separately, reading by ID in creation order with `_id` as a tie-breaker.

This is a local, single-user lab. IDs do not establish ownership. History grows without a limit. Turns are serialized per ID within one process only. MongoDB metadata and message writes are separate, so a failure between writes can leave partial data. Multiple server instances require additional coordination and authorization.
