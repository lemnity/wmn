import type { PostgresAdapter } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'
import { ValidationError } from 'payload'
import type { CollectionAfterChangeHook, CollectionBeforeChangeHook, PayloadRequest } from 'payload'

import { isEditorOrAdminUser, relId, staffMaternityId } from '@/access/roles'
import { excursionRequestStaffEmail } from '@/email/excursionRequestStaff'
import { excursionRequestStatusEmail } from '@/email/excursionRequestStatus'
import type { ExcursionRequest } from '@/payload-types'

/** Пространство ключей advisory-lock для экскурсий (произвольная константа проекта). */
const EXCURSION_LOCK_NS = 7101

export const EXCURSION_ERRORS = {
  duplicate: 'Вы уже записаны на эту экскурсию.',
  full: 'На эту дату мест нет. Выберите другую.',
  past: 'Эта экскурсия уже прошла. Выберите другую дату.',
  consent: 'Нужно согласие на передачу имени и телефона роддому.',
} as const

function fail(req: PayloadRequest, path: string, message: string): never {
  throw new ValidationError(
    { collection: 'excursion-requests', errors: [{ path, message }], req },
    req.t,
  )
}

/**
 * Сериализует запись на одну экскурсию: без блокировки две одновременные заявки
 * на последнее место обе увидели бы «одно свободно» и прошли.
 * Блокировка транзакционная — снимается при commit/rollback операции Payload.
 */
async function lockExcursion(req: PayloadRequest, excursionId: number | string): Promise<void> {
  if (!req.transactionID) return
  const adapter = req.payload.db as unknown as PostgresAdapter
  const session = adapter.sessions?.[String(await req.transactionID)]
  if (!session) return
  await session.db.execute(
    sql`select pg_advisory_xact_lock(${EXCURSION_LOCK_NS}::int, ${Number(excursionId)}::int)`,
  )
}

/** Занятые места: все заявки на слот, кроме отклонённых (и кроме текущей при обновлении). */
async function takenSeats(
  req: PayloadRequest,
  excursionId: number | string,
  exceptId?: number | string,
) {
  const { totalDocs } = await req.payload.count({
    collection: 'excursion-requests',
    overrideAccess: true,
    req,
    where: {
      and: [
        { excursion: { equals: excursionId } },
        { status: { not_equals: 'rejected' } },
        ...(exceptId !== undefined ? [{ id: { not_equals: exceptId } }] : []),
      ],
    },
  })
  return totalDocs
}

/**
 * Денормализует роддом и дату слота из экскурсии: по роддому работают правила доступа персонала,
 * по дате — сортировка в админке. Новая заявка от пользователя всегда получает статус `new`.
 * Проверяет: согласие на передачу данных, что слот в будущем, что пользовательница ещё не записана
 * и что есть свободные места.
 */
export const prepareExcursionRequest: CollectionBeforeChangeHook = async ({
  data,
  operation,
  originalDoc,
  req,
}) => {
  const next = { ...data }
  const excursionId = relId(data.excursion ?? originalDoc?.excursion)
  const user = req.user
  const isPlainUser = Boolean(user) && !isEditorOrAdminUser(user) && staffMaternityId(user) === null

  if (operation === 'create' && isPlainUser) {
    next.status = 'new'
    // Время согласия ставит сервер, а не клиент.
    if (!data.sharingConsentAt) fail(req, 'sharingConsentAt', EXCURSION_ERRORS.consent)
    next.sharingConsentAt = new Date().toISOString()
  }

  if (excursionId === null) return next

  if (operation === 'create') await lockExcursion(req, excursionId)

  const excursion = await req.payload.findByID({
    id: excursionId,
    collection: 'excursions',
    depth: 0,
    overrideAccess: true,
    req,
  })
  next.maternity = relId(excursion.maternity)
  next.slotAt = excursion.startsAt

  if (operation === 'create') {
    if (isPlainUser && new Date(excursion.startsAt).getTime() <= Date.now()) {
      fail(req, 'excursion', EXCURSION_ERRORS.past)
    }

    if (user) {
      const { totalDocs } = await req.payload.count({
        collection: 'excursion-requests',
        overrideAccess: true,
        req,
        where: {
          and: [
            { user: { equals: next.user } },
            { excursion: { equals: excursionId } },
            { status: { not_equals: 'rejected' } },
          ],
        },
      })
      if (totalDocs > 0) fail(req, 'excursion', EXCURSION_ERRORS.duplicate)
    }

    if ((await takenSeats(req, excursionId)) >= excursion.capacity)
      fail(req, 'excursion', EXCURSION_ERRORS.full)
  }

  // Вернуть отклонённую заявку можно только если место ещё есть.
  if (
    operation === 'update' &&
    originalDoc?.status === 'rejected' &&
    next.status &&
    next.status !== 'rejected'
  ) {
    await lockExcursion(req, excursionId)
    if ((await takenSeats(req, excursionId, originalDoc.id)) >= excursion.capacity) {
      fail(req, 'status', 'На этот слот мест уже нет — подтвердить заявку не получится.')
    }
  }

  return next
}

async function maternityName(
  req: PayloadRequest,
  id: number | string | null,
): Promise<string | undefined> {
  if (id === null) return undefined
  try {
    const m = await req.payload.findByID({
      collection: 'maternities',
      id,
      depth: 0,
      overrideAccess: true,
      req,
    })
    return m.name
  } catch {
    return undefined
  }
}

/** Ошибка почты не должна ломать заявку. В лог — только id (rules.md 2.9). */
async function safeSend(
  req: PayloadRequest,
  message: Parameters<PayloadRequest['payload']['sendEmail']>[0],
  what: string,
) {
  try {
    await req.payload.sendEmail(message)
  } catch (err) {
    req.payload.logger.error({ err, msg: `Не удалось отправить письмо: ${what}` })
  }
}

/**
 * Уведомления: новая заявка → ответственным сотрудникам роддома;
 * смена статуса на «подтверждена»/«отклонена» → пользовательнице.
 * `req.context.skipExcursionEmails` отключает письма (сиды, массовые правки).
 */
export const notifyExcursionRequest: CollectionAfterChangeHook<ExcursionRequest> = async ({
  doc,
  previousDoc,
  operation,
  req,
}) => {
  if (req.context.skipExcursionEmails) return doc
  const maternityId = relId(doc.maternity)

  if (operation === 'create') {
    if (maternityId === null || !doc.slotAt) return doc
    const { docs: staff } = await req.payload.find({
      collection: 'users',
      overrideAccess: true,
      req,
      depth: 0,
      limit: 50,
      pagination: false,
      select: { email: true },
      where: {
        and: [{ role: { equals: 'maternity_staff' } }, { maternity: { equals: maternityId } }],
      },
    })
    if (staff.length === 0) {
      req.payload.logger.warn(
        `Заявка ${doc.id}: у роддома ${maternityId} нет сотрудников для уведомления`,
      )
      return doc
    }
    const message = excursionRequestStaffEmail({
      requestId: doc.id,
      name: doc.name,
      phone: doc.phone,
      slotAt: doc.slotAt,
      maternityName: await maternityName(req, maternityId),
    })
    for (const s of staff) {
      await safeSend(req, { to: s.email, ...message }, `заявка ${doc.id} → сотрудник ${s.id}`)
    }
    return doc
  }

  if (
    operation === 'update' &&
    doc.status !== previousDoc?.status &&
    (doc.status === 'confirmed' || doc.status === 'rejected')
  ) {
    const userId = relId(doc.user)
    if (userId === null || !doc.slotAt) return doc
    let email: string | undefined
    try {
      const u = await req.payload.findByID({
        collection: 'users',
        id: userId,
        depth: 0,
        overrideAccess: true,
        req,
      })
      email = u.email
    } catch {
      return doc
    }
    if (!email) return doc
    const message = excursionRequestStatusEmail({
      status: doc.status,
      slotAt: doc.slotAt,
      maternityName: await maternityName(req, maternityId),
      staffComment: doc.staffComment,
    })
    await safeSend(req, { to: email, ...message }, `заявка ${doc.id} → статус ${doc.status}`)
  }

  return doc
}
