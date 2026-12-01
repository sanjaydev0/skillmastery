import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * The visual contract as an executable fence.
 *
 * Rules that are easy to state and easy to break by accident — a stray hex, a
 * blur, a `transition: all`, an ungated hover — become a failing test instead of
 * something a reviewer has to remember. Adding a genuinely new exception means
 * editing this file on purpose.
 *
 * The stylesheet is read from disk because `test.css` is off, which blanks the
 * `?raw` CSS import.
 */
const CSS = readFileSync(resolve(process.cwd(), 'src/index.css'), 'utf8')

const SOURCE = import.meta.glob('/src/**/*.{ts,tsx,css}', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

const files = Object.entries(SOURCE).filter(([path]) => !/\.test\.tsx?$/.test(path))
const HEX_ALLOWED = ['/src/index.css', '/src/lib/theme.ts']

describe('visual contract', () => {
  it('never uses backdrop blur', () => {
    expect(files.filter(([, text]) => text.includes('backdrop-filter')).map(([path]) => path)).toEqual([])
  })

  it('keeps colour literals in the token layer', () => {
    const leaks = files
      .filter(([path]) => !HEX_ALLOWED.includes(path))
      .filter(([, text]) => /#[0-9a-fA-F]{3,8}\b/.test(text))
      .map(([path]) => path)
    expect(leaks).toEqual([])
  })

  it('sets one system type stack everywhere', () => {
    expect(CSS).toMatch(/--font-ui:\s*-apple-system/)
    expect(CSS).not.toContain('fontsource')
    expect(CSS).not.toContain('Source Serif')
    expect(CSS).not.toContain('Atkinson')
  })

  it('gates hover styles behind a pointer query', () => {
    expect(CSS).toContain('@media (hover: hover) and (pointer: fine)')
  })

  it('never animates every property', () => {
    expect(files.filter(([, text]) => text.includes('transition: all')).map(([path]) => path)).toEqual([])
  })

  it('keeps the 12px text floor', () => {
    const tooSmall = files
      .filter(([, text]) => /text-\[1[01]px\]|font-size:\s*0\.(6|7)[0-9]*rem/.test(text))
      .map(([path]) => path)
    expect(tooSmall).toEqual([])
  })

  it('never disables zoom', () => {
    expect(CSS).not.toContain('user-scalable=no')
  })
})

