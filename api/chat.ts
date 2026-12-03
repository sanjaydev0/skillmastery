/**
 * Stateless AI proxy.
 *
 * The browser sends its device-local API key in the Authorization header, plus
 * the endpoint, model and wire format it wants. This function forwards one
 * request and never stores, logs or echoes the key.
 *
 * Any OpenAI-compatible chat endpoint works, and Anthropic's Messages API is
 * translated. The endpoint must be HTTPS and public: loopback, private and
 * link-local hosts are refused so this function cannot be used as a relay into
 * a private network. The key is the caller's own, so no shared secret is at risk.
 */

export const maxDuration = 300

const MAX_PROMPT_CHARS = 120_000
const MAX_OUTPUT_TOKENS = 8_000
const REQUEST_TIMEOUT_MS = 280_000
const MAX_ENDPOINT_CHARS = 300
const MAX_MODEL_CHARS = 120

type Role = 'system' | 'user' | 'assistant'
type Format = 'openai' | 'anthropic'

interface Message {
  role: Role
  content: string
}

interface ApiRequest {
  method?: string
  headers: Record<string, string | string[] | undefined>
  body?: unknown
}

interface ApiResponse {
  status: (code: number) => ApiResponse
  setHeader: (name: string, value: string) => void
  json: (body: unknown) => void
}

function header(request: ApiRequest, name: string): string {
  const value = request.headers[name.toLowerCase()] ?? request.headers[name]
  return Array.isArray(value) ? (value[0] ?? '') : (value ?? '')
}

function send(response: ApiResponse, status: number, body: unknown): void {
  response.status(status)
  response.setHeader('Cache-Control', 'no-store')
  response.setHeader('Content-Type', 'application/json; charset=utf-8')
  response.setHeader('X-Content-Type-Options', 'nosniff')
  response.json(body)
}

function fail(response: ApiResponse, status: number, code: string, message: string): void {
  send(response, status, { error: { code, message } })
}

function parseBody(body: unknown): Record<string, unknown> | null {
  if (typeof body === 'string') {
    try {
      const parsed: unknown = JSON.parse(body)
      return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null
    } catch {
      return null
    }
  }
  return body && typeof body === 'object' ? (body as Record<string, unknown>) : null
}

function parseMessages(value: unknown): Message[] | null {
  if (!Array.isArray(value) || value.length === 0 || value.length > 20) return null
  const messages: Message[] = []
  let chars = 0
  for (const entry of value) {
    if (!entry || typeof entry !== 'object') return null
    const role = (entry as { role?: unknown }).role
    const content = (entry as { content?: unknown }).content
    if (role !== 'system' && role !== 'user' && role !== 'assistant') return null
    if (typeof content !== 'string' || !content.trim()) return null
    chars += content.length
    if (chars > MAX_PROMPT_CHARS) return null
    messages.push({ role, content })
  }
  return messages
}

function numberInRange(
  value: unknown,
  fallback: number,
  min: number,
  max: number,
  integer = true,
): number | null {
  if (value === undefined) return fallback
  if (typeof value !== 'number' || !Number.isFinite(value)) return null
  const next = integer ? Math.round(value) : value
  return next >= min && next <= max ? next : null
}

const BLOCKED_HOST =
  /^(localhost|127\.|0\.|10\.|192\.168\.|169\.254\.|::1$|\[::1\]$)|\.(local|internal|localhost)$/i

function privateHostname(hostname: string): boolean {
  if (BLOCKED_HOST.test(hostname)) return true
  const match = /^172\.(\d{1,3})\./.exec(hostname)
  if (match) {
    const second = Number(match[1])
    if (second >= 16 && second <= 31) return true
  }
  return false
}

/**
 * Accept only a plain public HTTPS endpoint. No credentials in the URL, no
 * private network, no non-HTTPS transport.
 */
export function validEndpoint(value: unknown): string | null {
  if (typeof value !== 'string' || value.length === 0 || value.length > MAX_ENDPOINT_CHARS) return null
  let url: URL
  try {
    url = new URL(value)
  } catch {
    return null
  }
  if (url.protocol !== 'https:') return null
  if (url.username || url.password) return null
  if (privateHostname(url.hostname)) return null
  return url.toString()
}

function upstreamStatus(status: number): number {
  if (status === 401 || status === 403) return 401
  if (status === 429) return 429
  if (status >= 500) return 502
  return 400
}

export default async function handler(request: ApiRequest, response: ApiResponse): Promise<void> {
  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST')
    fail(response, 405, 'method-not-allowed', 'Use POST.')
    return
  }

  const authorization = header(request, 'authorization')
  if (!authorization.startsWith('Bearer ')) {
    fail(response, 401, 'missing-key', 'Add your AI key in Settings, AI connection.')
    return
  }
  const key = authorization.slice(7).trim()
  if (!key || key.length > 240) {
    fail(response, 401, 'missing-key', 'Add your AI key in Settings, AI connection.')
    return
  }

  const body = parseBody(request.body)
  if (!body) {
    fail(response, 400, 'bad-request', 'Expected a JSON request body.')
    return
  }

  const endpoint = validEndpoint(body.endpoint)
  if (!endpoint) {
    fail(
      response,
      400,
      'bad-endpoint',
      'Send a public HTTPS endpoint, for example https://api.openai.com/v1/chat/completions.',
    )
    return
  }

  const model = typeof body.model === 'string' ? body.model.trim() : ''
  if (!model || model.length > MAX_MODEL_CHARS) {
    fail(response, 400, 'bad-model', 'Send the model name your provider expects.')
    return
  }

  const format: Format = body.format === 'anthropic' ? 'anthropic' : 'openai'

  const messages = parseMessages(body.messages)
  if (!messages) {
    fail(response, 400, 'bad-messages', 'Send 1–20 non-empty messages under 120,000 characters total.')
    return
  }

  const maxTokens = numberInRange(body.max_tokens, 600, 1, MAX_OUTPUT_TOKENS)
  if (maxTokens === null) {
    fail(response, 400, 'bad-max-tokens', `max_tokens must be between 1 and ${MAX_OUTPUT_TOKENS}.`)
    return
  }
  const temperature = numberInRange(body.temperature, 0.4, 0, 1, false)
  if (temperature === null) {
    fail(response, 400, 'bad-temperature', 'temperature must be between 0 and 1.')
    return
  }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)

  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  let payloadBody: Record<string, unknown>

  if (format === 'anthropic') {
    // Anthropic takes the system prompt separately and has no nested system role.
    const system = messages
      .filter((message) => message.role === 'system')
      .map((message) => message.content)
      .join('\n\n')
    headers['x-api-key'] = key
    headers['anthropic-version'] = '2023-06-01'
    payloadBody = {
      model,
      max_tokens: maxTokens,
      temperature,
      messages: messages
        .filter((message) => message.role !== 'system')
        .map((message) => ({ role: message.role, content: message.content })),
      ...(system ? { system } : {}),
    }
  } else {
    headers.Authorization = `Bearer ${key}`
    payloadBody = {
      model,
      messages,
      max_tokens: maxTokens,
      temperature,
      stream: false,
    }
  }

  try {
    const upstream = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify(payloadBody),
      signal: controller.signal,
    })

    const text = await upstream.text()
    let payload: unknown = null
    try {
      payload = JSON.parse(text)
    } catch {
      payload = null
    }

    if (!upstream.ok) {
      const status = upstreamStatus(upstream.status)
      const message =
        status === 401
          ? 'The AI key was rejected. Check it in Settings, AI connection.'
          : status === 429
            ? 'The provider is rate limiting requests. Wait a moment, then try once more.'
            : status === 502
              ? 'The provider is unavailable right now. Your prompt was not saved.'
              : 'The AI request was rejected. Check the model name and the prompt, then try again.'
      fail(
        response,
        status,
        status === 401 ? 'unauthorized' : status === 429 ? 'rate-limited' : 'upstream',
        message,
      )
      return
    }

    const content =
      format === 'anthropic'
        ? anthropicText(payload)
        : openaiText(payload)

    if (!content) {
      fail(response, 502, 'empty-response', 'The provider returned an empty answer. Try a shorter prompt.')
      return
    }

    const usage =
      payload && typeof payload === 'object' && 'usage' in payload
        ? (payload as { usage?: unknown }).usage
        : undefined
    send(response, 200, { content, ...(usage ? { usage } : {}), model })
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      fail(response, 504, 'timeout', 'The AI request took too long. Try a shorter prompt.')
      return
    }
    fail(response, 502, 'upstream', 'Could not reach the provider. Check the endpoint and your connection.')
  } finally {
    clearTimeout(timer)
  }
}

function openaiText(payload: unknown): string | null {
  if (!payload || typeof payload !== 'object' || !('choices' in payload)) return null
  const content = (payload as { choices?: Array<{ message?: { content?: unknown } }> }).choices?.[0]
    ?.message?.content
  return typeof content === 'string' && content.trim() ? content : null
}

function anthropicText(payload: unknown): string | null {
  if (!payload || typeof payload !== 'object' || !('content' in payload)) return null
  const blocks = (payload as { content?: Array<{ type?: string; text?: unknown }> }).content
  if (!Array.isArray(blocks)) return null
  const text = blocks
    .filter((block) => block?.type === 'text' && typeof block.text === 'string')
    .map((block) => block.text as string)
    .join('\n')
  return text.trim() ? text : null
}
