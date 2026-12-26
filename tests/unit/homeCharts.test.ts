import { describe, expect, it } from 'vitest'

import {
  activityLevel,
  barPercent,
  buildActivity,
  buildWashTimeline,
  buildWeekStrip,
  currentStreak,
  dueCountdown,
  dueShare,
  freshestUpdateDays,
  layoutPathMarks,
  postpartumPathMarks,
  pregnancyPathMarks,
  shiftDay,
} from '@/lib/homeCharts'

const TODAY = '2026-12-26'

describe('buildWashTimeline', () => {
  const lanes = [
    { id: '1', name: 'А', slug: 'a', periods: [{ startsAt: '2027-01-09', endsAt: '2027-01-22' }] },
    { id: '2', name: 'Б', slug: 'b', periods: [{ startsAt: '2026-12-15', endsAt: '2026-12-28' }] },
    { id: '3', name: 'В', slug: 'v', periods: [{ startsAt: '2027-06-01', endsAt: '2027-06-14' }] },
  ]

  it('окно: неделя назад и 12 недель вперёд, сегодня — у левого края', () => {
    const t = buildWashTimeline({ today: TODAY, lanes })
    expect(t.from).toBe('2026-12-19')
    expect(t.to).toBe(shiftDay(TODAY, 84))
    expect(t.totalDays).toBe(92)
    expect(t.todayOffset).toBeCloseTo(7.5 / 92)
  })

  it('мойка в окне — отрезок с долей и шириной по дням включительно', () => {
    const t = buildWashTimeline({ today: TODAY, lanes })
    const seg = t.lanes[0].segments[0]
    expect(seg.offset).toBeCloseTo(21 / 92)
    expect(seg.width).toBeCloseTo(14 / 92)
    expect(seg.cutStart).toBe(false)
    expect(seg.cutEnd).toBe(false)
  })

  it('мойка, начавшаяся до окна, обрезается слева и считается «сегодня»', () => {
    const t = buildWashTimeline({ today: TODAY, lanes })
    const seg = t.lanes[1].segments[0]
    expect(seg.cutStart).toBe(true)
    expect(seg.offset).toBe(0)
    expect(seg.width).toBeCloseTo(10 / 92)
    expect(t.lanes[1].washingToday).toEqual({ startsAt: '2026-12-15', endsAt: '2026-12-28' })
    expect(t.acceptingToday).toBe(2)
  })

  it('мойка за окном не рисуется; ближайшая — только в окне', () => {
    const t = buildWashTimeline({ today: TODAY, lanes })
    expect(t.lanes[2].segments).toEqual([])
    expect(t.lanes[2].nextWashing).toBeNull()
    expect(t.lanes[0].nextWashing).toEqual({ startsAt: '2027-01-09', endsAt: '2027-01-22' })
  })

  it('отметки месяцев — по первым числам', () => {
    const t = buildWashTimeline({ today: TODAY, lanes })
    expect(t.ticks.map((x) => x.label)).toEqual(['янв', 'фев', 'мар'])
    expect(t.ticks[0].offset).toBeCloseTo(13 / 92)
  })

  it('ПДР дальше окна — окно растягивается до ПДР + 14 дней', () => {
    const t = buildWashTimeline({ today: TODAY, lanes, dueDate: '2027-04-09' })
    expect(t.to).toBe('2027-04-23')
    expect(t.due?.day).toBe('2027-04-09')
    expect(t.due?.windowWidth).toBeCloseTo(29 / t.totalDays)
  })

  it('без ПДР метки нет', () => {
    expect(buildWashTimeline({ today: TODAY, lanes }).due).toBeNull()
  })
})

describe('активность', () => {
  it('14 дней по порядку, сегодня последним, счёт по дням', () => {
    const a = buildActivity({
      today: TODAY,
      taskDays: ['2026-12-26', '2026-12-26', '2026-12-25', '2026-12-01'],
      diaryDays: ['2026-12-24T00:00:00.000Z'],
    })
    expect(a.days).toHaveLength(14)
    expect(a.days[0].day).toBe('2026-12-13')
    expect(a.days[13]).toMatchObject({ day: TODAY, tasks: 2, isToday: true })
    expect(a.tasksTotal).toBe(3)
    expect(a.diaryTotal).toBe(1)
    expect(a.activeDays).toBe(3)
    expect(a.streak).toBe(3)
    expect(a.scaleMax).toBe(3)
  })

  it('пустой сегодняшний день серию не обрывает, пропуск — обрывает', () => {
    const d = (tasks: number) => ({ tasks, diary: 0 })
    expect(currentStreak([d(1), d(1), d(0)])).toBe(2)
    expect(currentStreak([d(1), d(0), d(1), d(1)])).toBe(2)
    expect(currentStreak([d(0), d(0)])).toBe(0)
    expect(currentStreak([])).toBe(0)
  })

  it('высота столбика: 0 — пусто, малое — не ниже 8%, не выше 100%', () => {
    expect(barPercent(0, 3)).toBe(0)
    expect(barPercent(1, 3)).toBe(33)
    expect(barPercent(1, 100)).toBe(8)
    expect(barPercent(5, 3)).toBe(100)
  })
})

describe('dueCountdown', () => {
  it('104 дня до ПДР — 2-й триместр, путь 63%', () => {
    const c = dueCountdown(TODAY, '2027-04-09')
    expect(c.daysLeft).toBe(104)
    expect(c.elapsedDays).toBe(176)
    expect(c.percent).toBe(63)
    expect(c.trimester).toBe(2)
    expect(c.isPast).toBe(false)
  })

  it('границы триместров 13 и 27 недель', () => {
    expect(dueCountdown(TODAY, shiftDay(TODAY, 280 - 12 * 7)).trimester).toBe(1)
    expect(dueCountdown(TODAY, shiftDay(TODAY, 280 - 13 * 7)).trimester).toBe(2)
    expect(dueCountdown(TODAY, shiftDay(TODAY, 280 - 27 * 7)).trimester).toBe(3)
  })

  it('ПДР прошла — 0 дней, 100%', () => {
    const c = dueCountdown(TODAY, '2026-12-20')
    expect(c).toMatchObject({ daysLeft: 0, percent: 100, isPast: true, trimester: 3 })
  })
})

describe('buildWeekStrip', () => {
  it('7 дней с сегодня: события, мойка, ПДР', () => {
    const s = buildWeekStrip({
      today: TODAY,
      eventDays: ['2026-12-29', '2026-12-29', '2027-01-10'],
      washing: [{ startsAt: '2027-01-01', endsAt: '2027-01-05' }],
      dueDate: '2026-12-31',
    })
    expect(s.map((d) => d.day)).toEqual([
      '2026-12-26',
      '2026-12-27',
      '2026-12-28',
      '2026-12-29',
      '2026-12-30',
      '2026-12-31',
      '2027-01-01',
    ])
    expect(s[0]).toMatchObject({ isToday: true, weekday: 'сб', dayOfMonth: 26 })
    expect(s[3].events).toBe(2)
    expect(s[5].isDue).toBe(true)
    expect(s[6].washing).toBe(true)
    expect(s[0].washing).toBe(false)
  })
})

describe('freshestUpdateDays', () => {
  it('самая свежая правка; нет данных — null', () => {
    expect(freshestUpdateDays(TODAY, ['2026-12-01', '2026-12-24'])).toBe(2)
    expect(freshestUpdateDays(TODAY, ['2026-12-28'])).toBe(0)
    expect(freshestUpdateDays(TODAY, [])).toBeNull()
  })
})

describe('activityLevel', () => {
  it('ступени 0, 1, 2 и 3+ — без «плохо/хорошо»', () => {
    expect([0, 1, 2, 3, 7, -1].map(activityLevel)).toEqual([0, 1, 2, 3, 3, 0])
  })
})

describe('вехи тропинки', () => {
  const DUE = '2027-04-17'

  it('dueShare: ПДР — 1, за 280 дней до неё — 0', () => {
    expect(dueShare(DUE, DUE)).toBe(1)
    expect(dueShare(shiftDay(DUE, -280), DUE)).toBe(0)
    expect(dueShare(shiftDay(DUE, -140), DUE)).toBeCloseTo(0.5)
  })

  it('гость: триместры и ПДР, подписи под линией', () => {
    const marks = pregnancyPathMarks({ progress: 0.5 })
    expect(marks.map((m) => m.label)).toEqual(['13 нед', '27 нед', 'ПДР'])
    expect(marks.every((m) => m.placement === 'below')).toBe(true)
  })

  it('мойка своего роддома и экскурсия встают на путь по дате', () => {
    const marks = pregnancyPathMarks({
      progress: 0.6,
      today: TODAY,
      dueDay: DUE,
      ownWash: { startsAt: '2027-01-25', endsAt: '2027-02-07' },
      excursionDay: '2026-12-30',
    })
    const wash = marks.find((m) => m.label === 'санитарные дни')
    expect(wash?.at).toBeCloseTo(dueShare('2027-01-25', DUE))
    expect(marks.find((m) => m.label === 'ПДР')?.at).toBe(1)
    // Экскурсия у самого яичка и рядом с мойкой: снизу занято, сверху яичко — не показываем
    expect(marks.some((m) => m.label === 'экскурсия')).toBe(false)
  })

  it('мойка после ПДР и прошедшая мойка на путь не попадают', () => {
    const late = pregnancyPathMarks({
      progress: 0.6,
      today: TODAY,
      dueDay: DUE,
      ownWash: { startsAt: '2027-05-10', endsAt: '2027-05-20' },
    })
    const past = pregnancyPathMarks({
      progress: 0.6,
      today: TODAY,
      dueDay: DUE,
      ownWash: { startsAt: '2026-12-01', endsAt: '2026-12-10' },
    })
    expect(late.some((m) => m.label === 'санитарные дни')).toBe(false)
    expect(past.some((m) => m.label === 'санитарные дни')).toBe(false)
  })

  it('близкие вехи — по разные стороны; важная вытесняет отметку недели', () => {
    const marks = layoutPathMarks(
      [
        { at: 1, label: 'ПДР', priority: 3 },
        { at: 0.97, label: 'санитарные дни', priority: 2 },
        { at: 27 / 40, label: '27 нед' },
        { at: 0.7, label: 'экскурсия', priority: 1 },
      ],
      0.3,
    )
    expect(marks.find((m) => m.label === 'ПДР')?.placement).toBe('below')
    expect(marks.find((m) => m.label === 'санитарные дни')?.placement).toBe('above')
    expect(marks.find((m) => m.label === 'экскурсия')?.placement).toBe('below')
    // 27 нед рядом с экскурсией снизу — уходит наверх (яичко далеко)
    expect(marks.find((m) => m.label === '27 нед')?.placement).toBe('above')
  })

  it('над яичком подпись не ставим — лишняя веха пропадает', () => {
    const marks = layoutPathMarks(
      [
        { at: 0.5, label: 'экскурсия', priority: 1 },
        { at: 0.52, label: '20 нед' },
      ],
      0.5,
    )
    expect(marks.map((m) => m.label)).toEqual(['экскурсия'])
  })

  it('после родов — каждые 10 недель', () => {
    expect(postpartumPathMarks(0.1).map((m) => m.label)).toEqual([
      '10 нед',
      '20 нед',
      '30 нед',
      '40 нед',
    ])
  })
})
