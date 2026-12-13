# Workforce Manager — MVP 0.1

## Included
- Deterministic mission planning from a title, objective and project ID.
- Keyword-based routing to the five defined specialist roles.
- Human approval gate for spending, destructive changes, public deployment and public publication.
- Explicit specialist adapter interface.
- Mission and task status tracking in process memory.
- Automated tests using Node's built-in test runner.

## Adapter contract

The application supplies an object keyed by specialist ID. Each value is an async function receiving `{ mission, task }` and returning a result. No provider is configured by default.

## Deliberate limitations
- This is an orchestration core, not yet a conversational AI agent.
- Specialist selection is deterministic keyword matching, not model reasoning.
- No external API calls, shell execution, file writes, database persistence or web browsing occur.
- Mission state is lost when the process stops.
- Missing adapters are marked blocked; the system never reports them as completed.
- No deployment or spending action is implemented.

## Run locally
Requires Node.js 20 or newer.

```sh
npm test
```

## Next milestone
Add persistent storage and a provider-neutral model gateway only after selecting and testing a free-tier-compatible hosting path. Keep human approval gates around sensitive operations.
