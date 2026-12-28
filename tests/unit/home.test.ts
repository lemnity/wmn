import { describe, expect, it } from 'vitest'

import { homeDays, homeMaternities, maternityStatus, nearbyEvents } from '@/lib/home'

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

describe('homeDays', () => {
  const event = (id: string, day: string, time = '11:00') => ({
    id,
    slug: `s-${id}`,
    title: `Событие ${id}`,
    day,
    startsAt: `${day}T${time}:00+05:00`,
    price: 0,
  })
  const rec = (kind: string, day: string, href = '/kabinet/zapisi', time = '10:00') => ({
    kind,
    title: `Запись ${kind}`,
    day,
    startsAt: `${day}T${time}:00+05:00`,
    href,
  })

  it('смешивает события и свои записи по времени', () => {
    const list = homeDays(
      [event('a', '2026-12-29'), event('b', '2027-01-03')],
      [rec('excursion', '2026-12-30'), rec('specialist', '2026-12-28')],
    )
    expect(list.map((i) => [i.day, i.mine])).toEqual([
      ['2026-12-28', true],
      ['2026-12-29', false],
      ['2026-12-30', true],
      ['2027-01-03', false],
    ])
  })

  it('событие, на которое уже записана, показывает одной строкой — своей', () => {
    const list = homeDays([event('a', '2026-12-29')], [rec('event', '2026-12-29', '/sobytiya/s-a')])
    expect(list).toHaveLength(1)
    expect(list[0].mine).toBe(true)
  })

  it('своих записей не больше трёх', () => {
    const recs = ['01', '02', '03', '04'].map((d) => rec('specialist', `2027-01-${d}`))
    expect(homeDays([], recs).filter((i) => i.mine)).toHaveLength(3)
  })
})

describe('maternityStatus', () => {
  const base = {
    washingToday: null,
    nextWashing: null,
    nearDue: [],
    known: true,
    formatRange: (a: string, b: string) => `${a}..${b}`,
    formatDay: (d: string) => d,
  }

  it('без санитарных дней — просто «сегодня принимает»', () => {
    expect(maternityStatus(base)).toBe('Сегодня принимает')
  })

  it('санитарные дни на её дату не прячет за «сегодня принимает»', () => {
    const s = maternityStatus({
      ...base,
      nearDue: [{ startsAt: '2027-04-12', endsAt: '2027-04-25' }],
    })
    expect(s).toBe('Сегодня принимает. Санитарные дни 2027-04-12..2027-04-25, рядом с вашей датой')
  })

  it('идут санитарные дни — так и пишет', () => {
    expect(
      maternityStatus({ ...base, washingToday: { startsAt: '2026-12-20', endsAt: '2027-01-05' } }),
    ).toBe('Сейчас санитарные дни, до 2027-01-05')
  })

  it('без данных таймлайна не обещает, что принимает', () => {
    expect(maternityStatus({ ...base, known: false })).toBe('Мой роддом')
  })
})
