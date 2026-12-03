# SkillMastery

An offline-first, self-paced learning programme for a 24-week Flutter, Dart and UI/UX course. It is the programme guide, not the classroom: it shows the current lesson, recommends one small Build or Explore session for the time you have, and keeps practical evidence honest.

**Live app:** <https://skillmastery-jay.vercel.app/>

One 24-week track is bundled — **Flutter, Dart & High-Craft UI/UX** — and you can add a custom track for anything else. Progress lives only in your browser.

## What it does

- **Today** — the current week and lesson, one Up next group (Build/Explore choice, a 20/45/60/120-minute allowance, the recommendation with reasons and one primary action), the practice loops due today with one-tap ratings, the day's unfinished drills, the week's credited range, the daily proof and a closed “How Today decides” note.
- **Tracks** — one roadmap: the active track's weeks in a grouped list per stage, one row per week with its honest range and a status word (Mastered, In progress, Open, Locked), plus the track sheet, practice loops and the per-track library. A week page leads with its title, the one idea, “You build”, the git habit, Before you begin and a 2×2 totals block, then seven lesson cards with the four callouts and a sticky checkpoint bar.
- **Review** — one screen with one segmented switch: Concepts (ledger, search, filters, one grouped concept list) and Practice (a Queue / Deck / Prompts sub-switch for the SRS queue, Anki-compatible deck and editable prompt skills).
- **Library** — a segmented Resources / Books screen: resources as rows with kind, estimate and reading status; books as rows with chapter progress. Kind and text filters stay.
- **Progress** — a summary strip, the marks the evidence already earned, a consistency ratio and the Obsidian, record and JSON backup exports — all grouped lists. Explore sessions and optional game-layer reading stay separate.
- **Setup** — three one-question steps (what Build and Explore mean, a usual sitting length, an optional AI key), each skippable, and the app never blocks Today.
- **Explore sessions** — reading, watching, comparing and retrieval can be planned for a chosen allowance. They survive reload, finish early without guilt, and never unlock a practical week.
- **Practice loops** — short repeatable drills with a cadence and an honest estimate range. One tap logs Hard, Steady or Easy; a note is optional. Five easy taps in a row suggests a harder level or a move to occasional. Today shows “4 of 7 days had practice”, never a streak. Loops support the week and never count toward it.
- **Tracks** — the switcher groups Active, Later and Archived. Each row opens a sheet with exactly three actions: archive, reset progress, or delete to Recently deleted. Long-press is a shortcut to the same sheet; the icon button beside every row is the plain path.
- **Add a skill** — three ways, all under a minute: Quick Start (name, optional goal, one to three starter drills), a goal that returns a validated blueprint in one AI call, or a pasted blueprint from any assistant. A blueprint is one or two weeks plus loops and seed cards; later weeks use the week writer.
- **Proof, not scores** — a daily answer (without notes, with notes, not yet) and a four-question checkpoint. Only a cold day proof, all Build tasks, and four yes answers form practical mastery.
- **Prerequisites and relearning** — each week after Week 1 derives its assumed abilities, concept evidence and review links. Review again opens the material without erasing evidence; reset has a precise, warned scope.
- **Recently deleted** — every week or track you delete waits in a 20-item trash. Restore brings back its concepts, cards and day cards; removal there is permanent.
- **The record** — Settings and Progress export `skillmastery-record.md` with each week's Build/Explore ranges, proofs, concepts, checkpoint and review note. It is readable, not importable.
- **Help** — searchable grouped topics, each opening a sheet with a truthful answer for the actual setup: Zed, Flutter CLI, a physical phone, GitHub, backups, offline limits, reset scope, AnkiDroid TSV import and the optional AI helper.
- **Command palette** — `Cmd/Ctrl+K` searches weeks, concepts, cards, resources and books across every track, and carries the actions: add a skill, manage this track, open practice loops, jump to a view.
- **Installable PWA** — offline app shell, cached routes, maskable icons and explicit Android install steps.
- **Optional cloud sync** — sign in with Google to merge progress across your laptop and phone. Off by default, and the app stays fully usable with no account.
- **Optional AI** — the prompt runner and the week writer use any provider you connect: OpenAI, Anthropic, OpenRouter, Groq, DeepSeek, Mistral or any other OpenAI-compatible endpoint. The key and the endpoint stay on the device.

### Self-paced rules, not timers

- A task carries an estimate range. Checking it credits the range to the relevant Build or Explore evidence; unchecking removes it. No timer runs in the background.
- Build means practise or make something. Explore means read, watch, review or compare. Explore is optional and prepares the next Build; it never opens a week.
- A week is mastered when every Build task is checked and the four-question checkpoint passes. A week with no Build task has a guided empty state and cannot be mastered.
- The composer suggests at most three whole activities, fitting their upper bounds. If the next Build task is longer than the allowance, it stays first with its honest range.
- Available time shapes a recommendation, never a quota. There are no mandatory daily minutes, behind warnings or countdowns.
- A practice loop is due by cadence, not by a deadline: a daily drill appears each day, a weekday drill Monday to Friday, and an “any time” drill is always available and never overdue. A log records how it felt, never how long it took.
- Lesson slots are 1–7 inside a week, not dates. A gap does not move the lesson backwards.
- The checkpoint asks four yes/no questions: explain it, build it without the notes, finish it on the phone, debug it when it breaks.
- Deleting is recoverable. Day and week resets clear only their named scope, are undoable, and synchronise as watermarks so another device cannot resurrect cleared evidence.

## Project docs

- [`DESIGN.md`](DESIGN.md) — the compact Learning Programme design map.
- [`.impeccable/design-full.md`](.impeccable/design-full.md) — the full token, typography, component, copy and accessibility contract.
- [`AGENTS.md`](AGENTS.md) — engineering contract for contributors and AI agents: architecture, data invariants, migrations, testing, deployment and the AI proxy contract.
- [`docs/CONTENT-STYLE.md`](docs/CONTENT-STYLE.md) — the day-card standard: plain instructional English, low working-memory load, fixed field budgets and the executable checks.

## Stack

React 19 · TypeScript (strict) · Vite 8 · Tailwind CSS 4 · Zustand 5 · sharded IndexedDB (`idb-keyval`) · Zod backup validation · `vite-plugin-pwa` · Vitest + Testing Library · optional Firebase Auth + Firestore on the Spark plan.

The seeded content is plain TypeScript under `src/data/`. The only server-side code is a stateless `/api/chat` proxy for the optional AI helper. There is no required account, analytics, telemetry or runtime curriculum request, and the AI key stays in the browser. Optional cloud sync is explicit and off by default.

## Local development

```bash
npm install
npm run dev          # http://127.0.0.1:5173
npm test             # engine, store, seed, storage, export and UI tests
npm run lint
npm run build        # PWA production build in dist/
npm run preview
```

The production build uses the relative base `./`, so `dist/` also works at a host root or under a subpath.

## Content layout

- `src/data/weeks/week-01` through `week-06` — authored seven-day modules with day cards and any checklist overrides.
- `src/data/curriculum/blueprint.ts` — the 24-week route: three threads (Dart, Flutter, design), knowledge points, project, git habit, checkpoint and seven day focuses.
- `src/data/tracks/` — tracks, checklists, cards and resources for all 24 weeks.
- Git is part of the course: Week 1 ends with a first push, Week 2 with a branch and pull request, every later week with a commit and push, and Week 24 with a signed release tag.

### Writing a week

One authored week lives in one folder: `src/data/weeks/week-02/index.ts`. The app discovers every `week-*/index.ts` automatically, so adding a week does not change the seed, the track, the storage migration or the router.

```bash
npm run content:brief -- 2   # blueprint, checklist, earlier cards, source section, exact prompt
npm run content:check        # prose, day alignment, Build evidence, links and ids
```

Open this project in OpenCode and run `/generate-week 2`, or simply ask for "week 2 content". The week-writer skill reads the brief, writes the single module and runs the checks. The checklist stays the evidence layer; a day card only explains the day.

## Local-first data

- IndexedDB is the store, split into shards: one per track, one per recall ledger, one per week of day cards. A save rewrites only what changed, and a last-known-good copy is kept in case a shard goes missing.
- localStorage holds device-local settings only (theme, the optional AI key, the install identity). It never holds a copy of your progress.
- Storage health comes from the browser's own quota report. Past 80% you get a reminder to export a backup; nothing is deleted to meet a limit, and there is no budget to adjust.
- On boot a complete shard set wins, then the last good copy, then a pre-v11 file. Invalid data is quarantined and a fresh seed opens with an explicit warning.
- JSON backups are schema-validated before import and can replace all data or merge by id. They include prompt-skill edits and Explore sessions; they never include the AI key, the AI connection choice or device-local defaults.
- A seed-version upgrade refreshes authored curriculum text, day plans and new resources without wiping checks, checkpoint history, Explore sessions, reset markers, notes, reading status or user-added weeks and links.
- Upgrading from a pre-v10 payload maps active/passive tasks to Build/Explore, preserves historical evidence, and drops obsolete capacity fields. Legacy journey dates remain import-only.
- Obsidian export writes Markdown frontmatter, phases, weeks, Build/Explore ranges, concept proofs, recall cards, Explore sessions, canon progress and resources. The record export focuses on practical evidence.

The optional AI key is stored separately under `skillmastery:ai-key` in this browser. It is sent only to the same-origin `/api/chat` proxy when you press **Run prompt** or, on a later week, **Write the seven cards**; **Forget key** removes it.

Export a JSON backup before clearing browser storage or changing devices. There is no cloud copy unless you sign in.

## Optional cloud sync (Firebase Spark)

The app works with no account. Sync is opt-in in **Settings → Cloud sync** and uses the free Firebase Spark plan: Google sign-in plus one small Firestore document per local shard, kept under the 1 MiB limit by splitting and hashing. There is no server code and no billing account.

1. Create a Firebase project on the Spark plan.
2. Enable **Authentication → Google** and add `skillmastery-jay.vercel.app`, the two team aliases and `localhost` as authorised domains.
3. Create **Cloud Firestore** in production mode and publish [`firestore.rules`](firestore.rules) with `npm run rules:deploy` after `npx firebase login`.
4. Add the web app config as Vercel environment variables (and `.env.local` for development). A change here needs a new deployment; editing an environment variable does not rebuild the running one.

```bash
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_APP_ID=...
```

These are public client identifiers, not secrets. Access is controlled by the rules, which allow a signed-in user to read and write only their own `users/{uid}` documents.

**What syncs:** checks, proofs, checkpoint answers, cards, day proofs, books, day cards, Explore sessions, reset watermarks, bug notes, prompt-skill edits, the Recently deleted list, and track delete or restore state.
**What stays local:** the usual session suggestion, reading size, theme, undo history, legacy journey dates, the last-known-good recovery copy, the AI key and the AI endpoint choice. The AI key is never written to Firestore or a backup.

A pull is merged, never applied wholesale: the newest task touch wins, a passed gate stays passed unless a newer reset watermark clears it, a card keeps its review count, Explore sessions merge by id, a deleted week is not resurrected, and a deleted track stays deleted until you restore it. Sync reads one manifest, then fetches and pushes only the shards whose content hash differs. Each shard is refused above 750 KB, well inside Firestore's 1 MiB document limit.

When sync misbehaves, **Settings → Cloud sync → Test connection** reports the project, the account and whether the Firestore rules allow a read, and **Copy details** produces a block you can paste. The four setup gates and what each failure means are in [`docs/SYNC-SETUP.md`](docs/SYNC-SETUP.md).

## Install as an Android app

1. Open <https://skillmastery-jay.vercel.app/> in Chrome on Android.
2. Use **Settings → Install app**, or Chrome's **⋮ → Add to Home screen / Install app**.
3. Launch the icon like a native app. The service worker caches the shell on first load; later opens and hash-route refreshes work offline.

## Hosting

Vercel builds `main` on every push (`npm run build`, output `dist`). `vercel.json` also states the build settings, the SPA rewrite (excluding `/api/`), and no-cache headers for `sw.js`, `registerSW.js`, `manifest.webmanifest` and `index.html`; fingerprinted assets are immutable.

`npm test`, `npm run lint` and `npm run build` must pass before a push. The only environment values are four public Firebase client identifiers for optional sync. The browser sends its device-local AI key, endpoint and model to `/api/chat` per request; the proxy forwards them without storing anything.

### Machine-readable

The build also emits `robots.txt`, `sitemap.xml`, `llms.txt` and `llms-full.md`, and injects a JSON-LD `WebApplication`/`Course` graph into the shell, so an agent that does not run JavaScript can still read the course. All of it is generated from `src/data/curriculum/outline.ts` and describes the bundled route only — no learner data, no checks, no timestamps beyond the publish date.

## Project map

```text
api/
  chat.ts           provider-neutral AI proxy for the optional prompt runner
src/
  components/       layout, sheets, primitives
  data/             seed track, authored weeks, 24-week blueprint, books, prompts
  engine/           learning, sessions, resets, estimates, concepts, proofs, SRS, search
  features/         today, plan, review, concepts, recall, library, progress, help, start
  lib/              hash router, dates, export utilities
  services/         storage, validation, seed upgrades, history, exports, AI client, sync
  store/            Zustand state, UI sheets and persisted actions
  test/             Vitest setup
```
