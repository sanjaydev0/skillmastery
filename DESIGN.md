# SkillMastery design system

<!-- impeccable:design-map -->

A native-feeling learning app on the web: opaque grouped content on an iOS system canvas, opaque floating chrome, one system typeface and one blue accent. The full contract is `.impeccable/design-full.md`.

## Two layers

- **Content:** grouped canvas `--bg` (`#f2f2f7` light, `#000000` dark), inset grouped cards on `--surface-1` (`#ffffff` / `#1c1c1e`), `18px` continuous corners, hairline `0.5px` separators (`--border`). Never nest a bordered box inside a bordered box.
- **Chrome:** a floating top bar and a floating bottom tab bar, both **opaque** `--shell`. No `backdrop-filter` anywhere in the app; the only translucent surface is the sheet scrim (`--scrim`).

## Colour

- Colour lives in `src/index.css`. A component never hard-codes a hex; `src/design/contract.test.ts` fails the build if one does. The only other literal is `src/lib/theme.ts`, because the boot screen and `theme-color` exist before CSS loads.
- One accent: `--accent` `#007aff` light / `#0a84ff` dark for the active nav item, the selected control and the single primary action. Accent **text** uses `--accent-ink` so it stays legible at 12px.
- Semantic `--good` / `--warn` / `--bad` / `--info` carry a `-soft` fill. Track swatches are identity only and never become the action accent.
- Never colour alone: pair a state with a word or an icon.

## Type

- One family: the platform system stack (`-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", system-ui`). Roboto on Android is accepted. Mono is for real code only, never for numbers.
- Large page title `34/40` weight `700`, tracking `-0.025em`; condensed bar title `17/600` `.h1-bar`; section `22/600` `.h2`; card `20/600` `.h3`; row title `17/600` `.headline`; body `17/25`; reading copy `17/27` at `72ch`; metadata `13px`; floor `12px`.
- Numbers in columns, ledgers and metrics use `.num` (tabular figures).

## Components

- `.btn-primary` is the only accent-filled control on a screen; `.btn-soft`, `.btn-outline`, `.btn-ghost` step down; `.btn-danger` only after an armed state. `50px` primary, `44px` everything else, `44×44` icon buttons. Press is `scale(.97)` + opacity, never `transition: all`.
- `ListGroup` + `ListRow` are the only list: one rounded container, rows with a chevron and a right-hand value, hairline dividers inset from the text edge.
- `Segmented` for 2–4 mutually exclusive choices, `SearchField` for search, `FilterPills` for a filter axis, `ActionBar` (sticky inside the scroll container) for the one commit action, `Sheet` for anything modal.
- Badges are 12px pills, not buttons. One accent action per screen: if two elements are accent-filled, one is wrong.

## Layout

- Gutters `16px` phone, `24px` tablet, `32px` desktop. Page column max `1000px`, reading column `72ch`.
- Spacing follows `--space-1..9` (4 → 56px). Sections sit `--space-7` apart.
- Bottom padding clears the floating tab bar plus `env(safe-area-inset-bottom)`. Touch targets are `44px` minimum; the phone floor of `48px` still applies.

## Don't

- No `backdrop-filter`, glass, gradients, glows, hover lifts or fake urgency.
- No second accent, no mono numbers, no ALL-CAPS eyebrows, no middle-dot meta strings.
- No nested bordered boxes; elevation is one hairline, and only the tab bar, sheets and the palette cast a shadow.
- No `!important` to win a colour fight; add or fix a token instead.
- No timer, countdown, streak guilt or capacity budget. Estimates are ranges; checking a task credits the whole range.

Map: src/index.css
Map: src/lib/theme.ts
Map: docs/CONTENT-STYLE.md
Map: src/components/layout/AppShell.tsx
Map: src/components/ui/primitives.tsx
Map: src/components/ui/Sheet.tsx
Map: src/components/ui/List.tsx
Map: src/components/ui/Segmented.tsx
Map: src/components/ui/Controls.tsx
Map: src/components/ui/PageHeader.tsx
Map: src/design/contract.test.ts
Full: .impeccable/design-full.md (read a section when you need its detail)
