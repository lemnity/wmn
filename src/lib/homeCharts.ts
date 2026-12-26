/**
 * Геометрия и счёт для графиков главной (docs/design/home.md, раздел 10): таймлайн моек,
 * активность за 14 дней, срок до ПДР, полоса недели, счётчики для гостя.
 * Чистые функции без Payload и React (rules.md 3.2). Дни — строки `YYYY-MM-DD` по Челябинску.
 * Здесь нет оценок здоровья: только календарь, счёт отметок и записей.
 */

import { PREGNANCY_DAYS } from './pregnancy'

const DAY_MS = 86_400_000

function dayNum(day: string): number {
  return Math.round(Date.parse(`${day.slice(0, 10)}T00:00:00Z`) / DAY_MS)
}

function fromNum(n: number): string {
  return new Date(n * DAY_MS).toISOString().slice(0, 10)
}

/** `YYYY-MM-DD` + n дней. */
export function shiftDay(day: string, n: number): string {
  return fromNum(dayNum(day) + n)
}

/** b − a в днях. */
export function dayDiff(a: string, b: string): number {
  return dayNum(b) - dayNum(a)
}

const MONTHS_SHORT = [
  'янв',
  'фев',
  'мар',
  'апр',
  'май',
  'июн',
  'июл',
  'авг',
  'сен',
  'окт',
  'ноя',
  'дек',
]
const WEEKDAYS_SHORT = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб']

export function monthShort(day: string): string {
  return MONTHS_SHORT[Number(day.slice(5, 7)) - 1]
}

export function weekdayOf(day: string): string {
  return WEEKDAYS_SHORT[new Date(`${day.slice(0, 10)}T00:00:00Z`).getUTCDay()]
}

// ——— Таймлайн моек ———

export type DayRange = { startsAt: string; endsAt: string }

export type TimelineLaneInput = {
  id: string
  name: string
  slug: string
  periods: readonly DayRange[]
}

export type TimelineSegment = DayRange & {
  /** Доля ширины дорожки от левого края, 0..1. */
  offset: number
  /** Доля ширины, (0..1]. */
  width: number
  /** Мойка началась раньше окна / закончится позже — край обрезан. */
  cutStart: boolean
  cutEnd: boolean
}

export type TimelineLane = {
  id: string
  name: string
  slug: string
  segments: TimelineSegment[]
  /** Мойка, которая идёт сегодня. */
  washingToday: DayRange | null
  /** Ближайшая мойка, которая ещё не началась (в окне таймлайна). */
  nextWashing: DayRange | null
}

export type TimelineTick = { day: string; offset: number; label: string }

export type WashTimeline = {
  /** Первый и последний день окна включительно. */
  from: string
  to: string
  /** Сегодняшний день `YYYY-MM-DD` — подпись линии «сегодня». */
  today: string
  totalDays: number
  /** Середина сегодняшнего дня, доля 0..1. */
  todayOffset: number
  lanes: TimelineLane[]
  /** Начала месяцев внутри окна. */
  ticks: TimelineTick[]
  /** Сколько роддомов не на мойке сегодня. */
  acceptingToday: number
  /** ПДР и окно ±N дней — только для вошедшей с датой (не в тихом режиме: решает вызывающий). */
  due: { day: string; offset: number; windowOffset: number; windowWidth: number } | null
}

export const TIMELINE_DAYS_BEFORE = 7
export const TIMELINE_DAYS_AFTER = 84

/**
 * Раскладка полос моек: каждая мойка — отрезок на дорожке своего роддома, обрезанный окном.
 * Окно: неделя назад и 12 недель вперёд — так видно «кто принимает сейчас» и ближайшие закрытия.
 * Если ПДР дальше окна, окно растягивается до ПДР + dueWindowDays, чтобы метка была видна.
 */
export function buildWashTimeline(params: {
  today: string
  lanes: readonly TimelineLaneInput[]
  daysBefore?: number
  daysAfter?: number
  dueDate?: string | null
  dueWindowDays?: number
}): WashTimeline {
  const { today, lanes, daysBefore = TIMELINE_DAYS_BEFORE, dueWindowDays = 14 } = params
  let daysAfter = params.daysAfter ?? TIMELINE_DAYS_AFTER
  const due = params.dueDate ? params.dueDate.slice(0, 10) : null
  if (due) {
    const need = dayDiff(today, due) + dueWindowDays
    if (need > daysAfter) daysAfter = Math.min(need, 300)
  }
  const from = shiftDay(today, -daysBefore)
  const to = shiftDay(today, daysAfter)
  const total = daysBefore + daysAfter + 1
  const f = dayNum(from)
  const t = dayNum(to)
  const todayN = dayNum(today)
  const clampOffset = (n: number) => Math.min(1, Math.max(0, n))

  const outLanes: TimelineLane[] = lanes.map((lane) => {
    const sorted = [...lane.periods].sort((a, b) => a.startsAt.localeCompare(b.startsAt))
    const segments: TimelineSegment[] = []
    for (const p of sorted) {
      const s = dayNum(p.startsAt)
      const e = dayNum(p.endsAt)
      if (e < s || e < f || s > t) continue
      const cs = Math.max(s, f)
      const ce = Math.min(e, t)
      segments.push({
        startsAt: p.startsAt.slice(0, 10),
        endsAt: p.endsAt.slice(0, 10),
        offset: (cs - f) / total,
        width: (ce - cs + 1) / total,
        cutStart: s < f,
        cutEnd: e > t,
      })
    }
    const now = sorted.find((p) => dayNum(p.startsAt) <= todayN && todayN <= dayNum(p.endsAt))
    const next = sorted.find((p) => dayNum(p.startsAt) > todayN && dayNum(p.startsAt) <= t)
    return {
      id: lane.id,
      name: lane.name,
      slug: lane.slug,
      segments,
      washingToday: now
        ? { startsAt: now.startsAt.slice(0, 10), endsAt: now.endsAt.slice(0, 10) }
        : null,
      nextWashing: next
        ? { startsAt: next.startsAt.slice(0, 10), endsAt: next.endsAt.slice(0, 10) }
        : null,
    }
  })

  const ticks: TimelineTick[] = []
  for (let n = f; n <= t; n++) {
    const day = fromNum(n)
    if (day.endsWith('-01')) ticks.push({ day, offset: (n - f) / total, label: monthShort(day) })
  }

  let dueOut: WashTimeline['due'] = null
  if (due) {
    const d = dayNum(due)
    if (d >= f && d <= t) {
      const ws = Math.max(d - dueWindowDays, f)
      const we = Math.min(d + dueWindowDays, t)
      dueOut = {
        day: due,
        offset: (d - f + 0.5) / total,
        windowOffset: (ws - f) / total,
        windowWidth: (we - ws + 1) / total,
      }
    }
  }

  return {
    from,
    to,
    today,
    totalDays: total,
    todayOffset: clampOffset((todayN - f + 0.5) / total),
    lanes: outLanes,
    ticks,
    acceptingToday: outLanes.filter((l) => !l.washingToday).length,
    due: dueOut,
  }
}

// ——— Активность за 14 дней ———

export type ActivityDay = {
  day: string
  /** Отмеченные дела за день. */
  tasks: number
  /** Записи дневника за день. */
  diary: number
  isToday: boolean
}

export type Activity = {
  days: ActivityDay[]
  /** Верх шкалы столбиков: не меньше 3, чтобы один отмеченный пункт не выглядел «полным». */
  scaleMax: number
  tasksTotal: number
  diaryTotal: number
  /** Дней с хотя бы одной отметкой или записью. */
  activeDays: number
  /** Дней подряд с отметкой или записью; сегодняшний пустой день серию не обрывает. */
  streak: number
}

export const ACTIVITY_DAYS = 14

function countByDay(days: readonly string[]): Map<string, number> {
  const map = new Map<string, number>()
  for (const d of days) {
    const key = d.slice(0, 10)
    map.set(key, (map.get(key) ?? 0) + 1)
  }
  return map
}

/** Серия дней подряд по активности; если сегодня ещё пусто — считаем от вчера. */
export function currentStreak(days: readonly { tasks: number; diary: number }[]): number {
  let i = days.length - 1
  if (i >= 0 && days[i].tasks + days[i].diary === 0) i--
  let streak = 0
  for (; i >= 0; i--) {
    if (days[i].tasks + days[i].diary === 0) break
    streak++
  }
  return streak
}

export function buildActivity(params: {
  today: string
  taskDays: readonly string[]
  diaryDays: readonly string[]
  days?: number
}): Activity {
  const n = params.days ?? ACTIVITY_DAYS
  const tasks = countByDay(params.taskDays)
  const diary = countByDay(params.diaryDays)
  const days: ActivityDay[] = []
  for (let i = n - 1; i >= 0; i--) {
    const day = shiftDay(params.today, -i)
    days.push({ day, tasks: tasks.get(day) ?? 0, diary: diary.get(day) ?? 0, isToday: i === 0 })
  }
  const maxTasks = Math.max(0, ...days.map((d) => d.tasks))
  return {
    days,
    scaleMax: Math.max(3, maxTasks),
    tasksTotal: days.reduce((s, d) => s + d.tasks, 0),
    diaryTotal: days.reduce((s, d) => s + d.diary, 0),
    activeDays: days.filter((d) => d.tasks + d.diary > 0).length,
    streak: currentStreak(days),
  }
}

/** Высота столбика в процентах шкалы, 0..100; ненулевое значение — не ниже 8%, чтобы было видно. */
export function barPercent(value: number, scaleMax: number): number {
  if (value <= 0 || scaleMax <= 0) return 0
  return Math.max(8, Math.min(100, Math.round((value / scaleMax) * 100)))
}

// ——— Срок до ПДР ———

export type DueCountdown = {
  /** Сколько дней до ПДР, не меньше 0. */
  daysLeft: number
  /** Сколько дней прошло из 280, 0..280. */
  elapsedDays: number
  /** Доля пути 0..1. */
  share: number
  /** Процент пути, целое 0..100. */
  percent: number
  trimester: 1 | 2 | 3
  isPast: boolean
}

/** Границы триместров по неделям — те же, что отметки на «Яичке» (13 и 27). */
export const TRIMESTER_WEEKS = [13, 27] as const

export function dueCountdown(today: string, dueDate: string): DueCountdown {
  const left = dayDiff(today, dueDate.slice(0, 10))
  const elapsed = Math.min(PREGNANCY_DAYS, Math.max(0, PREGNANCY_DAYS - left))
  const share = elapsed / PREGNANCY_DAYS
  const week = Math.floor(elapsed / 7)
  return {
    daysLeft: Math.max(0, left),
    elapsedDays: elapsed,
    share,
    percent: Math.round(share * 100),
    trimester: week < TRIMESTER_WEEKS[0] ? 1 : week < TRIMESTER_WEEKS[1] ? 2 : 3,
    isPast: left < 0,
  }
}

// ——— Полоса недели ———

export type WeekStripDay = {
  day: string
  weekday: string
  dayOfMonth: number
  isToday: boolean
  /** Событий в этот день (публичные рядом и свои записи). */
  events: number
  /** Мойка своего роддома в этот день. */
  washing: boolean
  isDue: boolean
}

/** Семь дней с сегодняшнего: что впереди — события, мойка своего роддома, ПДР. */
export function buildWeekStrip(params: {
  today: string
  eventDays: readonly string[]
  washing?: readonly DayRange[]
  dueDate?: string | null
  days?: number
}): WeekStripDay[] {
  const n = params.days ?? 7
  const events = countByDay(params.eventDays)
  const due = params.dueDate?.slice(0, 10) ?? null
  const out: WeekStripDay[] = []
  for (let i = 0; i < n; i++) {
    const day = shiftDay(params.today, i)
    const d = dayNum(day)
    out.push({
      day,
      weekday: weekdayOf(day),
      dayOfMonth: Number(day.slice(8, 10)),
      isToday: i === 0,
      events: events.get(day) ?? 0,
      washing: (params.washing ?? []).some((w) => dayNum(w.startsAt) <= d && d <= dayNum(w.endsAt)),
      isDue: day === due,
    })
  }
  return out
}

// ——— Счётчики для гостя ———

/** Сколько дней назад обновляли самые свежие данные роддомов; нет данных — null. */
export function freshestUpdateDays(today: string, updatedDays: readonly string[]): number | null {
  if (!updatedDays.length) return null
  return Math.max(0, Math.min(...updatedDays.map((d) => dayDiff(d.slice(0, 10), today))))
}

// ——— «Мои 14 дней»: ступени заливки ———

/** Ступень заливки клетки дела за день: 0 — пусто, 1, 2, 3 — три и больше. Это счёт, не оценка. */
export function activityLevel(tasks: number): 0 | 1 | 2 | 3 {
  if (tasks <= 0) return 0
  if (tasks === 1) return 1
  if (tasks === 2) return 2
  return 3
}

// ——— Вехи «Тропинки» ———

export type PathMark = {
  /** Положение на пути, 0..1. */
  at: number
  label: string
  placement?: 'above' | 'below'
}

/**
 * Примерная ширина подписи в долях пути: 14px Gilroy ≈ 7.5px на знак, рисунок на телефоне ≈ 300px.
 * Две подписи на одной стороне не должны налезать: центры дальше полусуммы ширин + зазор.
 */
const labelShare = (label: string) => label.length * 0.025
const MARK_PAD = 0.03
/** Над линией рядом с яичком подпись не ставим — его рисунок стоит там же. */
const MARKER_CLEAR = 0.1

/**
 * Раскладка вех: важные (ПДР, мойка своего роддома, экскурсия) — всегда, отметки недель — если
 * не мешают важным. Подписи — под линией; близкая к предыдущей уходит наверх, если там не яичко.
 * Не помещается ни снизу, ни сверху — веха с меньшим приоритетом не показывается.
 */
export function layoutPathMarks(
  marks: readonly (PathMark & { priority?: number })[],
  progress: number,
): PathMark[] {
  const ordered = [...marks]
    .filter((m) => m.at >= 0 && m.at <= 1)
    .sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0) || a.at - b.at)
  const placed: PathMark[] = []
  for (const m of ordered) {
    const near = (side: 'above' | 'below') =>
      placed.some(
        (p) =>
          (p.placement ?? 'below') === side &&
          Math.abs(p.at - m.at) < (labelShare(p.label) + labelShare(m.label)) / 2 + MARK_PAD,
      )
    if (!near('below')) placed.push({ at: m.at, label: m.label, placement: 'below' })
    else if (!near('above') && Math.abs(m.at - progress) >= MARKER_CLEAR)
      placed.push({ at: m.at, label: m.label, placement: 'above' })
  }
  return placed.sort((a, b) => a.at - b.at)
}

/** Доля пути до ПДР на этот день: 0 — начало 280 дней, 1 — ПДР. */
export function dueShare(day: string, dueDay: string): number {
  return (PREGNANCY_DAYS - dayDiff(day.slice(0, 10), dueDay.slice(0, 10))) / PREGNANCY_DAYS
}

/**
 * Вехи тропинки до ПДР: триместры (13 и 27 недель), мойка своего роддома (если она впереди и до ПДР
 * + 2 недели), своя экскурсия и сама ПДР. Без даты — только триместры и ПДР (гостевой рисунок).
 */
export function pregnancyPathMarks(params: {
  progress: number
  today?: string
  dueDay?: string | null
  ownWash?: DayRange | null
  excursionDay?: string | null
}): PathMark[] {
  const { progress, today, dueDay, ownWash, excursionDay } = params
  const marks: (PathMark & { priority: number })[] = [
    { at: 13 / 40, label: '13 нед', priority: 0 },
    { at: 27 / 40, label: '27 нед', priority: 0 },
    { at: 1, label: 'ПДР', priority: 3 },
  ]
  if (dueDay && today) {
    if (ownWash && ownWash.endsAt.slice(0, 10) >= today) {
      const start = ownWash.startsAt.slice(0, 10) > today ? ownWash.startsAt : today
      const at = dueShare(start, dueDay)
      if (at <= 1) marks.push({ at: Math.max(at, 0), label: 'санитарные дни', priority: 2 })
    }
    if (excursionDay && excursionDay.slice(0, 10) >= today) {
      const at = dueShare(excursionDay, dueDay)
      if (at <= 1) marks.push({ at: Math.max(at, 0), label: 'экскурсия', priority: 1 })
    }
  }
  return layoutPathMarks(marks, progress)
}

/** Вехи пути после родов: каждые 10 недель своей шкалы 40 недель. */
export function postpartumPathMarks(progress: number): PathMark[] {
  return layoutPathMarks(
    [10, 20, 30, 40].map((w) => ({ at: w / 40, label: `${w} нед` })),
    progress,
  )
}
