# SkillMastery self-paced learning and Learning Programme redesign

**Approved:** 27 November 2026

## Intent and why

SkillMastery currently feels like a cluttered control panel and uses active/passive labels in four overlapping ways: task categories, weekly capacity budgets, a global phone/deep-work filter, and separate lesson estimates. The learner wants a welcoming, accessible, clutter-free app that makes the next step obvious. On distracting days with only a phone and 1–2 hours, he wants low-input immersion: best practices, theory, concept review, explainer videos, documentation, and UI/UX examples. Maximum skill acquisition comes from a loop of exploration, practical attempts with feedback, and retrieval—not from equating consumption with practical mastery.

The installed phone PWA is the primary product. Desktop is the secondary, expanded presentation of the same model.

## Chosen approach

Approach A: a guided learning flow. Keep the authored 24-week course, day cards, concepts, proofs, checkpoints, local-first persistence, optional sync, and resource library. Replace the active/passive capacity model and calendar-driven course progression.

Alternative B, only relabelling and simplifying, was rejected because it keeps predetermined tasks on distracting days. Alternative C, a fully adaptive mastery scheduler, was rejected because it replaces too much of the authored course and infrastructure.

Learning loop: **Explore prepares → Build proves → Review retains**. Build is hands-on practice or making something in any skill, not necessarily coding. Explore is reading, watching, reviewing, comparing, and absorbing.

## Goals

- Today makes context, next action, and why-it-matters obvious within seconds.
- Build and Explore are two understandable kinds of learning linked to the same current lesson.
- Available session time shapes recommendations without timers or mandatory daily budgets.
- Course progression is self-paced and mastery-based, never driven by elapsed calendar days.
- Explore is respected as learning but never certifies practical ability.
- Existing progress, backups, seed upgrades, undo, and optional sync remain safe.
- Relearning is easy; resetting has precise scope and consequences.
- Every week clearly states assumed prior knowledge and links to relevant review.
- Replace the whole visual world with The Learning Programme and update DESIGN.md, PRODUCT.md, README.md, and AGENTS.md to match.

## Non-goals and anti-goals

- No timers, elapsed-time measurement, streak guilt, behind warnings, countdowns, or mandatory active/passive minute quotas.
- No AI tutor, autonomous scheduler, social layer, account requirement, runtime curriculum fetch, video hosting, or embedded third-party media.
- No wholesale shadcn/ui replacement and no second component system. Keep accessible existing primitives where sound; use shadcn/Radix patterns selectively only when they materially improve accessibility or behaviour.
- No second mastery score, manual concept-mastery button, or concept-level lock.
- No invented learning claims, fake precision, or forced note/output after every Explore activity.
- Failure includes a polished dashboard that still opens with statistics, a session composer that creates time pressure, Explore that silently unlocks practical weeks, or migration that loses evidence.

## Self-paced progression

- Day 1–7 are lesson slots inside a week, not calendar dates.
- The current learning position is the first available week with unfinished Build work and its first unfinished Build lesson. Today resumes it directly. Optional Explore never blocks practical progression.
- A week is mastered when all Build tasks are checked and its four-question checkpoint passes: explain, build, finish, debug. The checkpoint cannot be passed until all Build tasks are checked.
- Every new or custom week requires at least one Build task. An Explore-only imported or custom week has a guided empty state and cannot accidentally become mastered.
- The next week opens only when the previous week is mastered, or an existing audited override explicitly opens it.
- Once a week is mastered, later access is not silently revoked by an ordinary uncheck. The explicit Reset week action can revoke mastery and may relock later weeks after warning.
- Legacy weeks whose checkpoint already passed remain mastered during migration even if their migrated Build tasks are incomplete. Upgrading never moves a learner backwards.
- Remove the 168-day display, course-day drift warnings, pause nudges, calendar-driven current week, and capacity overload warnings. Pause/resume no longer controls progression and leaves the main UI.
- Preserve journey/start/pause history in migrations as import-only legacy data. Dates remain in completion history and SRS scheduling. Consistency, if shown, is a ratio of days with Build or Explore evidence, never a progression gate.
- Week duration is elastic. Ten hours of content can span several calendar weeks without any behind state.

## Build tasks and estimates

- Migrate `ChecklistItem.context` values `active → build` and `passive → explore`, preserving ids, day slots, estimates, done/doneAt/touchedAt and notes. The legacy field name may remain if that produces the smaller, safer migration.
- Build tasks are the only checklist items counted in practical week completion and checkpoint eligibility.
- Explore checklist items remain linked optional learning activities with preserved historical checks; they earn Explore evidence only.
- Task estimate ranges remain canonical. Checking credits the range to the relevant Build or Explore record; no actual-time field is added.
- Week and course progress lead with practical mastery: mastered weeks, Build tasks, checkpoint state, and cold concepts. Explore totals are separate and never inflate Build completion.
- Remove weekly active/passive capacity, study-day capacity, daily-capacity overload, and their UI. Replace onboarding/settings with one device-local default session-length choice used only by the composer; the actual choice is editable on Today each time.
- Deprecate `DayPlan.estMinutes` as a second time system. Keep it import-only for old payloads; do not display it or use it for progress, generation drift, or content fit. Day and lesson durations come from activity estimate ranges.

## Today and the session composer

The opening screen answers, in order: current week/lesson; Build or Explore; available time; one recommended session and one primary action. Supporting lesson detail, proof, reviews, week shape, and course statistics appear later or on disclosure.

- Build is described as “Practise or make something”; Explore as “Read, watch, review and compare”. Do not use a global mode pill.
- Available-time options are 20, 45, 60, and 120 minutes. One device-local default is configurable; Today always allows changing it.
- The composer recommends at most three whole activities and uses estimate upper bounds.
- Build prioritises the first unchecked Build task. Explore prioritises due concept retrieval, current-lesson Explore tasks, linked resources, then the current book assignment.
- If the next Build task does not fit the selected allowance, keep it first and state its honest range rather than hiding it or pretending it fits. The learner can start and finish later; it is checked only when actually complete.
- Every recommendation includes a plain “why this now” derived from its week/concept link, not generated AI copy.
- Explore resources open externally only on explicit click. Unknown-length learner-added resources can be added manually but are not auto-fitted until given an estimate.
- A ready Explore session can be revisited after reload. Build recomposes from checklist state and does not need a duplicate persisted session.
- Stopping early is neutral: completed activities stay complete, unfinished ones wait, and Finish Explore records a completed learning intention without requiring all selected activities.
- After Explore, the next Build view shows a factual bridge such as “Last Explore: layout spacing” beside the waiting practical task. No forced note or output.

## Explore persistence and resources

Add `Subject.exploreSessions`. A session stores id, weekId, day slot, selected allowance, ordered typed activity references (`task | resource | concept | book`), status `ready | done | cleared`, createdAt, updatedAt, completedAt when done, and one optional note. It never stores elapsed time.

`cleared` is a tombstone used by day/week reset and sync merge; only done sessions count as Explore evidence. Later updates win conflicts. Device-local planner/default session choice never syncs.

Extend `Resource.kind` with `video` and `example` alongside docs, curriculum, and article. Add an optional `Estimate` for fitting. Existing resource ids, urls, status, week links, and reading history survive.

Planning allowances for entities without estimates are product constants: concept review 5–10 minutes, flashcard review 1–2 minutes, book canon block 25–30 minutes. They are estimates, not measured durations.

Extend seed resources additively with curated current-week videos and UI/UX examples where verifiable; no runtime resource fetching. Do not invent durations. Seed/content changes bump `SEED_VERSION` and preserve checks and user additions.

## Phone PWA first and offline behaviour

- Design first at 360px and 390px, then 768px, 1280px, and 1440px.
- Four bottom destinations: Today, Course, Review, More. More contains Library, Progress, Help, and Settings.
- Primary actions sit within comfortable thumb reach and above the safe area.
- Sheets open from the bottom; controls have at least 48px targets.
- The composer is a compact vertical programme on phone and a horizontal programme on wide screens.
- No interaction depends on hover, right-click, or a side panel.
- Long lessons use readable single-column typography and inline disclosures.
- Sticky actions never obscure content or bottom navigation.
- Offline sessions prioritise local lessons, concepts, notes, and reviews. External documentation, videos, books, and design examples clearly require a connection; no hidden caching or media downloads.
- Optional sync continues the same current week, checks, Explore history, and reviews on desktop. Build selections recompose from task state on each device.
- Desktop expands the same model into a navigation rail, spacious lesson measure, and useful two-pane reference layouts with feature parity.

## Review, relearning, reset, prerequisites

- Review again opens relevant Explore/Practice material without erasing evidence and is visually separate from Reset progress.
- Existing `resetProgress('week', weekId)` remains the single week-reset path and is surfaced more clearly. It preserves content and existing undo behaviour, clears Build/Explore checks, checkpoint attempts/mastery, day proofs, concept proof progress and card scheduling for that week, and marks that week’s Explore sessions cleared. Confirmation lists consequences, including possible relocking of later weeks.
- Add `resetDayProgress(weekId, day)`. It clears that day’s Build/Explore checks with sync timestamps, its day proof, and marks its Explore sessions cleared. It does not clear week-level concept history, card scheduling, or checkpoint mastery. It is undoable and confirms exact scope.
- Resets propagate through optional cloud sync. Scoped reset markers and tombstones prevent another device from resurrecting cleared checks, proofs, sessions, or checkpoint mastery. Progress earned after a reset survives.
- Existing `Week.prerequisiteWeekIds`, outcomes, concepts, proof history, and four-question checkpoint remain the only prerequisite/gating systems.
- Add a derived Before you begin section to every week after Week 1: previous week’s expected explain/build/finish/debug abilities; assumed concepts with Without notes/With notes/Not yet evidence; direct lesson/concept review links; and clear Required to unlock versus Recommended to review labels. No new manual checklist and no second lock.

## Information architecture and screens

- Primary desktop navigation becomes Today, Course, Review, Library, Progress; Help and Settings sit in a quiet utility area. Review contains Concepts and Cards/Practice tabs.
- All legacy hashes and deep links continue through aliases, including overview, curriculum, nodes, map, recall, vault, node, concept, and week/week-detail variants.
- Today follows the composer flow and removes competing ledgers, game strips, drift/pause panels, and duplicate time totals from the opening viewport.
- Course is a linear programme, not a bento/card dashboard. Week pages lead with purpose, You build, Before you begin, and the next action; seven lessons use progressive disclosure; checkpoint and review/reset actions have clear homes.
- Review combines the existing concept index and due practice without changing proof/SRS rules.
- Library is a scannable curated catalogue with kind, week, topic, estimate and status filters; videos and design examples are first-class. Books remain separate.
- Progress leads with mastery evidence and keeps Explore history separate. The optional legacy game layer stays off by default and out of Today; only rename active-day semantics to Build-day for compatibility, with no broader gamification expansion.
- Day 0 becomes short product setup: track, learning-loop explanation, default session length, accessibility choices. No weekly capacity form or course clock.
- Update week generation, content checks, Help, exports, Obsidian/Markdown output, prompt wording, and seed helpers to the new Build/Explore and self-paced model. Existing backup import keeps device-local preferences and never overwrites them from another device.

## Visual world: The Learning Programme

Editorial programme-guide inspiration: a thoughtfully scheduled small selection rather than an endless feed. It supplies type, palette, density, and one signature move; navigation and controls remain familiar web patterns.

### Colour

Light: pale mineral page ground `#f4f7f6`, near-white work surfaces `#fcfdfc`, soft sage-grey nested fills `#e8efed`, deep petrol navigation shell `#123b42`, shell text `#f4f8f7`, primary ink `#172629`, secondary ink `#52666a`. Warm marigold `#d99a2b` identifies the current recommendation and the one primary action, with dark text `#172629` on filled marigold. Accent text on quiet fills uses a darker accessible variant.

Dark: deep blue-green ground `#0e1b1e`, elevated surfaces `#15272b`, dark shell `#0a1518`, chalk text `#edf5f3`, lighter marigold `#f0bd58`, dark contrast text. Define accessible semantic success/warning/error/info tokens independently of accent.

### Typography and accessibility

- Replace Plus Jakarta Sans and Inter with locally bundled Atkinson Hyperlegible Next Variable for UI and Source Serif 4 Variable for long-form lessons. Keep system monospace for code. Keep total local font weight close to or below the incumbent bundle.
- Body text defaults to 16px/1.6; metadata never below 12px; lesson reading measure 65–72ch.
- Text-size choices 100%, 112.5%, and 125% preview immediately and work at 390px and 1280px without horizontal page overflow.
- Standard navigation, buttons, tabs, segmented controls, selects, disclosures, sheets, and checkboxes. No gradients, glow, glass, hover lifts, decorative motion, or nested cards.
- One accent-filled primary action per region; status never encoded by colour alone; visible focus; 48px mobile targets; keyboard-complete flows; screen-reader announcements for changed recommendations; reduced-motion support; WCAG 2.2 AA.
- Update index.html boot colours, AppShell theme colour, PWA manifest colours and DESIGN.md token guidance together.

## Constraints and preservation

- React 19, strict TypeScript, Vite, Tailwind 4, Zustand, IndexedDB plus localStorage mirror, Zod, optional Firebase merge sync, Vercel-only hosting, existing AI proxy contract.
- Local-first and offline; no runtime curriculum/resource fetch. AI remains optional and is not required for recommendations.
- Authored Weeks 1–2 and reviewed modules are not rewritten by AI. Existing authored ids and learner checks survive. New resources are additive.
- Schema v10 with additive/raw-backup migration tests and old-export import tests. New sync data merges without replacing local evidence. Undo covers sessions and resets.
- Derived totals remain derived; no elapsed time or stored rollup. Editorial day cards explain; Build checks and checkpoint prove practical mastery; Explore sessions record immersion separately.
- Every new pure engine function and migration has tests. Add UI tests for session fitting, stopping early, self-paced unlock, checkpoint eligibility, reset scopes, prerequisites, and migration preservation. Run tsc, Vitest, oxlint, production build, desktop/mobile visual checks in both themes with reduced motion and service worker cleared.

## Implementation phases

1. Self-paced schema, migration, mastery gating, reset scopes, prerequisite derivation and tests.
2. Explore session model, resource metadata, recommendation/composer engines and tests.
3. Today, onboarding, Course/week, Review, Library and Progress behaviour using the new model.
4. Full Learning Programme tokens, typography, shell and component replacement across all screens.
5. Content/generator/help/export/documentation alignment, accessibility and visual review, deployment verification.

Each phase leaves the application buildable and usable.

## Left to the builder

- Whether to retain the legacy `ChecklistItem.context` field name with new enum values or rename it during v10 migration.
- Exact internal component decomposition and whether any existing Sheet/Select/Tabs need a focused Radix replacement.
- Precise accessible semantic token shades and routine spacing values within the chosen visual world.
- Routine test fixture refactors that do not change required behaviour.
