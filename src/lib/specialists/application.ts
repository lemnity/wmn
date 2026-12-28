import { normalizePhone } from '@/lib/phone'

import { isSpecialization, type SpecializationValue } from './specializations'

/** Заявка «Хочу в каталог» — не чаще 3 в час с одного IP (по хэшу). */
export const APPLICATION_LIMIT_PER_HOUR = 3
const HOUR_MS = 60 * 60 * 1000

export type ApplicationRateLimit = { allowed: true } | { allowed: false; retryAfterSec: number }

export function checkApplicationRateLimit(sentAt: Date[], now: Date): ApplicationRateLimit {
  const t = now.getTime()
  const recent = sentAt
    .map((d) => d.getTime())
    .filter((ms) => t - ms < HOUR_MS)
    .sort((a, b) => a - b)
  if (recent.length < APPLICATION_LIMIT_PER_HOUR) return { allowed: true }
  // Освободится, когда выйдет за час самая старая из последних N заявок
  const oldest = recent[recent.length - APPLICATION_LIMIT_PER_HOUR]
  return { allowed: false, retryAfterSec: Math.max(1, Math.ceil((oldest + HOUR_MS - t) / 1000)) }
}

export const APPLICATION_MAX = { name: 120, about: 3000, email: 200 } as const

export type ApplicationInput = {
  name: string
  specializations: string[]
  phone: string
  email: string
  about: string
  consent: boolean
}

export type ApplicationValue = {
  name: string
  specializations: SpecializationValue[]
  phone: string | null
  email: string | null
  about: string
}

export type ApplicationErrors = Partial<Record<'name' | 'specializations' | 'phone' | 'email' | 'about' | 'consent', string>>

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Проверка формы заявки. Тексты ошибок — для пользователя, без содержимого полей. */
export function validateApplicationInput(input: ApplicationInput): {
  errors: ApplicationErrors
  value: ApplicationValue | null
} {
  const errors: ApplicationErrors = {}
  const name = input.name.trim()
  const about = input.about.trim()
  const specializations = Array.from(new Set(input.specializations.filter(isSpecialization)))
  const phoneRaw = input.phone.trim()
  const emailRaw = input.email.trim().toLowerCase()
  const phone = phoneRaw ? normalizePhone(phoneRaw) : null
  const email = emailRaw && EMAIL_RE.test(emailRaw) ? emailRaw : null

  if (!name) errors.name = 'Как к вам обращаться?'
  else if (name.length > APPLICATION_MAX.name) errors.name = 'Слишком длинное имя.'
  if (specializations.length === 0) errors.specializations = 'Выберите хотя бы одно направление.'
  if (!phoneRaw && !emailRaw) errors.phone = 'Оставьте телефон или email, чтобы редакция могла связаться.'
  if (phoneRaw && !phone) errors.phone = 'Проверьте номер: нужен российский телефон, 10 цифр после +7.'
  if (emailRaw && (!email || emailRaw.length > APPLICATION_MAX.email)) errors.email = 'Проверьте email.'
  if (about.length > APPLICATION_MAX.about)
    errors.about = `Не больше ${APPLICATION_MAX.about.toLocaleString('ru-RU')} знаков.`
  if (!input.consent) errors.consent = 'Без согласия мы не сможем рассмотреть заявку.'

  if (Object.keys(errors).length > 0) return { errors, value: null }
  return { errors, value: { name, specializations, phone, email, about } }
}
