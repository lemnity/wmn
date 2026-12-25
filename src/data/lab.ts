import type { Payload, Where } from 'payload'

import { LAB_FILE_CONTEXT, LAB_READ_FILE_CONTEXT } from '@/hooks/lab'
import { hasConsent } from '@/lib/auth/consents'
import { LAB_OCR_CONSENT_VERSION } from '@/lib/auth/consentVersion'
import type { LabOcrProvider } from '@/lib/gigachat/client'
import { decryptBytes } from '@/lib/lab/fileCrypto'
import {
  indicatorToStore,
  isLabKind,
  parseNumber,
  parseRange,
  type LabKind,
  type LabValuePoint,
} from '@/lib/lab/indicators'
import { OCR_SYSTEM_PROMPT, OCR_USER_PROMPT, parseOcrResponse, type OcrRow } from '@/lib/lab/ocr'
import type { LabDocument, LabValue, User } from '@/payload-types'

import { todayLocalDay, toLocalDay } from './dates'
import { getPayloadClient } from './payload'

/**
 * «Мои анализы» (PRD 5.3.1, docs/lab.md). Модуль только для сервера.
 * Всё — от имени владелицы (`overrideAccess: false` + `user`): access коллекций пускает только её.
 * Значения, заметки и имена файлов не логируем (rules.md 2.9).
 */

export type LabDocumentView = {
  id: string
  takenAt: string
  phase: 'pregnancy' | 'postpartum'
  week: number | null
  kind: LabKind
  lab: string | null
  note: string | null
  fileMime: 'image/jpeg' | 'application/pdf' | null
  valuesCount: number
}

export type LabValueInput = {
  indicator: string
  /** Как ввела женщина: «12,5», «<0,1»; текст без числа сохраняется как valueText. */
  value: string
  unit: string
  /** Диапазон как на бланке: «120–140», «<5»; необязательно. */
  ref: string
}

export type LabDocumentInput = {
  takenAt: string
  kind: LabKind
  lab: string
  note: string
}

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/
const dayToIso = (day: string) => `${day}T00:00:00.000Z`
const NO_FILE = { fileCipher: false } as const

function toDocView(doc: LabDocument, valuesCount = 0): LabDocumentView {
  return {
    id: String(doc.id),
    takenAt: toLocalDay(doc.takenAt),
    phase: doc.phase,
    week: doc.week ?? null,
    kind: isLabKind(doc.kind) ? doc.kind : 'other',
    lab: doc.lab ?? null,
    note: (doc as LabDocument & { note?: string | null }).note ?? null,
    fileMime: doc.fileMime ?? null,
    valuesCount,
  }
}

export function toPoint(v: LabValue): LabValuePoint {
  return {
    id: String(v.id),
    indicator: v.indicator,
    takenAt: toLocalDay(v.takenAt),
    week: v.week ?? null,
    phase: v.phase ?? null,
    value: typeof v.value === 'number' ? v.value : null,
    valueText: v.valueText ?? null,
    unit: v.unit ?? '',
    refLow: typeof v.refLow === 'number' ? v.refLow : null,
    refHigh: typeof v.refHigh === 'number' ? v.refHigh : null,
    refText: v.refText ?? null,
  }
}

export function validateDay(day: string, today: string = todayLocalDay()): string | null {
  if (!DAY_RE.test(day) || Number.isNaN(Date.parse(day))) return 'Укажите дату сдачи анализа.'
  if (day > today) return 'Дата сдачи не может быть в будущем.'
  return null
}

/** Строка ввода → данные показателя. Ошибка — текст для формы. */
export function valueInputToData(
  input: LabValueInput,
):
  | {
      data: Pick<
        LabValue,
        'indicator' | 'value' | 'valueText' | 'unit' | 'refLow' | 'refHigh' | 'refText'
      >
    }
  | { error: string } {
  const name = input.indicator.trim()
  if (!name) return { error: 'Укажите название показателя.' }
  if (name.length > 120) return { error: 'Название показателя слишком длинное.' }
  const raw = input.value.trim()
  if (!raw) return { error: `Укажите значение для «${name}».` }
  if (raw.length > 40) return { error: `Значение «${name}» слишком длинное.` }
  const num = parseNumber(raw)
  const refRaw = input.ref.trim().slice(0, 40)
  const range = parseRange(refRaw)
  return {
    data: {
      indicator: indicatorToStore(name),
      // «<0,1» храним и числом (для графика), и текстом — чтобы показать как на бланке.
      value: num ? num.value : null,
      valueText: num && !num.comparator ? null : raw,
      unit: input.unit.trim().slice(0, 30),
      refLow: range?.low ?? null,
      refHigh: range?.high ?? null,
      refText: refRaw || null,
    },
  }
}

// ——— Бланки ———

export async function listLabDocuments(user: User): Promise<LabDocumentView[]> {
  const payload = await getPayloadClient()
  const [{ docs }, { docs: values }] = await Promise.all([
    payload.find({
      collection: 'lab-documents',
      where: { user: { equals: user.id } },
      sort: '-takenAt',
      depth: 0,
      pagination: false,
      select: NO_FILE,
      overrideAccess: false,
      user,
    }),
    payload.find({
      collection: 'lab-values',
      where: { and: [{ user: { equals: user.id } }, { document: { exists: true } }] },
      depth: 0,
      pagination: false,
      select: { document: true },
      overrideAccess: false,
      user,
    }),
  ])
  const counts = new Map<string, number>()
  for (const v of values) {
    const id =
      v.document == null
        ? null
        : String(typeof v.document === 'object' ? v.document.id : v.document)
    if (id) counts.set(id, (counts.get(id) ?? 0) + 1)
  }
  return docs.map((d) => toDocView(d as LabDocument, counts.get(String(d.id)) ?? 0))
}

/** Бланк владелицы или null (чужой или удалённый — «нет такого»). */
export async function getLabDocument(user: User, id: number): Promise<LabDocumentView | null> {
  if (!Number.isInteger(id) || id <= 0) return null
  const payload = await getPayloadClient()
  const doc = await payload
    .findByID({
      collection: 'lab-documents',
      id,
      depth: 0,
      select: NO_FILE,
      overrideAccess: false,
      user,
      disableErrors: true,
    })
    .catch(() => null)
  if (!doc) return null
  const { totalDocs } = await payload.count({
    collection: 'lab-values',
    where: { document: { equals: id } },
    overrideAccess: false,
    user,
  })
  return toDocView(doc as LabDocument, totalDocs)
}

export async function createLabDocument(
  user: User,
  input: LabDocumentInput,
  file: Buffer | null,
): Promise<string> {
  const payload = await getPayloadClient()
  const doc = await payload.create({
    collection: 'lab-documents',
    data: {
      user: user.id,
      takenAt: dayToIso(input.takenAt),
      kind: input.kind,
      lab: input.lab.trim().slice(0, 120) || null,
      // note — виртуальное поле: хук шифрует его в noteEncrypted.
      ...(input.note.trim() ? { note: input.note.trim().slice(0, 2000) } : {}),
    } as Partial<LabDocument> as LabDocument,
    // Файл — только через context: хук подготовит (EXIF, сжатие) и зашифрует его.
    context: file ? { [LAB_FILE_CONTEXT]: file } : undefined,
    overrideAccess: false,
    user,
  })
  return String(doc.id)
}

export async function deleteLabDocument(user: User, id: number): Promise<void> {
  const payload = await getPayloadClient()
  // Хук afterDelete удалит показатели бланка; файл лежит в той же строке.
  await payload.delete({ collection: 'lab-documents', id, overrideAccess: false, user })
}

/**
 * Расшифрованный файл — только владелице. Сначала проверяем владение обычным чтением
 * (access коллекции), затем читаем шифротекст с флагом контекста.
 */
export async function readLabFile(
  payload: Payload,
  user: { id: number | string; collection?: string } | null,
  id: number,
): Promise<{ bytes: Buffer; mime: 'image/jpeg' | 'application/pdf' } | null> {
  if (!user || !Number.isInteger(id) || id <= 0) return null
  const owned = await payload
    .findByID({
      collection: 'lab-documents',
      id,
      depth: 0,
      select: { user: true, fileMime: true },
      overrideAccess: false,
      user,
      disableErrors: true,
    })
    .catch(() => null)
  if (!owned || !owned.fileMime) return null
  const full = await payload.findByID({
    collection: 'lab-documents',
    id,
    depth: 0,
    select: { fileCipher: true, fileMime: true, user: true },
    overrideAccess: true,
    context: { [LAB_READ_FILE_CONTEXT]: true },
  })
  const cipher = (full as LabDocument).fileCipher
  if (typeof cipher !== 'string' || !cipher) return null
  return { bytes: decryptBytes(cipher), mime: owned.fileMime }
}

// ——— Показатели ———

export async function listLabValues(user: User, where: Where[] = []): Promise<LabValuePoint[]> {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'lab-values',
    where: { and: [{ user: { equals: user.id } }, ...where] },
    sort: 'takenAt',
    depth: 0,
    pagination: false,
    overrideAccess: false,
    user,
  })
  return docs.map(toPoint)
}

export async function getLabValue(user: User, id: number): Promise<LabValuePoint | null> {
  if (!Number.isInteger(id) || id <= 0) return null
  const payload = await getPayloadClient()
  const doc = await payload
    .findByID({
      collection: 'lab-values',
      id,
      depth: 0,
      overrideAccess: false,
      user,
      disableErrors: true,
    })
    .catch(() => null)
  return doc ? toPoint(doc) : null
}

/**
 * Сохраняет строки показателей (ручной ввод или подтверждённое распознавание).
 * Дата: у бланка — его дата сдачи; без бланка — из формы.
 */
export async function saveLabValues(
  user: User,
  opts: { documentId: number | null; takenAt: string | null; source: 'manual' | 'ocr_confirmed' },
  rows: LabValueInput[],
): Promise<{ saved: number } | { error: string }> {
  const payload = await getPayloadClient()
  let takenAt = opts.takenAt
  if (opts.documentId !== null) {
    const doc = await getLabDocument(user, opts.documentId)
    if (!doc) return { error: 'Бланк не найден.' }
    takenAt = doc.takenAt
  }
  if (!takenAt) return { error: 'Укажите дату сдачи анализа.' }
  const dayError = validateDay(takenAt)
  if (dayError) return { error: dayError }
  if (rows.length === 0) return { error: 'Добавьте хотя бы один показатель.' }
  if (rows.length > 60) return { error: 'За раз можно сохранить до 60 показателей.' }

  const prepared = []
  for (const row of rows) {
    const r = valueInputToData(row)
    if ('error' in r) return { error: r.error }
    prepared.push(r.data)
  }
  for (const data of prepared) {
    await payload.create({
      collection: 'lab-values',
      data: {
        ...data,
        user: user.id,
        document: opts.documentId,
        takenAt: dayToIso(takenAt),
        source: opts.source,
      } as LabValue,
      overrideAccess: false,
      user,
    })
  }
  return { saved: prepared.length }
}

export async function deleteLabValue(user: User, id: number): Promise<void> {
  const payload = await getPayloadClient()
  await payload.delete({ collection: 'lab-values', id, overrideAccess: false, user })
}

// ——— Распознавание ———

export async function hasLabOcrConsent(payload: Payload, userId: number): Promise<boolean> {
  return hasConsent(payload, userId, 'lab_ocr')
}

export async function giveLabOcrConsent(user: User): Promise<void> {
  const payload = await getPayloadClient()
  if (await hasLabOcrConsent(payload, user.id)) return
  await payload.create({
    collection: 'consents',
    data: { user: user.id, type: 'lab_ocr', version: LAB_OCR_CONSENT_VERSION },
    overrideAccess: false,
    user,
  })
}

export type RecognizeResult =
  | { status: 'ok'; rows: OcrRow[] }
  | { status: 'no_consent' | 'not_found' | 'not_image' | 'unavailable' | 'failed' }

/**
 * Распознаёт бланк. Результат НЕ сохраняется — его проверяет и подтверждает женщина.
 * Без согласия lab_ocr файл никуда не уходит.
 */
export async function recognizeLabDocument(
  payload: Payload,
  user: User,
  documentId: number,
  provider: LabOcrProvider | null,
): Promise<RecognizeResult> {
  if (!provider) return { status: 'unavailable' }
  if (!(await hasLabOcrConsent(payload, user.id))) return { status: 'no_consent' }
  const file = await readLabFile(payload, user, documentId)
  if (!file) return { status: 'not_found' }
  if (file.mime !== 'image/jpeg') return { status: 'not_image' }
  try {
    const text = await provider.recognize(file.bytes, 'image/jpeg', {
      system: OCR_SYSTEM_PROMPT,
      user: OCR_USER_PROMPT,
    })
    return { status: 'ok', rows: parseOcrResponse(text) }
  } catch (error) {
    // Только id и тип ошибки — ни бланка, ни ответа модели в логах (rules.md 2.9).
    payload.logger.warn({
      msg: 'lab ocr failed',
      userId: user.id,
      documentId,
      err: error instanceof Error ? error.message : 'unknown',
    })
    return { status: 'failed' }
  }
}
