import { dueDateFromWeek, localToday, utcDayNumber } from '@/lib/pregnancy'
import type { User } from '@/payload-types'
import type { SessionUser } from './session'

import { todayLocalDay } from './dates'
import { disableReminders, getNotificationSettings } from './notifications'
import { getPayloadClient, publicRead } from './payload'
import { getCounts, getMaternityRef, getWashingWarningFor, type MaternityRef, type WashingWarning } from './today'

/**
 * Профиль (screens.md 3.17) и всё, что в нём меняется: имя, город, этап и даты, роддом,
 * тихий режим. Модуль только для сервера. Запись — от имени пользовательницы
 * (`overrideAccess: false` + `user`), чужой профиль не тронуть: Users.access.update = isSelfOrAdmin.
 */

export type ProfileView = {
  name: string
  email: string
  city: string
  stage: 'pregnant' | 'postpartum'
  /** `YYYY-MM-DD` */
  dueDate: string | null
  /** `YYYY-MM-DD` */
  birthDate: string | null
  week: number | null
  /** Неделя и день этапа для «Яичка»; null — дата не указана. */
  progress?: SessionUser['progress']
  quietMode: boolean
  maternity: MaternityRef | null
  /** «Мой роддом закроется на санитарные дни»: только беременность и не тихий режим. */
  washing?: WashingWarning | null
  /** Уведомления: push на каком-нибудь устройстве или ежедневное напоминание включены. */
  notifications?: { push: boolean; reminderAt: string | null; email: boolean }
  counts: {
    diary: number
    tasksDone: number
    records: number
    doctorQuestions: number
  }
}

export async function getProfileView(session: SessionUser, user: User): Promise<ProfileView> {
  const payload = await getPayloadClient()
  const [counts, tasksDone, maternity, washing, notifications] = await Promise.all([
    getCounts(user),
    payload.count({
      collection: 'task-completions',
      where: { user: { equals: user.id } },
      overrideAccess: false,
      user,
    }),
    session.preferredMaternityId
      ? getMaternityRef(session.preferredMaternityId)
      : Promise.resolve(null),
    getWashingWarningFor(session),
    getNotificationSettings(user),
  ])
  return {
    name: session.name ?? '',
    email: session.email,
    city: session.city ?? '',
    stage: session.stage,
    dueDate: session.dueDate ? toLocalDayUtc(session.dueDate) : null,
    birthDate: session.birthDate ? toLocalDayUtc(session.birthDate) : null,
    week: session.progress?.week ?? null,
    progress: session.progress,
    quietMode: session.quietMode,
    maternity,
    washing,
    notifications: {
      push: notifications.pushDevices > 0,
      reminderAt: notifications.reminderAt,
      email: notifications.emailFallback,
    },
    counts: {
      diary: counts.diary,
      tasksDone: tasksDone.totalDocs,
      records: counts.records,
      doctorQuestions: counts.doctorQuestions,
    },
  }
}

/**
 * ПДР и дата родов хранятся как UTC-полночь календарного дня (dayOnly). Переводить их
 * в местное время нельзя — день не сдвинется (UTC+5), но берём день из ISO как есть, это точнее.
 */
function toLocalDayUtc(iso: string): string {
  return iso.slice(0, 10)
}

/** Роддома для выбора «Мой роддом». */
export async function listMaternityRefs(): Promise<MaternityRef[]> {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'maternities',
    depth: 0,
    limit: 200,
    pagination: false,
    sort: 'name',
    select: { name: true, slug: true, phones: true },
    ...publicRead,
  })
  return docs.map((doc) => {
    const phone = (doc.phones ?? []).find((p) => p.isEmergency) ?? doc.phones?.[0]
    return { id: String(doc.id), name: doc.name, slug: doc.slug, phone: phone?.number }
  })
}

export type ProfileInput = {
  name: string
  city: string
  stage: 'pregnant' | 'postpartum'
  /** Как указана дата беременности: точной ПДР или неделей «сейчас». */
  dueMode: 'date' | 'week'
  dueDate?: string
  week?: number
  birthDate?: string
}

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/

/**
 * Проверка и перевод формы профиля в поля users. Возвращает ошибку для формы или данные.
 * Чистая функция (кроме «сегодня»), чтобы покрыть её тестом.
 */
export function profileInputToData(
  input: ProfileInput,
  now: Date = new Date(),
):
  | { error: string }
  | { data: Partial<Pick<User, 'name' | 'city' | 'stage' | 'dueDate' | 'birthDate'>> } {
  const name = input.name.trim().slice(0, 80)
  const city = input.city.trim().slice(0, 80)
  const today = localToday(now)
  const data: Partial<Pick<User, 'name' | 'city' | 'stage' | 'dueDate' | 'birthDate'>> = {
    name: name || null,
    city: city || null,
    stage: input.stage,
  }

  if (input.stage === 'pregnant') {
    if (input.dueMode === 'week') {
      const week = Number(input.week)
      if (!Number.isInteger(week) || week < 1 || week > 42)
        return { error: 'Неделя — число от 1 до 42.' }
      data.dueDate = dueDateFromWeek(week, 1, today).toISOString()
    } else {
      if (!input.dueDate || !DAY_RE.test(input.dueDate))
        return { error: 'Укажите предполагаемую дату родов.' }
      const due = new Date(`${input.dueDate}T00:00:00.000Z`)
      const diff = utcDayNumber(due) - utcDayNumber(today)
      // ПДР не дальше 42 недель вперёд и не раньше чем 3 недели назад — иначе это опечатка
      if (diff > 42 * 7 || diff < -21)
        return { error: 'Проверьте дату: она слишком далеко от сегодняшней.' }
      data.dueDate = due.toISOString()
    }
  } else {
    if (!input.birthDate || !DAY_RE.test(input.birthDate)) return { error: 'Укажите дату родов.' }
    if (input.birthDate > todayLocalDay(now))
      return { error: 'Дата родов не может быть в будущем.' }
    data.birthDate = `${input.birthDate}T00:00:00.000Z`
  }
  return { data }
}

export async function updateProfile(user: User, data: Partial<User>): Promise<void> {
  const payload = await getPayloadClient()
  await payload.update({ collection: 'users', id: user.id, data, overrideAccess: false, user })
}

export async function setPreferredMaternity(
  user: User,
  maternityId: number | null,
): Promise<MaternityRef | null> {
  const ref = maternityId === null ? null : await getMaternityRef(maternityId)
  if (maternityId !== null && !ref) throw new Error('Роддом не найден')
  await updateProfile(user, { preferredMaternity: maternityId })
  return ref
}

/**
 * Тихий режим: одно действие, без вопросов (rules.md 1.6). Включение сразу выключает ежедневные
 * напоминания: после выхода из тихого режима они не вернутся сами — только если она включит их снова.
 * Рассыльщик дополнительно пропускает всех в тихом режиме (src/lib/notifications.ts).
 */
export async function setQuietMode(user: User, quietMode: boolean): Promise<void> {
  await updateProfile(user, { quietMode })
  if (quietMode) await disableReminders(user)
}

/** «Ваша неделя: 25 из 40» / «2-я неделя после родов». */
export function weekLine(stage: ProfileView['stage'], week: number | null): string | null {
  if (!week) return null
  return stage === 'postpartum' ? `${week}-я неделя после родов` : `${week} из 40`
}
