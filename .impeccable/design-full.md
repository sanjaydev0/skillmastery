# SkillMastery design system

This is the visual and interaction contract for the SkillMastery web app. Read it before adding a screen, a component or a colour. The executable source of truth is `src/index.css`; `src/design/contract.test.ts` enforces the rules that can be checked mechanically.

**Last reviewed:** 1 December 2026 (iOS-native redesign: opaque grouped content, opaque floating chrome, system type, one blue accent).

---

## 1. What this product is

A **self-paced learning programme** that behaves like a native app on a phone. It answers four questions and then gets out of the way:

1. What is my current lesson?
2. Should I practise or study?
3. Which whole activity fits the time I have?
4. What evidence proves I can do it without notes?

The learner is an adult beginner, usually on a mid-range Android phone holding an installed PWA, sometimes on an 8 GB laptop. The UI has to be legible at arm's length, honest about effort, and calm enough to return to after a gap without guilt.

The design metaphor is **a well-kept programme in a native app**: grouped content you scroll, chrome that floats above it, one accent that says what to do next.

---

## 2. Principles

1. **One loud statement per page.** The large title, or the single next action. Everything else is quiet.
2. **A ledger beats a card grid.** Related numbers share one grouped row set, never four identical boxes.
3. **One accent mark at a time.** The accent belongs to what the learner should do next. Two accent-filled elements on one screen is a bug.
4. **Show the shape of the work.** Practise and study tasks, and checkpoints, are visible. Nothing invents urgency with a timer, countdown, streak or capacity quota.
5. **Honest ranges, never false precision.** A task is `25–30 min`; a week is `9.9–12.3 h`. Never collapse a range to a single number, and never add a second lesson-minute field.
6. **The app points; it does not perform.** It links to the docs, the repo and the phone. It does not pretend to be the editor, terminal or AnkiDroid.
7. **Plain first, depth on demand.** Short sentences, concrete verbs, every technical term defined on first use; depth behind “Go deeper”.
8. **Material, not decoration.** Depth comes from grouping, hairlines and one shadow. No glass, no glow, no gradient.

---

## 3. Voice and copy

- Sentence case for labels, buttons, headings and table headers. Verbs first: “Mark done”, “Open the checkpoint”.
- Name the object: “This week's plan”, not “Continue”.
- Explain a rule once: “Checking a task credits its whole estimate range.”
- Use “you” and “your”. Prefer a full stop to an exclamation mark.
- Learner-facing teaching copy follows [`docs/CONTENT-STYLE.md`](docs/CONTENT-STYLE.md).

Avoid: ALL-CAPS eyebrows, middle-dot meta strings (`Week 1 · Day 2`), `→` appended to links, cute empty states, “journey”, “unlock”, “supercharge”, fake urgency, and any timer, countdown or weekly capacity budget.

---

## 4. Two layers

**Content layer** — what the learner reads and taps.

- Canvas `--bg`: `#f2f2f7` light, `#000000` dark.
- Grouped card `--surface-1`: `#ffffff` light, `#1c1c1e` dark. Radius `--radius-group` (`18px`).
- Inset control surface `--surface-2`: `#e9e9ef` light, `#2c2c2e` dark.
- Hairline `--border`: `rgb(60 60 67 / 0.12)` light, `rgb(84 84 88 / 0.36)` dark. Separators are `0.5px`.
- **Never nest a bordered box inside a bordered box.** Grouping is the container; inner items are rows.

**Functional layer** — chrome that floats above content.

- Top bar and bottom tab bar are **opaque** `--shell` (`#f9f9f9` / `#0b0b0c`) with a hairline `--shell-line`.
- **No `backdrop-filter` anywhere.** The only translucency is `--scrim: rgb(0 0 0 / 0.4)` behind a sheet.
- Shadows: `--shadow-bar` for the floating tab bar, `--shadow-sheet` for sheets and the palette, `--shadow-thumb` for a segmented thumb. Nothing else casts.

---

## 5. Typography

One family: the platform system stack.

| Role | Class | Size / line | Weight | Tracking |
| --- | --- | --- | --- | --- |
| Large page title | `.h1` | `34 / 40` | 700 | `-0.025em` |
| Condensed bar title | `.h1-bar` | `17 / 22` | 600 | `-0.01em` |
| Section title | `.h2` | `22 / 28` | 600 | `-0.012em` |
| Card title | `.h3` | `20 / 25` | 600 | `-0.008em` |
| Row / emphasis | `.headline` | `17 / 22` | 600 | 0 |
| Body | default | `17 / 25` | 400 | 0 |
| Reading copy | `.lesson-copy` | `17 / 27` | 400 | 0 |
| Secondary row | `.subhead` | `15 / 20` | 400 | 0 |
| Metadata | `.footnote`, `.meta` | `13 / 18` | 400 | 0 |
| Label / chip | `.tiny` | `12 / 16` | 600 | 0 |

Rules:

- Floor is `12px`. There is no `text-[10px]` or `text-[11px]` escape hatch; the contract test fails one.
- Numbers in columns, ledgers, estimates and code chips use `.num` (tabular figures). Mono is for real code only.
- Text scale `112`/`125` on `<html>` must never clip a label or a `44px` target.
- Reading copy measures `65–72ch`; the long-form column is capped at `72ch`.

---

## 6. Colour

All colour is a token in `src/index.css`. `src/lib/theme.ts` holds the two boot-time literals.

| Token | Light | Dark |
| --- | --- | --- |
| `--accent` | `#007aff` | `#0a84ff` |
| `--accent-ink` (accent text) | `#0060df` | `#64b5ff` |
| `--accent-soft` | `rgb(0 122 255 / .12)` | `rgb(10 132 255 / .18)` |
| `--accent-contrast` (on the fill) | `#ffffff` | `#ffffff` |
| `--good` / `--warn` / `--bad` / `--info` | `#248a3d` / `#b25000` / `#c4271b` / `#0060df` | `#30d158` / `#ff9f0a` / `#ff453a` / `#64b5ff` |

- One accent action per screen. Active nav item, selected segment and the primary button may use the accent; nothing else fills with it.
- Track swatches (`--swatch-*`) carry identity only, never the action accent.
- Never colour alone: `Locked` carries a lock icon, `Due` carries the word.

---

## 7. Layout and spacing

- Spacing scale `--space-1..9` = 4, 8, 12, 16, 20, 24, 32, 40, 56px.
- Page gutter `16px` phone, `24px` ≥768px, `32px` ≥1024px. Page column max `1000px`.
- Sections `32px` apart; group-to-group `24px`; card padding `16px`; row padding `16px` horizontal.
- Nav bar `52px` + `env(safe-area-inset-top)`. Large title block `24px` below the bar, collapsing to `.h1-bar` after `16px` of scroll.
- Floating tab bar: `56px` content + `max(8px, env(safe-area-inset-bottom))`, `12px` side inset, `--radius-group`, `--shadow-bar`. Content clears it with `--space-7` of extra bottom padding.
- Desktop rail `248px`; the rail never scrolls with the page.
- Primary action is above the fold at 390px, in normal flow, never `fixed` over content.

---

## 8. Lists

One component: `ListGroup` + `ListRow`.

- One `--surface-1` container, `--radius-group`, `overflow: hidden`. Detail rows are `52px`, single-line rows `44px`.
- Title `17/600 --text-1`; detail `.subhead --text-3`; value right-aligned `.num --text-3`; chevron `›` 18px `--text-3`.
- Divider: `0.5px` `--border`, **inset 16px from the leading text edge**, suppressed on the last row.
- Optional header/footer sit outside the container as `.footnote --text-3`.
- Pressed row background `--surface-2`; selected row `aria-current="page"`.
- A row is never a card: no border, no radius, no shadow.

---

## 9. Controls

- **Segmented** — `32px` track `--surface-2` `--radius-control`, `4px` inset; thumb `--surface-1` + `--shadow-thumb`, radius `7px`, `220ms` slide; labels `13/600`. Semantics: `role="radiogroup"` with `role="radio"` children; ArrowLeft/Right moves.
- **Search field** — `36px`, `--surface-2`, `--radius-item`, magnifier `--text-3`, clear button `28×28`, `font-size: 16px`, `enterkeyhint="search"`.
- **Filter pills** — `28px`, `--surface-2` idle, `--accent-soft` + `--accent-ink` selected, full radius, horizontally scrollable with `touch-action: pan-y`.
- **Disclosure** — trigger with `aria-expanded`, chevron rotates 180° over `180ms`, content region labelled by the trigger.
- **Switch** — `51×31`, `--good` when on, `200ms --ease-out`.
- **Action bar** — `position: sticky; bottom: 0` inside the scroll container, `68px` + safe area, `--surface-1` with a top hairline and **no** blur.

---

## 10. Buttons

| Variant | Paint | Size |
| --- | --- | --- |
| `.btn-primary` | `--accent` fill, `--accent-contrast` label, `600` | `50px` |
| `.btn-soft` | `--accent-soft` fill, `--accent-ink` label | `44px` |
| `.btn-outline` | transparent, `0.5px --border-strong`, `--text-1` | `44px` |
| `.btn-ghost` | transparent, `--accent-ink` | `44px` |
| `.btn-danger` | `--bad-soft` fill, `--bad` label, armed first | `44px` |
| `.icon-btn` | `44×44`, `--radius-item`, `--text-2` | `44px` |

Press: `transform: scale(.97)` + `opacity: .9`, `--ease-out`, `120ms`, on `:active`. Disabled: `opacity: .35`, no shadow, target size unchanged. Focus: `--ring` 3px with `outline-offset: 2px`; never removed. Loading replaces the label inside a fixed-height box.

---

## 11. Sheets and the palette

- Radius `--radius-sheet` (`28px`) top corners, `--surface-1`, `--shadow-sheet`, scrim `--scrim` with **no** blur.
- Grabber `36×5px`, `aria-hidden`, `--border-strong`, centred, `8px` from the top.
- Entrance `translateY(100%) → 0` over `320ms` `--ease-drawer`; exit the same path. Under `prefers-reduced-motion` it cross-fades in `150ms`.
- Escape closes, focus returns to the trigger, background scroll is locked, `role="dialog"` + `aria-modal="true"` + `aria-label`.
- The command palette is a sheet with a search field and list rows; it has no animation on open because it is keyboard-initiated.

---

## 12. Motion

`--ease-out: cubic-bezier(0.23, 1, 0.32, 1)`, `--ease-drawer: cubic-bezier(0.32, 0.72, 0, 1)`.

| Interaction | Duration |
| --- | --- |
| Press feedback | `120ms` |
| Disclosure / chevron | `180ms` |
| Segmented thumb | `220ms` |
| Sheet / palette | `320ms` |

- Animate `transform` and `opacity` only. Never `transition: all`.
- Reduced motion: cross-fades and press states stay, transforms and scroll animation stop.
- No animation on keyboard-initiated actions.

---

## 13. Mobile and PWA

- `viewport-fit=cover`; pad with `env(safe-area-inset-*)` on the top bar, tab bar, action bar and sheet footer.
- `overscroll-behavior-y: contain` on `html`; inner scroll containers use `overscroll-behavior: contain`.
- `-webkit-tap-highlight-color: transparent`, `touch-action: manipulation` on controls, `user-select: none` on controls only — never on body text.
- Inputs are `16px` minimum so iOS never zooms.
- `theme-color` is set in three places and must agree: `index.html` boot style, `src/lib/theme.ts` (runtime) and `vite.config.ts` (manifest).
- Hover rules live inside `@media (hover: hover) and (pointer: fine)`.

---

## 14. Accessibility

- Touch targets `44×44` minimum; `48px` on phone for primary actions.
- Focus is always visible and never removed; `:focus-visible` uses `--focus` with a 3px ring.
- Text contrast meets AA at `12px`; accent text uses `--accent-ink` rather than `--accent`.
- State is never colour-only.
- Every sheet traps and returns focus; every icon-only button has an `aria-label`.
- Text scale to `125%` and 360px width must keep every primary action usable without horizontal scrolling.

---

## 15. Review checklist

Before a UI change ships:

- [ ] One accent action on the screen, and it is the right one.
- [ ] No `backdrop-filter`, no hex outside the token layer, no `transition: all`.
- [ ] A new list is `ListGroup`/`ListRow`, not a stack of bordered boxes.
- [ ] Numbers use `.num`; reading copy uses `.lesson-copy` at `72ch`.
- [ ] 360px and 1280px, light and dark, at `100%` and `125%` text.
- [ ] Focus, reduced motion, and a sheet with the keyboard open.
- [ ] `npx tsc -b && npm test && npm run lint && npm run build` all pass.
