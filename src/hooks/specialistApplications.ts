import { APIError, ValidationError } from 'payload'
import type { CollectionAfterChangeHook, CollectionBeforeChangeHook, PayloadRequest } from 'payload'

import { isEditorOrAdminUser } from '@/access/roles'
import { escapeHtml, siteUrl, wrapHtml } from '@/email/excursionShared'
import { clientIp, hashIp } from '@/lib/auth/ip'
import { checkApplicationRateLimit } from '@/lib/specialists/application'
import { specializationLabel } from '@/lib/specialists/specializations'

const HOUR_MS = 60 * 60 * 1000

export const APPLICATION_ERRORS = {
  consent: 'Нужно согласие на обработку персональных данных.',
  contact: 'Оставьте телефон или email для связи.',
  rateLimited: 'Слишком много заявок подряд. Попробуйте через час.',
} as const

/**
 * IP заявителя: server action передаёт его через context (в Local API нет заголовков запроса),
 * REST — из заголовков прокси. Храним только HMAC-хэш (rules.md 2.1).
 */
function applicantIp(req: PayloadRequest): string {
  const fromContext = req.context.clientIp
  if (typeof fromContext === 'string' && fromContext) return fromContext
  return req.headers ? clientIp(req.headers) : 'unknown'
}

function fail(req: PayloadRequest, path: string, message: string): never {
  throw new ValidationError(
    { collection: 'specialist-applications', errors: [{ path, message }], req },
    req.t,
  )
}

/**
 * Заявка «Хочу в каталог» от гостя или пользовательницы:
 * статус всегда «Новая», время согласия ставит сервер, не больше 3 заявок в час с одного IP.
 * Редакция (editor/admin) может завести заявку вручную без этих ограничений.
 */
export const prepareSpecialistApplication: CollectionBeforeChangeHook = async ({
  data,
  operation,
  req,
}) => {
  if (operation !== 'create' || isEditorOrAdminUser(req.user)) return data
  const next = { ...data }

  if (!data.consentAt) fail(req, 'consentAt', APPLICATION_ERRORS.consent)
  if (!data.phone && !data.email) fail(req, 'phone', APPLICATION_ERRORS.contact)
  next.consentAt = new Date().toISOString()
  next.status = 'new'
  next.editorNote = null

  const secret = req.payload.secret
  if (!secret) throw new Error('PAYLOAD_SECRET не задан')
  const ipHash = hashIp(applicantIp(req), secret)
  next.ipHash = ipHash

  const now = new Date()
  const { docs } = await req.payload.find({
    collection: 'specialist-applications',
    overrideAccess: true,
    req,
    depth: 0,
    limit: 10,
    pagination: false,
    select: { createdAt: true },
    where: {
      and: [
        { ipHash: { equals: ipHash } },
        { createdAt: { greater_than: new Date(now.getTime() - HOUR_MS).toISOString() } },
      ],
    },
  })
  const limit = checkApplicationRateLimit(
    docs.map((d) => new Date(d.createdAt)),
    now,
  )
  if (!limit.allowed) throw new APIError(APPLICATION_ERRORS.rateLimited, 429, null, true)

  return next
}

/**
 * Письмо редакции о новой заявке. Тема нейтральная, в письме — только имя и направления
 * и ссылка в админку: контакты заявителя редакция смотрит там (rules.md 2.6, 2.9).
 * Адресаты: EDITORIAL_EMAIL, а если он не задан — все редакторы.
 * `req.context.skipSpecialistEmails` отключает письмо (сиды, тесты).
 */
export const notifySpecialistApplication: CollectionAfterChangeHook = async ({
  doc,
  operation,
  req,
}) => {
  if (operation !== 'create' || req.context.skipSpecialistEmails) return doc

  let recipients = (process.env.EDITORIAL_EMAIL ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
  if (recipients.length === 0) {
    const { docs: editors } = await req.payload.find({
      collection: 'users',
      overrideAccess: true,
      req,
      depth: 0,
      limit: 20,
      pagination: false,
      select: { email: true },
      where: { role: { equals: 'editor' } },
    })
    recipients = editors.map((e) => e.email).filter(Boolean)
  }
  if (recipients.length === 0) {
    req.payload.logger.warn(`Заявка специалиста ${doc.id}: некому отправить уведомление`)
    return doc
  }

  const specs = ((doc.specializations ?? []) as string[]).map(specializationLabel).join(', ')
  const link = `${siteUrl()}/admin/collections/specialist-applications/${doc.id}`
  const subject = 'Новая заявка в каталог специалистов'
  const text = [
    'Пришла заявка «Хочу в каталог».',
    '',
    `Имя: ${doc.name}`,
    `Направления: ${specs}`,
    '',
    `Контакты и текст заявки — в админке: ${link}`,
    'Документы запросите у специалиста лично; в приложение их не загружаем.',
  ].join('\n')
  const html = wrapHtml([
    'Пришла заявка «Хочу в каталог».',
    `<b>Имя:</b> ${escapeHtml(String(doc.name))}<br><b>Направления:</b> ${escapeHtml(specs)}`,
    `<a href="${escapeHtml(link)}">Открыть заявку в админке</a>`,
    'Документы запросите у специалиста лично; в приложение их не загружаем.',
  ])

  for (const to of recipients) {
    try {
      await req.payload.sendEmail({ to, subject, text, html })
    } catch (err) {
      req.payload.logger.error({
        err,
        msg: `Не удалось отправить письмо о заявке специалиста ${doc.id}`,
      })
    }
  }
  return doc
}
