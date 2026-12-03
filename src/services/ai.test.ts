import { beforeEach, describe, expect, it } from 'vitest'
import {
  AI_CONFIG_STORAGE,
  AI_KEY_STORAGE,
  AI_PRESETS,
  aiConfigured,
  aiModelName,
  chooseAiPreset,
  clearAiConnection,
  clearAiKey,
  getAiConnection,
  getAiKey,
  setAiConnection,
  setAiKey,
} from './ai'

beforeEach(() => {
  localStorage.clear()
})

describe('AI connection', () => {
  it('starts on a known preset with no model chosen', () => {
    const connection = getAiConnection()
    expect(connection.preset).toBe('openai')
    expect(connection.endpoint).toBe('https://api.openai.com/v1/chat/completions')
    expect(connection.format).toBe('openai')
    expect(connection.model).toBe('')
  })

  it('adopts the endpoint and wire format of a preset', () => {
    chooseAiPreset('anthropic')
    const connection = getAiConnection()
    expect(connection.endpoint).toBe('https://api.anthropic.com/v1/messages')
    expect(connection.format).toBe('anthropic')
  })

  it('keeps a custom endpoint and model', () => {
    setAiConnection({
      preset: 'custom',
      endpoint: 'https://models.example.com/v1/chat/completions',
      model: 'my-model',
    })
    const connection = getAiConnection()
    expect(connection.endpoint).toBe('https://models.example.com/v1/chat/completions')
    expect(connection.model).toBe('my-model')
    expect(connection.format).toBe('openai')
  })

  it('survives a corrupt stored value', () => {
    localStorage.setItem(AI_CONFIG_STORAGE, '{not json')
    expect(getAiConnection().endpoint).toBe('https://api.openai.com/v1/chat/completions')
  })

  it('resets to the default preset', () => {
    chooseAiPreset('groq')
    clearAiConnection()
    expect(getAiConnection().preset).toBe('openai')
  })

  it('offers a known endpoint for every preset except custom', () => {
    for (const preset of AI_PRESETS) {
      if (preset.id === 'custom') {
        expect(preset.endpoint).toBe('')
        continue
      }
      expect(preset.endpoint.startsWith('https://')).toBe(true)
    }
  })
})

describe('readiness', () => {
  it('needs a key, an endpoint and a model', () => {
    expect(aiConfigured()).toBe(false)

    setAiConnection({ model: 'my-model' })
    expect(aiConfigured()).toBe(false)

    setAiKey('sk-test-key')
    expect(getAiKey()).toBe('sk-test-key')
    expect(aiConfigured()).toBe(true)

    clearAiKey()
    expect(aiConfigured()).toBe(false)
  })

  it('names the model for a stamp, with a neutral fallback', () => {
    expect(aiModelName()).toBe('AI')
    setAiConnection({ model: 'gpt-4o-mini' })
    expect(aiModelName()).toBe('gpt-4o-mini')
  })

  it('keeps the key out of the connection record', () => {
    setAiKey('sk-secret')
    setAiConnection({ model: 'm' })
    const stored = localStorage.getItem(AI_CONFIG_STORAGE) ?? ''
    expect(stored).not.toContain('sk-secret')
    expect(localStorage.getItem(AI_KEY_STORAGE)).toBe('sk-secret')
  })
})
