# SkillMastery design system

<!-- impeccable:design-map -->

The Learning Programme: marigold on a mineral green-slate canvas, framed by a petrol shell. One accent action per screen, a vertical programme on phone and horizontal programme on desktop, honest ranges, no timers or capacity quotas. The full contract is `.impeccable/design-full.md`.

## Colors

Colour comes from CSS custom properties in `src/index.css`; never hard-code a hex in a component.

- Canvas: light `#f4f7f6`, dark `#0e1b1e`. Surfaces `--surface-1..3`, ink `--text-1..3`, lines `--border` / `--border-strong`.
- One action accent: amber `#d99a2b` light, `#f0bd58` dark. Text on the fill is `--accent-contrast` (`#172629`), never white.
- Chrome uses `--shell*` petrol tokens, never page tokens.
- Semantic `--good` / `--warn` / `--bad` / `--info`, each with a `-soft` fill. Curriculum threads keep `--thread-dart`, `--thread-flutter`, `--thread-design`.
- Track swatches (`--swatch-cobalt|sky|emerald|violet|amber`) are identity only; they never become the action accent. Text on a swatch uses `--swatch-ink` (white in light, dark ink in dark).
- Never pure black or pure white as a surface. Never hard-code a hex in a component.

## Typography

- Atkinson Hyperlegible Next for UI and display; Source Serif 4 for reading copy only (`.lesson-copy`, `.prose-mh`, callout bodies); system mono for code.
- `.h1` `clamp(1.75rem, 1.45rem + 1vw, 2.35rem)`, weight 650, one per page. `.h2` `1.125rem`, weight 650. Body `1rem / 1.6`.
- 12px floor, everywhere. Weights 400–650. Tabular numerals (`.num`) for any number in a column.

## Components

- `.btn-primary` is the only filled accent; `.btn-soft`, `.btn-outline`, `.btn-ghost` step down; `.btn-danger` only after an armed state. 42 / 36 / 50px, 48px on mobile.
- Radii: sheet `14px`, item `10px`, chip `7px`. No card shadows; a border is the elevation. Only a modal sheet or the command palette casts one.
- `.ledger` for related stats, `.mini-ledger` nested inside a sheet. Value is `16px`; never a second layer of cards.
- Day cards use four callouts only: one idea, common failure, design note, what transfers.

Don't:

- Do not set paragraphs in the display face.
- Do not use `font-mono` for stats, IDs or labels.
- Do not tint large areas with accent.
- Do not nest a card inside a card.
- Do not hide the only action behind hover.
- Do not put two badges and two pills on one line unless the row is genuinely a status summary.
- Do not rely on colour alone: pair `Locked` with a lock icon, `Overdue` with text, `Mistake` with a label.

Map: src/index.css
Map: docs/CONTENT-STYLE.md
Map: src/components/layout/AppShell.tsx
Map: src/components/ui/primitives.tsx
Map: src/components/ui/Sheet.tsx
Map: src/components/ui/Toaster.tsx
Map: src/lib/router.ts
Map: src/engine/estimates.ts
Full: .impeccable/design-full.md (read a section when you need its detail)
