import { describe, expect, it } from 'vitest'

import { homeMaternities, nearbyEvents } from '@/lib/home'

type Ev = {
  id: string
  day: string
  audience: 'all' | 'pregnancy' | 'postpartum'
  maternity?: { slug: string }
}
const ev = (id: string, day: string, extra: Partial<Ev> = {}): Ev => ({
  id,
  day,
  audience: 'all',
  ...extra,
})

describe('nearbyEvents', () => {
  const today = '2026-12-26'

  it('берёт только события на 14 дней вперёд, не больше двух', () => {
    const list = [
      ev('a', '2026-12-27'),
      ev('b', '2027-01-05'),
      ev('c', '2027-01-08'),
      ev('d', '2027-01-10'),
    ]
    expect(nearbyEvents(list, { today, phase: 'pregnancy' }).map((e) => e.id)).toEqual(['a', 'b'])
  })

  it('15-й день и дальше не попадает, 14-й попадает', () => {
    const list = [ev('a', '2027-01-09'), ev('b', '2027-01-10')]
    expect(nearbyEvents(list, { today, phase: 'pregnancy' }).map((e) => e.id)).toEqual(['a'])
  })

  it('событие своего роддома ставит первым', () => {
    const list = [
      ev('a', '2026-12-27'),
      ev('b', '2026-12-28'),
      ev('own', '2027-01-03', { maternity: { slug: 'pc' } }),
    ]
    expect(
      nearbyEvents(list, { today, phase: 'pregnancy', maternitySlug: 'pc' }).map((e) => e.id),
    ).toEqual(['own', 'a'])
  })

  it('после родов — только события с меткой «После родов»', () => {
    const list = [
      ev('a', '2026-12-27'),
      ev('p', '2026-12-28', { audience: 'postpartum' }),
      ev('b', '2026-12-29', { audience: 'pregnancy' }),
    ]
    expect(nearbyEvents(list, { today, phase: 'postpartum' }).map((e) => e.id)).toEqual(['p'])
  })

  it('в беременность события «После родов» не показывает', () => {
    const list = [
      ev('p', '2026-12-28', { audience: 'postpartum' }),
      ev('b', '2026-12-29', { audience: 'pregnancy' }),
    ]
    expect(nearbyEvents(list, { today, phase: 'pregnancy' }).map((e) => e.id)).toEqual(['b'])
  })

  it('прошедшие дни отбрасывает', () => {
    expect(nearbyEvents([ev('old', '2026-12-25')], { today, phase: 'pregnancy' })).toEqual([])
  })
})

describe('homeMaternities', () => {
  const m = (name: string, washing = false) => ({
    name,
    washingNow: washing ? { endsAt: '2027-01-05' } : undefined,
  })

  it('сначала принимающие по алфавиту, потом на мойке; не больше трёх', () => {
    const list = [
      m('Роддом № 2', true),
      m('Перинатальный центр'),
      m('Областной'),
      m('Городской', true),
      m('Роддом № 1'),
    ]
    expect(homeMaternities(list).map((x) => x.name)).toEqual([
      'Областной',
      'Перинатальный центр',
      'Роддом № 1',
    ])
  })

  it('если принимающих мало — добирает роддомами на мойке', () => {
    const list = [m('Б', true), m('А')]
    expect(homeMaternities(list).map((x) => x.name)).toEqual(['А', 'Б'])
  })
})
