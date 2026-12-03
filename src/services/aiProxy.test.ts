import { describe, expect, it } from 'vitest'
import { validEndpoint } from '../../api/chat'

/**
 * The proxy is the one place a browser-supplied URL is fetched server-side, so
 * this boundary gets its own tests: public HTTPS only, no credentials in the
 * URL, no private or link-local host.
 */
describe('proxy endpoint validation', () => {
  it('accepts a public HTTPS chat endpoint', () => {
    expect(validEndpoint('https://api.openai.com/v1/chat/completions')).toBe(
      'https://api.openai.com/v1/chat/completions',
    )
    expect(validEndpoint('https://openrouter.ai/api/v1/chat/completions')).toContain('openrouter.ai')
  })

  it('refuses plain HTTP', () => {
    expect(validEndpoint('http://api.openai.com/v1/chat/completions')).toBeNull()
  })

  it('refuses loopback, private and link-local hosts', () => {
    for (const url of [
      'https://localhost/v1/chat/completions',
      'https://127.0.0.1/v1/chat/completions',
      'https://10.0.0.5/v1/chat/completions',
      'https://192.168.1.10/v1/chat/completions',
      'https://172.16.0.5/v1/chat/completions',
      'https://172.31.255.1/v1/chat/completions',
      'https://169.254.169.254/latest/meta-data',
      'https://service.internal/v1/chat',
      'https://printer.local/v1/chat',
    ]) {
      expect(validEndpoint(url), url).toBeNull()
    }
  })

  it('still allows the public host that only looks private', () => {
    expect(validEndpoint('https://172.32.0.5.example.com/v1/chat')).not.toBeNull()
  })

  it('refuses credentials in the URL', () => {
    expect(validEndpoint('https://user:pass@api.openai.com/v1/chat/completions')).toBeNull()
  })

  it('refuses nonsense and overlong values', () => {
    expect(validEndpoint('not a url')).toBeNull()
    expect(validEndpoint('')).toBeNull()
    expect(validEndpoint(42)).toBeNull()
    expect(validEndpoint(`https://example.com/${'a'.repeat(400)}`)).toBeNull()
  })
})
