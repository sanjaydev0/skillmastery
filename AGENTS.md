# AGENTS.md

Repository instructions for AI agents and human contributors working on **SkillMastery**.

Read these first, in order:

1. `DESIGN.md` — the visual and copy contract.
2. `README.md` — product behaviour and user-facing setup.
3. `docs/source/flutter-24-week-plan.txt` — the long-form source plan behind the Flutter track.
4. This file — engineering rules, data invariants, and known traps.

The workstation-level `AGENTS.md` still applies (CachyOS, Hyprland, Zed, 8 GB RAM). This file adds repo-specific rules.

---

## 1. What this repo is

SkillMastery is an offline-first React PWA that acts as a control centre for a six-month Flutter, Dart and UI/UX course. It is deployed only on Vercel at <https://skillmastery-jay.vercel.app/>.

It is **not** a course player, code editor, terminal, or cloud account. It stores progress locally, shows the next real task, keeps estimates honest, and points at external docs, GitHub and AnkiDroid.

One 24-week track is bundled (Flutter, Dart and High-Craft UI/UX). Weeks 1–6 have authored seven-day modules. Weeks 7–24 draw their weekly brief from the blueprint and gain day cards when a week module is written.

The programme is self-paced and mastery-based. Each week has seven lesson slots rather than calendar dates. The current position is the first unfinished Build lesson; optional Explore supports it but never advances the week. Schema is v10. The record book is a linear route, a read-only concept index, Explore sessions, and two kinds of proof: the daily answer and the four-question weekly checkpoint.

**What is built:**

- Local-first foundation, honest estimates, the Learning Programme shell, the command palette and the mobile PWA.
- Authored Weeks 1–6, the 24-week blueprint, Help, the resource library and the optional AI prompt runner.
- Self-paced course: short setup, the vertical/horizontal session composer, Build/Explore recommendations, Practice Loops with one-tap ratings and a 7-day rhythm, the day-card layer, a reviewed draft flow for AI week generation, the three-thread syllabus, prerequisites, derived marks, scoped reset watermarks and a restorable trash.
- Track lifecycle and zero-burden creation: archive, reset progress and delete on one sheet, and three ways to add a skill (Quick Start, a validated AI blueprint topped up by the per-week writer, or a pasted blueprint from any assistant).
- The record book: a derived concept index, the daily proof, the four-question weekly checkpoint, the review queue, estimate-aware Obsidian/record exports and optional sync.
- **Not built:** a native Android companion and a second language track. Do not assume either exists.

---

## 2. Non-negotiables

- **Vercel only.** No GitHub Pages workflow, no `gh-pages` branch, no second host. The live alias is `skillmastery-jay.vercel.app`.
- **Local-first.** The app works with no account, no analytics, no telemetry and no runtime curriculum fetch. Progress lives in sharded IndexedDB with no second full copy. Optional cloud sync is built and strictly opt-in: every feature must work with no account, and nothing may require sign-in.
- **No time tracking.** No timers, stopwatches, elapsed time, session countdowns or “time remaining”. Estimates are ranges; checking a task credits the whole range.
- **Two layers, one truth.** `checklist` items carry `day` and are the evidence layer. `dayPlans[weekId]` carries the editorial card: title, summary, tasks, direction and design note. Checking a task is the only thing that earns credit; a day card never claims progress.
- **Authored weeks are protected.** Do not replace Weeks 1–2 or any reviewed module with generated copy. Weeks 3–24 may be generated only through the blueprint brief, must pass `checkDayPlans`, and must be reviewed before they are canonical.
- **Zed + Flutter CLI + physical phone.** Do not reintroduce Android Studio, an emulator, or an IDE-specific workflow into the course or Help.
- **Plain first, depth on demand.** Write for an adult beginner who has never programmed. Define every term the first time it appears. Runtime, compiler and architecture detail belongs behind “Go deeper”, never in the first paragraph.
- **Never commit secrets.** The AI provider key is device-local. It must never appear in `AppData`, an export, a fixture, a screenshot, a log, or `vercel.json`.
- **Do not delete user data to fix a bug.** Backups and storage migrations must be additive or explicitly confirmed by the user.

---

## 3. Commands

Node `>=22.12.0` (`.nvmrc` pins 22).

```bash
npm install
npm run dev        # Vite dev server, http://127.0.0.1:5173
npm test           # Vitest suite
npm run lint       # oxlint
npx tsc -b         # type-check without emitting (also runs inside build)
npm run build      # tsc -b + Vite production build into dist/
npm run preview    # serve dist/ on http://localhost:4173
```

Before every push:

```bash
npx tsc -b && npm test && npm run lint && npm run build
```

`npm run lint` must report zero errors. Do not add new warnings. Do not silence a warning with a blanket disable.

---

## 4. Architecture map

```
api/chat.ts              Stateless AI proxy, any provider (not in the app tsconfig)
firestore.rules          Owner-only rules for the optional cloud sync
src/
  App.tsx                Route switch, hydration gate, global sheets
  main.tsx               Boot, autosave start, PWA registration
  components/
    layout/              AppShell, command palette, settings, trash, track switcher
    ui/                  Primitives, Sheet, Toaster
  content/               The day-card style standard and its executable checker
  data/
    tracks/              Authored subject: weeks, concepts, cards, resources
    curriculum/          blueprint.ts: the static 24-week Flutter route
    weeks/               One folder per authored week; day cards and optional checklist
    seedData.ts          Fresh AppData seed
    prompts.ts           Editable prompt-skill templates
    books.ts, rhythm.ts  Shared canon and daily rhythm
  engine/                Pure logic: estimates, gating, concepts, proofs, mastery, SRS, search
  features/              One folder per view; concepts/recall/vault map to map/practice/library
  hooks/                 History-depth and AI-key hooks
  lib/                   Router, dates, utilities (Anki export, downloads, cn/percent)
  services/              Storage, migrations, seed upgrade, history, exports, validation, install, AI client, cloud sync
  store/                 Zustand AppStore and uiStore
  types/schema.ts        The single source of truth for persisted entities
  index.css              Design tokens and component classes
public/                  Icons, manifest assets
docs/source/             Long-form course source (not shipped)
```

**Routing** is hash-based in `src/lib/router.ts`. The four destinations are `today`, `tracks`, `map` (Review) and `progress`; `practice`, `library`, `help`, `more` and the short `start` setup are real routes reached from utility slots. Tracks absorbed the old course list, the practice loops and the per-track library, so `#/plan` (the list) resolves to `tracks` while `#/plan/<weekId>` still opens week detail. Legacy hashes (`overview`, `curriculum`, `nodes`, `recall`, `vault`) must keep working; `curriculum` now lands on Tracks. Concept detail is `#/concept/<id>`, and the old `#/node/<id>` hash still opens the same record.

**State** is one Zustand store (`AppStore`) plus a small UI store for sheets, palette and toasts. Engine functions are pure and independently tested. Do not put derived totals into storage.

---

## 5. Data model and invariants

Schema: `SCHEMA_VERSION = 10`, `SEED_VERSION = 13` in `src/types/schema.ts`.

`AppData` contains:

- `subjects[]` — each with phases, weeks, concepts, day proofs, cards, resources, `exploreSessions` and `progressResets`.
- `books[]` — the shared 30-minute canon.
- `dailyLog`, `overrides`, `prefs`, `planner`.
- `promptOverrides` — edited prompt skills keyed by authored prompt id. Included in backups.
- `journey` — legacy start/pause history and the optional game layer. Dates are completion history only and never drive progression.
- `dayPlans` — editorial cards keyed by week id, seven per week. Absent weeks are generation-ready.
- `trash` — the last 20 deletions, restorable. A purged week also drops its day cards.
- `activeSubjectId`, `schemaVersion`, `seedVersion`, timestamps.

Rules:

1. **Estimates** live on `ChecklistItem.estimate` (`{ min, max }`). A legacy `minutes` field is a fallback only. `estimateOf()` handles the fallback; `formatEstimate()` renders a task range; `formatTotal()` renders any aggregate. `DayPlan.estMinutes` is import-only legacy and is never displayed or used for fit.
2. **Completion credit.** Checking a task adds its full estimate range to the completed total for the relevant Build or Explore kind. The planned total stays fixed; unchecking removes the credit. Do not add a separate “actual time” field.
3. **Lesson slots.** `ChecklistItem.day` and `DayPlan.day` are slots 1–7 inside the week, not weekdays. `journey.startWeekday` may label a legacy weekday but never advances the current lesson. Two fields called “day” must not be conflated.
4. **Device-local defaults.** `planner` holds only `sessionMinutes` (`20 | 45 | 60 | 120`); it shapes the composer's first suggestion. Importing a backup or resetting never replaces it. `AppPrefs.textScale` (`100 | 112 | 125`) is also device-local. There is no weekly capacity contract.
5. **Gating and mastery.** A week is available when the previous week is mastered or an audited override exists. A week is mastered when every Build task is checked and all four checkpoint answers are yes (`explain`, `build`, `finish`, `debug`). Explore never opens a week. A zero-Build week cannot pass. `legacyMasteryAt` preserves a pre-v10 passed week.
6. **Proof is earned, never guessed.** A concept carries only its `checks` and a review date; a day carries one `DayProof` (`cold`, `warm`, `failed`). Only `cold` advances the proof ladder (`1, 3, 7, 14, 30, 60` days). There is no 1–5 score, no manual mastery button and no second ledger.
7. **Cards** use the fixed ladder `1 / 3 / 6 / 10 / 7 days` (`SRS_INTERVALS`). `scheduleStep` indexes it; `dueAt` is epoch ms. Review grades map through `gradeCard`.
8. **Explore sessions and resources.** A done `ExploreSession` records an intention and typed activity references, never elapsed time. Ready and cleared sessions are not evidence. Resources are `docs | curriculum | article | video | example`, with an optional estimate; books are separate. Unknown-length resources are not auto-fitted.
9. **Prompt skills** are authored in `src/data/prompts.ts`; learner edits live in `AppData.promptOverrides` and win a backup merge. The AI key is not AppData: it lives only under `skillmastery:ai-key` in localStorage, next to the endpoint and model under `skillmastery:ai-config` and never enters a backup or export.
10. **Day cards are stored, rollups are derived.** `dayPlans[weekId]` holds the editorial layer; `summariseWeek`/`summariseSubject` derive Build and Explore ranges. Never store a computed total.
11. **Resets are scoped watermarks.** `ProgressReset` records a week or a week-and-lesson reset. The pure reset path clears only that scope, marks matching Explore sessions cleared, and is applied after sync merge. Evidence written after the watermark survives. Undo covers the local action.
12. **Marks are derived, never stored.** `milestonesFor()` reads checked tasks, passed checkpoints and proved concepts. A mark never counts days, sessions or streaks.
13. **The game layer is derived and optional.** `gameStatsFor()` pays 10 XP per checked task, one 15 XP Build-day bonus per calendar day, 40 XP per cold day proof, 120 XP per cleared checkpoint and 200 XP per finished week. It never pays a second time and is off in Today by default.
14. **Consistency and journey history are not progression.** A ratio of days with Build or Explore evidence may be shown, but no streak, elapsed day count or pause state gates a lesson. Migrated journey dates remain import-only.
15. **Practice Loops are horizontal, like Explore.** A loop is a repeatable drill with an estimate range, a cadence and a one-tap rating. Loops never advance a week, never count toward a checkpoint and never gate a lesson. A loop log records a date and a rating, never a duration; a loop is due by cadence, not by a deadline. `Subject.loopResetAt` clears history while keeping the definition. Each loop keeps at most 730 log entries, and a loops shard over 750 KB rolls cold history into `loopArchive`.
16. **Track status is attention, never access.** `Subject.status` is `active`, `backlog` or `archived`; every status still opens and still gates by the same rules. More than three active tracks shows a calm hint, never a block. The lifecycle has exactly three verbs beyond switching: archive, reset progress, delete. Reset uses the watermark path and keeps content; delete writes a tombstone and lands in `trash`. The last track cannot be deleted.

### Persistence

- IndexedDB database `skillmastery`, object store `state`, now sharded. The pre-v11 single-document key `app-data-v1` is read once during migration and removed after the first successful shard write. The legacy database `masteryharness` is migrated once.
- Shards, each written on its own: `sm:meta` (versions, preferences, journey, books, track index), `sm:trash`, `sm:track:{trackId}`, `sm:loops:{trackId}`, `sm:recall:{trackId}`, `sm:dayCards:{weekId}`, plus `sm:manifest` (per-shard version, timestamp and hash) and `sm:recovery` (one whole-payload last-known-good copy).
- A save rewrites only the shards whose objects changed, decided by reference identity in `src/services/shards.ts`. Autosave debounces 150ms and flushes on `pagehide` and visibility change.
- localStorage is a device-local whitelist only: `skillmastery:theme`, `skillmastery:ai-key`, `skillmastery:device-id`, `skillmastery:persist-asked` and small sync/auth markers. It no longer holds a copy of `AppData`. Do not add one back: a second full copy is what sharding replaces.
- Storage health is reported from `navigator.storage.estimate()` and warns above 80% of the browser's real quota (`STORAGE_WARN_RATIO`). There is no fixed MB budget, no control for it, and no write is ever blocked.
- Boot: `loadPersisted()` prefers a complete shard set, then `sm:recovery`, then a pre-v11 single document; a shard whose hash does not match its manifest entry counts as missing. Invalid data is quarantined and a fresh seed opens with an explicit warning.
- Export is schema-validated on import. A backup is still **one whole JSON file** for v10 and v11; only storage and sync shard. Replace and merge are different operations; merge keeps the higher book chapter, unions daily log items, and lets this device's prompt-skill edits win while incoming files only fill gaps.
- Undo history is **session-only**, 50 entries, and excludes preferences and navigation. It includes prompt-skill edits and covers Explore sessions, scoped resets, day cards, track deletion and restore. Reset watermarks persist in `AppData`; Undo restores the local action. Do not claim persisted undo checkpoints.
- Deleting a week records its concepts, cards and day proofs in `trash`, so a restore returns the record as it was.
- Seed upgrades are non-destructive: `refreshSeedContent()` refreshes authored weeks, preserves checks, gate attempts, notes, overrides, Explore sessions, reset watermarks and user-added weeks/items, and appends new seed resources without touching reading status or user-added links. Authored seed ids ending in `-cN` are replaced by matching day + Build/Explore task. Removed seed resources are never deleted.

### Optional cloud sync

- **Opt-in only.** `src/services/cloudSync.ts` starts inert unless the four public `VITE_FIREBASE_*` values exist. Signing out leaves the local app untouched.
- **Documents.** One Firestore document per local shard: `users/{uid}/meta/core` (`sm:meta`), `users/{uid}/meta/trash` (`sm:trash`), `users/{uid}/tracks/{trackId}`, `users/{uid}/loops/{trackId}`, `users/{uid}/recall/{trackId}`, `users/{uid}/dayCards/{weekId}`, plus cold history in `users/{uid}/loopArchive/{trackId}-{YYYY}`. Each carries `id`, `payload` (the serialised shard), `hash`, `version`, `updatedAt` and `deviceId`. `src/services/syncShards.ts` is the only place that knows the local-to-remote mapping.
- **Manifest.** `users/{uid}/meta/manifest` is a map of shard key to `{ version, updatedAt, hash }` and is always written with `merge`, so two devices never erase each other's entries. `legacyMigratedAt` records that the pre-v11 layout has been imported.
- **One read decides the work.** A sync reads the manifest, compares hashes, fetches only shards whose hash differs, and pushes only shards whose hash differs. Hash equality, not timestamps: a wrong clock cannot lose a check, and two devices that already agree do nothing. A remote shard whose hash does not match its manifest entry is ignored, never merged.
- **Size.** Firestore caps a document at 1 MiB and rules cannot measure bytes, so `SHARD_LIMIT_BYTES` (750 KB) refuses the push. A loops shard over the limit rolls cold history into `loopArchive/{trackId}-{year}` inside the same batch, then trims the local copy once the commit lands.
- **Merge, never replace.** `mergeAppData` in `src/services/syncMerge.ts` is monotonic: the newest task touch wins, a passed gate stays passed unless a newer reset watermark clears it, a card keeps the higher review count, reading progress keeps the higher chapter, a week in `trash` is not resurrected, and a track with a newer `deleted` tombstone is not resurrected either. `trackTombstones` records delete and restore intent as `{ at, deleted }`; the newest intent wins, a tie keeps the deletion. Explore sessions merge by id, then resets apply. Device-local planner, theme, journey and prompt edits never travel.
- **Secret boundary.** The AI key is not in AppData, so it cannot be pushed. Firebase config is public client data; access control lives in `firestore.rules`.
- **No server.** Sync talks to Firestore directly from the browser. Do not add a Vercel route, background sync or polling.
- **Diagnosis.** `src/services/syncDiagnostics.ts` turns a Firebase code into the one screen that fixes it: rules, database, authorised domain or sign-in method. `testSyncAccess()` in `cloudSync.ts` is the same probe that gates the first sync, exposed as **Settings → Cloud sync → Test connection**. Keep the two paths on the same translator, and keep the copyable report free of keys.
- **Rules deployment.** `firebase.json` and `.firebaserc` pin the project and the rules path, so `npm run rules:deploy` publishes `firestore.rules` after one `npx firebase login`. The setup checklist is `docs/SYNC-SETUP.md`; keep it in step with this section.

### Migrations

- Schema change → bump `SCHEMA_VERSION`, add a `migrateAppData` step, keep a raw pre-migration backup, add tests, and verify an old export still imports.
- Schema v14 adds `Subject.status` (`active | backlog | archived`). A v13 payload starts active, so nothing disappears from the switcher.
- Schema v13 adds `Subject.loops`, `Subject.loopResetAt` and the seeded starter drills. A v12 payload starts with no loops and is otherwise untouched.
- Schema v12 adds `trackTombstones`, the delete and restore intent per track id. A v11 payload starts with `{}`, so nothing is hidden by the upgrade.
- Schema v11 shards persistence into `sm:meta`, `sm:trash`, `sm:track:{id}`, `sm:recall:{id}` and `sm:dayCards:{weekId}`. The `AppData` shape did not change, and `AppPrefs.localStorageThresholdMB` was removed with the mirror it configured.
- Schema v10 maps `ChecklistItem.context` `active → build` and `passive → explore`; adds `Subject.exploreSessions`, `Subject.progressResets`, video/example resources and optional resource estimates; records pre-v10 mastery as `Week.legacyMasteryAt`; maps `planner.sessionMinutes` to the nearest allowed choice and drops legacy capacity fields; and adds `AppPrefs.textScale`.
- Schema v9 adds `ChecklistItem.touchedAt`, so a sync merge can let a later uncheck win over an earlier check; a v8 payload opens with the field absent and the old monotonic rule.
- Schema v8 adds `bugLog`, one line per local date.
- Schema v7 adds `DayPlan.transferNote`.
- Schema v6 adds `Concept`, `ProofCheck`, `DayProof`, `GateChecks` and `WeekReview`. Concept records are derived on seed; a v5 payload converts mastered nodes into carried concept checks, folds numeric gate scores into yes/no answers, and keeps the old values only as import-only fields. Do not drop a legacy `node` trash entry: accept it and discard it.
- Schema v5 turns `ChecklistItem.day` into a day slot 1–7. A v4 payload stored Sunday as weekday `0`, so the migration maps `0 → 7`; a v5 payload keeps a missing day missing, and does not invent one.
- Schema v4 folds the four per-day capacity fields into two weekly totals, and adds `journey`, `dayPlans` and `trash`. Those capacity fields remain accepted for old backups but are intentionally discarded by the v10 planner normaliser; only the session suggestion survives.
- Schema v2 predates `promptOverrides`; migration adds `{}` without touching the rest of the payload. A v1 backup still gets estimates and planner defaults in the same pass.
- Authored content change → bump `SEED_VERSION` and update `refreshSeedContent` + `seedUpgrade.test.ts`. Do not wipe checks to refresh copy. New resources are additive; do not replace the resource array.
- Never reuse an old seed id for a different task or resource.

---

## 6. Content authoring

- Flutter Week 1: 15 tasks spread across all seven days, with seven authored day cards, written for an adult beginner. Each day has evidence; most days pair optional Explore input with a Build output.
- Every day card follows `docs/CONTENT-STYLE.md`: one idea, a five-minute start, one concrete example, a named failure and an observable check. `checkDayPlans()` in `src/content/style.ts` enforces the mechanical rules in tests.
- Every day card names one idea that outlives Flutter. `transferNote` is one sentence, at most 25 words, in the shape “This is <mechanism>; you meet it again in <another language or domain>”. Name the mechanism, never the API.
- Week shape: Days 1–2 orient, 3–4 build/debug, 5 test, 6 apply, 7 buffer + checkpoint.
- Every week names an artefact (“You build”), a git habit, a one-sentence anchor, outcomes, rabbit holes, and a blind checkpoint. The blueprint carries three threads (Dart, Flutter, design) for all 24 weeks; a week page shows all three, and the Course syllabus lists them together. A coding week without a design thread is a content bug.
- Git is threaded through the whole course: Week 1 first push, Week 2 branch + PR, every later week commit + push, Week 24 signed release tag.
- Every authored week has at least one Build task. Task estimate ranges are honest and belong to the checklist; Explore never blocks mastery. Do not add a second lesson-minute budget or make content fit a weekly capacity quota.
- Technical terms are defined on first use. “Go deeper” carries the compiler/runtime detail.
- `docs/source/flutter-24-week-plan.txt` is reference material. `src/data/curriculum/blueprint.ts` is the executable 24-week summary; keep them aligned when changing the route.
- The track follows the same schema and UI. Keep the copy plain for an adult beginner; technical depth belongs behind “Go deeper”.

---

## 7. UI rules

`DESIGN.md` is the contract — a map with the non-negotiables; the full text lives in `.impeccable/design-full.md`. `src/design/contract.test.ts` enforces the mechanical rules. The short version:

- Native iOS feel: opaque grouped content (canvas `#f2f2f7` / `#000000`, cards `#ffffff` / `#1c1c1e`, `18px` corners, `0.5px` hairline separators) under opaque floating chrome (`--shell` top bar and tab bar). **No `backdrop-filter` anywhere.** The only translucent surface is the sheet scrim.
- One system typeface everywhere (`-apple-system … system-ui`; Roboto on Android is accepted), with `.h1` 34/700, `.h1-bar` 17/600, `.h2` 22/600, body 17/25, reading copy at 72ch. Mono is for real code only; numbers use `.num` (tabular figures).
- One blue accent (`#007aff` / `#0a84ff`) for the active state and the single primary action. Accent text uses `--accent-ink`. If two elements are accent-filled, fix one.
- Related stats share one grouped list; never nest a bordered box inside a bordered box. Day cards keep four callouts only: One idea, Common failure, Design note, What transfers.
- 12px minimum text. No ALL-CAPS eyebrows. No middle-dot meta strings. No `→` appended to links. No gradients, glows, glass, hover lifts or fake urgency.
- Touch targets `44px` minimum, `48px` on phone; visible focus ring; icon-only buttons need `aria-label`; hover styles only inside `@media (hover: hover) and (pointer: fine)`; never `transition: all`.
- Use tokens from `src/index.css`; never hard-code a hex in a component (the contract test fails one). `src/lib/theme.ts` is the only other literal, because the boot screen and `theme-color` exist before CSS.
- Use `cn()` for conditional classes, `percent()` for ratios, `formatEstimate`/`formatTotal` for time.
- The phone shell is Today/Tracks/Review/Progress; the desktop rail shows the same four. The track switcher, search, Settings, Help and the More hub are utility slots, never tabs. Settings and Help stay quiet utility actions.

When adding a view, update the router, the shell navigation, the command palette, and the More screen together. A view that exists only at a hash is not shipped.

---

## 8. Testing

- Engine logic, store actions, migrations, seed upgrades, storage, exports and the main smoke flow are covered. Keep it that way.
- Baseline: **490 tests / 67 files** (December 2026).
- Add tests for:
  - every new pure engine function;
  - every schema/seed migration;
  - backup import/export changes;
  - a UI flow that would silently lose data.
- Tests run in jsdom with `fake-indexeddb`; `src/test/setup.ts` installs the browser shims.
- UI tests use Testing Library and accessible roles/names. Prefer `getByRole('region', { name: 'Week totals' })` over CSS selectors.
- Do not snapshot the whole page; assert the behaviour the learner sees.
- `npm run build` is the final type-check; a passing `vitest` is not enough.

---

## 9. Deployment

- Push to `main` → Vercel builds `npm run build` and publishes `dist`.
- Project: `skillmastery` in team `jay-174b`.
- Production aliases: `skillmastery-jay.vercel.app`, `skillmastery-jay-174b.vercel.app`, `skillmastery-git-main-jay-174b.vercel.app`.
- After a push, verify:
  1. the deployment state is `READY`;
  2. the production alias points at that deployment;
  3. the live HTML references the same `assets/index-*.js` hash as `dist/index.html`;
  4. `POST /api/chat` with no key returns `401`, not the SPA HTML.
- `vercel.json` sets the SPA rewrite and no-cache headers for the shell, service worker and manifest. Fingerprinted assets are immutable.
- The build publishes four machine-readable files for outside agents, generated from `src/data/curriculum/outline.ts` by `src/services/agentFiles.ts` through the `agentFilesPlugin` in `vite.config.ts`: `robots.txt`, `sitemap.xml`, `llms.txt` and `llms-full.md`, plus a JSON-LD `WebApplication`/`Course` graph injected into `index.html`. They describe the bundled course only — never a learner, a check, a timestamp, the AI key or Firebase config — and a new week must appear in them with no prose edit. `src/services/agentFiles.test.ts` enforces both.
- The build uses the relative base `./`; do not change it to `/` without testing a subpath deploy.
- There are no server secrets or environment variables except the four public `VITE_FIREBASE_*` client identifiers for optional sync. The AI key must never become a server env var: the browser sends the device-local key to `/api/chat` per request, and the function forwards it without logging or storing it.
- Do not add GitHub Pages back. Do not add a second hosting provider.

### The AI proxy contract

- `api/chat.ts` is a stateless Vercel Node function. Exclude `/api/` from the SPA rewrite in `vercel.json` or the browser receives `index.html` instead of JSON. Verify a keyless `POST /api/chat` returns `401` after deployment.
- Provider-neutral. The browser sends `endpoint`, `model` and `format` (`openai` or `anthropic`); the proxy validates them and forwards one request. The endpoint must be HTTPS and public: loopback, private and link-local hosts are refused so the function cannot relay into a private network. There is no fixed upstream and no fixed model.
- Validate the body: 1–20 non-empty messages, total prompt ≤ 120,000 characters, `max_tokens` ≤ 8,000, temperature within 0–1. Upstream timeout is 280s under `maxDuration = 300` (Hobby with Fluid compute allows it). The two request shapes share one proxy: a prompt skill is still capped at 24,000 characters and 1,200 tokens by the client, and the week writer at 120,000 and 8,000.
- Read the key from `Authorization: Bearer`, never a query string. Do not log it, echo it in an error, or include it in a response. Return normalized errors: `401` invalid key, `429` rate limited, `502` upstream unavailable, `504` timeout.
- The client stores the key under `skillmastery:ai-key` and the connection under `skillmastery:ai-config` (`{ endpoint, model, format, preset }`). Neither is exported, merged or backed up, and Settings has a visible **Forget key** action.
- Prompt skills are editable in `AppData.promptOverrides` (template cap 20,000 characters). The PromptHub shows the exact rendered prompt, character count and output cap; Run is disabled past 24,000 rendered characters. `runAi` takes `maxPromptChars` only for week generation; do not raise the prompt-skill ceiling without changing Help.
- Week generation is one call per week: `buildWeekBrief` → `buildGenerationPrompt` → `runAi` → `parseWeekGeneration` → `checkDayPlans` → explicit Save. `src/services/generateWeek.ts` owns the single in-flight request and the `AbortController`. A draft never enters the store on its own, Week 1 is never generated, a week with no Build task is refused, and `driftFlags`/`coverageGaps` are advisory while `checkDayPlans` issues block Save. The brief carries Build/Explore ranges and the device-local session suggestion as advice, never a capacity quota.
- One in-flight request per tab, an explicit Cancel via `AbortController`, and no automatic retries that can multiply spend. Answers are not stored.
- No streaming. Add it only if the abort path and the token caps remain enforced.

---

## 10. Known traps

1. **`npm run build` runs `tsc -b` first.** A Vite-only build can hide type errors. Use the full script.
2. **Service-worker cache.** Visual checks against `vite preview` can serve a previous bundle. Clear the origin (`Storage.clearDataForOrigin`) or bump the query string before concluding a layout is broken.
3. **`captureBeyondViewport` lies.** It produced a fake 1280px clipping report. Resize the viewport to `scrollHeight`, then capture without that flag.
4. **Weekday indexing.** Sunday is `0`. A Monday-first display helper applied to stored data shifts every task by a day. Check both `schemaWeekday()` and `weekdayOf()`.
5. **Estimate formatting.** `formatEstimate` takes an `Estimate`; `formatTotal` takes an aggregate with `min`/`max`. Mixing them produces `0–0 min` or a falsely precise single number.
6. **Seed ids.** `fl-w1-c3`-style ids are regenerated on seed refresh. User-added ids use `uniqueId()` and must survive. Never hard-code a seed id in a test without going through the seed builder.
7. **Import replaces planner?** It must not. `importData('replace')` keeps the current theme, mode and session suggestion; `resetToSeed` keeps theme, mode, reading size and session suggestion.
8. **Book merge direction.** Merge keeps the higher `currentChapter`; never move a learner backwards.
9. **PWA weight.** The precache is ~1.1 MB after fonts. Adding another font family or a large icon set will slow first install on the phone. Check the build output.
10. **`logo-mark` has no CSS rule.** It is a positioning hook, not a tile. Do not assume it paints a background.
11. **Boot and PWA colours are duplicated.** The inline boot styles in `index.html`, the theme-colour update in `AppShell`, and the manifest colours in `vite.config.ts` are not generated from CSS. When a palette token changes, update all three in the same commit. The current values are `#f2f2f7` for light and `#000000` for dark, exported from `src/lib/theme.ts`.
12. **Old view aliases.** Removing `overview`, `curriculum`, `nodes`, `recall` or `vault` from the router breaks saved links and command-palette results.
13. **Do not edit `dist/`.** It is generated. Rebuild instead.
14. **Local preview port.** `npm run preview` uses `4173`; the dev server uses `5173`. Do not confuse them when testing the service worker.
15. **Two different “weeks”.** The learner's course week and the course's Week 17 release-signing lesson are not the same thing. Do not hard-code calendar dates.
16. **The AI key is not data.** It lives in localStorage under `skillmastery:ai-key`. Never put it in `AppData`, a seed, a test fixture, a screenshot or an export; never log it in the proxy.
17. **`/api/chat` must stay outside the SPA rewrite.** A rewrite of `/(.*)` makes the function unreachable. Keep the exclusion regex in `vercel.json` (`/((?!api/|robots\.txt|sitemap\.xml|llms\.txt|llms-full\.md|assets/|.*\..*).*)`), which also keeps crawler files and static assets on the filesystem, and test the 401 after every deployment.
18. **AnkiDroid takes TSV/CSV, not JSON.** JSON is only for re-importing generated cards into SkillMastery. Help and empty states must keep that distinction.
19. **A Firestore rule cannot measure bytes.** `request.resource.data.size()` counts top-level fields, not payload size. The 1 MB document limit is enforced by splitting documents and by a client-side cap, never by a rule such as `size() <= 50`.
20. **Sync merges; it never replaces.** A pulled payload goes through `migrateAppData` and `mergeAppData` before it reaches the store. Applying a remote snapshot directly can erase a check made on the other device.
21. **Build is evidence; Explore is not.** Only checked Build tasks count toward week mastery and checkpoint eligibility. A done Explore session is immersion evidence, never a practical unlock.
22. **The current lesson is derived, not dated.** `currentLearningPosition()` selects the first available week with unfinished Build work. Journey dates, pauses and calendar drift must never choose a lesson.
23. **A reset is a watermark, not a deletion.** Sync applies progress resets after merge; evidence written after the reset timestamp must survive. Do not remove the scoped reset path or replace it with a boolean.
24. **The main JS chunk is ~925 kB.** Rolldown warns once it passes 900 kB. It is a known cost, not a new regression: the next performance work is code-splitting Help, Settings and the prompt runner behind dynamic imports. Do not raise the warning limit to silence it.
25. **The AI proxy trusts the caller's endpoint, within limits.** It accepts any public HTTPS URL, so the endpoint validator in `api/chat.ts` is a security boundary: keep the private, loopback and link-local refusals, and keep a test for them. Removing that check turns the function into an open relay.

---

## 11. Roadmap

| Phase | Scope | State |
| --- | --- | --- |
| 1 | Flutter CI, debug APKs, local-first foundation | Shipped |
| 2 | Schema v2, estimates, planner, undo, scoped resets | Shipped |
| 3 | Seven-view IA, command palette, mobile shell | Shipped |
| 4 | Authored Weeks 1–2, 24-week blueprint, Vercel-only hosting | Shipped |
| — | Board-and-paper design pass, later replaced by The Learning Programme | Shipped (`53e8cab`) |
| 5 | Help expansion, resource library, AI proxy + prompt runner, legibility | Shipped |
| 6 | Self-paced course: Build/Explore mastery, session composer, day cards, generation, prerequisites, marks, trash | Shipped |
| — | Record book: concept index, daily proof, four-question checkpoint, review note, Markdown record | Shipped |
| — | Self-paced learning: schema v10, Build/Explore mastery, session composer, Explore sessions, scoped resets, prerequisites | Shipped |
| — | The Learning Programme: mobile shell, opaque iOS chrome, system type, responsive screens | Shipped |
| — | Schema v11: sharded IndexedDB, real quota reporting, last-known-good recovery | Shipped |
| — | Schema v12: sharded Firestore sync driven by a manifest and content hashes, track tombstones | Shipped |
| — | Schema v13: Practice Loops with one-tap ratings, a 7-day rhythm and a bounded log | Shipped |
| — | Schema v14: track lifecycle (archive, reset, delete), Add Skill in three paths, four destinations | Shipped |
| 7 | Android/AnkiDroid companion and exact device setup | Later |
| — | Release signing and store delivery | Course content, Week 17; not app infrastructure |
| — | Remove the pre-v11 `state/core` and `dayPlans` Firestore rules after the migration has run on a signed-in account | Later |

No background daemon and no background sync. The only server-side surface is the stateless AI proxy; optional cloud sync talks to Firestore directly from the browser.

---

## 12. Definition of done

A change is done when:

- [ ] It follows `DESIGN.md` and the copy rules.
- [ ] New learner-facing content passes `checkDayPlans()` and `docs/CONTENT-STYLE.md`.
- [ ] Every new day card names the transferable idea in `transferNote`.
- [ ] `npx tsc -b`, `npm test`, `npm run lint` and `npm run build` pass.
- [ ] New engine or migration behaviour has a test.
- [ ] Existing backups, checks/notes and planner settings survive.
- [ ] A destructive action is recoverable from Recently deleted, with an explicit permanent delete.
- [ ] It works at 390px and 1280px, light and dark, with reduced motion.
- [ ] The service worker is cleared for the visual check.
- [ ] The deployment is READY and the production alias serves the new bundle hash.
- [ ] `README.md` or `DESIGN.md` is updated if behaviour or visual rules changed.

Commit style: imperative sentence, no prefix, explain the learner-visible change. Example: `Give SkillMastery a self-paced Learning Programme identity`.

---

## 13. Generating one week

One authored week is one folder: `src/data/weeks/week-NN/index.ts` (zero-padded). The registry auto-discovers `week-*/index.ts`, so adding a week never touches `seedData.ts`, `tracks/flutter.ts`, `seedUpgrade.ts` or the router.

A module default-exports `WeekContent` from `src/data/weeks/types.ts`:

- `weekId` (`fl-wN`) and `weekNumber` are required.
- `dayPlans` is required: seven cards, days 1–7, `origin: 'authored'`.
- `checklist` is optional. Omit it when the canonical checklist is already authored; provide it to replace a generic checklist, with stable `fl-wN-dXa` ids.
- `resources` and `cards` are optional and additive; their ids must be unique.

Workflow:

```bash
npm run content:brief -- 2   # full context pack for Week 2
npm run content:check        # validates every authored week module
```

In OpenCode, run `/generate-week 2`, or just ask for "week 2 content": the `skillmastery-week` skill loads and follows the same workflow. Week 1 stays hand-authored; a seed-content change bumps `SEED_VERSION`. Authored cards are additive on upgrade: a user's edited card or an AI-generated card always wins.
