'use server'

import { redirect } from 'next/navigation'

import { createDiaryEntry } from '@/data/diary'
import {
  deleteLabDocument,
  deleteLabValue,
  getLabValue,
  giveLabOcrConsent,
  recognizeLabDocument,
  saveLabValues,
  type LabValueInput,
} from '@/data/lab'
import { getPayloadClient } from '@/data/payload'
import { getSessionDoc } from '@/data/session'
import { todayLocalDay } from '@/data/dates'
import { hasHealthConsent } from '@/lib/auth/consents'
import { getLabOcrProvider } from '@/lib/gigachat/client'
import { askDoctorText } from '@/lib/lab/indicators'
import type { OcrRow } from '@/lib/lab/ocr'
import type { User } from '@/payload-types'

/**
 * Server actions «Моих анализов». Каждая сама проверяет сессию и согласие на данные о здоровье
 * (action доступен прямым POST). Значения и названия показателей не логируем (rules.md 2.9).
 */

export type LabFormState = { error?: string }

async function currentUser(next: string): Promise<User> {
  const user = await getSessionDoc()
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`)
  if (!(await hasHealthConsent(user.id))) redirect(`/soglasiya?next=${encodeURIComponent(next)}`)
  return user
}

function str(formData: FormData, key: string): string {
  const v = formData.get(key)
  return typeof v === 'string' ? v : ''
}

function idFrom(value: unknown): number | null {
  const n = Number(value)
  return Number.isInteger(n) && n > 0 ? n : null
}

/** Строки из скрытого поля rows (JSON): берём только ожидаемые поля-строки. */
function rowsFrom(formData: FormData): LabValueInput[] | null {
  try {
    const parsed: unknown = JSON.parse(str(formData, 'rows') || '[]')
    if (!Array.isArray(parsed)) return null
    return parsed
      .filter((r): r is Record<string, unknown> => Boolean(r) && typeof r === 'object')
      .map((r) => ({
        indicator: typeof r.indicator === 'string' ? r.indicator : '',
        value: typeof r.value === 'string' ? r.value : '',
        unit: typeof r.unit === 'string' ? r.unit : '',
        ref: typeof r.ref === 'string' ? r.ref : '',
      }))
      .filter((r) => r.indicator.trim() || r.value.trim())
  } catch {
    return null
  }
}

export async function saveValuesAction(
  _prev: LabFormState,
  formData: FormData,
): Promise<LabFormState> {
  const documentId = idFrom(str(formData, 'documentId'))
  const back = documentId ? `/kabinet/analizy/${documentId}` : '/kabinet/analizy/dobavit'
  const user = await currentUser(back)
  const rows = rowsFrom(formData)
  if (!rows) return { error: 'Не получилось прочитать форму. Обновите страницу.' }
  const source = str(formData, 'source') === 'ocr_confirmed' ? 'ocr_confirmed' : 'manual'
  // Распознанное сохраняем, только если женщина отметила каждую строку как сверенную.
  if (source === 'ocr_confirmed' && str(formData, 'allConfirmed') !== '1') {
    return { error: 'Сверьте с бланком и отметьте каждую строку.' }
  }
  let result: Awaited<ReturnType<typeof saveLabValues>>
  try {
    result = await saveLabValues(
      user,
      { documentId, takenAt: str(formData, 'takenAt') || null, source },
      rows,
    )
  } catch {
    return { error: 'Не получилось сохранить. Попробуйте ещё раз.' }
  }
  if ('error' in result) return { error: result.error }
  redirect(
    documentId
      ? `/kabinet/analizy/${documentId}?sohraneno=${result.saved}`
      : `/kabinet/analizy/dinamika?sohraneno=${result.saved}`,
  )
}

export type RecognizeState =
  { status: 'idle' } | { status: 'ok'; rows: OcrRow[] } | { status: 'error'; message: string }

const RECOGNIZE_ERRORS: Record<string, string> = {
  no_consent: 'Сначала нужно согласие на распознавание.',
  not_found: 'Бланк не найден.',
  not_image: 'Распознать можно только фото бланка. Показатели из PDF введите вручную.',
  unavailable: 'Распознавание сейчас недоступно. Показатели можно ввести вручную.',
  failed: 'Не получилось распознать бланк. Попробуйте позже или введите показатели вручную.',
}

/** Результат не сохраняется: он уходит на экран проверки (docs/lab.md). */
export async function recognizeAction(documentId: number): Promise<RecognizeState> {
  const id = idFrom(documentId)
  const user = await currentUser(id ? `/kabinet/analizy/${id}/raspoznat` : '/kabinet/analizy')
  if (!id) return { status: 'error', message: RECOGNIZE_ERRORS.not_found! }
  const result = await recognizeLabDocument(await getPayloadClient(), user, id, getLabOcrProvider())
  if (result.status === 'ok') return result
  return { status: 'error', message: RECOGNIZE_ERRORS[result.status] ?? RECOGNIZE_ERRORS.failed! }
}

export async function giveOcrConsentAction(
  _prev: LabFormState,
  formData: FormData,
): Promise<LabFormState> {
  const id = idFrom(str(formData, 'documentId'))
  const back = id ? `/kabinet/analizy/${id}/raspoznat` : '/kabinet/analizy'
  const user = await currentUser(back)
  if (formData.get('consent') !== 'on')
    return { error: 'Отметьте согласие или введите показатели вручную.' }
  try {
    await giveLabOcrConsent(user)
  } catch {
    return { error: 'Не получилось сохранить согласие. Попробуйте ещё раз.' }
  }
  redirect(back)
}

export async function deleteDocumentAction(formData: FormData): Promise<void> {
  const user = await currentUser('/kabinet/analizy')
  const id = idFrom(str(formData, 'id'))
  if (id) {
    try {
      await deleteLabDocument(user, id)
    } catch {
      // Чужой или уже удалённый бланк — просто возвращаемся в архив.
    }
  }
  redirect('/kabinet/analizy?udaleno=1')
}

/** Возврат только на свои страницы раздела. */
function safeBack(value: string): string {
  return /^\/kabinet\/analizy(\/[\w%.-]+)*(\?[\w=&%-]*)?$/.test(value) ? value : '/kabinet/analizy'
}

function withParam(path: string, param: string): string {
  return `${path}${path.includes('?') ? '&' : '?'}${param}`
}

export async function deleteValueAction(formData: FormData): Promise<void> {
  const back = safeBack(str(formData, 'back'))
  const user = await currentUser(back)
  const id = idFrom(str(formData, 'id'))
  if (id) {
    try {
      await deleteLabValue(user, id)
    } catch {
      // Чужое или уже удалённое значение — показывать нечего.
    }
  }
  redirect(withParam(back, 'udaleno=1'))
}

/** «Спросить врача»: запись в дневник с отметкой, текст без оценок. */
export async function askDoctorAction(formData: FormData): Promise<void> {
  const back = safeBack(str(formData, 'back'))
  const user = await currentUser(back)
  const id = idFrom(str(formData, 'id'))
  const point = id ? await getLabValue(user, id) : null
  if (!point) redirect(back)
  try {
    await createDiaryEntry(user, {
      date: todayLocalDay(),
      body: askDoctorText(point, !user.quietMode),
      mood: null,
      askDoctor: true,
    })
  } catch {
    redirect(back)
  }
  redirect(withParam(back, 'vopros=1'))
}
