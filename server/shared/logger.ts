/**
 * Structured JSON logger. On Cloudflare Workers, console output lands in Workers Logs
 * (observability is enabled in wrangler.jsonc) and each field is searchable.
 *
 * Never log secrets, tokens, passwords, full request bodies or personal data:
 * keys listed in REDACTED_KEYS are masked as a safety net, not as a license.
 */
type Level = 'debug' | 'info' | 'warn' | 'error'
export type LogContext = Record<string, unknown>

const REDACTED_KEYS = /pass(word)?|secret|token|api[-_]?key|authorization|cookie|email|phone/i

function redact(value: unknown, depth = 0): unknown {
  if (depth > 4 || value === null || typeof value !== 'object') return value
  if (value instanceof Error) return { name: value.name, message: value.message }
  if (Array.isArray(value)) return value.map(item => redact(item, depth + 1))
  return Object.fromEntries(
    Object.entries(value).map(([key, val]) => [key, REDACTED_KEYS.test(key) ? '[redacted]' : redact(val, depth + 1)]),
  )
}

function write(level: Level, message: string, context: LogContext = {}): void {
  const entry = { level, message, time: new Date().toISOString(), ...(redact(context) as LogContext) }
  const line = JSON.stringify(entry)
  if (level === 'error') console.error(line)
  else if (level === 'warn') console.warn(line)
  else console.log(line)
}

export interface Logger {
  debug(message: string, context?: LogContext): void
  info(message: string, context?: LogContext): void
  warn(message: string, context?: LogContext): void
  error(message: string, context?: LogContext): void
  child(context: LogContext): Logger
}

export function createLogger(base: LogContext = {}): Logger {
  return {
    debug: (message, context) => write('debug', message, { ...base, ...context }),
    info: (message, context) => write('info', message, { ...base, ...context }),
    warn: (message, context) => write('warn', message, { ...base, ...context }),
    error: (message, context) => write('error', message, { ...base, ...context }),
    child: context => createLogger({ ...base, ...context }),
  }
}

export const logger = createLogger()
