# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

- `docs/spec.md`: read this first. The whole product as it stands today, and the authority on it
- `docs/changes/<branch name>/`: one folder for each change, with its `intent.md` and `plan.md`
- `docs/TECH_STACK.md`: the stack
- `docs/BRAND.md`: the look, for UI work
- `docs/STATUS.md`: what's done so far
- `docs/REVIEW.md`: what to check when reviewing a change

The current change is the one named after the current git branch. Read only its folder in `docs/changes/`, if it has one. The other folders are history, and may no longer be true.

## Commands

Run these from the root of the repo:

- `npm run dev`: start the app at http://127.0.0.1:5173
- `npm test`: all the tests. `npm run test:backend`, `test:frontend` and `test:e2e` run one kind
- `npm run check`: lint and types
- `npm run seed`: replace everything in the database with fresh sample data

Update `docs/STATUS.md` when you finish a piece of work
