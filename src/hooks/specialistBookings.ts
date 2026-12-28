import type { PostgresAdapter } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'
import { ValidationError } from 'payload'
import type { CollectionBeforeChangeHook, CollectionSlug, PayloadRequest } from 'payload'

import { isEditorOrAdminUser, relId } from '@/access/roles'
import { formatLabel } from '@/lib/specialists/specializations'

/** Пространство ключей advisory-lock для окон записи к специалистам (экскурсии — 7101). */
const SLOT_LOCK_NS = 7102

/** Живые записи занимают окно; отклонённые и отменённые — освобождают. */
export const ACTIVE_BOOKING_STATUSES = ['new', 'confirmed'] as const

export const BOOKING_ERRORS = {
  taken: 'Это время уже заняли. Выберите другое.',
  closed: 'На это время записи нет. Выберите другое.',
  past: 'Это время уже прошло. Выберите другое.',
  consent: 'Нужно согласие на передачу имени и телефона специалисту.',
  onlyCancel: 'Запись можно только отменить. Другие изменения — через поддержку.',
  cancelPast: 'Прошедшую запись отменить нельзя.',
} as const

function fail(
  req: PayloadRequest,
  collection: CollectionSlug,
  path: string,
  message: string,
): never {
  throw new ValidationError({ collection, errors: [{ path, message }], req }, req.t)
}

const isActive = (status: unknown) =>
  typeof status === 'string' && (ACTIVE_BOOKING_STATUSES as readonly string[]).includes(status)

/**
 * Сериализует запись на одно окно: без блокировки две одновременные заявки обе увидели бы
 * «свободно» и прошли. Блокировка транзакционная — снимается при commit/rollback операции Payload.
 * Страховка на случай запроса без транзакции — частичный уникальный индекс в БД.
 */
async function lockSlot(req: PayloadRequest, slotId: number | string): Promise<void> {
  if (!req.transactionID) return
  const adapter = req.payload.db as unknown as PostgresAdapter
  const session = adapter.sessions?.[String(await req.transactionID)]
  if (!session) return
  await session.db.execute(
    sql`select pg_advisory_xact_lock(${SLOT_LOCK_NS}::int, ${Number(slotId)}::int)`,
  )
}

async function activeOnSlot(
  req: PayloadRequest,
  slotId: number | string,
  exceptId?: number | string,
): Promise<number> {
  const { totalDocs } = await req.payload.count({
    collection: 'specialist-bookings',
    overrideAccess: true,
    req,
    where: {
      and: [
        { slot: { equals: slotId } },
        { status: { in: [...ACTIVE_BOOKING_STATUSES] } },
        ...(exceptId !== undefined ? [{ id: { not_equals: exceptId } }] : []),
      ],
    },
  })
  return totalDocs
}

/**
 * Запись к специалисту. Денормализует специалиста, время и формат из окна (по ним — список в админке
 * и «Мои записи»). Пользовательница: новая запись всегда `new`, нужно согласие, окно в будущем,
 * не закрыто и свободно; потом — только отмена своей будущей записи.
 */
export const prepareSpecialistBooking: CollectionBeforeChangeHook = async ({
  data,
  operation,
  originalDoc,
  req,
}) => {
  const next = { ...data }
  const user = req.user
  const isPlainUser = Boolean(user) && !isEditorOrAdminUser(user)
  const slotId = relId(data.slot ?? originalDoc?.slot)

  if (operation === 'create' && isPlainUser) {
    next.status = 'new'
    if (!data.sharingConsentAt)
      fail(req, 'specialist-bookings', 'sharingConsentAt', BOOKING_ERRORS.consent)
    next.sharingConsentAt = new Date().toISOString()
  }

  if (operation === 'update' && isPlainUser) {
    const wanted = data.status
    if (wanted !== undefined && wanted !== originalDoc?.status && wanted !== 'cancelled') {
      fail(req, 'specialist-bookings', 'status', BOOKING_ERRORS.onlyCancel)
    }
    if (
      wanted === 'cancelled' &&
      originalDoc?.slotAt &&
      new Date(originalDoc.slotAt).getTime() <= Date.now()
    ) {
      fail(req, 'specialist-bookings', 'status', BOOKING_ERRORS.cancelPast)
    }
    return next
  }

  if (slotId === null) return next

  const reactivating =
    operation === 'update' &&
    !isActive(originalDoc?.status) &&
    data.status !== undefined &&
    isActive(data.status)

  if (operation === 'create' || reactivating) await lockSlot(req, slotId)

  const slot = await req.payload.findByID({
    id: slotId,
    collection: 'specialist-slots',
    depth: 0,
    overrideAccess: true,
    req,
  })
  next.specialist = relId(slot.specialist)
  next.slotAt = slot.startsAt
  next.format = slot.format

  if (operation === 'create') {
    if (isPlainUser) {
      if (new Date(slot.startsAt).getTime() <= Date.now())
        fail(req, 'specialist-bookings', 'slot', BOOKING_ERRORS.past)
      if (slot.blocked) fail(req, 'specialist-bookings', 'slot', BOOKING_ERRORS.closed)
    }
    if (isActive(next.status ?? 'new') && (await activeOnSlot(req, slotId)) > 0) {
      fail(req, 'specialist-bookings', 'slot', BOOKING_ERRORS.taken)
    }
  }

  // Вернуть отклонённую или отменённую запись можно, только если окно ещё никто не занял.
  if (reactivating && (await activeOnSlot(req, slotId, originalDoc?.id)) > 0) {
    fail(req, 'specialist-bookings', 'status', 'Это окно уже занято другой записью.')
  }

  return next
}

/** Формат окна должен быть из форматов специалиста (если они указаны в карточке). */
export const prepareSpecialistSlot: CollectionBeforeChangeHook = async ({
  data,
  originalDoc,
  req,
}) => {
  const specialistId = relId(data.specialist ?? originalDoc?.specialist)
  const format = data.format ?? originalDoc?.format
  if (specialistId === null || !format) return data
  const specialist = await req.payload
    .findByID({ collection: 'specialists', id: specialistId, depth: 0, overrideAccess: true, req })
    .catch(() => null)
  const formats = specialist?.formats ?? []
  if (formats.length > 0 && !formats.includes(format)) {
    fail(
      req,
      'specialist-slots',
      'format',
      `У специалиста нет формата «${formatLabel(String(format))}». Выберите из карточки: ${formats.map(formatLabel).join(', ')}.`,
    )
  }
  return data
}
