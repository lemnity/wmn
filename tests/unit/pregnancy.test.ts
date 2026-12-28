import { describe, expect, it } from 'vitest'
import { dueDateFromWeek, getPregnancyProgress } from '@/lib/pregnancy'

const d = (iso: string) => new Date(iso)
const DUE = d('2027-06-30T00:00:00Z')

describe('getPregnancyProgress', () => {
  it('первый день беременности — неделя 1, день 1', () => {
    // ПДР − 280 дней
    expect(getPregnancyProgress(DUE, d('2026-09-23T00:00:00Z'))).toEqual({
      week: 1,
      day: 1,
      daysLeft: 280,
      isPastDue: false,
    })
  })

  it('переход недели: 6-й день → неделя 1 день 7, 7-й → неделя 2 день 1', () => {
    expect(getPregnancyProgress(DUE, d('2026-09-29T00:00:00Z'))).toMatchObject({ week: 1, day: 7 })
    expect(getPregnancyProgress(DUE, d('2026-09-30T00:00:00Z'))).toMatchObject({ week: 2, day: 1 })
  })

  it('ровно в ПДР — неделя 41 день 1, не просрочено', () => {
    expect(getPregnancyProgress(DUE, d('2027-06-30T00:00:00Z'))).toEqual({
      week: 41,
      day: 1,
      daysLeft: 0,
      isPastDue: false,
    })
  })

  it('после ПДР — isPastDue и отрицательный daysLeft', () => {
    expect(getPregnancyProgress(DUE, d('2027-07-03T00:00:00Z'))).toEqual({
      week: 41,
      day: 4,
      daysLeft: -3,
      isPastDue: true,
    })
  })

  it('ограничивает сверху неделей 42 днём 7', () => {
    expect(getPregnancyProgress(DUE, d('2027-07-14T00:00:00Z'))).toMatchObject({ week: 42, day: 7 })
    expect(getPregnancyProgress(DUE, d('2027-09-01T00:00:00Z'))).toMatchObject({
      week: 42,
      day: 7,
      daysLeft: -63,
      isPastDue: true,
    })
  })

  it('последний день 42 недели не обрезается', () => {
    // elapsed = 293
    expect(getPregnancyProgress(DUE, d('2027-07-13T00:00:00Z'))).toMatchObject({ week: 42, day: 7 })
  })

  it('ограничивает снизу неделей 1 днём 1 до начала срока', () => {
    expect(getPregnancyProgress(DUE, d('2026-09-01T00:00:00Z'))).toEqual({
      week: 1,
      day: 1,
      daysLeft: 302,
      isPastDue: false,
    })
  })

  it('время суток не влияет на результат', () => {
    const morning = getPregnancyProgress(DUE, d('2027-01-10T00:00:01Z'))
    const evening = getPregnancyProgress(DUE, d('2027-01-10T23:59:59Z'))
    expect(morning).toEqual(evening)
    expect(getPregnancyProgress(d('2027-06-30T23:30:00Z'), d('2027-06-30T00:10:00Z'))).toMatchObject({
      daysLeft: 0,
      isPastDue: false,
    })
  })

  it('переход на летнее время не сдвигает счёт дней', () => {
    // 28.03.2027 — переход на летнее время в Европе; в UTC сутки ровно 24 ч
    const due = d('2027-04-10T00:00:00Z')
    expect(getPregnancyProgress(due, d('2027-03-27T00:00:00Z')).daysLeft).toBe(14)
    expect(getPregnancyProgress(due, d('2027-03-29T00:00:00Z')).daysLeft).toBe(12)
  })

  it('смещение часового пояса в строке даты учитывается через UTC', () => {
    // 2027-06-30T03:00+05:00 — это 2027-06-29 в UTC
    expect(getPregnancyProgress(DUE, d('2027-06-30T03:00:00+05:00')).daysLeft).toBe(1)
  })
})

describe('dueDateFromWeek', () => {
  it('неделя 1 день 1 → ПДР через 280 дней', () => {
    expect(dueDateFromWeek(1, 1, d('2026-09-23T15:00:00Z')).toISOString()).toBe('2027-06-30T00:00:00.000Z')
  })

  it('неделя 41 день 1 → ПДР сегодня', () => {
    expect(dueDateFromWeek(41, 1, d('2027-06-30T10:00:00Z')).toISOString()).toBe('2027-06-30T00:00:00.000Z')
  })

  it('обратимо с getPregnancyProgress', () => {
    const today = d('2027-02-14T08:00:00Z')
    for (const [week, day] of [
      [5, 3],
      [20, 7],
      [39, 1],
      [42, 7],
    ] as const) {
      const due = dueDateFromWeek(week, day, today)
      expect(getPregnancyProgress(due, today)).toMatchObject({ week, day })
    }
  })

  it('отклоняет недопустимые значения', () => {
    const today = d('2027-01-01T00:00:00Z')
    expect(() => dueDateFromWeek(0, 1, today)).toThrow(RangeError)
    expect(() => dueDateFromWeek(43, 1, today)).toThrow(RangeError)
    expect(() => dueDateFromWeek(10, 0, today)).toThrow(RangeError)
    expect(() => dueDateFromWeek(10, 8, today)).toThrow(RangeError)
    expect(() => dueDateFromWeek(10.5, 1, today)).toThrow(RangeError)
  })
})
