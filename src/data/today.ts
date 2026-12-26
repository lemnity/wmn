import type { Where } from 'payload'

import { hasHealthConsent as hasHealthConsentById } from '@/lib/auth/consents'
import { pickDaily, type DailyItem } from '@/lib/daily'
import { localToday } from '@/lib/pregnancy'
import { washingWarning, type WashingPeriod } from '@/lib/washing'
import type { DailyTask, User } from '@/payload-types'
import type { SessionUser } from './session'

import { todayLocalDay, toLocalDay } from './dates'
import { getPayloadClient, publicRead } from './payload'
import type { Phase, WashingView } from './types'

/**
 * Данные экрана «Сегодня» (screens.md 3.2, 4.2). Модуль только для сервера.
 *
 * Всё личное (отметки заданий, счётчики дневника и записей) читается от имени пользовательницы:
 * `overrideAccess: false` + `user` — права проверяет access коллекций (rules.md 3.3).
 */

export type TodayTip = {
  id: string
  text: string
  source: string
  reviewedBy?: string
  /** `YYYY-MM-DD` */
  reviewedAt?: string
}

export type TodayTask = {
  id: string
  text: string
  kind: DailyTask['kind']
  link?: string
  done: boolean
}

export type MaternityRef = { id: string; name: string; slug: string; phone?: string }

export type WashingWarning = {
  maternity: MaternityRef
  periods: WashingView[]
  /** 2–3 роддома, у которых в окне ПДР ±14 дней мойки нет. */
  alternatives: MaternityRef[]
}

export type TodayCounts = {
  diary: number
  doctorQuestions: number
  records: number
}

export type TodayView = {
  name: string
  phase: Phase
  week: number
  day: number
  isPastDue: boolean
  /** Нет согласия на данные о здоровье — неделю не показываем (screens.md 3.2, «Состояния»). */
  needsHealthConsent: boolean
  /** Дата (ПДР или дата родов) указана — неделя посчитана. */
  hasDate: boolean
  tip: TodayTip | null
  tasks: TodayTask[]
  washing: WashingWarning | null
  maternity: MaternityRef | null
  counts: TodayCounts
  /** Ссылка на чат кормящих; пустая — блок скрыт. */
  breastfeedingChatUrl: string | null
}

/** Cookie «Пока нет» на вопросе о родах: повтор не чаще раза в 3 дня (screens.md 3.2). */
export const PAST_DUE_SNOOZE_COOKIE = 'wmn-pastdue-snooze'

/** Дата отметки задания — местный календарный день как UTC-полночь (rules.md 3.4). */
export function completionDate(now: Date = new Date()): string {
  return `${todayLocalDay(now)}T00:00:00.000Z`
}

/** Неделя, по которой берём контент: та же, что выберет pickDaily (после ПДР — 40–42). */
export function contentWeek(week: number, isPastDue: boolean): number {
  return isPastDue ? Math.min(42, Math.max(40, week)) : Math.min(42, Math.max(1, week))
}

function relId(value: number | { id: number } | null | undefined): number | null {
  if (value == null) return null
  return typeof value === 'object' ? value.id : value
}

export function breastfeedingChatUrl(): string | null {
  const url = process.env.NEXT_PUBLIC_BREASTFEEDING_CHAT_URL?.trim()
  return url && /^https?:\/\//.test(url) ? url : null
}

/** Подсказка и задания дня этапа через pickDaily + отметки за сегодня. */
export async function getDailyPick(
  user: User,
  progress: { phase: Phase; week: number; day: number; isPastDue: boolean },
  quietMode: boolean,
  now: Date = new Date(),
): Promise<{ tip: TodayTip | null; tasks: TodayTask[] }> {
  if (quietMode) return { tip: null, tasks: [] }
  const payload = await getPayloadClient()
  const week = contentWeek(progress.week, progress.isPastDue)
  const where: Where = { and: [{ phase: { equals: progress.phase } }, { week: { equals: week } }] }

  const [tasksRes, tipsRes] = await Promise.all([
    payload.find({
      collection: 'daily-tasks',
      where,
      depth: 0,
      limit: 100,
      pagination: false,
      sort: 'id',
      ...publicRead,
    }),
    payload.find({
      collection: 'daily-tips',
      where,
      depth: 0,
      limit: 20,
      pagination: false,
      ...publicRead,
    }),
  ])

  const toItem = (d: { id: number; week: number; day: number; text: string }): DailyItem => ({
    id: String(d.id),
    week: d.week,
    day: d.day,
    text: d.text,
  })
  const pick = pickDaily({
    week: progress.week,
    day: progress.day,
    tasks: tasksRes.docs.map(toItem),
    tips: tipsRes.docs.map(toItem),
    quietMode,
    isPastDue: progress.isPastDue,
  })

  const taskIds = pick.tasks.map((t) => Number(t.id))
  const done = new Set<number>()
  if (taskIds.length) {
    const { docs } = await payload.find({
      collection: 'task-completions',
      where: { and: [{ task: { in: taskIds } }, { date: { equals: completionDate(now) } }] },
      depth: 0,
      limit: 20,
      pagination: false,
      overrideAccess: false,
      user,
    })
    for (const c of docs) {
      const id = relId(c.task)
      if (id !== null) done.add(id)
    }
  }

  const tipDoc = pick.tip ? tipsRes.docs.find((d) => String(d.id) === pick.tip?.id) : undefined
  const tasks: TodayTask[] = pick.tasks.map((t) => {
    const doc = tasksRes.docs.find((d) => String(d.id) === t.id)
    return {
      id: t.id,
      text: t.text,
      kind: doc?.kind ?? 'action',
      link: doc?.link ?? undefined,
      done: done.has(Number(t.id)),
    }
  })

  return {
    tip: tipDoc
      ? {
          id: String(tipDoc.id),
          text: tipDoc.text,
          source: tipDoc.source,
          reviewedBy: tipDoc.reviewedBy ?? undefined,
          reviewedAt: tipDoc.reviewedAt ? toLocalDay(tipDoc.reviewedAt) : undefined,
        }
      : null,
    tasks,
  }
}

/**
 * Отметка задания на сегодня. Повтор не создаёт вторую запись: сначала ищем свою отметку,
 * а гонку двух запросов закрывает хук preventDuplicate коллекции.
 */
export async function setTaskDone(
  user: User,
  taskId: number,
  done: boolean,
  now: Date = new Date(),
): Promise<void> {
  if (!Number.isInteger(taskId) || taskId <= 0) throw new Error('Некорректное задание')
  const payload = await getPayloadClient()
  const date = completionDate(now)
  const where: Where = {
    and: [{ user: { equals: user.id } }, { task: { equals: taskId } }, { date: { equals: date } }],
  }

  if (!done) {
    await payload.delete({ collection: 'task-completions', where, overrideAccess: false, user })
    return
  }

  const existing = await payload.count({
    collection: 'task-completions',
    where,
    overrideAccess: false,
    user,
  })
  if (existing.totalDocs > 0) return
  try {
    await payload.create({
      collection: 'task-completions',
      data: { task: taskId, date, user: user.id },
      overrideAccess: false,
      user,
    })
  } catch (error) {
    // Параллельный двойной тап: вторую запись отбил preventDuplicate — для пользовательницы это успех.
    const again = await payload.count({
      collection: 'task-completions',
      where,
      overrideAccess: false,
      user,
    })
    if (again.totalDocs === 0) throw error
  }
}

/** Роддом коротко: название, slug и телефон для «Срочно». */
export async function getMaternityRef(id: number): Promise<MaternityRef | null> {
  const payload = await getPayloadClient()
  try {
    const doc = await payload.findByID({
      collection: 'maternities',
      id,
      depth: 0,
      select: { name: true, slug: true, phones: true },
      ...publicRead,
    })
    const phone = (doc.phones ?? []).find((p) => p.isEmergency) ?? doc.phones?.[0]
    return { id: String(doc.id), name: doc.name, slug: doc.slug, phone: phone?.number }
  } catch {
    return null
  }
}

/**
 * «Мой роддом закроется на санитарные дни» (PRD 5.1): мойка своего роддома в окне ПДР ±14 дней
 * (ещё не закончившаяся) и 2–3 роддома без мойки в это окно. Логика — src/lib/washing.ts.
 * Показываем только на этапе беременности и не в тихом режиме — это проверяет вызывающий.
 */
export async function getWashingWarning(
  dueDate: string,
  maternityId: number,
  now: Date = new Date(),
): Promise<WashingWarning | null> {
  const payload = await getPayloadClient()
  const [maternity, periodsRes, allRes] = await Promise.all([
    getMaternityRef(maternityId),
    payload.find({
      collection: 'washing-periods',
      depth: 0,
      limit: 1000,
      pagination: false,
      ...publicRead,
    }),
    payload.find({
      collection: 'maternities',
      depth: 0,
      limit: 200,
      pagination: false,
      sort: 'name',
      select: { name: true, slug: true },
      ...publicRead,
    }),
  ])
  if (!maternity) return null

  const periods: WashingPeriod[] = periodsRes.docs.flatMap((p) => {
    const id = relId(p.maternity)
    return id === null
      ? []
      : [{ maternityId: String(id), startsAt: new Date(p.startsAt), endsAt: new Date(p.endsAt) }]
  })
  const result = washingWarning({
    dueDate: new Date(dueDate),
    today: localToday(now),
    maternityId: String(maternityId),
    periods,
    allMaternityIds: allRes.docs.map((m) => String(m.id)),
  })
  if (!result) return null

  const byId = new Map(allRes.docs.map((m) => [String(m.id), m]))
  return {
    maternity,
    periods: result.conflicts.map((p) => ({
      startsAt: toLocalDay(p.startsAt),
      endsAt: toLocalDay(p.endsAt),
    })),
    alternatives: result.alternativeIds.flatMap((id) => {
      const m = byId.get(id)
      return m ? [{ id, name: m.name, slug: m.slug }] : []
    }),
  }
}

/** Предупреждение о санитарных днях для сессии: только беременность, ПДР и роддом указаны, не тихий режим. */
export async function getWashingWarningFor(
  session: Pick<SessionUser, 'stage' | 'quietMode' | 'dueDate' | 'preferredMaternityId'>,
  now: Date = new Date(),
): Promise<WashingWarning | null> {
  if (session.stage !== 'pregnant' || session.quietMode) return null
  if (!session.dueDate || !session.preferredMaternityId) return null
  return getWashingWarning(session.dueDate, session.preferredMaternityId, now)
}

/** Счётчики для плиток: записи дневника, вопросы врачу, записи на экскурсии и мероприятия. */
export async function getCounts(user: User): Promise<TodayCounts> {
  const payload = await getPayloadClient()
  const own = { overrideAccess: false, user } as const
  const mine: Where = { user: { equals: user.id } }
  const [diary, doctor, excursions, events] = await Promise.all([
    payload.count({ collection: 'diary-entries', where: mine, ...own }),
    payload.count({
      collection: 'diary-entries',
      where: { and: [mine, { askDoctor: { equals: true } }] },
      ...own,
    }),
    payload
      .count({
        collection: 'excursion-requests',
        where: { and: [mine, { status: { not_equals: 'rejected' } }] },
        ...own,
      })
      .catch(() => ({ totalDocs: 0 })),
    payload
      .count({ collection: 'event-registrations', where: mine, ...own })
      .catch(() => ({ totalDocs: 0 })),
  ])
  return {
    diary: diary.totalDocs,
    doctorQuestions: doctor.totalDocs,
    records: excursions.totalDocs + events.totalDocs,
  }
}

/** Есть ли согласие на данные о здоровье (срок беременности) — общая проверка из src/lib/auth. */
export async function hasHealthConsent(user: Pick<User, 'id'>): Promise<boolean> {
  return hasHealthConsentById(user.id)
}

/** Всё для экрана «Сегодня». Тихий режим сюда не доходит — для него свой экран. */
export async function getTodayView(
  session: SessionUser,
  user: User,
  now: Date = new Date(),
): Promise<TodayView> {
  const progress = session.progress
  const consent = await hasHealthConsent(user)
  const phase: Phase =
    progress?.phase ?? (session.stage === 'postpartum' ? 'postpartum' : 'pregnancy')

  const [daily, counts, maternity, washing] = await Promise.all([
    progress && consent
      ? getDailyPick(user, progress, session.quietMode, now)
      : Promise.resolve({ tip: null, tasks: [] }),
    getCounts(user),
    session.preferredMaternityId
      ? getMaternityRef(session.preferredMaternityId)
      : Promise.resolve(null),
    // После родов мойки и подбора на «Сегодня» нет (screens.md 4.2).
    phase === 'pregnancy' ? getWashingWarningFor(session, now) : Promise.resolve(null),
  ])

  return {
    name: session.name ?? '',
    phase,
    week: progress?.week ?? 0,
    day: progress?.day ?? 0,
    isPastDue: progress?.isPastDue ?? false,
    needsHealthConsent: !consent,
    hasDate: Boolean(progress),
    tip: daily.tip,
    tasks: daily.tasks,
    washing,
    maternity,
    counts,
    breastfeedingChatUrl: phase === 'postpartum' ? breastfeedingChatUrl() : null,
  }
}

/**
 * «Ребёнок уже родился»: этап → postpartum, дата родов. Будущую дату отбивает validate коллекции,
 * здесь — только формат.
 */
export async function switchToPostpartum(user: User, birthDay: string): Promise<void> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birthDay)) throw new Error('Некорректная дата')
  const payload = await getPayloadClient()
  await payload.update({
    collection: 'users',
    id: user.id,
    data: { stage: 'postpartum', birthDate: `${birthDay}T00:00:00.000Z` },
    overrideAccess: false,
    user,
  })
}

// ——— «Моя неделя» ———

export type WeekView = {
  phase: Phase
  week: number
  title: string
  /** Абзацы текста недели (richText → простые абзацы: заголовки и списки в контенте недель не используются). */
  paragraphs: string[]
  checklist: { id: string; text: string }[]
  reviewedBy?: string
  /** `YYYY-MM-DD` */
  reviewedAt?: string
}

export const WEEK_LIMITS: Record<Phase, { min: number; max: number }> = {
  pregnancy: { min: 1, max: 42 },
  postpartum: { min: 1, max: 40 },
}

type LexicalNode = { type?: string; text?: string; children?: LexicalNode[] }

function nodeText(node: LexicalNode): string {
  if (typeof node.text === 'string') return node.text
  return (node.children ?? []).map(nodeText).join(node.type === 'list' ? '\n' : '')
}

/** Текст richText-поля абзацами. Без HTML — значит, без риска XSS из редакторского контента. */
export function richTextParagraphs(body: unknown): string[] {
  const root = (body as { root?: LexicalNode } | null)?.root
  if (!root?.children) return []
  return root.children.map(nodeText).map((t) => t.trim()).filter(Boolean)
}

export async function getWeekContent(phase: Phase, week: number): Promise<WeekView | null> {
  const limits = WEEK_LIMITS[phase]
  if (!Number.isInteger(week) || week < limits.min || week > limits.max) return null
  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'pregnancy-weeks',
    where: { and: [{ phase: { equals: phase } }, { week: { equals: week } }] },
    depth: 0,
    limit: 1,
    ...publicRead,
  })
  const doc = docs[0]
  if (!doc) return null
  return {
    phase,
    week,
    title: doc.title,
    paragraphs: richTextParagraphs(doc.body),
    checklist: (doc.checklist ?? []).map((item, i) => ({ id: item.id ?? `${doc.id}-${i}`, text: item.text })),
    reviewedBy: doc.reviewedBy ?? undefined,
    reviewedAt: doc.reviewedAt ? toLocalDay(doc.reviewedAt) : undefined,
  }
}
