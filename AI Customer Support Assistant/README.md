# AI Customer Support Assistant

Express API for drafting customer support replies grounded in the company policies in [01-customer-support.md](../01-customer-support.md). The Gemini SDK client is created once and reused.

## Set up

1. Install Node.js 20 or later.
2. Install dependencies with `npm install`.
3. Copy `.env.example` to `.env` and set `GEMINI_API_KEY` to your Gemini API key. The default model is `gemini-2.5-flash`; set `GEMINI_MODEL` to another model available to your account if needed. `.env` is ignored by Git.
4. Start the API with `npm start` (or `npm run dev` to restart on file changes).

The server listens on port 3000 by default. Set `PORT` in `.env` to change it.

## Endpoint

`POST /support/reply` accepts JSON:

```json
{
  "customerName": "Rahul",
  "complaint": "I received a damaged product yesterday.",
  "tone": "professional"
}
```

Allowed tones are `professional`, `friendly`, and `apologetic`. Each field must be a non-empty string. On success, the API returns only the drafted reply in the `response` field:

```json
{
  "response": "Dear Rahul, ..."
}
```

Invalid input returns HTTP 400. Gemini errors or empty model output return HTTP 502 with a generic message.

## Try it

With the server running, send this request from PowerShell:

```powershell
$body = @{
  customerName = 'Rahul'
  complaint = 'I received a damaged product yesterday.'
  tone = 'professional'
} | ConvertTo-Json

Invoke-RestMethod -Method Post -Uri http://localhost:3000/support/reply `
  -ContentType 'application/json' -Body $body
```

Try the assignment acceptance scenarios as well, including an empty complaint, an unsupported tone, and a compensation request. Prompts guide the model to avoid unsupported commitments; generated text should still be reviewed before sending to a customer.
