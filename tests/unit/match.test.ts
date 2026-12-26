import { describe, expect, it } from 'vitest'
import { matchMaternities, type MatchMaternity } from '@/lib/match'
import type { WashingPeriod } from '@/lib/washing'

const m = (
  id: string,
  name: string,
  district: string,
  services: string[] = [],
  acceptsWithoutReferral = true,
): MatchMaternity => ({ id, name, district, services, acceptsWithoutReferral })

const maternities: MatchMaternity[] = [
  m('1', 'Роддом №1', 'Центральный', ['partner_birth']),
  m('2', 'Перинатальный центр', 'Курчатовский', ['partner_birth', 'rooming'], false),
  m('3', 'Роддом №3', 'Центральный', ['rooming']),
  m('4', 'Роддом №4', 'Ленинский'),
]

describe('matchMaternities', () => {
  it('без ответов — все с нулём баллов, сортировка по имени, лимит 3', () => {
    const result = matchMaternities({}, maternities, [])
    expect(result.map((r) => r.id)).toEqual(['2', '1', '3'])
    expect(result.every((r) => r.score === 0 && r.reasons.length === 0)).toBe(true)
  })

  it('начисляет баллы за район, партнёрские роды и совместное пребывание', () => {
    const result = matchMaternities(
      { district: 'Центральный', partnerBirth: true, rooming: true },
      maternities,
      [],
      10,
    )
    expect(result).toEqual([
      { id: '1', score: 5, reasons: ['в вашем районе', 'есть партнёрские роды'] },
      { id: '3', score: 5, reasons: ['в вашем районе', 'есть совместное пребывание'] },
      { id: '2', score: 4, reasons: ['есть партнёрские роды', 'есть совместное пребывание'] },
      { id: '4', score: 0, reasons: [] },
    ])
  })

  it('исключает роддома, не принимающие без направления, если направления нет', () => {
    const result = matchMaternities({ hasReferral: false }, maternities, [], 10)
    expect(result.map((r) => r.id)).not.toContain('2')
    expect(result).toHaveLength(3)
    expect(result[0]?.reasons).toContain('принимает без направления')
  })

  it('с направлением или без ответа — не исключает', () => {
    expect(matchMaternities({ hasReferral: true }, maternities, [], 10)).toHaveLength(4)
    expect(matchMaternities({}, maternities, [], 10)).toHaveLength(4)
  })

  it('штрафует за мойку в окне ПДР', () => {
    const periods: WashingPeriod[] = [
      {
        maternityId: '1',
        startsAt: new Date('2027-06-25T00:00:00Z'),
        endsAt: new Date('2027-07-05T00:00:00Z'),
      },
    ]
    const result = matchMaternities(
      { district: 'Центральный', dueDate: new Date('2027-06-30T00:00:00Z') },
      maternities,
      periods,
      10,
    )
    expect(result.find((r) => r.id === '1')).toEqual({
      id: '1',
      score: -2,
      reasons: ['в вашем районе', 'закрыт на санитарные дни около вашей даты'],
    })
    expect(result[0]?.id).toBe('3')
  })

  it('без ПДР мойка не учитывается', () => {
    const periods: WashingPeriod[] = [
      { maternityId: '1', startsAt: new Date('2027-06-25'), endsAt: new Date('2027-07-05') },
    ]
    const result = matchMaternities({}, maternities, periods, 10)
    expect(result.find((r) => r.id === '1')?.score).toBe(0)
  })

  it('детерминирован и не мутирует вход', () => {
    const copy = structuredClone(maternities)
    const reversed = [...maternities].reverse()
    const a = matchMaternities({ partnerBirth: true }, maternities, [], 10)
    const b = matchMaternities({ partnerBirth: true }, reversed, [], 10)
    expect(a).toEqual(b)
    expect(maternities).toEqual(copy)
  })

  it('уважает лимит', () => {
    expect(matchMaternities({}, maternities, [], 1)).toHaveLength(1)
    expect(matchMaternities({}, [], [])).toEqual([])
  })
})
