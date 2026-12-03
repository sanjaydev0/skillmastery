/**
 * Device-local AI client.
 *
 * The key and the connection choice (endpoint, model, wire format) live in
 * localStorage only, never in AppData, a backup, a log or the server. The
 * browser sends them to the same-origin `/api/chat` proxy only when the learner
 * runs a prompt or writes one week.
 *
 * Any OpenAI-compatible chat endpoint works. Anthropic's Messages API is
 * translated by the proxy, so the client always speaks one shape.
 */

export type AiFormat = 'openai' | 'anthropic'

export interface AiConnection {
  /** The full public HTTPS endpoint, for example https://api.openai.com/v1/chat/completions */
  endpoint: string
  model: string
  format: AiFormat
  /** Which preset produced this, for display only. */
  preset: string
}

export interface AiPreset {
  id: string
  label: string
  endpoint: string
  format: AiFormat
  modelHint: string
}

/** Well-known endpoints. "Custom" is anything else that speaks the same shape. */
export const AI_PRESETS: AiPreset[] = [
  {
    id: 'openai',
    label: 'OpenAI',
    endpoint: 'https://api.openai.com/v1/chat/completions',
    format: 'openai',
    modelHint: 'gpt-4o-mini',
  },
  {
    id: 'anthropic',
    label: 'Anthropic',
    endpoint: 'https://api.anthropic.com/v1/messages',
    format: 'anthropic',
    modelHint: 'claude-3-5-sonnet-latest',
  },
  {
    id: 'openrouter',
    label: 'OpenRouter',
    endpoint: 'https://openrouter.ai/api/v1/chat/completions',
    format: 'openai',
    modelHint: 'anthropic/claude-3.5-sonnet',
  },
  {
    id: 'groq',
    label: 'Groq',
    endpoint: 'https://api.groq.com/openai/v1/chat/completions',
    format: 'openai',
    modelHint: 'llama-3.3-70b-versatile',
  },
  {
    id: 'deepseek',
    label: 'DeepSeek',
    endpoint: 'https://api.deepseek.com/chat/completions',
    format: 'openai',
    modelHint: 'deepseek-chat',
  },
  {
    id: 'mistral',
    label: 'Mistral',
    endpoint: 'https://api.mistral.ai/v1/chat/completions',
    format: 'openai',
    modelHint: 'mistral-large-latest',
  },
  {
    id: 'custom',
    label: 'Custom',
    endpoint: '',
    format: 'openai',
    modelHint: 'The model name your endpoint expects',
  },
]

export const AI_KEY_STORAGE = 'skillmastery:ai-key'
export const AI_CONFIG_STORAGE = 'skillmastery:ai-config'
/** The prompt runner's own ceiling. Week generation passes its own limit. */
export const AI_MAX_PROMPT_CHARS = 24_000
export const AI_MAX_OUTPUT_TOKENS = 1_200
/** The proxy's hard ceiling, mirrored so the client never sends a doomed body. */
export const AI_HARD_PROMPT_CHARS = 120_000
export const AI_HARD_OUTPUT_TOKENS = 8_000
export const AI_DEFAULT_OUTPUT_TOKENS = 600

const EMPTY_CONNECTION: AiConnection = {
  endpoint: '',
  model: '',
  format: 'openai',
  preset: 'openai',
}

const listeners = new Set<() => void>()

function emit(): void {
  for (const listener of listeners) listener()
}

export function getAiKey(): string {
  try {
    return (localStorage.getItem(AI_KEY_STORAGE) ?? '').trim()
  } catch {
    return ''
  }
}

export function setAiKey(value: string): void {
  const key = value.trim()
  if (!key) return
  try {
    localStorage.setItem(AI_KEY_STORAGE, key)
    emit()
  } catch {
    // Private mode can refuse writes; the caller shows a plain error.
  }
}

export function clearAiKey(): void {
  try {
    localStorage.removeItem(AI_KEY_STORAGE)
    emit()
  } catch {
    // Nothing to clear.
  }
}

function presetOf(presetId: string): AiPreset {
  return AI_PRESETS.find((entry) => entry.id === presetId) ?? AI_PRESETS[0]!
}

export function getAiConnection(): AiConnection {
  try {
    const raw = localStorage.getItem(AI_CONFIG_STORAGE)
    if (!raw) return { ...EMPTY_CONNECTION, ...presetDefaults(EMPTY_CONNECTION.preset) }
    const parsed = JSON.parse(raw) as Partial<AiConnection>
    const preset = presetOf(parsed.preset ?? EMPTY_CONNECTION.preset)
    return {
      endpoint: typeof parsed.endpoint === 'string' ? parsed.endpoint : preset.endpoint,
      model: typeof parsed.model === 'string' ? parsed.model : '',
      format: parsed.format === 'anthropic' ? 'anthropic' : 'openai',
      preset: preset.id,
    }
  } catch {
    return { ...EMPTY_CONNECTION, ...presetDefaults(EMPTY_CONNECTION.preset) }
  }
}

function presetDefaults(presetId: string): Pick<AiConnection, 'endpoint' | 'format' | 'preset'> {
  const preset = presetOf(presetId)
  return { endpoint: preset.endpoint, format: preset.format, preset: preset.id }
}

export function setAiConnection(patch: Partial<AiConnection>): void {
  const current = getAiConnection()
  const next: AiConnection = { ...current, ...patch }
  try {
    localStorage.setItem(AI_CONFIG_STORAGE, JSON.stringify(next))
    emit()
  } catch {
    // Ignore; the caller reports that nothing was saved.
  }
}

/** Pick a preset and adopt its endpoint and format in one action. */
export function chooseAiPreset(presetId: string): void {
  setAiConnection(presetDefaults(presetId))
}

export function clearAiConnection(): void {
  try {
    localStorage.removeItem(AI_CONFIG_STORAGE)
    emit()
  } catch {
    // Nothing to clear.
  }
}

export function subscribeAiKey(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function aiConfigured(): boolean {
  const connection = getAiConnection()
  return Boolean(getAiKey() && connection.endpoint && connection.model)
}

/** The model name for a stamp on generated content, or a neutral fallback. */
export function aiModelName(): string {
  return getAiConnection().model.trim() || 'AI'
}

/** Rough display estimate only. The proxy enforces characters, not tokens. */
export function promptTokenEstimate(chars: number): number {
  return Math.ceil(chars / 4)
}

export type AiErrorCode =
  | 'missing-key'
  | 'not-configured'
  | 'prompt-too-long'
  | 'unauthorized'
  | 'rate-limited'
  | 'upstream'
  | 'bad-response'
  | 'network'
  | 'busy'
  | 'aborted'

export class AiError extends Error {
  code: AiErrorCode
  status?: number

  constructor(code: AiErrorCode, message: string, status?: number) {
    super(message)
    this.name = 'AiError'
    this.code = code
    this.status = status
  }
}

export interface AiUsage {
  prompt_tokens?: number
  completion_tokens?: number
  total_tokens?: number
}

export interface AiResult {
  content: string
  usage?: AiUsage
}

interface RunAiOptions {
  maxTokens?: number
  signal?: AbortSignal
  /** A caller with a justified larger prompt, such as week generation. */
  maxPromptChars?: number
}

function clampMaxTokens(value: number | undefined): number {
  if (!Number.isFinite(value)) return AI_DEFAULT_OUTPUT_TOKENS
  return Math.max(64, Math.min(AI_HARD_OUTPUT_TOKENS, Math.round(value!)))
}

function promptCeiling(requested: number | undefined): number {
  if (!Number.isFinite(requested)) return AI_MAX_PROMPT_CHARS
  return Math.max(1_000, Math.min(AI_HARD_PROMPT_CHARS, Math.round(requested!)))
}

function errorForStatus(status: number): AiError {
  if (status === 401 || status === 403) {
    return new AiError(
      'unauthorized',
      'The AI key was rejected. Check it in Settings, AI connection.',
      status,
    )
  }
  if (status === 429) {
    return new AiError('rate-limited', 'The provider is rate limiting requests. Wait a moment, then try once more.', status)
  }
  if (status >= 500) {
    return new AiError('upstream', 'The provider is unavailable right now. Your prompt was not saved.', status)
  }
  return new AiError('bad-response', 'The AI request was rejected. Check the model name and the prompt.', status)
}

export async function runAi(prompt: string, options: RunAiOptions = {}): Promise<AiResult> {
  const key = getAiKey()
  if (!key) {
    throw new AiError('missing-key', 'Add your AI key in Settings, AI connection.')
  }
  const connection = getAiConnection()
  if (!connection.endpoint || !connection.model) {
    throw new AiError(
      'not-configured',
      'Choose a provider and a model in Settings, AI connection.',
    )
  }
  const promptLimit = promptCeiling(options.maxPromptChars)
  if (prompt.length > promptLimit) {
    throw new AiError(
      'prompt-too-long',
      `This prompt is ${prompt.length.toLocaleString()} characters. The limit is ${promptLimit.toLocaleString()}.`,
    )
  }

  const maxTokens = clampMaxTokens(options.maxTokens)
  let response: Response
  try {
    response = await fetch('/api/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        messages: [{ role: 'user', content: prompt }],
        max_tokens: maxTokens,
        temperature: 0.4,
        endpoint: connection.endpoint,
        model: connection.model,
        format: connection.format,
      }),
      signal: options.signal,
    })
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new AiError('aborted', 'Run cancelled.')
    }
    throw new AiError('network', 'Could not reach the AI proxy. Check your connection and try again.')
  }

  let payload: unknown = null
  try {
    payload = await response.json()
  } catch {
    payload = null
  }

  if (!response.ok) throw errorForStatus(response.status)

  const content =
    payload && typeof payload === 'object' && 'content' in payload
      ? (payload as { content?: unknown }).content
      : undefined
  if (typeof content !== 'string' || !content.trim()) {
    throw new AiError('bad-response', 'The provider returned an empty answer. Try once more with a shorter prompt.')
  }
  const usage =
    payload && typeof payload === 'object' && 'usage' in payload
      ? ((payload as { usage?: AiUsage }).usage ?? undefined)
      : undefined
  return { content, usage }
}
