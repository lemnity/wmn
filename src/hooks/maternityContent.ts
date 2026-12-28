import type { CollectionAfterChangeHook, CollectionAfterDeleteHook, CollectionBeforeChangeHook, PayloadRequest } from 'payload'

import { relId } from '@/access/roles'

const SERVICE_FIELDS = new Set(['id', 'createdAt', 'updatedAt', 'contentUpdatedAt'])

const stable = (value: unknown): string => JSON.stringify(value ?? null)

/** maternities.beforeChange: обновляет contentUpdatedAt, если изменилось содержимое карточки. */
export const updateContentUpdatedAt: CollectionBeforeChangeHook = ({ data, operation, originalDoc }) => {
  const now = new Date().toISOString()
  if (operation === 'create' || !originalDoc) return { ...data, contentUpdatedAt: now }

  const changed = Object.keys(data).some(
    (key) => !SERVICE_FIELDS.has(key) && stable(data[key]) !== stable(originalDoc[key]),
  )
  return changed ? { ...data, contentUpdatedAt: now } : data
}

const touch = async (req: PayloadRequest, maternity: unknown): Promise<void> => {
  const id = relId(maternity)
  if (id === null) return
  await req.payload.update({
    id,
    collection: 'maternities',
    data: { contentUpdatedAt: new Date().toISOString() },
    overrideAccess: true,
    req,
  })
}

/**
 * washing-periods / excursions: правка дат — тоже обновление карточки роддома
 * (метрика «карточки, обновлённые за 30 дней»).
 */
export const touchMaternityAfterChange: CollectionAfterChangeHook = async ({ doc, previousDoc, req }) => {
  await touch(req, doc.maternity)
  const prev = relId(previousDoc?.maternity)
  if (prev !== null && String(prev) !== String(relId(doc.maternity))) await touch(req, prev)
  return doc
}

export const touchMaternityAfterDelete: CollectionAfterDeleteHook = async ({ doc, req }) => {
  await touch(req, doc.maternity)
  return doc
}
