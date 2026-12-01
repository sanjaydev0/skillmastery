/**
 * The only two colours that are duplicated outside CSS.
 *
 * `index.html` paints its boot screen before any stylesheet or store exists, and
 * the browser reads `theme-color` before the app hydrates. Keep these values in
 * step with `--bg` in `src/index.css` and `manifest.theme_color` in
 * `vite.config.ts`; `src/design/contract.test.ts` allows literals only here.
 */
export const THEME_COLOR_LIGHT = '#f2f2f7'
export const THEME_COLOR_DARK = '#000000'

export function themeColorFor(dark: boolean): string {
  return dark ? THEME_COLOR_DARK : THEME_COLOR_LIGHT
}
