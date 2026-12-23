# Plan: build the Accountable MVP

How to build what `docs/spec.md` describes. Codes such as S2 and P4 are requirements in the spec. Read the spec, `docs/TECH_STACK.md` and `docs/BRAND.md` before starting.

## Files that change

### Root

| File | Change |
|---|---|
| `package.json`, `package-lock.json` | New. npm workspace for `frontend/`, and the scripts below |
| `pyproject.toml`, `uv.lock` | New. Python 3.12, the backend's libraries, and pytest and Ruff settings. pytest finds the code in `backend/` |
| `playwright.config.ts` | New. Installed Chrome, tests in `e2e/` |
| `AGENTS.md` | Add the commands |
| `docs/STATUS.md` | How to set up and run the app, and what's done. Updated after every phase |
| `README.md`, `course/` | Left as they are |

| Script | What it does |
|---|---|
| `npm run dev` | Starts the backend on 8000 and the frontend on 5173, both on `127.0.0.1`. If either stops, both stop. A port in use is reported by number |
| `npm run seed` | Resets the data to the sample data |
| `npm test` | Runs the three sets below at the same time, and fails if any of them fails |
| `npm run test:backend`, `test:frontend`, `test:e2e` | One set each |
| `npm run check` | Ruff and the TypeScript compiler |

### Backend: `backend/accountable/`

| File | Holds |
|---|---|
| `config.py` | `DATABASE_URL`, by default `data/accountable.db` in the repo whatever folder the command is run from |
| `db.py` | The engine, foreign keys switched on for each connection, and the one dependency that gives a request its connection and transaction |
| `clock.py` | `today()` and `now()`, the only places that read the time |
| `tables.py` | All tables, links and allowed values |
| `schemas.py` | What the API accepts and returns |
| `services/stages.py` | Stages, usual probabilities, and rules S1 to S7. The main part is a function that takes a deal, the changes and today's date, and returns the new values. It doesn't touch the database |
| `services/organizations.py`, `contacts.py`, `deals.py`, `activities.py` | Queries and changes. Card order is in `deals.py` |
| `services/timeline.py`, `services/dashboard.py` | Timelines, and every dashboard figure |
| `routers/` | One file per kind of record, plus `dashboard.py` and `stages.py` |
| `seed.py` | Sample data, the reset, and the check for a new database |
| `main.py` | Puts it together. Creates the tables and loads the sample data at startup if the database is new |

### Frontend: `frontend/src/`

| Folder | Holds |
|---|---|
| `styles.css` | The brand as a Tailwind theme: colors, tints, text colors and fonts |
| `api/` | A small `fetch` client that turns API errors into field messages, the types, and one file of queries and changes per kind of record |
| `lib/` | Money, dates, the stages' colors and board totals |
| `components/` | Top bar, page heading, data table, side panel form, fields, delete dialog, stage and status badges, late label, timeline, activity form, and loading, empty and error states |
| `features/` | One folder per section: `dashboard`, `organizations`, `contacts`, `deals`, `pipeline` |

`frontend/public/favicon.svg` is needed too. Without one, Chrome logs an error on every visit.

### Tests

`backend/tests/`, `*.test.ts(x)` beside the frontend code, and `e2e/`.

## Order of work

Each phase ends with its tests passing, `npm run check` clean and `docs/STATUS.md` updated. Phases 3 to 5 also end with a look at each new screen in Chrome beside the mockup.

### Phase 1: Foundation

1. Set up both projects, the scripts and the lock files.
2. Create the tables, connection handling and clock.
3. Write the sample data, with dates worked out from today and a fixed random seed. Loading it and marking the database as no longer new is one transaction, so an interrupted first start leaves nothing half done.
4. Build the brand theme, the top bar and five empty pages, with the fonts bundled.
5. Set up the end-to-end tests: servers and a database for each worker, and a check that fails a test on any console error.

**Done when** `npm run dev` opens an empty Dashboard in the brand's style, and `npm test` runs one real test of each kind.

### Phase 2: Backend

1. Stage rules, with their tests first.
2. Organizations, contacts and deals: list, read, add, edit and delete.
3. Moving cards. A move takes the target column's deals in order, puts the deal before `before_deal_id`, and numbers both columns again from 0, in one transaction. If `before_deal_id` isn't in that column any more, the deal goes to the end.
4. Activities and timelines.
5. The dashboard.

**Done when** every endpoint in the spec works and the backend tests cover every rule.

### Phase 3: Records

1. The shared table, form, delete dialog and page states, built with Organizations.
2. Contacts, with the status filter, then Deals, with the stage and late rules.
3. The three record pages, with the timeline and activity form.

**Done when** success criteria 2, 3 and 5 pass end to end, apart from follow-ups on the dashboard.

### Phase 4: Pipeline

1. The board with its columns, totals and the bar of open value.
2. Dragging by mouse and keyboard. The card and figures change at once, then the move is saved. Moves are saved one at a time in the order they were made. If one fails, the board reloads from the server and shows a message.
3. The question about a lost reason, and adding a deal in a column.

**Done when** success criterion 4 passes end to end.

### Phase 5: Dashboard

1. The headline and figures.
2. The funnel band, with the open deals under each stage.
3. The monthly charts, follow-ups with Undo, and recent activity.

**Done when** success criterion 6 passes end to end, and the screen matches `docs/mockups/c-flow-dashboard.png` in layout and style.

### Phase 6: Finish

1. Test the speed with 500 of each record, against the targets in G5.
2. Go through every screen with the keyboard only, and at 1024, 1280 and 1440 pixels wide.
3. Follow the setup steps in `docs/STATUS.md` in a fresh copy of the repo.
4. Use the whole app in Chrome as a salesperson would, checking each screen by eye. Fix what's found, with a test for each bug.

**Done when** all eight success criteria in `docs/changes/mvp/intent.md` are met.

## Risks

| Risk | What we do about it |
|---|---|
| **The board is the riskiest part.** Saving, instant totals and card order can get out of step, above all with quick moves | The server decides the order. Moves are saved one by one, and the board reloads only after the last. Tests cover quick moves and a failed save. A trial of `@hello-pangea/dnd` with this version of React worked by mouse and keyboard in Chrome, with 200 cards in a column |
| **Stage rules drift apart** between the form and the board | Both call the same function on the backend. The form only previews the result |
| **Board and dashboard figures disagree**, since the browser adds up the board's | Both add exact cents and round once. An end-to-end test compares them after a move |
| **Someone's data is replaced by sample data** (G3) | Only the marker row decides whether the database is new, never whether tables are empty. A test deletes everything and restarts |
| **Resetting while the app runs fails on Windows**, where an open file can't be deleted | The reset clears and refills the tables in one transaction, and leaves the file in place |
| **Dates are a day out** near midnight or in other time zones | Dates are plain `YYYY-MM-DD` and are never turned into times. The frontend formats them without `new Date("YYYY-MM-DD")`. Only `clock.py` decides today |
| **Library examples are out of date.** TanStack Table is on version 9 and React Router on 8, and much of what's written covers older versions | Read the documentation and types for the installed version. Lock files fix the versions |
| **Tests leave servers running on Windows** | Tests start Python directly from `.venv` and not through `uv run`, so stopping a test server stops the real process |
| **The first-time setup fails for a non-technical user** | Phase 6 follows the written steps in a fresh copy |

### Decided against

- **Separate test and app settings for "today".** Backend tests replace the clock. End-to-end tests use the real date, because the sample data is relative to it.
- **Fractional card positions.** Numbering a column again is simpler and quick at this size.
- **Generating the frontend's types from the API.** It adds a build step for a small API. Worth another look when ERP is added.
- **Searching and sorting on the server.** 500 records don't need it.
- **Placeholders for sign-in.** The single connection dependency is enough to add it later.

## Proof

### Backend, with pytest

| File | Proves |
|---|---|
| `test_stages.py` | S1 to S7: every kind of move (open to open, to Won, to Lost, between Won and Lost, reopened, added as Won then reopened), and values typed by hand |
| `test_moves.py` | Drop at the top, middle, end and in an empty column, and within a column both ways. Positions stay 0, 1, 2 with no gaps. One history entry per change of stage and none within a column. New deals, and deals whose stage changes in the form, go to the top of the column (P6) |
| `test_records.py` | Add, read, edit and delete. Required fields only, and each kind of invalid input gets a clear 422 for the right field. Unknown ids get 404. Two records can share a name (E5), and a website gets `https://` added when it's missing (E3) |
| `test_deleting.py` | Each row of the spec's table on deleting, and that the counts are right |
| `test_activities.py` | A1 to A5: exactly one contact or deal, no future times, marking done and not done, the order of timelines, and a contact's timeline when a deal's main contact changes |
| `test_dashboard.py` | Every figure in D1 against a small set worked out by hand, with lost and reopened deals, the edges of months, and a month with nothing won. D2's groups at yesterday, today and tomorrow. Recent activity is the 10 latest of both kinds (D3), and the charts cover 12 months across a year end (D4) |
| `test_seed.py` | The sample data covers what the spec asks for, is the same twice on one day, loads once only, and stays away after everything is deleted. The reset works while the app has the database open (G4) |

### Frontend, with Vitest

- Money, dates and typed amounts, including cents, thousands separators and invalid input.
- Board totals after a move, matching the backend's rounding.
- The data table: search, sorting with empty values last, stage order, the filter and page count.
- Forms: messages beside fields, what was typed is kept, only edited fields are sent, and unsaved changes ask first.

### End to end, with Playwright in Chrome

The frontend is built once. Each worker then gets its own servers, ports and temporary database, so tests can run side by side. The number of workers depends on the computer's cores and memory. Every test fails on a console error, or on a request to anywhere but this computer (G6).

| File | Success criterion | Journey |
|---|---|---|
| `start.spec.ts` | 1 | Land on the dashboard and find sample data in every section. One test uses `npm run dev` itself |
| `records.spec.ts` | 2 | For each table: add, search, sort, edit, cancel a delete, delete. Check after a refresh and a restart. Reset brings back the sample data. Open a record from a searched, sorted and filtered table, go back, and find the same view (T4) |
| `linked.spec.ts` | 3 | Filter contacts by each status. Go from an organization to a contact to a deal and back. Edit and delete from a record's page (R4) |
| `pipeline.spec.ts` | 4 | Drag to another column, within a column and by keyboard, then refresh. Check totals, probability and the deals table. Lose a deal with a reason and with Skip, reopen it, add one in a column, see a late one. A failed save puts the card back |
| `activities.spec.ts` | 5 | Log, edit, mark done and delete on a contact and a deal. A change of stage appears in the timeline |
| `dashboard.spec.ts` | 6 | Win a deal and see each figure change by the right amount. Add a follow-up, mark it done, undo. Open a deal from a follow-up and from recent activity. The open pipeline matches the board |

### By hand

- **Look (criterion 7):** each screen beside the brand guide, and the dashboard and pipeline beside the mockup, with screenshots.
- **Speed (G5):** API times and search times with 500 of each record, written down in `docs/STATUS.md`.
- **Full run (criterion 8):** the whole app in Chrome, as in phase 6, with no errors in the console.
