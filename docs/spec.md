# Spec: the Accountable MVP

The requirements and design for the MVP described in `docs/intent.md`. If the two disagree, the intent wins. The stack comes from `docs/TECH_STACK.md` and the look from `docs/BRAND.md`.

## Decisions

These were raised as concerns while writing the spec, and agreed on 22 December 2026. The rest of the spec follows them.

1. **The funnel needs a rule for lost deals.** The intent asks for the value that reaches each stage. Decision: an open deal counts up to its current stage, a won deal counts at every stage, and a lost deal counts up to the last open stage it was in. A deal moved back a stage no longer counts at the later one, so a mistaken drag doesn't distort the funnel.
2. **A deal's contact may work for a different organization.** Decision: this is allowed, since a consultant or partner can be the main contact. Choosing a contact fills in the organization only when it's empty.
3. **Won and Lost probabilities.** The intent lets a probability be set by hand. Decision: only on open deals. Won stays at 100% and Lost at 0%, otherwise the revenue figures stop making sense.
4. **First-time setup needs a second command and the internet.** `npm install` has to be run once, with Node and uv already installed, and the first start downloads the Python packages. After that, `npm run dev` is the one command and works offline.
5. **Sample data gets old.** Its dates are set relative to the day it's loaded, so a demo some weeks later shows more late deals and overdue follow-ups. Decision: run `npm run seed` before a demo. This also discards any changes made.
6. **White text on two brand colors is hard to read when small.** White on Cerulean has a contrast of 3.96 and on Raspberry 3.62, below the 4.5 recommended for normal text. Decision: use those pairs only for large text and icons, and dark text on a pale tint for small labels.
7. **The brand has five colors and there are six stages.** Decision: the four open stages take Sea Green, Marigold, Coral and Cerulean, Won takes Midnight and Lost a muted gray. Raspberry is kept for things that are late or overdue.
8. **No database migrations yet.** If a table changes during the MVP, the local database has to be deleted and created again. Migrations should arrive with Supabase, before any real customer data.

## Requirements

### General

- **G1** The app has five sections: Dashboard, Organizations, Contacts, Deals and Pipeline. It opens on the Dashboard.
- **G2** Every change is saved to the database at once, and is still there after a refresh and a restart.
- **G3** Sample data is loaded only when the database is new. If someone deletes every record and restarts, the records stay deleted.
- **G4** `npm run seed` replaces everything with the sample data. It works whether or not the app is running.
- **G5** Screens respond without a noticeable wait with 500 each of organizations, contacts, deals and activities. Target: API responses under 200 ms and search results under 100 ms on an ordinary laptop.
- **G6** The app makes no request to the internet when used. Fonts and icons are part of the app.
- **G7** "Today" is the date on the computer running the app.

### Tables: Organizations, Contacts and Deals

- **T1** Each table has a search box, sortable column headings, an add button, and edit and delete on each row. Selecting a name opens the record's page.
- **T2** Search ignores case and matches any part of the fields below. Sorting puts empty values last in both directions.
- **T3** Tables show 25 rows a page, with the number of matching records.
- **T4** Search, filter, sort and page are kept in the web address, so going back from a record returns to the same view.

| Table | Columns | Search covers | First sorted by |
|---|---|---|---|
| Organizations | Name, website, industry, contacts, open deals, open deal value | Name, website, industry | Name |
| Contacts | Name, organization, job title, email, phone, status | Name, organization, job title, email, phone | Name |
| Deals | Name, organization, main contact, stage, value, probability, close date | Name, organization, main contact, stage | Close date, soonest first |

- **T5** Contacts can be filtered by All, Lead, Qualified or Customer.
- **T6** Stage sorts in pipeline order, not alphabetically.

### Adding and editing

- **E1** Organizations and contacts need only a name. A new contact starts as a lead.
- **E2** Deals need a name, value, stage and close date. A new deal starts at New, and takes its stage's usual probability.
- **E3** Value is zero or more, in US dollars, with cents allowed. Probability is a whole number from 0 to 100. Email and website are checked for a sensible format when given. A website typed without `https://` gets it added, and only `http` and `https` links are accepted.
- **E4** Mistakes are shown beside the field in plain words, and what was typed is kept. Closing a form with unsaved changes asks first.
- **E5** Two records may have the same name.

### Deleting

Deleting asks first. The message names the record and gives the real counts of what is linked to it.

| Deleting | What happens to linked records |
|---|---|
| Organization | Its contacts and deals are kept, with no organization |
| Contact | Its deals are kept, with no main contact. Activities logged on the contact are deleted |
| Deal | Its activities and stage history are deleted. Its organization and contact are kept |
| Activity | Nothing else changes |

### Stages

| Stage | New | Qualified | Proposal | Negotiation | Won | Lost |
|---|---|---|---|---|---|---|
| Usual probability | 10% | 25% | 50% | 75% | 100% | 0% |

The same rules apply whether the stage changes by a drag or in the form.

- **S1** A deal takes its new stage's usual probability. One set by hand is kept until the stage changes.
- **S2** Moving from an open stage to Won or Lost remembers the expected close date and sets the close date to today. Moving between Won and Lost sets it to today and keeps the remembered date.
- **S3** Moving from Won or Lost to an open stage restores the remembered date and clears any lost reason. A deal that was first added as Won or Lost has no remembered date, so it keeps the one it has.
- **S4** Moving to Won clears any lost reason. Moving to Lost offers an optional reason of up to 200 characters.
- **S5** If the user changes the stage in the form and also types a probability or close date, what they typed is used, within decision 3.
- **S6** Each change of stage adds one entry to the deal's history, such as "Moved from Proposal to Negotiation". Adding a deal, or moving a card within its column, adds none.
- **S7** A deal is late when it's open and its close date is before today. It's marked "Late" with an icon as well as a color, in the table, on its card and on its page.

### Record pages

- **R1** An organization's page shows its details and notes, its contacts and its deals.
- **R2** A contact's page shows their details, a link to their organization, the deals where they're the main contact, and their timeline.
- **R3** A deal's page shows its details, links to its organization and main contact, any lost reason, and its timeline.
- **R4** Record pages have edit and delete. Linked records open their own pages.

### Activities and timelines

- **A1** An activity is a note, call or email on one contact or one deal. It needs a type, a description and when it happened, which starts as now and can't be in the future.
- **A2** It can have a follow-up date. An activity with one can be marked done, and marked not done again.
- **A3** Activities can be edited and deleted. Stage history can't.
- **A4** Timelines are newest first and combine activities with changes of stage.
- **A5** A contact's timeline also includes the full timelines of deals where they're now the main contact. Those entries show the deal's name, linked to the deal.

### Pipeline

- **P1** The board has one column per stage. A card shows the deal's name, organization, value, probability and close date.
- **P2** A card can be dropped anywhere in any column, and stays there after a refresh. Cards can also be moved with the keyboard.
- **P3** The board shows the total value and expected revenue of open deals. Each column shows its number of deals, value and expected revenue. These change as soon as a card is dropped.
- **P4** The move is saved when the card is dropped. If saving fails, the card goes back and a message says so.
- **P5** Dropping on Lost saves the move, then asks for the reason, with Save reason and Skip.
- **P6** Each column has an add button that opens the deal form at that stage. New deals, and deals whose stage changes in the form, go to the top of the column.

### Dashboard

- **D1** The figures use these definitions:

| Figure | Definition |
|---|---|
| Revenue won in a month | Total value of Won deals whose close date is in that month |
| Deals won in a month | The number of those deals |
| Open pipeline | Total value of deals at New, Qualified, Proposal and Negotiation |
| Expected revenue | For the same deals, the total of value × probability. Rounded once, after adding up |
| Funnel | Total value of all deals that reached each stage from New to Won, using the rule in decision 1 |

- **D2** Follow-ups that aren't done are listed soonest first: overdue (before today), then due today, then upcoming. Each one opens its contact or deal and can be marked done from the list, with Undo.
- **D3** Recent activity lists the 10 latest activities and changes of stage. Each one opens its contact or deal.
- **D4** Monthly charts cover the last 12 months, including this one, and show months with nothing won as zero.

### Sample data

About 25 organizations in at least six industries, 60 contacts at every status, 60 deals and 150 activities. The deals cover every stage: won and lost ones over the past 12 months, open ones closing over the next four months, and 4 or 5 running late. Some follow-ups are overdue, some due today and some in the next two weeks. The names are invented, email addresses use `example.com`, and each load on the same day gives the same data.

## Design

### Look

Light mode, designed for screens 1280 px wide and up, and usable at 1024 px.

**Colors.** The `#F0F4F5` page holds white, rounded panels with no outline and no colored edge. Midnight `#073B4C` is the main text color and `#4A6B78` the secondary one. No gradient fills.

| Use | Color | Pale tint | Small text on white or the tint |
|---|---|---|---|
| Main buttons, New, Customer | Sea Green `#06D6A0` | `#DAF9F1` | `#046B51` |
| Qualified (deals and contacts) | Marigold `#FFC145` | `#FFF6E3` | `#7A5000` |
| Proposal | Coral `#F78C6B` | `#FEEEE9` | `#A23F22` |
| Negotiation, Lead, information | Cerulean `#118AB2` | `#DBEDF3` | `#0B6582` |
| Late, overdue, delete, errors | Raspberry `#EF476F` | `#FDE3E9` | `#B81C43` |

Won is Midnight with white text. Lost is `#CDD8DB` with Midnight text. The text colors in the last column all have a contrast of at least 4.5. Color is never the only signal: badges carry words, and chart figures are labelled.

**Type.** Instrument Sans for headings and text. JetBrains Mono for money, percentages, dates in tables and counts, so columns line up. Instrument Serif appears only as an accent, in the dashboard's headline and page titles.

**Words.** Plain and short: "Add deal", "Delete contact", "No deals match your search". Money always carries its currency: `$48,000`, with cents only when there are any, and `$48K` on chart axes. The dashboard and board also say "All amounts in US dollars". Dates read `14 Mar 2027`.

### Layout

The look follows mockup C, Flow, chosen on 22 December 2026 from three in `docs/mockups/`: `c-flow.html`, with screenshots in `c-flow-dashboard.png` and `c-flow-pipeline.png`. The other screens follow its style. Where the mockup and this spec differ, the spec wins. The mockup's code is a sketch, so the app doesn't reuse it.

A bar across the top holds the Accountable name, the five sections in a white rounded strip with the current one in Midnight, and the page's main action on the right.

**Dashboard**, top to bottom:

1. A headline with the revenue won this month, such as "$95,500 won so far this month", and how it compares with last month. To its right: deals won this month, open pipeline and expected revenue.
2. The sales funnel, full width, as one band that narrows from New to Won. Above each stage: its name, the value that reached it and the number of deals. Below each open stage: its open deals now, with their value and expected revenue. Below Won: the deals won this month and their value.
3. Three columns: follow-ups, then the two monthly charts, then recent activity. Revenue won by month is a line chart, and deals won by month a bar chart below it. Both are Midnight, with this month in Sea Green.

Charts show exact figures on hover and have a text summary for screen readers.

**Tables** sit in one panel, with search, the filter and the add button above. Edit and delete are labelled icon buttons at the end of each row.

**Record pages** have the details in a panel on the left and the timeline, or linked records for an organization, on the right. A form for logging an activity sits at the top of the timeline.

**Pipeline** has the board's totals at the top right. Under them, a slim bar shows how the open value divides between the four open stages. Each column is a white panel with its stage name on a pale tint, its figures and an add button, and holds pale gray cards. Six columns fit side by side, with Won and Lost a little narrower. The board scrolls sideways when the window is narrow, and each column scrolls by itself.

**Forms** open in a panel from the right, and confirmations in a small dialog. Both can be used with the keyboard: focus moves in, Escape closes, and focus returns afterwards.

**Loading, empty and error states.** Every screen has all three. Empty lists offer the add button, and errors offer Try again. Successful saves show a brief message.

### How it fits together

```
Browser: React app :5173  --/api-->  FastAPI :8000  -->  SQLite: data/accountable.db
```

`npm run dev` starts both servers, listening on this computer only. Vite passes `/api` requests to the backend. If a port is in use, the app stops with a message saying which one.

```
backend/accountable/
  main.py            app setup and startup
  config.py          settings, from environment variables
  db.py              engine, connections and transactions
  tables.py          SQLAlchemy Core tables
  schemas.py         what the API accepts and returns
  routers/           HTTP only, one file per kind of record
  services/          business rules and queries, including stages.py and dashboard.py
  seed.py            sample data
backend/tests/
frontend/src/
  api/               fetch client, types and queries
  components/        shared: table, form, badge, dialog, timeline
  features/          dashboard, organizations, contacts, deals, pipeline
  lib/               money, dates and stage helpers
e2e/
```

Three choices keep it ready for sign-in, Supabase and ERP:

- **Business rules live only in the backend's services.** Routers don't hold rules, and neither do screens. The exception is the board, which works out its own totals so they change at once.
- **Every request gets its database connection from one FastAPI dependency.** A signed-in user can be added in the same place.
- **The database address is a setting, `DATABASE_URL`,** and only portable SQLAlchemy Core features are used. Tests point it at their own database.

### Libraries

| Need | Choice |
|---|---|
| Pages and links | React Router |
| Loading and saving data | TanStack Query |
| Tables | TanStack Table |
| Charts | Recharts. The funnel band is a small SVG component of our own, because Recharts' funnel doesn't draw this shape |
| Drag and drop | `@hello-pangea/dnd`: made for boards like this one, with keyboard support |
| Forms | React Hook Form |
| Styling | Tailwind CSS, with the brand's colors and fonts as its theme |
| Dialogs | Radix UI. Drop-down lists are the browser's own |
| Icons and brief messages | Lucide and Sonner |
| Fonts | Fontsource packages, bundled with the app |
| Starting both servers | `concurrently` |

### Data

Every table has an `id`, `created_at` and `updated_at`, except `stage_changes` and `app_meta`, which are never edited. Times are stored in UTC and shown in local time. Dates have no time.

**organizations**: `name`, `website`, `industry`, `notes`

**contacts**: `name`, `email`, `phone`, `job_title`, `status` (`lead`, `qualified`, `customer`), `organization_id`

**deals**

| Column | Notes |
|---|---|
| `name` | |
| `organization_id`, `contact_id` | Optional |
| `stage` | One of the six |
| `value_cents` | Whole number of cents, which avoids rounding errors |
| `probability` | 0 to 100 |
| `close_date` | Expected while open, actual once closed |
| `expected_close_date` | The remembered date. Set only while closed |
| `last_open_stage` | For the funnel. `new` if the deal was added as Won or Lost |
| `lost_reason` | Only when Lost |
| `position` | Place in its column, from 0 |

**activities**: `type`, `contact_id` or `deal_id` (exactly one), `description`, `happened_at`, `follow_up_date`, `done_at`

**stage_changes**: `deal_id`, `from_stage`, `to_stage`, `changed_at`

**app_meta**: one row, written with the sample data, that marks the database as no longer new

The database enforces the links, the allowed stages, statuses and types, and the "exactly one" rule. Deleting unlinks or deletes linked rows through the foreign keys (`SET NULL` or `CASCADE`). SQLite needs foreign keys switched on for each connection. Python 3.12's `Connection.setconfig` does this without raw SQL.

### API

JSON under `/api`.

| Endpoint | Purpose |
|---|---|
| `GET`, `POST /organizations`, `/contacts`, `/deals` | List all, or add one |
| `GET`, `PATCH`, `DELETE` on `/organizations/{id}`, `/contacts/{id}`, `/deals/{id}` | One record |
| `POST /deals/{id}/move` | Drop a card: `stage` and `before_deal_id`, which is null for the end of the column |
| `GET /contacts/{id}/timeline`, `/deals/{id}/timeline` | Timeline, newest first |
| `POST /activities`, `PATCH`, `DELETE /activities/{id}` | Log, edit, mark done or delete |
| `GET /stages` | Stages in order, with their usual probabilities |
| `GET /dashboard` | Everything the dashboard shows |

- Lists return every record, with linked names and the counts that delete messages need. The browser searches and sorts them, which is quick at 500 records. Larger data will need this moved to the server.
- `PATCH` changes only the fields it's sent. The deal form sends only what the user edited, which is how the backend applies S1 to S5. The form previews the stage's probability and close date as soon as a stage is picked.
- The backend works out `is_late` and each follow-up's overdue, today or upcoming state, so every screen agrees.
- A move updates the deal, the order of both columns and the stage history in one transaction.
- Invalid input returns 422 with a message for each field, and a missing record returns 404. Unexpected errors are logged, and the browser gets a plain message.

## Testing

`npm test` runs all three sets and fails if any test fails. Each uses its own temporary database. The backend gets "today" from one replaceable function, so date rules can be tested on fixed days.

- **Backend (pytest)**: stage rules S1 to S7, card order, deleting, timelines, every dashboard figure against hand-worked examples, validation, and loading the sample data once only.
- **Frontend (Vitest)**: money and date formats, table search and sort, board totals, and forms.
- **End to end (Playwright, installed Chrome)**: the journeys below. Each also fails on any error in the browser's console.

| Success criterion in the intent | Requirements | Proof |
|---|---|---|
| 1. Starts on the dashboard with sample data | G1, G3, G6 | Open the app and visit every section |
| 2. Add, find, sort, edit and delete | G2, G4, T1–T4, T6, E1–E5, Deleting | Each action for all three tables, then refresh, restart and reset |
| 3. Filter contacts, see linked records | T5, R1–R4 | Filter by each status, follow links between records |
| 4. Pipeline | S1–S7, P1–P6 | Drag across and within columns, check totals, refresh, add in a column |
| 5. Activities and follow-ups | A1–A5, D2 | Log, edit, mark done and delete, from a contact and a deal |
| 6. Dashboard figures | D1–D4 | Win a deal and add a follow-up, then check the figures change |
| 7. Look | Look, Layout | Each screen checked by eye against the brand and the chosen mockup |
| 8. Used end to end | All, with G5 | A full run in a real browser as a salesperson, plus a check with 500 of each record |

## Not in the MVP

As listed in `docs/intent.md`: starting empty, sign-in and several users, dark mode and phone layouts, AI features, integrations, other currencies, further reports, tags and custom fields, changing the stages, and importing or exporting.
