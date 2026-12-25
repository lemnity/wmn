import { describe, expect, it } from 'vitest'
import { getPostpartumProgress, POSTPARTUM_WEEKS } from '@/lib/pregnancy'

const d = (s: string) => new Date(`${s}T00:00:00Z`)

describe('getPostpartumProgress', () => {
  it('день родов — неделя 1, день 1', () => {
    expect(getPostpartumProgress(d('2027-05-01'), d('2027-05-01'))).toEqual({
      week: 1,
      day: 1,
      isOver: false,
    })
  })

  it('через 7 дней — неделя 2, день 1', () => {
    expect(getPostpartumProgress(d('2027-05-01'), d('2027-05-08'))).toMatchObject({ week: 2, day: 1 })
  })

  it('последний день 40-й недели — ещё не закончилось', () => {
    expect(getPostpartumProgress(d('2027-05-01'), d('2028-02-04'))).toEqual({
      week: 40,
      day: 7,
      isOver: false,
    })
  })

  it('после 40 недель — неделя 40, день 7, isOver', () => {
    expect(getPostpartumProgress(d('2027-05-01'), d('2028-03-01'))).toEqual({
      week: POSTPARTUM_WEEKS,
      day: 7,
      isOver: true,
    })
  })

  it('дата родов в будущем (ошибка ввода) — неделя 1, день 1', () => {
    expect(getPostpartumProgress(d('2027-05-10'), d('2027-05-01'))).toMatchObject({ week: 1, day: 1 })
  })

  it('время суток не влияет', () => {
    expect(
      getPostpartumProgress(new Date('2027-05-01T23:59:00Z'), new Date('2027-05-08T00:01:00Z')),
    ).toMatchObject({ week: 2, day: 1 })
  })
})
