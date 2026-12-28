import { ValidationError } from 'payload'
import type { CollectionBeforeChangeHook, FieldAccess } from 'payload'

import { hasActiveAccess } from '@/access/hasActiveAccess'
import { isEditorOrAdminUser } from '@/access/roles'
import { canSeeContacts, contactsPaidFromEnv } from '@/lib/specialists/access'
import { publicationErrors } from '@/lib/specialists/publish'

/** Режим платных контактов читаем на каждый запрос: переключатель меняют без пересборки. */
export const specialistsContactsPaid = (): boolean =>
  contactsPaidFromEnv(process.env.SPECIALISTS_CONTACTS_PAID)

/**
 * Контакты специалиста: editor/admin — всегда; остальные — по canSeeContacts.
 * Запрос в accesses делаем, только если он может что-то изменить (вошла и режим платный).
 */
export const canReadSpecialistContacts: FieldAccess = async ({ req }) => {
  const user = req.user
  const isEditor = isEditorOrAdminUser(user)
  const paid = specialistsContactsPaid()
  const hasAccess = Boolean(user) && !isEditor && paid ? await hasActiveAccess(req) : false
  return canSeeContacts({ loggedIn: Boolean(user), isEditor, hasAccess }, paid)
}

const pick = <T>(
  data: Record<string, unknown>,
  original: Record<string, unknown> | undefined,
  key: string,
): T => (key in data ? data[key] : original?.[key]) as T

/**
 * Перед сохранением карточки:
 * — кто поставил дату проверки документов, тот и «проверил» (verifiedBy);
 * — без массажа отметка «немедицинский массаж» не нужна — сбрасываем, чтобы не осталась от старой версии;
 * — публикация только по правилам lib/specialists/publish (проверка документов, немедицинский массаж).
 */
export const prepareSpecialist: CollectionBeforeChangeHook = ({ data, originalDoc, req }) => {
  const next = { ...data }
  const original = originalDoc as Record<string, unknown> | undefined

  const verifiedAt = pick<string | null | undefined>(next, original, 'verifiedAt')
  const verifiedChanged = 'verifiedAt' in next && next.verifiedAt !== original?.verifiedAt
  if (!verifiedAt) {
    next.verifiedBy = null
  } else if (verifiedChanged && !next.verifiedBy && req.user) {
    next.verifiedBy = req.user.id
  }

  const specializations = pick<string[] | null | undefined>(next, original, 'specializations') ?? []
  if (!specializations.includes('massage')) next.massageNonMedical = false

  const errors = publicationErrors({
    status: pick<string | undefined>(next, original, 'status'),
    verifiedAt,
    specializations,
    massageNonMedical: pick<boolean | undefined>(next, original, 'massageNonMedical'),
  })
  if (errors.length > 0) {
    throw new ValidationError({ collection: 'specialists', errors, req }, req.t)
  }

  if (!pick<boolean | undefined>(next, original, 'isSponsored')) {
    next.adAdvertiser = null
    next.adErid = null
  }
  return next
}
