# Week 1 verification evidence

`local-tests.txt` records a passing local test run. The HTTP requests use scripted
models and simulated search results. The tool callbacks execute in the LangChain
runtime, and the log lines show their actual execution.

`live-results.json` records the live endpoint requests, responses and tool logs.
The provider is AICredits and search uses the Tavily JavaScript SDK. A separate
provider connectivity check and a live Tavily search also succeeded.
The preliminary checks are limited. Review the recorded answers and sources.
The screenshots folder contains response excerpts and tool logs from the live
requests. Full responses are in the JSON file.

After configuring working credentials, run `npm run test:live` from Week 1.
Review the generated responses and tool logs, then capture screenshots of the
successful responses and logs for the submission checklist.
