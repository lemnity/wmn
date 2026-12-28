import type {
  CollectionAfterDeleteHook,
  CollectionAfterReadHook,
  CollectionBeforeChangeHook,
  PayloadRequest,
} from 'payload'

import { relId } from '@/access/roles'
import { decryptLabText, encryptBytes, encryptLabText } from '@/lib/lab/fileCrypto'
import { prepareLabFile } from '@/lib/lab/prepareFile'
import {
  getPostpartumProgress,
  getPregnancyProgress,
  localToday,
  utcDayNumber,
} from '@/lib/pregnancy'

/**
 * Хуки «Моих анализов». Файл бланка приходит только через req.context.labFile (серверный код),
 * а не полем документа: через REST/GraphQL подсунуть «готовый шифротекст» или открытые байты нельзя.
 * Подготовка (EXIF, сжатие) и шифрование — здесь, чтобы ни один путь создания их не обошёл.
 */

export const LAB_FILE_CONTEXT = 'labFile'
/** Флаг для чтения шифротекста файла (только маршрут выдачи файла после проверки владения). */
export const LAB_READ_FILE_CONTEXT = 'labReadFile'

export const encryptLabDocument: CollectionBeforeChangeHook = async ({ data, operation, req }) => {
  const { note, ...rest } = data as Record<string, unknown>
  const next: Record<string, unknown> = { ...rest }
  if (typeof note === 'string')
    next.noteEncrypted = note.trim() ? encryptLabText(note.trim()) : null

  const file = req.context?.[LAB_FILE_CONTEXT]
  if (operation === 'create' && Buffer.isBuffer(file)) {
    const prepared = await prepareLabFile(file)
    next.fileCipher = encryptBytes(prepared.bytes)
    next.fileMime = prepared.mime
    next.fileSize = prepared.bytes.length
  }
  return next
}

/** Заметку расшифровываем только владелице; шифротекст файла наружу не отдаём никогда (кроме флага). */
export const decryptLabDocument: CollectionAfterReadHook = ({ doc, req }) => {
  const { noteEncrypted, fileCipher, ...rest } = doc as Record<string, unknown>
  const isOwner = Boolean(req.user) && String(relId(doc.user)) === String(req.user?.id)
  const out: Record<string, unknown> = { ...rest, note: null }
  if (req.context?.[LAB_READ_FILE_CONTEXT] === true && typeof fileCipher === 'string')
    out.fileCipher = fileCipher
  if (isOwner && typeof noteEncrypted === 'string' && noteEncrypted) {
    try {
      out.note = decryptLabText(noteEncrypted)
    } catch (error) {
      req.payload.logger.error({
        err: error,
        msg: `lab-documents: не удалось расшифровать заметку ${doc.id}`,
      })
    }
  }
  return out
}

/** Удаление бланка удаляет и его показатели (файл лежит в той же строке и уходит вместе с ней). */
export const deleteLabDocumentValues: CollectionAfterDeleteHook = async ({ id, req }) => {
  await req.payload.delete({
    collection: 'lab-values',
    where: { document: { equals: id } },
    overrideAccess: true,
    req,
  })
}

/** Этап и неделя на дату — так же, как в дневнике (src/hooks/diary.ts). */
export async function phaseAndWeekOn(
  req: PayloadRequest,
  userId: number | string,
  day: Date,
): Promise<{ phase: 'pregnancy' | 'postpartum'; week: number | null }> {
  const owner = await req.payload.findByID({
    id: userId,
    collection: 'users',
    depth: 0,
    overrideAccess: true,
    req,
  })
  if (owner?.stage === 'postpartum' && owner.birthDate) {
    const birthDate = new Date(owner.birthDate)
    if (utcDayNumber(day) >= utcDayNumber(birthDate)) {
      return { phase: 'postpartum', week: getPostpartumProgress(birthDate, day).week }
    }
  }
  if (owner?.dueDate) {
    const week = getPregnancyProgress(new Date(owner.dueDate), day).week
    // До 1-й недели (анализ сдан до беременности) неделю не ставим.
    return { phase: 'pregnancy', week: week >= 1 ? week : null }
  }
  return { phase: owner?.stage === 'postpartum' ? 'postpartum' : 'pregnancy', week: null }
}

export const setLabPhaseAndWeek: CollectionBeforeChangeHook = async ({
  data,
  originalDoc,
  req,
}) => {
  const next = { ...data }
  if (!next.takenAt && !originalDoc?.takenAt) next.takenAt = localToday().toISOString()
  const userId = relId(next.user ?? originalDoc?.user)
  const takenAt = next.takenAt ?? originalDoc?.takenAt
  if (userId === null || !takenAt) return next
  return { ...next, ...(await phaseAndWeekOn(req, userId, new Date(takenAt))) }
}

/** Показатель можно привязать только к своему бланку. */
export const checkLabValueDocument: CollectionBeforeChangeHook = async ({
  data,
  originalDoc,
  req,
}) => {
  const docId = relId(data.document)
  if (docId === null) return data
  const userId = relId(data.user ?? originalDoc?.user)
  const doc = await req.payload.findByID({
    collection: 'lab-documents',
    id: docId,
    depth: 0,
    overrideAccess: true,
    select: { user: true },
    req,
    disableErrors: true,
  })
  if (!doc || String(relId(doc.user)) !== String(userId)) {
    throw new Error('Бланк не найден')
  }
  return data
}
