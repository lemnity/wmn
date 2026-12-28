import type { Where } from 'payload'

import type { DiaryEntry, User } from '@/payload-types'

import { todayLocalDay, toLocalDay } from './dates'
import { getPayloadClient } from './payload'
import type { Phase } from './types'
import type { MoodValue } from '@/components/diary/moods'

/**
 * Дневник (screens.md 3.12). Модуль только для сервера.
 *
 * Всё — от имени владелицы (`overrideAccess: false` + `user`): access коллекции пускает только её,
 * шифрование и расшифровку делают хуки коллекции. Текст записей не логируем и не кладём в ошибки
 * (rules.md 2.3, 2.9).
 */

export { isMood, moodLabel, MOODS, type MoodValue } from '@/components/diary/moods'

export type DiaryEntryView = {
  id: string
  /** `YYYY-MM-DD` по Челябинску. */
  date: string
  phase: Phase
  week: number | null
  mood: MoodValue | null
  askDoctor: boolean
  body: string
}

export type DiaryInput = {
  /** `YYYY-MM-DD`; пусто — сегодня. */
  date?: string
  body: string
  mood: MoodValue | null
  askDoctor: boolean
}

/** Ограничение длины — защита от случайной вставки мегабайтов, не цензура. */
export const DIARY_MAX_LENGTH = 10_000

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/

function toView(doc: DiaryEntry): DiaryEntryView {
  return {
    id: String(doc.id),
    date: toLocalDay(doc.date),
    phase: doc.phase,
    week: doc.week ?? null,
    mood: doc.mood ?? null,
    askDoctor: Boolean(doc.askDoctor),
    body: doc.body ?? '',
  }
}

/** Проверка ввода. Возвращает текст ошибки для формы (без содержимого записи) или null. */
export function validateDiaryInput(
  input: DiaryInput,
  today: string = todayLocalDay(),
): string | null {
  if (!input.body.trim()) return 'Напишите хотя бы пару слов.'
  if (input.body.length > DIARY_MAX_LENGTH)
    return `Запись длиннее ${DIARY_MAX_LENGTH.toLocaleString('ru-RU')} знаков. Разделите её на две.`
  if (input.date) {
    if (!DAY_RE.test(input.date) || Number.isNaN(Date.parse(input.date))) return 'Проверьте дату.'
    if (input.date > today) return 'Дата записи не может быть в будущем.'
  }
  return null
}

function dayToIso(day: string): string {
  // Дата дня как UTC-полночь — так её хранят хуки дневника и сравнивают по календарным дням.
  return `${day}T00:00:00.000Z`
}

export async function listDiaryEntries(
  user: User,
  filter: { askDoctor?: boolean } = {},
): Promise<DiaryEntryView[]> {
  const payload = await getPayloadClient()
  const and: Where[] = [{ user: { equals: user.id } }]
  if (filter.askDoctor) and.push({ askDoctor: { equals: true } })
  const { docs } = await payload.find({
    collection: 'diary-entries',
    where: { and },
    sort: '-date',
    depth: 0,
    limit: 500,
    pagination: false,
    overrideAccess: false,
    user,
  })
  return docs.map(toView).sort((a, b) => b.date.localeCompare(a.date))
}

/** Запись владелицы или null (чужая или удалённая — для неё как «нет такой»). */
export async function getDiaryEntry(user: User, id: number): Promise<DiaryEntryView | null> {
  if (!Number.isInteger(id) || id <= 0) return null
  const payload = await getPayloadClient()
  try {
    const doc = await payload.findByID({
      collection: 'diary-entries',
      id,
      depth: 0,
      overrideAccess: false,
      user,
    })
    return toView(doc)
  } catch {
    return null
  }
}

export async function createDiaryEntry(user: User, input: DiaryInput): Promise<string> {
  const payload = await getPayloadClient()
  const doc = await payload.create({
    collection: 'diary-entries',
    // body — виртуальное поле: хук encryptDiaryBody превращает его в bodyEncrypted.
    data: {
      user: user.id,
      date: dayToIso(input.date || todayLocalDay()),
      body: input.body,
      mood: input.mood,
      askDoctor: input.askDoctor,
    } as Partial<DiaryEntry> as DiaryEntry,
    overrideAccess: false,
    user,
  })
  return String(doc.id)
}

export async function updateDiaryEntry(user: User, id: number, input: DiaryInput): Promise<void> {
  const payload = await getPayloadClient()
  await payload.update({
    collection: 'diary-entries',
    id,
    data: {
      ...(input.date ? { date: dayToIso(input.date) } : {}),
      body: input.body,
      mood: input.mood,
      askDoctor: input.askDoctor,
    },
    overrideAccess: false,
    user,
  })
}

/** «Спросила»: вопрос уходит из списка к приёму, сама запись остаётся. */
export async function setAskDoctor(user: User, id: number, askDoctor: boolean): Promise<void> {
  const payload = await getPayloadClient()
  await payload.update({
    collection: 'diary-entries',
    id,
    data: { askDoctor },
    overrideAccess: false,
    user,
  })
}

export async function deleteDiaryEntry(user: User, id: number): Promise<void> {
  const payload = await getPayloadClient()
  await payload.delete({ collection: 'diary-entries', id, overrideAccess: false, user })
}
