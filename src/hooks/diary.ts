import type { CollectionAfterReadHook, CollectionBeforeChangeHook } from 'payload'

import { decryptText, encryptText } from '@/lib/crypto'
import { getPostpartumProgress, getPregnancyProgress, localToday, utcDayNumber } from '@/lib/pregnancy'
import { relId } from '@/access/roles'

/** Шифрует виртуальное поле body в bodyEncrypted. Открытый текст в БД не попадает. */
export const encryptDiaryBody: CollectionBeforeChangeHook = ({ data }) => {
  const { body, ...rest } = data
  if (typeof body === 'string') {
    return { ...rest, bodyEncrypted: encryptText(body) }
  }
  return rest
}

/**
 * Проставляет этап и неделю по профилю владелицы на дату записи:
 * после родов (stage=postpartum и запись не раньше даты родов) — неделя после родов 1–40,
 * иначе — неделя беременности по ПДР. Дата по умолчанию — «сегодня» по Челябинску.
 */
export const setDiaryPhaseAndWeek: CollectionBeforeChangeHook = async ({ data, originalDoc, req }) => {
  const next = { ...data }
  if (!next.date && !originalDoc?.date) next.date = localToday().toISOString()

  const userId = relId(next.user ?? originalDoc?.user)
  const date = next.date ?? originalDoc?.date
  if (userId === null || !date) return next

  const owner = await req.payload.findByID({
    id: userId,
    collection: 'users',
    depth: 0,
    overrideAccess: true,
    req,
  })
  const entryDate = new Date(date)

  if (owner?.stage === 'postpartum' && owner.birthDate) {
    const birthDate = new Date(owner.birthDate)
    if (utcDayNumber(entryDate) >= utcDayNumber(birthDate)) {
      return { ...next, phase: 'postpartum', week: getPostpartumProgress(birthDate, entryDate).week }
    }
  }

  if (owner?.dueDate) {
    return { ...next, phase: 'pregnancy', week: getPregnancyProgress(new Date(owner.dueDate), entryDate).week }
  }
  return { ...next, phase: owner?.stage === 'postpartum' ? 'postpartum' : 'pregnancy', week: null }
}

/** Расшифровывает текст только для владелицы; шифротекст наружу не отдаётся никогда. */
export const decryptDiaryBody: CollectionAfterReadHook = ({ doc, req }) => {
  const { bodyEncrypted, ...rest } = doc
  const isOwner = Boolean(req.user) && String(relId(doc.user)) === String(req.user?.id)
  if (!isOwner || typeof bodyEncrypted !== 'string' || bodyEncrypted === '') {
    return { ...rest, body: null }
  }
  try {
    return { ...rest, body: decryptText(bodyEncrypted) }
  } catch (error) {
    req.payload.logger.error({ err: error, msg: `diary-entries: не удалось расшифровать запись ${doc.id}` })
    return { ...rest, body: null }
  }
}
