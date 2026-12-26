import { describe, expect, it } from 'vitest'

import {
  buildWeek,
  dayAriaLabel,
  formatWeekLabel,
  initialSelection,
  mondayOf,
  shiftWeek,
  slotState,
  weekBounds,
  type SlotInput,
} from '@/lib/specialists/schedule'

// Среда, 13 января 2027, 10:00 по Челябинску (UTC+5).
const NOW = new Date('2027-01-13T05:00:00Z')

/** Окно на локальное время Челябинска. */
const at = (day: string, hhmm: string, extra: Partial<SlotInput> = {}): SlotInput => ({
  id: `${day}-${hhmm}`,
  startsAt: `${day}T${hhmm}:00+05:00`,
  format: 'online',
  taken: false,
  ...extra,
})

describe('mondayOf', () => {
  it('неделя начинается с понедельника', () => {
    expect(mondayOf('2027-01-13')).toBe('2027-01-11')
    expect(mondayOf('2027-01-11')).toBe('2027-01-11')
    expect(mondayOf('2027-01-17')).toBe('2027-01-11') // воскресенье — та же неделя
    expect(mondayOf('2027-01-01')).toBe('2026-12-28') // через границу года
  })
})

describe('slotState', () => {
  it('прошедшее время неактивно, своё — «ваша запись»', () => {
    expect(slotState(at('2027-01-13', '09:00'), NOW)).toBe('past')
    expect(slotState(at('2027-01-13', '10:00'), NOW)).toBe('past') // ровно сейчас — уже нельзя
    expect(slotState(at('2027-01-13', '11:00'), NOW)).toBe('free')
    expect(slotState(at('2027-01-13', '11:00', { taken: true }), NOW)).toBe('taken')
    expect(slotState(at('2027-01-14', '11:00', { taken: true, mine: true }), NOW)).toBe('mine')
  })
})

describe('buildWeek', () => {
  const slots = [
    at('2027-01-12', '18:00'), // вчера
    at('2027-01-13', '09:00'), // сегодня, прошло
    at('2027-01-13', '18:00'),
    at('2027-01-13', '12:00', { taken: true }),
    at('2027-01-14', '10:00', { taken: true }), // день полностью занят
    at('2027-01-14', '11:00', { taken: true }),
  ]
  const week = buildWeek(slots, '2027-01-11', NOW)

  it('семь дней с понедельника, подписи по-русски', () => {
    expect(week).toHaveLength(7)
    expect(week.map((d) => d.weekday)).toEqual(['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс'])
    expect(week[0].day).toBe('2027-01-11')
    expect(week[6].dayOfMonth).toBe(17)
  })

  it('сегодня и прошедшие дни', () => {
    expect(week[2].isToday).toBe(true)
    expect(week[1].isPast).toBe(true)
    expect(week[1].available).toBe(false)
  })

  it('окна дня по времени и со статусами', () => {
    expect(week[2].slots.map((s) => `${s.time} ${s.state}`)).toEqual([
      '09:00 past',
      '12:00 taken',
      '18:00 free',
    ])
    expect(week[2].freeCount).toBe(1)
    expect(week[2].available).toBe(true)
  })

  it('день, где всё занято, и день без окон неактивны', () => {
    expect(week[3].slots).toHaveLength(2)
    expect(week[3].available).toBe(false)
    expect(week[4].slots).toHaveLength(0)
    expect(week[4].available).toBe(false)
  })

  it('день берётся по Челябинску, а не по UTC', () => {
    // 23:30 по Челябинску 15 января = 18:30Z того же дня; 00:30 16 января = 19:30Z 15 января.
    const w = buildWeek(
      [
        { ...at('2027-01-15', '23:30'), startsAt: '2027-01-15T18:30:00Z' },
        { ...at('2027-01-16', '00:30'), startsAt: '2027-01-15T19:30:00Z' },
      ],
      '2027-01-11',
      NOW,
    )
    expect(w[4].slots.map((s) => s.time)).toEqual(['23:30'])
    expect(w[5].slots.map((s) => s.time)).toEqual(['00:30'])
  })
})

describe('weekBounds и shiftWeek', () => {
  it('не раньше текущей недели и не дальше последнего окна', () => {
    const b = weekBounds([at('2027-01-20', '10:00')], NOW)
    expect(b).toEqual({ first: '2027-01-11', last: '2027-01-18' })
    expect(shiftWeek('2027-01-11', -1, b)).toBeNull()
    expect(shiftWeek('2027-01-11', 1, b)).toBe('2027-01-18')
    expect(shiftWeek('2027-01-18', 1, b)).toBeNull()
  })

  it('не дальше горизонта', () => {
    const b = weekBounds([at('2027-03-01', '10:00')], NOW, 4)
    expect(b.last).toBe('2027-02-01')
  })

  it('без окон листать некуда', () => {
    expect(weekBounds([], NOW)).toEqual({ first: '2027-01-11', last: '2027-01-11' })
  })
})

describe('initialSelection', () => {
  it('первый день со свободным будущим окном, даже на следующей неделе', () => {
    const sel = initialSelection(
      [
        at('2027-01-13', '09:00'),
        at('2027-01-14', '10:00', { taken: true }),
        at('2027-01-19', '15:00'),
      ],
      NOW,
    )
    expect(sel).toEqual({ weekStart: '2027-01-18', day: '2027-01-19', hasAny: true })
  })

  it('нет свободного времени — сегодня, hasAny = false', () => {
    expect(initialSelection([at('2027-01-14', '10:00', { taken: true })], NOW)).toEqual({
      weekStart: '2027-01-11',
      day: '2027-01-13',
      hasAny: false,
    })
  })
})

describe('подписи', () => {
  it('диапазон недели', () => {
    expect(formatWeekLabel('2027-01-11')).toBe('11–17 января')
    expect(formatWeekLabel('2026-12-28')).toBe('28 декабря – 3 января')
  })

  it('подпись дня для диктора', () => {
    const week = buildWeek(
      [at('2027-01-15', '18:00'), at('2027-01-14', '10:00', { taken: true })],
      '2027-01-11',
      NOW,
    )
    expect(dayAriaLabel(week[4], '2027-01-13')).toBe('15 января, свободно 1')
    expect(dayAriaLabel(week[3], '2027-01-13')).toBe('14 января, свободного времени нет')
    expect(dayAriaLabel(week[2], '2027-01-13')).toBe('Сегодня, 13 января, свободного времени нет')
  })
})
