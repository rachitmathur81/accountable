# Status

The MVP is built: Dashboard, Organizations, Contacts, Deals and Pipeline, as described in `docs/spec.md`. All six phases of its plan are done.

The docs are organized for future changes: `docs/spec.md` describes the whole product, and each change has its own folder in `docs/changes/`.

## Setting up

You need [Node.js](https://nodejs.org) 24 or later, [uv](https://docs.astral.sh/uv/) and, for the browser tests, Google Chrome. Then, from the root of the repo:

1. `npm install`
2. `npm run dev`
3. Open http://127.0.0.1:5173

The first start installs Python and its packages if they're missing, and fills a new database with sample data. After that, no internet connection is needed.

Your data is in `data/accountable.db`, which git ignores. `npm run seed` replaces everything in it with fresh sample data, and can be run while the app is open.

## Tests

- `npm test` runs all of them: 119 for the backend, 63 for the frontend and 36 in Chrome. It takes three to six minutes.
- One browser test uses `npm run dev` itself, so it's skipped if the app is already running on ports 8000 and 5173.
- `npm run check` checks lint and types.

## Speed

Measured on a laptop with 500 each of organizations, contacts and deals, and more than 500 activities.

| | Target | Measured |
|---|---|---|
| API responses | Under 200 ms | 18 to 48 ms typical. The slowest single response was 207 ms |
| Search results, finished build | Under 100 ms | 4 to 24 ms |
| Search results, `npm run dev` | Under 100 ms | 11 to 90 ms |

## Next

Nothing is in progress. Ideas for later are in `docs/spec.md`, under "What it doesn't do yet".
