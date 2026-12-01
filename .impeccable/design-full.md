# SkillMastery design system

This is the visual and interaction contract for the SkillMastery web app. Read it before adding a screen, a component, or a new colour. The executable source of truth is `src/index.css`; this document explains the intent and the rules behind those tokens.

**Last reviewed:** 1 December 2026 (self-paced Build/Explore screens, Learning Programme map, current routes and exports).

---

## 1. What this product is

SkillMastery is a **self-paced learning programme, not a classroom or a control panel**.

It answers four questions and then gets out of the way:

1. What is my current lesson?
2. Should I Build or Explore?
3. Which whole activity fits the time I have?
4. What evidence proves I can do it without notes?

The learner is an adult beginner working on an 8 GB Linux laptop with Zed, the Flutter CLI and a physical Android phone. The UI has to be legible at arm's length, honest about effort, and calm enough to return to after a gap without guilt.

The design metaphor is **The Learning Programme**: a thoughtfully scheduled small selection rather than an endless feed.

- **Mineral (light)** — a pale green-slate canvas (`#f4f7f6`), near-white work surfaces, deep ink-green text and one marigold action accent.
- **Night programme (dark)** — a deep blue-green canvas (`#0e1b1e`), raised surfaces, warm off-white text and a lighter marigold (`#f0bd58`).

The chrome — desktop rail, mobile header and bottom navigation — is a darker petrol (`--shell`) in both themes, so the app reads as a lit programme inside a frame.

It should feel like a well-kept programme guide, not a game or a SaaS dashboard.

---

## 2. Principles

1. **One loud statement per page.** The page title or the single next action may be set in Atkinson Hyperlegible Next at display size. Everything else is quiet.
2. **A ledger beats a card grid.** Related numbers share one ruled row (`.ledger`), not four identical boxes. Stats nested inside a sheet use `.mini-ledger`.
3. **One accent mark at a time.** The accent is reserved for what the learner should do next: the primary button, the active nav rule, today's column, the one current week. If two things on a screen are filled with accent, one of them is wrong.
4. **Show the shape of the work.** Build tasks, Explore evidence and checkpoints are visible. Nothing invents urgency with a timer, streak countdown, calendar drift or capacity quota.
5. **Honest ranges, never false precision.** A task is `25–30 min`; a week is `9.9–12.3 h`; the course is a range. Do not collapse a range to a single number in display, and do not add a second lesson-minute field.
6. **The app points; it does not perform.** It links to the docs, the repo and the phone. It does not pretend to be the editor, the terminal, or AnkiDroid.
7. **Plain first, depth on demand.** Write for an adult beginner who has never programmed. Short sentences, concrete verbs, technical terms defined on first use. Depth lives behind “Go deeper”, not in the first paragraph.
8. **Material, not decoration.** No glows, gradients, glassmorphism, floating blobs or hover lifts. Borders and rules do the structural work.

---

## 3. Voice and copy

### Write like this

- Sentence case for labels, buttons, headings and table headers.
- Verbs first: “Mark done”, “Open the checkpoint”, “Add resource”.
- Name the object: “This week's plan”, not “Continue”.
- Explain the rule once: “Checking a task credits its whole estimate range.”
- Use “you” and “your”; the app speaks to one learner.
- Prefer a full stop to an exclamation mark. The product is encouraging, not manic.
- Learner-facing teaching copy follows [`docs/CONTENT-STYLE.md`](docs/CONTENT-STYLE.md): one idea per day card, 20-word steps, a five-minute start, one concrete example, and a check you can see.

### Avoid

- ALL-CAPS eyebrows or tracked-out labels. Section labels are sentence case, 12px, weight 600 (`.callout-label`).
- Middle-dot meta strings: `Week 1 · Day 2 · Active`. Use a comma, a line break, or separate elements.
- `→` appended to link text. Arrows are allowed only when describing a real path: “Settings → Backup & restore”.
- Cute empty states (“Nothing to see here!”). Say what is missing and what to do.
- “Journey”, “unlock your potential”, “supercharge”, “10x”, “seamless”.
- Fake urgency: “Don't fall behind!”, “Day 4 of 7!”, countdowns, streak guilt.
- Task timers. Never show a countdown, “session running”, “time left”, a weekly capacity budget or elapsed study time. Estimates are planning ranges, not measured durations.

### Numbers and dates

- A single task estimate: `formatEstimate()` → `25–30 min`.
- Any aggregate: `formatTotal()` → `9.9–12.3 h` or `85–105 min`.
- Use `num` (tabular numerals) on anything that sits in a column or ledger.
- Dates are written `28 October` or `Wed 28 Oct`, never `10/28/2026`.
- Weekdays on screen are Monday-first; the data model stores Sunday as `0`. See §14.

---

## 4. Typography

Two families and a system mono. Both families are bundled locally through Fontsource; there is no runtime font request.

| Role | Family | How it is used |
| --- | --- | --- |
| Display and UI | **Atkinson Hyperlegible Next Variable** | The page's one loud statement (`.h1`, `.display`), plus navigation, buttons, labels, tables, forms and metadata. Chosen for legibility at arm's length. |
| Reading | **Source Serif 4 Variable** | Long-form reading only: `.lesson-copy`, `.prose-mh` and the body of a day-card callout. Never a label, button, stat or table cell. |
| Code | System mono | Only real code, CLI commands and keycaps. Not for data labels. |

`--font-display` resolves to `--font-ui`, so display and UI share one family and differ only in size, weight and tracking.

### Scale

| Token | Size | Notes |
| --- | --- | --- |
| `.h1` | `clamp(1.75rem, 1.45rem + 1vw, 2.35rem)` | Weight 650, line-height 1.16, tracking `-0.025em`, `max-width: 24ch`. One per page. |
| `.display` | inherited | Same family, tracking `-0.02em`; used for the “Up next” statement and large numerals. |
| `.h2` | `1.125rem` | Section and card titles, weight 650, tracking `-0.012em`. |
| Body | `1rem / 1.6` | Default page text. Reading copy switches to Source Serif 4 at `1rem / 1.7`. |
| `.tiny` | `0.75rem` | Dense metadata with a clear label. |
| Floor | `12px` | Nothing smaller, anywhere. No `text-[10px]` or `0.7rem` escape hatch. |

The app also honours a text scale: `html[data-text-scale="112"]` and `"125"` raise the root font size. Layouts must survive 125% without clipping a label or a 48px target.

Rules:

- Do not set paragraphs in the display face. Reading copy uses `.lesson-copy` / `.prose-mh`, which switch to Source Serif 4.
- Do not use `font-mono` for stats, IDs or labels. Use tabular numerals (`.num`) instead.
- Keep weights between 400 and 650. The app has no black/900 weights.
- No letter-spacing on lowercase UI text. Tracking is only for the display sizes and real keycaps.
- Light-theme text at 12px uses `--text-3` or darker. `--text-3` is `#52666a` for this reason; do not lighten it back toward slate.

---

## 5. Colour

All colour comes from CSS custom properties in `src/index.css`. Never hard-code a hex value in a component; add or use a token.

The palette is marigold on a mineral green-slate canvas, framed by a deep petrol shell. The action accent is fixed: track identity is carried by swatches and thread tokens, never by moving the accent.

### Core tokens

| Token | Daylight (light) | Night (dark) | Use |
| --- | --- | --- | --- |
| `--bg` | `#f4f7f6` | `#0e1b1e` | Page material |
| `--surface-1` | `#fcfdfc` | `#15272b` | Sheets and cards |
| `--surface-2` | `#e8efed` | `#1c3338` | Nested rows, inputs, quiet fills |
| `--surface-3` | `#d9e4e1` | `#274249` | Rails, pressed states, stronger fills |
| `--border` | `#d5e0dd` | `#2a4247` | Hairlines and sheet edges |
| `--border-strong` | `#b7c9c4` | `#3c5a60` | Input borders, emphasized edges |
| `--text-1` | `#172629` | `#edf5f3` | Primary text |
| `--text-2` | `#52666a` | `#bed0cd` | Body secondary text |
| `--text-3` | `#52666a` | `#a9bfbb` | Metadata at 12px+, never body copy |
| `--accent` | `#d99a2b` | `#f0bd58` | The one action accent |
| `--accent-hover` | `#bd7f18` | `#f6cd7b` | Primary hover and pressed |
| `--accent-strong` | `#76500d` | `#f0bd58` | Accent text on soft fills, caret |
| `--accent-soft` | `#f8eed8` | `rgb(240 189 88 / 0.14)` | Selected rows, today's column |
| `--accent-contrast` | `#172629` | `#172629` | Text on a filled accent button |

Light `--text-3` matches `--text-2` on purpose: at 12px on a pale canvas, anything lighter fails contrast.

### Shell

The sidebar, mobile header and bottom bar use their own tokens so the frame stays darker than the page in both themes.

| Token | Daylight (light) | Night (dark) | Use |
| --- | --- | --- | --- |
| `--shell` | `#123b42` | `#0a1518` | Chrome background (`.petrol-shell`) |
| `--shell-raised` | `#1b4951` | `#152a2f` | Chrome hover, raised chrome rows |
| `--shell-line` | `#356068` | `#2a454b` | Chrome borders |
| `--shell-text` | `#f4f8f7` | `#edf5f3` | Chrome labels and active nav |
| `--shell-muted` | `#bed0ce` | `#a9bfbb` | Chrome secondary text and icons |

### Semantic colours

| Token | Light | Dark | Meaning | Never use it for |
| --- | --- | --- | --- | --- |
| `--good` | `#216c4f` | `#79cda4` | Checkpoint cleared, task complete, healthy | Generic decoration |
| `--warn` | `#835508` | `#f0bd58` | Capacity overload, capstone, honest caution | A task simply being unfinished |
| `--bad` | `#a23c3c` | `#f09595` | Real failure, destructive action, repair queue | Normal incomplete work |
| `--info` | `#28627a` | `#8bc4d8` | Neutral supporting facts, new cards | Primary actions |

Each has a matching `-soft` fill. In light they are solid tints (`#e4f2e9`, `#fbf0d9`, `#f9e8e7`, `#e4f0f3`); in dark they are 13% alpha of the foreground colour.

### Threads and track swatches

The three curriculum threads carry their own tokens and never borrow the accent.

| Thread | Light | Dark |
| --- | --- | --- |
| `--thread-dart` | `#28627a` | `#8bc4d8` |
| `--thread-flutter` | `#65528f` | `#b6a8df` |
| `--thread-design` | `#216c4f` | `#79cda4` |

The learner picks a track accent from `cobalt`, `sky`, `emerald`, `violet` or `amber`. `--swatch-cobalt`, `--swatch-sky`, `--swatch-emerald`, `--swatch-violet` and `--swatch-amber` preview each option in the create-track sheet (`#3a6ea8`, `#28738d`, `#2c7859`, `#745b9e`, `#9a6312` in light; `#93b8ea`, `#8bc4d8`, `#79cda4`, `#b6a8df`, `#f0bd58` in dark). A swatch is track identity only; it never becomes the programme's action accent. Every value in `ACCENTS` needs both tokens; the sheet falls back to `--surface-3` so an undeclared swatch shows a neutral dot instead of an invisible one.

Text drawn on a swatch — the two-letter monogram in the preview — uses `--swatch-ink`: white in light, `#172629` in dark. That keeps every swatch at 5.04–5.63:1 in light and 7.18–9.01:1 in dark, so the monogram never rides on a 3:1 background. The light amber is `#9a6312` rather than `#a56b14` for exactly that reason; do not lighten it back without rechecking the ink.

### Focus

`:focus-visible` is a 3px `--focus` outline with a 3px offset — `#123b42` in light, `#f0bd58` in dark. Inputs additionally use `--ring` (`0 0 0 3px rgb(18 59 66 / 0.2)` light, `rgb(240 189 88 / 0.24)` dark).

### Rules

- Exactly one accent-filled element per viewport section. The primary button, or the single active indicator. Not both.
- Never use pure black (`#000`) or pure white (`#fff`) as a surface. The canvas is green-slate, not grey.
- Do not tint large areas with accent. `--accent-soft` is for small selected states, not page backgrounds.
- `--accent-contrast` must clear 4.5:1 against `--accent`. On the amber fill that means dark ink (`#172629`), never white.
- Borders are always `var(--border)` unless the element is an input or a deliberately stronger edge.
- Chrome uses shell tokens, never page tokens. A sidebar painted with `--surface-1` is a bug.

---

## 6. Surfaces, shape and depth

| Element | Radius | Border | Shadow |
| --- | --- | --- | --- |
| Sheet / card (`.card`) | `14px` (`--radius-sheet`) | 1px `--border` | None, in both themes (`--shadow-card: none`) |
| Item / input / button | `10px` (`--radius-item`) | 1px | None |
| Chip / small button | `7px` (`--radius-chip`) | 1px when needed | None |
| Modal sheet | `20px` top corners on mobile, `18px` left corners on desktop | 1px | One deep shadow |

- Do not nest a card inside a card. If content needs grouping inside a sheet, use a ruled block (`.mini-ledger`), a border-top divider, or a `surface-2` row without its own border.
- `.ledger` is a single sheet with internal rules: 2 columns on mobile, 4 on ≥640px.
- `.mini-ledger` is a ruled strip inside a sheet: 2×2 on mobile, 4 across on ≥640px.
- No `translateY` hover lift. Hover changes `border-color` and, at most, `background`.
- Elevation is a border, not a shadow. The only shadow in the system belongs to a modal sheet or the command palette.

---

## 7. Layout and responsive behaviour

### App shell

- Desktop sidebar: `248px` expanded, `80px` collapsed, fixed, `.petrol-shell`, 1px `--shell-line` right border.
- Sidebar header: `72px`. Mobile header: `64px`. Desktop top bar: `68px`, sticky, `--bg`, 1px bottom border. No blur or translucency.
- Mobile bottom navigation: `64px` minimum, `.petrol-shell`, four destinations (Today, Course, Review, More). More contains Library, Progress, Help and Settings.
- Main page: `max-width: 1180px`, centred.
  - Mobile padding: `20px 16px calc(112px + safe-area)`.
  - ≥768px: `32px 32px 56px`.
  - ≥1280px: `40px 40px 64px`.

### Breakpoints

| Width | What changes |
| --- | --- |
| `<640px` | Two-column ledgers; single-column cards; sheets slide from the bottom; controls become 48px tall. |
| `≥640px` | Ledgers go 4-up; two-column card grids appear. |
| `≥768px` | Desktop sidebar and top bar replace the mobile header. |
| `≥1024px` | 12-column `.bento` layouts; wide two-pane views (Practice, Prompts). |
| `≥1280px` | Wider page padding; the command-palette field appears in the top bar. |

### Touch and focus

- Below 768px, `.btn`, `.btn-sm`, `.icon-btn`, `.seg button`, `.input` and `.select` are forced to a 48px minimum height/width. Keep this override; do not “fix” a cramped mobile button by shrinking it.
- Every interactive element needs a visible focus state. The global `:focus-visible` is a 3px `--focus` outline with a 3px offset; inputs add a `--ring` glow.
- Do not hide the only action behind hover. Hover may reveal a secondary action, never the primary one.

---

## 8. Components

### Buttons

| Variant | Use |
| --- | --- |
| `.btn-primary` | The single next action. Filled accent. |
| `.btn-soft` | A secondary action that belongs to the accent family. |
| `.btn-outline` | Neutral navigation or a second action beside a primary. |
| `.btn-ghost` | Tertiary action, inline toolbars. |
| `.btn-danger` | Destructive confirmation only, after an armed state. |

Sizes: default `42px`, `.btn-sm` `36px`, `.btn-lg` `50px`. On mobile all become 48px tall. Icons are Lucide at 13–15px, `strokeWidth` 2 (2.4 only for the active nav icon).

### Check rows

`.check` is a full-width row: 22px rounded box, label, optional estimate meta. Checked state fills the box with the semantic good colour, strikes the label and dims it. The entire row is the hit target. Always expose a real checkbox or an accessible button with `aria-pressed`/`aria-checked`.

### Badges and pills

- `.badge` — status, 12px, 6px radius, soft semantic fill. Use for `Ready`, `Locked`, `Capstone`, `Mistake`.
- `.pill` — metadata such as a week number or tag, 12px, full radius. Use sparingly; never as a fake button.
- Do not put two badges and two pills on one line unless the row is genuinely a status summary. When in doubt, use plain text separated by commas.

### Day-card callouts

A day card uses exactly four callout variants. Each is a full-bordered block with a `surface-2` fill, a 12px label and reading body text. It is never a nested card and never contains a task checkbox; tasks stay in the checklist.

| Variant | Token | Carries |
| --- | --- | --- |
| `.callout--idea` | `--accent` | One idea: the first sentence of the summary. |
| `.callout--warn` | `--warn` | The common failure, from `direction`. |
| `.callout--note` | `--info` | The design note. |
| `.callout--transfer` | `--good` | What transfers, from `transferNote`. |

No other callout colours, and no more than four on one card.

### Ledgers

Use `.ledger` when four facts describe one object (today, a week, the course, progress). Each cell is:

```
label (12px, text-3)
value (num, 16px, weight 600)
meta (12px, text-3)
```

Do not add icons inside ledger cells. Do not wrap each cell in a card. Do not make the value larger than 16px; the page title is the loud element.

### Inputs

- Always pair an input with a `.label`; placeholders are examples, not labels.
- Focus uses the accent border plus `--ring`.
- Validation text sits below the field in `--bad`, not as a toast.
- Selects use the native control chevron; do not add a second icon.

### Sheets

- Mobile: bottom sheet, max `92dvh`, 20px top corners.
- Desktop: right-side panel, `min(620px, 92vw)`, 20px left corners.
- Sticky head, scrollable body, sticky foot with the primary action on the right.
- Backdrop is a solid dark scrim, not a decorative blur; `Esc` closes. Focus must be trapped while open.

### Empty states

`EmptyState` = one icon (17–18px), a short title, one sentence of explanation, one action. Do not use an illustration. Do not use a sad face.

### Toasts

One line, 13px, neutral sheet, semantic icon. Use for confirmations and non-blocking errors. Never use a toast for something the learner must act on.

### Progress

`.rail` is a 6px track with an accent bar; inside dense rows it can be 1–2px. Label the value in text next to it. A progress bar is never the only indication of completion.

---

## 9. Data display rules

These are product rules as much as visual ones.

- **No task timers or capacity quotas.** Available time shapes one recommendation; it never becomes a budget, countdown or target. No elapsed time, session countdown or per-task clock is stored or shown.
- **Checking a task credits the full range.** The UI may say “credits its estimate range”; never imply real elapsed time was measured.
- **Ranges stay ranges.** Use `formatEstimate` for a task, `formatTotal` for any sum. A `0 min` total is allowed; do not render `0–0 min`.
- **Build proves, Explore prepares.** Build tasks are the only practical completion and checkpoint eligibility. Explore sessions and tasks are separate evidence and never open a week.
- **A lesson slot is not a date.** Days 1–7 describe order inside a week. A missed calendar day changes nothing and no behind state exists.
- **Locked means prerequisite, not punishment.** Use the neutral badge, explain the rule in one sentence and link Before you begin.
- **The checkpoint is four yes/no questions.** Copy asks “can you explain it, build it without the notes, finish it on the phone, fix it when it breaks?”. Never “exam”, “quiz” or a 1–5 score.
- **Proof is an answer, not a rating.** A daily proof offers three plain answers: Without notes, With notes, Not yet. Only “Without notes” is proof. Never ask the learner to guess a number.
- **Explore output is optional.** Reading, watching and comparing are legitimate learning. Never require a note or artefact after every Explore activity.
- **The course total is an estimate range.** Label it as a range, not a countdown.
- **Consistency is a ratio, not a streak.** A missed day may lower a ratio of evidence days; nothing resets to zero, and it never gates a lesson.
- **A gap is neutral.** Never say “you lost 6 days” or show calendar drift against the current lesson.
- **One next action.** Today shows one recommendation region and one primary action above supporting detail.
- **Reset is separate from Review again.** Review again never erases evidence. Reset names its exact day/week scope, warns about checkpoint mastery and possible relocking, and is undoable.
- **Sync status is one quiet line.** Show `Synced 14:32`, `Syncing`, or a plain error with one retry. It never becomes a second accent action and never nags when sync is off.
- **The game layer is quiet or absent.** XP, quests and the weekly boss are a second reading of checked evidence, confined to the optional Progress panel. It is off in Today and off by default for new installs.

---

## 10. Motion

- 120–160ms for hover and press; 220ms for sheets; 320ms for progress width.
- Only `background`, `border-color`, `color`, `opacity`, `transform` and width animate.
- No parallax, no scroll-jacking, no decorative looping animation.
- `prefers-reduced-motion: reduce` collapses all durations to 0.01ms. Keep that block working.
- The only transform on press is a 1px downward nudge on buttons. Cards do not lift.

---

## 11. Accessibility

- Minimum text size: **12px**. Body copy is 14–16px.
- Light-theme metadata uses `--text-3: #52666a`; do not lighten it.
- Maintain at least 4.5:1 for body text and 3:1 for large text. When a tinted fill is used, check the text against that fill, not against the page.
- 48px minimum touch targets on mobile; the 19px checkbox plus the full row label is acceptable because the row itself is the target.
- Every icon-only button has an `aria-label` and, on desktop, a `title`.
- Do not rely on colour alone: pair `Locked` with a lock icon, `Overdue` with text, `Mistake` with a label.
- `<details>` FAQs must keep their `<summary>` keyboard behaviour and visible focus.
- Decorative Lucide icons use `aria-hidden`. Meaningful icons need text nearby.
- The command palette and sheets close on `Esc`; focus returns to the trigger.

---

## 12. Iconography

- Lucide only. Sizes: 13–15px inline, 17px navigation, 18px empty states.
- Stroke width 2 by default; 2.4 only for the active navigation icon.
- Icons accompany text; they do not replace a label unless there is an `aria-label`.
- No emoji as UI. No custom SVG illustrations inside cards.
- The app mark is a `Target` glyph. `logo-mark` is currently an unstyled positioning hook; do not assume it draws a tile.

---

## 13. Screen notes

### Today

- The first viewport is the session composer: current week and lesson, Build/Explore, the four time choices, one recommendation region and one primary action.
- Phone is a compact vertical programme; desktop turns the same activity list into a horizontal three-column programme.
- Build says “Practise or make something”; Explore says “Read, watch, review and compare”. There is no global mode pill.
- A recommendation names why each activity is here and uses estimate upper bounds. An oversized next Build task remains visible with its honest range and a neutral overflow note.
- Supporting lesson detail, the daily proof, review links and week evidence follow below or on disclosure. No opening dashboard, countdown, calendar drift or pause panel.
- The primary action is the only filled marigold action in the composer.

### Course and week pages

- Course is a linear register by phase: week number, status, title, Build task count, Build range and project line. It is not a bento grid.
- The page action is Continue the current week or return to Today. Locked, current and mastered weeks use text and icons, not colour alone.
- A week page leads with purpose, You build, Git habit, Before you begin and the next action.
- The seven lessons are accessible disclosures, with the current lesson open first. Reading uses Source Serif 4 and the 65–72ch measure.
- Week totals and checkpoint state remain below the purpose, not in the first viewport. Review again and scoped reset controls are separate.

### Concepts

- Concepts are record entries, not marketing cards. Show the term, the week, the last proof and the next review date.
- The index is read-only: there is no “Mark mastered” control. A concept advances only when its own proof is cold.
- A week with no concepts says so in one neutral line; do not invent filler entries.
- `#/map` is the old hash for this view. Keep it working, but label the view **Concepts**.

### Today's proof and the weekly review

- The proof card asks one question and offers three answers. It is not a quiz and has no score.
- A stale proof (“the tasks changed since you proved this”) is a neutral warning with one action: Prove it again.
- The weekly review restates two short lists (what I proved, what is still due) and asks for one optional sentence. Never require it.
- A gap between sessions is never compared to a calendar target and never shown as drift.

### Review

- Review contains Concepts and Practice. The tab group keeps keyboard focus, arrow keys and `aria-pressed` state; old `#/map` and `#/practice` links open the right tab.
- Practice opens with “Answer from memory.” not “Study session”. The SRS ladder is a ruled scale (`1d 3d 6d 10d ∞`), not fake buttons.
- Queue stats use `.mini-ledger`. The queue heading sits on the page; individual cards may carry a border, never a card inside a card.
- Prompt skills are selected from the library. **Edit skill** opens a sheet with the full template, variables and character count; the rendered prompt is visible before copy or run.
- Without a key, the run area is one info panel with **Add key**, never a dead **Run** button. With a key, the model, answer-size select, **Run prompt** and **Cancel** share one row; **Run prompt** is the only accent-filled action.
- One request at a time, no automatic retries, no streaming. Show the prompt cap beside the rendered prompt and disable Run when it is exceeded.
- An AI answer is a plain transcript labelled **Not saved**, with **Copy answer** and a “check the docs” line. Do not mimic a chat thread or persist an answer.
- Deck export is TSV/CSV for AnkiDroid. JSON is for importing generated cards back into SkillMastery, never for AnkiDroid.

### Library

- One ruled index of resources with kind filters and search, grouped as a catalogue rather than stacked marketing cards.
- Each row: kind icon, title, kind, week link, description, tags, estimate or self-paced, reading status, edit/open.
- Docs, curricula, articles, videos and design examples are first-class. Books are a separate canon section with monogram, title, author and chapter progress.
- External links open only on explicit click. No prefetch, embed or tracking redirect. Unknown-length resources say self-paced.

### Progress

- Lead with practical mastery: Build tasks checked, weeks mastered, checkpoint count and cold concepts.
- Explore history and optional game-layer reading stay separate. The optional game layer is off in Today.
- Week rows show Build estimate progress and checkpoint state; they do not repeat the full plan.
- Phase headers carry the human name and a one-line subtitle. “Phase 1 ·” is stripped in display.

### Help

- Short answers, no lectures. Disclosures are ruled rows in a card, one column on phone and two on desktop.
- Every answer must name the actual screen path (`Settings → Backup & restore`) and the safe action.
- The setup answer must stay truthful to Zed + Flutter CLI + physical phone + 8 GB RAM.
- The AI answer names the model, prompt/output caps, one-in-flight rule, exactly what leaves the device and how to forget the key.
- The AnkiDroid answer gives exact TSV steps and keeps JSON re-import as a separate answer.
- Explain self-paced mastery, Build/Explore, fitting, offline limits, reset scope, prerequisites and sync-safe resets. Never mention a course clock, pause or capacity budget.

---

## 14. Implementation map

| Concern | File |
| --- | --- |
| Tokens, typography, components, motion, print | `src/index.css` |
| Shell, desktop rail, mobile header and navigation | `src/components/layout/AppShell.tsx` |
| Buttons, badges, tabs, ledger primitives, empty states | `src/components/ui/primitives.tsx` |
| Sheets and focus trap | `src/components/ui/Sheet.tsx` |
| Toasts | `src/components/ui/Toaster.tsx` |
| Route names and hash aliases | `src/lib/router.ts` |
| Current lesson, mastery and prerequisites | `src/engine/learning.ts` |
| Session composition and Explore evidence | `src/engine/sessions.ts` |
| Scoped resets and sync watermarks | `src/engine/resets.ts` |
| Estimate formatting | `src/engine/estimates.ts` |
| Seed content | `src/data/tracks/*.ts`, `src/data/weeks/*`, `src/data/curriculum/blueprint.ts` |
| Week generation and exports | `src/engine/generation.ts`, `src/services/recordExport.ts`, `src/lib/utils.ts` |
| PWA manifest colours | `vite.config.ts`, `index.html` |

---

## 15. Review checklist

Before calling a UI change done:

- [ ] Is there exactly one loud Atkinson Hyperlegible Next statement on the screen?
- [ ] Is there exactly one accent-filled action (or none, if the screen is read-only)?
- [ ] Are related stats in a `.ledger`, not four cards?
- [ ] Is any text below 12px? If yes, fix it.
- [ ] Does every range use `formatEstimate` or `formatTotal` correctly?
- [ ] Is there any timer, capacity quota, countdown, streak guilt or calendar drift language?
- [ ] Does Build, not Explore, carry practical progress?
- [ ] Does the light theme still read as mineral daylight, and the dark theme as night?
- [ ] Does it work at 390px with 48px targets?
- [ ] Are focus states visible and icon-only buttons labelled?
- [ ] Did you check it with `prefers-reduced-motion` and with the service worker cleared?

---

## 16. Known gaps

- The boot screen, browser chrome and PWA splash use duplicated colours: inline styles in `index.html`, the theme-colour update in `AppShell`, and `theme_color` / `background_color` in `vite.config.ts`. They now agree on `#f4f7f6` (light) and `#0e1b1e` (dark), but must be changed together with the tokens.
- The Help FAQ is still a two-column card grid. It is acceptable for disclosure rows, but a ruled index is the preferred direction if it grows.
- Concepts and Library item cards keep a small number of rounded item surfaces. Do not add more without a reason.
- The AI runner has no streaming and no conversation history. Adding either means re-verifying the abort path and the token caps (1,200 for a prompt skill, 8,000 for the week writer); do not fake a chat UI in the meantime.

---

*If a rule here blocks a genuinely better idea, change the rule in this file and in `src/index.css` in the same commit. Do not leave a one-off exception in a component.*
