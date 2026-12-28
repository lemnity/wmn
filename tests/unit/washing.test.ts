import { describe, expect, it } from 'vitest'
import {
  findWashingConflicts,
  maternitiesFreeInWindow,
  washingWarning,
  type WashingPeriod,
} from '@/lib/washing'

const d = (iso: string) => new Date(iso)
const DUE = d('2027-06-30T00:00:00Z')
// окно: 2027-06-16 … 2027-07-14

const p = (maternityId: string, start: string, end: string): WashingPeriod => ({
  maternityId,
  startsAt: d(`${start}T00:00:00Z`),
  endsAt: d(`${end}T00:00:00Z`),
})

describe('findWashingConflicts', () => {
  it('нет периодов — нет конфликтов', () => {
    expect(findWashingConflicts(DUE, [], 'a')).toEqual([])
  })

  it('период, заканчивающийся в первый день окна, — конфликт', () => {
    const period = p('a', '2027-06-01', '2027-06-16')
    expect(findWashingConflicts(DUE, [period], 'a')).toEqual([period])
  })

  it('период, начинающийся в последний день окна, — конфликт', () => {
    const period = p('a', '2027-07-14', '2027-07-30')
    expect(findWashingConflicts(DUE, [period], 'a')).toEqual([period])
  })

  it('периоды за днём до и днём после окна — не конфликт', () => {
    const periods = [p('a', '2027-06-01', '2027-06-15'), p('a', '2027-07-15', '2027-07-30')]
    expect(findWashingConflicts(DUE, periods, 'a')).toEqual([])
  })

  it('частичное пересечение и период, покрывающий окно целиком', () => {
    const partial = p('a', '2027-06-25', '2027-07-20')
    const covering = p('a', '2027-05-01', '2027-08-01')
    expect(findWashingConflicts(DUE, [partial, covering], 'a')).toEqual([partial, covering])
  })

  it('учитывает только выбранный роддом', () => {
    const other = p('b', '2027-06-25', '2027-07-05')
    expect(findWashingConflicts(DUE, [other], 'a')).toEqual([])
  })

  it('время суток в границах не важно', () => {
    const period: WashingPeriod = {
      maternityId: 'a',
      startsAt: d('2027-06-01T00:00:00Z'),
      endsAt: d('2027-06-16T00:00:00Z'),
    }
    const lateDue = d('2027-06-30T22:00:00Z')
    expect(findWashingConflicts(lateDue, [period], 'a')).toEqual([period])
  })

  it('поддерживает свой размер окна', () => {
    const period = p('a', '2027-07-05', '2027-07-10')
    expect(findWashingConflicts(DUE, [period], 'a', 3)).toEqual([])
    expect(findWashingConflicts(DUE, [period], 'a', 5)).toEqual([period])
  })
})

describe('maternitiesFreeInWindow', () => {
  it('без периодов — все роддома в исходном порядке', () => {
    expect(maternitiesFreeInWindow(DUE, [], ['c', 'a', 'b'])).toEqual(['c', 'a', 'b'])
  })

  it('исключает роддома с мойкой в окне, сохраняя порядок', () => {
    const periods = [
      p('a', '2027-06-20', '2027-06-25'),
      p('b', '2027-08-01', '2027-08-10'),
      p('d', '2027-07-14', '2027-07-20'),
    ]
    expect(maternitiesFreeInWindow(DUE, periods, ['d', 'c', 'b', 'a'])).toEqual(['c', 'b'])
  })
})

describe('washingWarning', () => {
  const TODAY = d('2027-06-01T00:00:00Z')
  const all = ['a', 'b', 'c', 'd', 'e']

  it('нет мойки в окне — null', () => {
    const periods = [p('a', '2027-08-01', '2027-08-10')]
    expect(
      washingWarning({ dueDate: DUE, today: TODAY, maternityId: 'a', periods, allMaternityIds: all }),
    ).toBeNull()
  })

  it('мойка в окне — конфликты по дате и не больше трёх альтернатив без своего роддома', () => {
    const late = p('a', '2027-07-10', '2027-07-20')
    const early = p('a', '2027-06-18', '2027-06-22')
    const periods = [late, early, p('b', '2027-06-25', '2027-07-01')]
    const res = washingWarning({
      dueDate: DUE,
      today: TODAY,
      maternityId: 'a',
      periods,
      allMaternityIds: all,
    })
    expect(res?.conflicts).toEqual([early, late])
    expect(res?.alternativeIds).toEqual(['c', 'd', 'e'])
  })

  it('свой лимит альтернатив', () => {
    const periods = [p('a', '2027-06-25', '2027-07-01')]
    const res = washingWarning({
      dueDate: DUE,
      today: TODAY,
      maternityId: 'a',
      periods,
      allMaternityIds: all,
      limit: 2,
    })
    expect(res?.alternativeIds).toEqual(['b', 'c'])
  })

  it('закончившаяся мойка не тревожит, идущая сегодня — да', () => {
    const past = p('a', '2027-06-10', '2027-06-17')
    const today = d('2027-06-18T00:00:00Z')
    expect(
      washingWarning({ dueDate: DUE, today, maternityId: 'a', periods: [past], allMaternityIds: all }),
    ).toBeNull()
    const ongoing = p('a', '2027-06-10', '2027-06-18')
    expect(
      washingWarning({ dueDate: DUE, today, maternityId: 'a', periods: [ongoing], allMaternityIds: all })
        ?.conflicts,
    ).toEqual([ongoing])
  })

  it('все роддома на мойке — альтернатив нет, но предупреждение есть', () => {
    const periods = all.map((id) => p(id, '2027-06-28', '2027-07-02'))
    const res = washingWarning({
      dueDate: DUE,
      today: TODAY,
      maternityId: 'a',
      periods,
      allMaternityIds: all,
    })
    expect(res?.conflicts).toHaveLength(1)
    expect(res?.alternativeIds).toEqual([])
  })
})
