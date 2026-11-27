import { createHmac, timingSafeEqual } from 'node:crypto'

export const WHATSAPP_LEAD_FORM = 'WhatsApp'

export type WhatsAppLead = {
  contact: string
  name: string
}

const phoneKeys = new Set([
  'phone',
  'phonenumber',
  'phone_number',
  'mobile',
  'mobilenumber',
  'from',
  'waid',
  'wa_id',
  'destination',
  'sender',
  'contact',
])
const nameKeys = new Set(['name', 'username', 'user_name', 'fullname', 'full_name', 'profilename'])
// Keys whose values describe the business (our own number), never the customer.
const skipKeys = new Set([
  'business',
  'businessphone',
  'business_phone',
  'metadata',
  'statuses',
  'to',
  'recipient',
])

/**
 * AiSensy webhooks forward Meta's WhatsApp Cloud API notification object:
 *   entry[].changes[].value.{contacts[], messages[], statuses[]}
 * Only customer messages (value.messages[]) become leads; delivery/read
 * statuses are ignored. Payloads in any other shape fall back to a lookup by
 * common field names.
 */
export function extractWhatsAppLeads(payload: unknown): WhatsAppLead[] {
  const entries = (payload as { entry?: unknown })?.entry
  if (!Array.isArray(entries)) {
    const lead = extractWhatsAppLead(payload)
    return lead ? [lead] : []
  }

  const leads = new Map<string, WhatsAppLead>()

  for (const entry of entries) {
    const changes = (entry as { changes?: unknown })?.changes
    if (!Array.isArray(changes)) continue

    for (const change of changes) {
      const value = (change as { value?: Record<string, unknown> })?.value
      const messages = value?.messages
      if (!Array.isArray(messages) || !messages.length) continue

      const names = new Map<string, string>()
      for (const contact of Array.isArray(value?.contacts) ? value.contacts : []) {
        const c = contact as { profile?: { name?: unknown }; wa_id?: unknown }
        const phone = normalizePhone(c?.wa_id)
        const name = normalizeName(c?.profile?.name)
        if (phone && name) names.set(phone, name)
      }

      for (const message of messages) {
        const phone = normalizePhone((message as { from?: unknown })?.from)
        if (!phone || leads.has(phone)) continue
        leads.set(phone, { contact: phone, name: names.get(phone) || 'WhatsApp User' })
      }
    }
  }

  return [...leads.values()]
}

/** Fallback for payloads that are not in Meta's notification shape. */
export function extractWhatsAppLead(payload: unknown): WhatsAppLead | null {
  const phone = findValue(payload, phoneKeys, normalizePhone, 0)
  if (!phone) return null

  const name = findValue(payload, nameKeys, normalizeName, 0) || 'WhatsApp User'
  return { contact: phone, name }
}

function findValue(
  value: unknown,
  keys: Set<string>,
  normalize: (raw: unknown) => string,
  depth: number,
): string {
  if (depth > 6 || !value || typeof value !== 'object') return ''

  if (Array.isArray(value)) {
    for (const item of value) {
      const found = findValue(item, keys, normalize, depth + 1)
      if (found) return found
    }
    return ''
  }

  const entries = Object.entries(value as Record<string, unknown>)

  for (const [key, raw] of entries) {
    if (keys.has(key.toLowerCase())) {
      const normalized = normalize(raw)
      if (normalized) return normalized
    }
  }

  for (const [key, raw] of entries) {
    if (skipKeys.has(key.toLowerCase())) continue
    const found = findValue(raw, keys, normalize, depth + 1)
    if (found) return found
  }

  return ''
}

export function normalizePhone(raw: unknown): string {
  if (typeof raw !== 'string' && typeof raw !== 'number') return ''
  const digits = String(raw).replace(/\D/g, '')

  if (/^[6-9]\d{9}$/.test(digits)) return `+91${digits}`
  if (/^91[6-9]\d{9}$/.test(digits)) return `+${digits}`
  if (/^0[6-9]\d{9}$/.test(digits)) return `+91${digits.slice(1)}`
  if (/^[1-9]\d{9,14}$/.test(digits)) return `+${digits}`
  return ''
}

function normalizeName(raw: unknown): string {
  if (typeof raw !== 'string') return ''
  const name = raw
    .normalize('NFKC')
    .replace(/[\u0000-\u001F\u007F-\u009F<>]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 100)
  return /\p{L}/u.test(name) ? name : ''
}

/** One call-centre lead per customer number per IST calendar day. */
export function whatsAppSubmissionId(contact: string, now = new Date()) {
  const istDay = new Date(now.getTime() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10)
  return `wa-${contact.replace(/\D/g, '')}-${istDay.replace(/-/g, '')}`
}

export function isAuthorizedWebhookToken(provided: string, expected: string | undefined) {
  const secret = expected?.trim()
  if (!secret || secret.length < 16 || !provided) return false

  const a = Buffer.from(provided)
  const b = Buffer.from(secret)
  return a.length === b.length && timingSafeEqual(a, b)
}

/**
 * AiSensy signs each webhook with X-AiSensy-Signature: hex HMAC-SHA256 of the
 * request body, keyed with the webhook's shared secret.
 */
export function isValidAiSensySignature(
  rawBody: string,
  signature: string,
  secret: string | undefined,
) {
  const key = secret?.trim()
  const provided = signature.trim().toLowerCase()
  if (!key || !/^[0-9a-f]{64}$/.test(provided)) return false

  const candidates = [rawBody]
  try {
    // AiSensy's own example signs JSON.stringify(body); accept that form too.
    const compact = JSON.stringify(JSON.parse(rawBody))
    if (compact !== rawBody) candidates.push(compact)
  } catch {
    return false
  }

  const given = Buffer.from(provided, 'hex')
  return candidates.some((body) =>
    timingSafeEqual(createHmac('sha256', key).update(body).digest(), given),
  )
}
