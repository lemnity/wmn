import { describe, expect, it } from 'vitest'
import { findWashingConflicts, maternitiesFreeInWindow, type WashingPeriod } from '@/lib/washing'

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
