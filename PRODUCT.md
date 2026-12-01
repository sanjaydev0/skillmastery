# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

The primary learner is an adult beginner learning programming for the first time. He
works on an 8 GB Linux laptop with Zed, the Flutter CLI and a physical Android
phone. Some days he has a focused laptop session; on others he has only a phone and
20–120 minutes. He wants a programme that meets him where he is instead of marking
him late. He wants first principles he can carry to another language, not a tour of
Flutter APIs.

## Product Purpose

SkillMastery is a local-first, self-paced learning programme for Dart, Flutter and
interface design. It answers four questions and then gets out of the way:

1. What is the current lesson?
2. Should I Build or Explore?
3. What useful activity fits the time I have?
4. What evidence proves I can do it without notes?

Success is not time spent in the app. Success is that the learner can rebuild the
week's artefact without notes and return to the next unfinished Build lesson after a
gap without punishment.

## Positioning

The product is the programme, not a dashboard around it. One 24-week route has seven
lesson slots per week. A short composer turns the current lesson, learning kind and
available time into one small programme with one primary action. Build is hands-on
practice; Explore is reading, watching, reviewing and comparing. Explore prepares the
work but never certifies it.

The checklist is the evidence layer. A week is mastered only when its Build tasks are
checked and the four-question checkpoint passes. A derived record keeps proofs,
checkpoints, Explore sessions and card reviews in one local data model. The app needs
no account, analytics, runtime curriculum fetch or external media embed. Optional
cloud sync is strictly opt-in.

Weeks 1–6 carry authored seven-day modules. Every later week can be written from the
24-week blueprint and the learner's history, then reviewed before it becomes
canonical. A neighbouring course player could copy the screens; it could not truthfully
copy a course written into the same local model as the learner's evidence.

## Operating Context

- Live only at <https://skillmastery-jay.vercel.app/>. A Vercel static build with
  one stateless AI proxy function.
- Installed to the Android home screen as a PWA. The app shell, lessons, concepts,
  proofs, notes and card queue work offline.
- External docs, videos, books and design examples open only on explicit click and
  require a connection. No resource is fetched or embedded at runtime.
- Progress lives in IndexedDB with a localStorage mirror. A JSON backup can be
  exported and re-imported; the AI key is never part of it.
- The learner uses Zed, `flutter`, `dart`, Git and GitHub. There is no Android
  Studio and no emulator in the course.
- Review work may leave the app for AnkiDroid through a TSV/CSV export. JSON is only
  for re-importing generated cards.
- The optional AI helper uses a Velona key stored only in this browser under
  `skillmastery:ai-key`. The key is sent per request to the same-origin proxy and is
  never logged or stored on the server.
- The long-form course source is `docs/source/flutter-24-week-plan.txt`; the
  executable route is `src/data/curriculum/blueprint.ts`.

## Capabilities and Constraints

- 24 weeks, seven lesson slots per week. Lesson slots are not calendar dates and a
  week can span several calendar weeks without a behind state.
- The current position is the first available week with unfinished Build work and
  its first unfinished Build lesson. A finished Build set moves to the checkpoint.
- A week is mastered when all Build tasks are checked and the four checkpoint
  answers are yes: explain, build, finish, debug. Explore never unlocks a week.
- The next week opens only through mastery or an audited override. A later week is
  not silently relocked by an ordinary uncheck; Reset week can revoke mastery and
  warn about relocking.
- Task estimate ranges are canonical. Checking a task credits the range to Build or
  Explore evidence. The app never measures elapsed time and never runs a per-task
  timer.
- Today offers 20, 45, 60 or 120 minutes. The composer fits whole activities by their
  upper bounds and keeps an oversized next Build task visible with its honest range.
- A device-local default session suggestion and reading size are configurable.
  Neither is imported or synced over another device.
- Explore sessions persist as ready, done or cleared intentions. Only done sessions
  count as Explore evidence, and none contains elapsed time.
- Resources are docs, curricula, articles, videos or design examples, with an
  optional estimate. Unknown-length resources are not auto-fitted.
- Day cards are stored editorially, keyed by week id. They never claim progress and
  every card carries one transferable idea in `transferNote`.
- Deleting a week or a track is recoverable from a 20-item trash. Scoped day/week
  resets are undoable and sync-safe.
- AI generation is one request per week, on demand, with an explicit preview and
  cancel. It requires at least one Build task, never generates Week 1, and must pass
  `checkDayPlans()` before it can be saved.
- Schema v10. Migrations preserve checks, notes, estimates, day cards, Explore
  sessions and old checkpoint mastery.
- No account requirement, telemetry, background daemons or runtime curriculum fetch.
  The only server-side surface is `/api/chat`. Optional cloud sync merges progress;
  signing out leaves the local app untouched.

## Brand Commitments

- The name is SkillMastery.
- The Learning Programme: a mineral page, near-white work surfaces, deep petrol
  chrome and one marigold action accent. Atkinson Hyperlegible Next for interface and
  titles; Source Serif 4 for long-form reading.
- The voice is calm, plain and specific. It speaks to one learner, uses “you”, and
  prefers a full stop to an exclamation mark.
- No hype, no fake urgency, no streak guilt, no “journey” language, no timers and no
  gamified penalty for a missed day.
- The learner is an adult beginner. Technical depth is allowed and expected, but it
  is explained in plain words before the jargon appears, and every card names the
  idea that transfers to another language.

## Evidence on Hand

- `docs/source/flutter-24-week-plan.txt` — the 4,247-line human course source.
- `src/data/curriculum/blueprint.ts` — the 24-week executable route with Dart,
  Flutter and design threads.
- `src/data/weeks/week-01` through `week-06` — authored day cards and checklist
  overrides.
- `docs/CONTENT-STYLE.md` and `src/content/style.ts` — the day-card standard and its
  checker.
- `DESIGN.md` and `.impeccable/design-full.md` — the Learning Programme visual and
  copy contract.
- There are no customers, testimonials, benchmarks, press quotes or commercial
  claims. Do not invent them.

## Product Principles

1. **The next Build task beats a dashboard.** One action is obvious; everything else
   is secondary.
2. **Mastery is practical.** A checked Build task and a closed-book checkpoint prove
   ability. Explore is respected learning but never practical certification.
3. **Time shapes a suggestion, never a quota.** Estimates are ranges; no timer,
   streak or weekly capacity budget creates guilt.
4. **Plain language carries real depth.** A card is deep when it names the mechanism,
   the failure and the observable result, not when its sentences are long.
5. **Local-first is a promise, not a setting.** No account requirement, no hidden
   upload, no runtime curriculum request. Optional sync is explicit and opt-in.
6. **Deleting and resetting are recoverable.** Destructive actions are scoped, warned
   and undoable, and resets propagate without resurrecting old evidence.

## Accessibility & Inclusion

- 16px body text, a 12px metadata floor, WCAG AA contrast and visible focus states.
- Reading copy uses a 65–72ch measure and 100/112.5/125 text scaling.
- 48px touch targets below 768px.
- Reduced motion is respected; no parallax, glow or decorative animation.
- The interface works at 360px and 390px first, then 768px, 1280px and 1440px in
  light and dark.
- Instructions are written for a distracted reader: one idea per card, a five-minute
  start, a check the learner can see.
