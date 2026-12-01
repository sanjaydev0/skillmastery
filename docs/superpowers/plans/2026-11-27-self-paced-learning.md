# Self-Paced Learning and Learning Programme Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace calendar/capacity-driven learning with a mobile-first, self-paced Build/Explore mastery system and the Learning Programme visual identity.

**Architecture:** Schema v10 preserves legacy mastery and evidence while introducing learning kinds, scoped reset markers and Explore sessions. Pure engines own mastery, current position, prerequisites and session fitting; the store owns timestamps, resets and session transitions. Existing routes and evidence models remain, with a mobile-first shell progressively replacing the old UI.

**Tech Stack:** React 19, TypeScript strict, Vite 8, Tailwind CSS 4, Zustand 5, Zod 4, IndexedDB/localStorage, optional Firestore sync, Vitest + Testing Library.

**Spec:** `docs/superpowers/specs/2026-11-27-self-paced-learning-design.md`

## Global Constraints

- Primary viewport is the installed phone PWA at 360/390px; verify 768/1280/1440px after phone layouts.
- Explore prepares → Build proves → Review retains. Explore never unlocks practical weeks.
- Lesson slots are 1–7, not dates. Only Build completion plus the four-question checkpoint masters a new week.
- Legacy passed weeks remain mastered on upgrade; migration never moves a learner backwards.
- No timers, elapsed time, behind warnings, daily active/passive budgets, forced Explore output, runtime resource fetching or hosted media.
- Checking credits an estimate range; no actual-time field or stored derived total. Only done Explore sessions count as Explore evidence.
- `SCHEMA_VERSION = 10`; authored content changes increment `SEED_VERSION` and remain additive/non-destructive.
- Existing hashes, backup import, raw pre-migration backup, undo, device-local preferences and the `/api/chat` contract remain intact.
- Local-first and offline. External resources state that a connection is required; no hidden caching.
- WCAG 2.2 AA, 48px phone targets, 12px metadata floor, 16px body, 65–72ch lessons, visible focus, reduced motion and no colour-only state.
- No wholesale shadcn/ui installation and no second component system. Use existing primitives unless a focused accessible replacement is necessary.
- No git commits or other git mutations without explicit user confirmation.
- Before every phase handoff run `npx tsc -b && npm test && npm run lint && npm run build`.

## Review Focus

- A v9 mastered week with incomplete migrated Build tasks must stay mastered: Task 1 migration test and Task 2 gating test.
- A remote device must not resurrect checks, proofs, Explore sessions or checkpoint mastery cleared by a reset; work after the reset must survive: Task 3 sync tests.
- Optional unchecked Explore tasks must not hold Today on a finished Build lesson, and a zero-Build week must not pass vacuously: Task 2 engine tests.
- Offline/unknown-length resources must not produce a falsely fitting session; local concept review remains available: Task 4 composer tests and Task 6 offline UI test.
- A 125% text size at 360px must preserve every primary action without horizontal page overflow or a sticky action covering content: Task 11 responsive/accessibility tests and captures.

---

## Phase 1 — Self-paced foundation

### Task 1: Schema v10 and learning-kind migration

**Files:**
- Modify: `src/types/schema.ts`
- Modify: `src/services/validation.ts`
- Modify: `src/services/migration.test.ts`
- Modify: `src/services/storage.test.ts`
- Modify: `src/data/seedHelpers.ts`
- Modify: `src/data/weeks/types.ts`
- Modify: affected task fixtures and display mappings only enough to keep the app compiling

**Interfaces:**
- Produces: `LearningKind = 'build' | 'explore'`; `ChecklistItem.context: LearningKind`; `ResourceKind = 'docs' | 'curriculum' | 'article' | 'video' | 'example'`; `Resource.estimate?: Estimate`; `SessionAllowance = 20 | 45 | 60 | 120`.
- Produces: `ExploreActivityRef`, `ExploreSession`, `ProgressReset`, `Subject.exploreSessions`, `Subject.progressResets`, and `Week.legacyMasteryAt?: number` as specified in Tasks 2–5.
- Produces: `PlannerSettings.sessionMinutes: SessionAllowance`, default `45`, and `AppPrefs.textScale: 100 | 112 | 125`, default `100`. Both remain device-local. Legacy capacity fields are accepted on import but no longer exposed as the planning contract.

- [x] **Step 1: Write the failing migration tests**

Add cases asserting: v9 `active` becomes `build`, `passive` becomes `explore`; ids/checks/estimates/timestamps survive; `exploreSessions` and `progressResets` default to `[]`; legacy capacity is dropped while a valid old `sessionMinutes` maps to the nearest allowance; video/example resources and estimates validate; a passed week with incomplete active tasks receives `legacyMasteryAt`; an unpassed week does not.

- [x] **Step 2: Run the focused tests and confirm the new cases fail**

Run: `npx vitest run src/services/migration.test.ts src/services/storage.test.ts`
Expected: failures for missing v10 migration and fields.

- [x] **Step 3: Implement the v10 types, Zod schemas and migration**

Keep the persisted name `context` to minimise churn. Accept both old and new enum values in validation, then emit only `build | explore` from `migrateAppData`. Add defaults for new arrays and resource estimate. Preserve all old evidence. Mark `DayPlan.estMinutes` legacy/import-only in comments without deleting old payload support.

- [x] **Step 4: Update seed helpers and display aliases**

Make seed task specs emit `build | explore`; map old labels to Build/Explore without changing task ids. Update comparisons and fixtures required by the renamed union, without redesigning screens in this task.

- [x] **Step 5: Run verification**

Run: `npx tsc -b && npm test && npm run lint`
Expected: PASS; migration tests prove old exports remain readable and mastered weeks retain `legacyMasteryAt`.

### Task 2: Mastery, current learning position and prerequisites

**Files:**
- Create: `src/engine/learning.ts`
- Create: `src/engine/learning.test.ts`
- Modify: `src/engine/gating.ts`
- Modify: `src/features/curriculum/Checkpoint*.tsx` or the actual checkpoint submit path
- Modify: `src/store/AppStore.ts`

**Interfaces:**
- Produces: `buildItems(week: Week): ChecklistItem[]`, `exploreItems(week: Week): ChecklistItem[]`, `isBuildComplete(week): boolean`, `isWeekMastered(week): boolean`, `canPassCheckpoint(week): boolean`.
- Produces: `currentLearningPosition(subject: Subject, overrides: Overrides): { week: Week; day: DaySlot | null } | undefined`; `day: null` means ready for checkpoint.
- Produces: `prerequisitesFor(week: Week, weeks: Week[], concepts: Concept[]): PrerequisiteSummary` with `required: Week[]`, `outcomes: string[]`, and `concepts: Array<{ concept: Concept; state: 'cold' | 'warm' | 'unproved' }>`.

- [x] **Step 1: Write the failing engine tests**

Cover: Explore-only completion does not advance the practical day; first unfinished Build day wins; all Build done returns checkpoint position; zero Build cannot pass; incomplete Build blocks a new pass; `legacyMasteryAt` preserves mastery; next week requires mastery or override; prerequisite states map cold/warm/missing correctly.

- [x] **Step 2: Run the focused tests**

Run: `npx vitest run src/engine/learning.test.ts`
Expected: FAIL because `learning.ts` does not exist.

- [x] **Step 3: Implement the pure functions and integrate gating**

Use `legacyMasteryAt` only as migration evidence. `weekProgress` counts Build items only. `isWeekAvailable` calls `isWeekMastered`. Current position selects the first available non-mastered week, then its earliest day containing unchecked Build items.

- [x] **Step 4: Enforce checkpoint eligibility at the write boundary**

The checkpoint pass action returns an `ActionResult` explaining which Build work remains when `canPassCheckpoint` is false. Do not alter existing override auditing or the four yes/no answers.

- [x] **Step 5: Run verification**

Run: `npx tsc -b && npx vitest run src/engine/learning.test.ts src/engine/gating.test.ts src/features/curriculum/Checkpoint.test.tsx`
Expected: PASS, including the zero-Build and grandfathered-mastery cases.

### Task 3: Sync-safe day/week resets

**Files:**
- Create: `src/engine/resets.ts`
- Create: `src/engine/resets.test.ts`
- Modify: `src/store/AppStore.ts`
- Modify: `src/store/history.test.ts`
- Modify: `src/services/syncMerge.ts`
- Modify: `src/services/syncMerge.test.ts`

**Interfaces:**
- Consumes: `ProgressReset`, `ExploreSession` from Task 1.
- Produces: `applyProgressResets(subject: Subject): Subject`; reset scope key `weekId` or `weekId:day`.
- Produces: `resetDayProgress(weekId: string, day: DaySlot): ActionResult` in `AppStore`.

- [x] **Step 1: Write the failing reset and merge tests**

Assert day reset clears only that day’s checks/proof/sessions; week reset also clears checkpoint, legacy mastery, concepts and cards; Undo restores everything. Merge a remote pre-reset passed gate/check/proof/session against a newer reset marker and assert it stays cleared. Add post-reset evidence with later timestamps and assert it survives.

- [x] **Step 2: Run the focused tests**

Run: `npx vitest run src/engine/resets.test.ts src/store/history.test.ts src/services/syncMerge.test.ts`
Expected: FAIL for missing reset marker behaviour and `resetDayProgress`.

- [x] **Step 3: Implement scoped reset application and store actions**

A reset marker records `scope`, `weekId`, optional `day`, and `at`. Local actions append the marker and apply the same pure reset function used after sync. Checklist writes set `touchedAt`; Explore records become `cleared`. Week reset clears `legacyMasteryAt` and preserves content/notes as before.

- [x] **Step 4: Merge markers and sessions without resurrection**

Union reset markers by scope with maximum `at`. Merge Explore sessions by id with later `updatedAt` winning, then apply reset markers. Apply week reset to gate attempts/passedAt/checks, concept proof state and card scheduling; apply day reset only to its checks/proof/sessions.

- [x] **Step 5: Run Phase 1 verification**

Run: `npx tsc -b && npm test && npm run lint && npm run build`
Expected: PASS. Phase 1 leaves existing screens usable with Build/Explore labels and no data loss.

## Phase 2 — Learning engine

### Task 4: Recommendation and session-fitting engine

**Files:**
- Create: `src/engine/sessions.ts`
- Create: `src/engine/sessions.test.ts`
- Modify: `src/engine/estimates.ts`
- Modify: `src/engine/estimates.test.ts`

**Interfaces:**
- Produces: `REVIEW_ESTIMATE = { min: 5, max: 10 }`, `CARD_ESTIMATE = { min: 1, max: 2 }`, `BOOK_ESTIMATE = { min: 25, max: 30 }`.
- Produces: `composeSession(input: ComposeSessionInput): SessionRecommendation`; input includes subject, week, day, `kind: LearningKind`, allowance, `now`, and `online`.
- Produces: `SessionRecommendation { activities: ComposerActivity[]; estimate: Estimate; overflow: boolean }`; each activity has a typed reference, title, reason, estimate and `external: boolean`.

- [x] **Step 1: Write the failing composer tests**

Cover: first Build task priority; at most three activities; upper-bound fitting; oversized next Build task remains with `overflow: true`; Explore priority order; 5–10 minute concepts and 25–30 minute books; unknown-length resources excluded; offline external resources excluded while local concepts remain; optional Explore does not change the current Build day.

- [x] **Step 2: Run the focused tests**

Run: `npx vitest run src/engine/sessions.test.ts`
Expected: FAIL because the composer does not exist.

- [x] **Step 3: Implement deterministic composition**

Use only existing subject/week/resource/concept/book data and constants. Return stable ordering and plain reasons such as “Due for review”, “Linked to this lesson”, or “Your current book”. No AI call and no random selection.

- [x] **Step 4: Remove capacity arithmetic from summaries**

Refactor week/day summaries to Build and Explore ranges without active/passive capacity or overload. Keep `estimateOf`, `sumItems`, `formatEstimate`, `formatTotal` and legacy `minutes` fallback intact.

- [x] **Step 5: Run Phase 2 engine verification**

Run: `npx tsc -b && npx vitest run src/engine/sessions.test.ts src/engine/estimates.test.ts`
Expected: PASS.

### Task 5: Explore session store, sync and evidence

**Files:**
- Modify: `src/store/AppStore.ts`
- Modify: `src/store/AppStore.test.ts`
- Modify: `src/services/syncMerge.ts`
- Modify: `src/services/syncMerge.test.ts`
- Modify: `src/services/seedUpgrade.ts`
- Modify: `src/services/seedUpgrade.test.ts`

**Interfaces:**
- Produces: `saveExploreSession(session: ExploreSession): void`, `finishExploreSession(sessionId: string, note?: string): ActionResult`, `clearReadyExploreSession(sessionId: string): void`.
- Produces: `doneExploreSessions(subject: Subject, weekId?: string): ExploreSession[]` in `src/engine/sessions.ts`.

- [x] **Step 1: Write failing store and seed-upgrade tests**

Assert ready sessions survive persistence; finishing sets `completedAt` and `updatedAt` but no elapsed field; finishing early counts as a learning intention; ready/cleared sessions do not count; reset and Undo behave from Task 3; seed refresh preserves sessions/reset markers and user resources.

- [x] **Step 2: Run the focused tests**

Run: `npx vitest run src/store/AppStore.test.ts src/services/seedUpgrade.test.ts src/services/syncMerge.test.ts`
Expected: FAIL for missing session actions.

- [x] **Step 3: Implement store actions and evidence selector**

Use `uniqueId()` and store-owned timestamps. `finishExploreSession` does not check unfinished activities. Session snapshots participate in existing history. Import/reset preserves this device’s session default.

- [x] **Step 4: Run Phase 2 verification**

Run: `npx tsc -b && npm test && npm run lint && npm run build`
Expected: PASS.

## Phase 3 — Product flows

### Task 6: Mobile-first Today and setup

**Files:**
- Create: `src/features/today/SessionComposer.tsx`
- Create: `src/features/today/SessionComposer.test.tsx`
- Modify: `src/features/today/TodayView.tsx`
- Modify: `src/features/today/Schedule.test.tsx`
- Modify: `src/features/start/StartView.tsx`
- Modify: `src/App.tsx`
- Modify: `src/App.test.tsx`

**Interfaces:**
- Consumes: `currentLearningPosition`, `composeSession`, Explore session actions and `PlannerSettings.sessionMinutes`.
- Produces: a Today opening with accessible Build/Explore tabs, allowance radio group, one recommendation region and one primary action.

- [x] **Step 1: Write failing Today behaviour tests**

Use roles to assert: current Build lesson appears without a course-day countdown; changing allowance recomposes and announces the recommendation; oversized Build remains honest; offline Explore hides external-only choices and offers local review; Finish Explore works before every activity is done; the next Build shows the last Explore bridge.

- [x] **Step 2: Run the focused tests**

Run: `npx vitest run src/features/today/SessionComposer.test.tsx src/features/today/Schedule.test.tsx src/App.test.tsx`
Expected: FAIL against the old Today layout.

- [x] **Step 3: Build the composer and reconnect Today**

Persist ready Explore sessions, recompose Build from checks, use an `aria-live="polite"` recommendation summary, and keep lesson/proof/review detail below the primary flow. Remove pause, drift, game and capacity panels from Today.

- [x] **Step 4: Replace Day 0 with short setup**

Ask track, explain the learning loop, select default allowance and text size. Do not ask weekly capacity or start a course clock. Existing users bypass setup; legacy `journey` data does not gate routes.

- [x] **Step 5: Run focused verification**

Run: `npx tsc -b && npx vitest run src/features/today src/features/start src/App.test.tsx`
Expected: PASS.

### Task 7: Course, week prerequisites and reset controls

**Files:**
- Modify: `src/features/plan/PlanView.tsx`
- Modify: `src/features/plan/PlanWeekPage.tsx`
- Create: `src/features/plan/PrerequisiteSummary.tsx`
- Create: `src/features/plan/PrerequisiteSummary.test.tsx`
- Create: `src/features/plan/ResetLearningMenu.tsx`
- Create: `src/features/plan/ResetLearningMenu.test.tsx`

- [x] **Step 1: Write failing prerequisite/reset tests**

Assert Before you begin shows prior outcomes, concept proof states and required-versus-recommended copy. Day reset names its exact scope and does not clear checkpoint/concepts. Week reset warns about later relocking. Review again navigates without clearing evidence.

- [x] **Step 2: Run the focused tests**

Run: `npx vitest run src/features/plan/PrerequisiteSummary.test.tsx src/features/plan/ResetLearningMenu.test.tsx`
Expected: FAIL because the components do not exist.

- [x] **Step 3: Implement the linear Course and week flow**

Lead with purpose, You build, prerequisites and next action. Put seven lessons in accessible disclosures, remove capacity badges/overload, and place Review again and reset actions in a labelled menu with confirmation and Undo toast.

- [x] **Step 4: Run focused verification**

Run: `npx tsc -b && npx vitest run src/features/plan src/features/curriculum`
Expected: PASS.

### Task 8: Review, Library, Progress and navigation

**Files:**
- Create: `src/features/review/ReviewView.tsx`
- Create: `src/features/review/ReviewView.test.tsx`
- Modify: `src/lib/router.ts`
- Modify: `src/components/layout/AppShell.tsx`
- Modify: `src/components/layout/MobileMoreSheet.tsx`
- Modify: `src/components/layout/CommandPalette.tsx`
- Modify: `src/features/vault/VaultView.tsx`
- Modify: `src/features/vault/ResourceFormSheet.tsx`
- Modify: `src/features/progress/ProgressView.tsx`

**Interfaces:**
- Produces: desktop Today/Course/Review/Library/Progress and phone Today/Course/Review/More. Review renders accessible Concepts and Practice tabs while old hashes open the corresponding tab.

- [x] **Step 1: Write failing navigation and catalogue tests**

Assert old `map`, `nodes`, `recall`, `practice`, `concept` and `node` links resolve correctly; phone has four destinations; Review tabs are keyboard accessible; video/example resources display kind, estimate and status; Progress separates Build mastery from Explore history.

- [x] **Step 2: Run the focused tests**

Run: `npx vitest run src/features/review src/lib src/components/layout src/features/vault src/features/progress`
Expected: failures for the new IA/resource fields.

- [x] **Step 3: Implement navigation and screen changes**

Add Review tabs without rewriting concept/SRS engines. Remove ModePill and its command action. Add resource kind/estimate editing and filters. Keep all legacy route aliases and the command palette in sync.

- [x] **Step 4: Run Phase 3 verification**

Run: `npx tsc -b && npm test && npm run lint && npm run build`
Expected: PASS.

## Phase 4 — Learning Programme visual system

### Task 9: Tokens, local fonts and application shell

**Files:**
- Modify: `package.json` and `package-lock.json`
- Modify: `src/index.css`
- Modify: `src/components/layout/AppShell.tsx`
- Modify: `src/components/ui/primitives.tsx`
- Modify: `index.html`
- Modify: `vite.config.ts`

**Interfaces:**
- Produces: Learning Programme colour/type tokens, local Atkinson Hyperlegible Next + Source Serif 4, petrol shell, marigold primary action, and text-scale root attribute `data-text-scale="100 | 112 | 125"`.

- [x] **Step 1: Install only the two approved font packages**

Run: `npm install @fontsource-variable/atkinson-hyperlegible-next @fontsource-variable/source-serif-4 && npm uninstall @fontsource-variable/inter @fontsource-variable/plus-jakarta-sans`
Expected: package manifest/lock contain the two new families and remove the old two.

- [x] **Step 2: Implement tokens and shell**

Use the exact colours and typography in the spec. Build the mobile bottom shell first, then the desktop petrol rail. Remove the second mobile header row, backdrop-heavy chrome and ModePill remnants. Update boot/theme/manifest colours together.

- [x] **Step 3: Update shared primitives without changing behaviour**

Apply 16px body, 12px metadata floor, visible focus, marigold contrast, 48px mobile controls, reduced motion and standard sheet/tab/checkbox semantics. No gradients, glow, hover lifts or nested cards.

- [x] **Step 4: Run visual-system verification**

Run: `npx tsc -b && npm test && npm run lint && npm run build`
Expected: PASS; inspect build font/precache weight against the previous build.

### Task 10: Screen-by-screen responsive and accessibility finish

**Files:**
- Modify: all feature views and shared sheets touched by the redesign
- Modify: `src/components/layout/SettingsSheet.tsx`
- Create: `src/features/accessibility.test.tsx` or focused equivalents beside the changed screens
- Create: `.impeccable/review/mobile.png`, `.impeccable/review/desktop.png` during visual verification (generated artifacts, not hand-edited)

- [x] **Step 1: Add accessibility/state tests**

Assert 125% text keeps the composer and primary actions in the document flow; tabs/disclosures/sheets retain keyboard behaviour and focus return; icon-only buttons have names; offline/external states have text; changed recommendations announce politely.

- [x] **Step 2: Run the focused tests**

Run: `npx vitest run src/features src/components`
Expected: failures identify remaining inaccessible or cluttered states; fix them without suppressing warnings.

- [x] **Step 3: Capture and inspect the real app**

Clear the service worker/origin, then inspect Today, Course/week, Review, Library and Progress at 390px and 1280px in light/dark with reduced motion. Include empty, locked, mastered, offline, over-estimate and reset-confirmation states. Resize viewport to `scrollHeight`; do not use `captureBeyondViewport`.

- [x] **Step 4: Batch material fixes and run the detector once**

Run: `/home/sanjay/.config/opencode/skills/impeccable/scripts/impeccable detect --json <changed targets>`
Expected: fix mechanical findings; do not silence design warnings.

- [x] **Step 5: Run Phase 4 verification**

Run: `npx tsc -b && npm test && npm run lint && npm run build`
Expected: PASS with phone and desktop feature parity.

## Phase 5 — Alignment and release

### Task 11: Content, generation, exports and help alignment

**Files:**
- Modify: `src/engine/generation.ts`
- Modify: `src/engine/generation.test.ts`
- Modify: `src/services/generateWeek.ts`
- Modify: `src/features/plan/GenerateWeekPanel.tsx`
- Modify: `src/data/weeks/weeks.test.ts`
- Modify: `src/data/curriculum.test.ts`
- Modify: `src/lib/utils.ts`
- Modify: `src/services/recordExport.ts`
- Modify: `src/features/help/HelpView.tsx`
- Modify: relevant seed resources and `SEED_VERSION`

- [x] **Step 1: Update failing content/export tests first**

Remove active/passive weekly fit and `estMinutes` assertions. Require at least one Build task per new week, honest task/resource estimates, no forced passive-output rule, and estimate-aware Obsidian/record exports. Keep all authored ids and prior checks stable.

- [x] **Step 2: Implement generator and export alignment**

Send Build/Explore task data and default session allowance only as advisory; remove capacity drift and scalar lesson-minute comparisons. Preserve the single-request, explicit-preview/cancel and `checkDayPlans` contracts.

- [x] **Step 3: Add only verified additive Explore resources**

Add curated videos/examples with known estimates where verifiable. Unknown durations remain without estimates. Increment `SEED_VERSION` and prove seed refresh preserves progress, sessions and user links.

- [x] **Step 4: Rewrite Help and setup copy**

Explain self-paced mastery, Build/Explore, session fitting, offline limitations, reset scope, prerequisite review and cross-device reset propagation. Keep Zed + Flutter CLI + physical phone and AI-key instructions truthful.

- [x] **Step 5: Run full verification**

Run: `npx tsc -b && npm test && npm run lint && npm run build`
Expected: PASS.

### Task 12: Durable documentation and release evidence

**Files:**
- Replace: `DESIGN.md`
- Modify: `PRODUCT.md`
- Modify: `README.md`
- Modify: `AGENTS.md`
- Modify: `docs/CONTENT-STYLE.md` and `docs/source/flutter-24-week-plan.txt` only where they state the removed clock/capacity model
- Update: `docs/superpowers/plans/2026-11-27-self-paced-learning.md` checkboxes

- [x] **Step 1: Write the finished design contract from the built UI**

Document actual token-bearing colours, typography, components, mobile-first rules, learning evidence, offline states and review checklist. Fix the old dead-path and missing-colour guidance by replacing the obsolete Calm Studio system rather than patching it.

- [x] **Step 2: Update product and engineering invariants**

Record schema v10, Build/Explore evidence, self-paced mastery, reset markers, Explore sessions, device-local defaults, legacy hashes and mobile-PWA priority. Remove claims about pause-driven progression, weekly capacity and 168-day unlocking.

- [x] **Step 3: Run final local verification**

Run: `npx tsc -b && npm test && npm run lint && npm run build`
Expected: PASS with zero lint errors and no new warnings. Review `git diff --check` and `git status --short` without committing.

- [x] **Step 4: Deploy only when explicitly requested, then verify**

After an explicit deploy/push request, verify deployment READY, production alias bundle hash matches `dist/index.html`, and keyless `POST /api/chat` returns 401 rather than SPA HTML. Do not perform git mutation or deployment merely because this task exists.
