import { describe, expect, it } from 'vitest'

import {
  eventsHref,
  groupByPeriod,
  hasActiveEventFilters,
  matchesEventFilters,
  parseEventParams,
  registrationBlock,
  seatsLeft,
  slugify,
  visibleForStage,
} from '@/lib/events'

const NOW = new Date('2027-01-10T07:00:00Z')
const future = '2027-01-20T13:00:00Z'

describe('seatsLeft', () => {
  it('без лимита — null', () => {
    expect(seatsLeft(null, 5)).toBeNull()
    expect(seatsLeft(undefined, 0)).toBeNull()
    expect(seatsLeft(0, 0)).toBeNull()
  })
  it('считает остаток', () => expect(seatsLeft(10, 3)).toBe(7))
  it('не уходит в минус, если записей больше мест', () => expect(seatsLeft(2, 5)).toBe(0))
})

describe('registrationBlock', () => {
  const base = { startsAt: future, price: 0, capacity: 10, taken: 0, alreadyRegistered: false }

  it('бесплатное с местами — можно', () => expect(registrationBlock(base, NOW)).toBeNull())
  it('без лимита мест — можно', () =>
    expect(registrationBlock({ ...base, capacity: null, taken: 1000 }, NOW)).toBeNull())
  it('последнее место ещё свободно', () =>
    expect(registrationBlock({ ...base, capacity: 3, taken: 2 }, NOW)).toBeNull())
  it('мест нет', () =>
    expect(registrationBlock({ ...base, capacity: 3, taken: 3 }, NOW)).toBe('full'))
  it('прошедшее — нельзя, даже если места есть', () =>
    expect(registrationBlock({ ...base, startsAt: '2027-01-10T06:59:00Z' }, NOW)).toBe('past'))
  it('уже записана — важнее, чем «мест нет»', () =>
    expect(
      registrationBlock({ ...base, capacity: 1, taken: 1, alreadyRegistered: true }, NOW),
    ).toBe('already'))
  it('платное — запись пока закрыта', () =>
    expect(registrationBlock({ ...base, price: 1500 }, NOW)).toBe('paid'))
})

describe('фильтры афиши', () => {
  it('разбирает и отбрасывает мусор', () => {
    expect(parseEventParams({ tip: 'lecture', cena: 'free', mesta: '1', onlain: '1' })).toEqual({
      type: 'lecture',
      price: 'free',
      seats: true,
      online: true,
    })
    expect(parseEventParams({ tip: 'drop table', cena: 'gratis', mesta: 'yes' })).toEqual({})
    expect(parseEventParams({ tip: ['course', 'lecture'] })).toEqual({ type: 'course' })
  })

  it('href туда и обратно', () => {
    const f = { type: 'course' as const, price: 'paid' as const, seats: true }
    expect(eventsHref({})).toBe('/sobytiya')
    const href = eventsHref(f)
    const params = Object.fromEntries(new URL(href, 'http://x').searchParams)
    expect(parseEventParams(params)).toEqual(f)
    expect(hasActiveEventFilters({})).toBe(false)
    expect(hasActiveEventFilters(f)).toBe(true)
  })

  const free = { type: 'lecture', price: 0, isOnline: false, seatsLeft: 5 }
  const paidFull = { type: 'forum', price: 1500, isOnline: true, seatsLeft: 0 }
  const unlimited = { type: 'webinar', price: 0, isOnline: true, seatsLeft: null }

  it('бесплатно / платно', () => {
    expect(matchesEventFilters(free, { price: 'free' })).toBe(true)
    expect(matchesEventFilters(paidFull, { price: 'free' })).toBe(false)
    expect(matchesEventFilters(paidFull, { price: 'paid' })).toBe(true)
  })
  it('свободные места: без лимита считается свободным', () => {
    expect(matchesEventFilters(paidFull, { seats: true })).toBe(false)
    expect(matchesEventFilters(unlimited, { seats: true })).toBe(true)
  })
  it('тип и онлайн', () => {
    expect(matchesEventFilters(free, { type: 'lecture' })).toBe(true)
    expect(matchesEventFilters(free, { type: 'course' })).toBe(false)
    expect(matchesEventFilters(free, { online: true })).toBe(false)
    expect(matchesEventFilters(unlimited, { online: true, type: 'webinar' })).toBe(true)
  })
})

describe('visibleForStage', () => {
  it('после родов не видит подготовку к родам', () => {
    expect(visibleForStage('pregnancy', 'postpartum')).toBe(false)
    expect(visibleForStage('all', 'postpartum')).toBe(true)
    expect(visibleForStage('postpartum', 'postpartum')).toBe(true)
  })
  it('беременность не видит послеродовые', () =>
    expect(visibleForStage('postpartum', 'pregnant')).toBe(false))
  it('гость видит всё', () => expect(visibleForStage('pregnancy', null)).toBe(true))
})

describe('groupByPeriod', () => {
  it('«Эта неделя» — сегодня и 6 дней вперёд, дальше по месяцам, другой год с годом', () => {
    const groups = groupByPeriod(
      [
        { day: '2027-01-10' },
        { day: '2027-01-16' },
        { day: '2027-01-17' },
        { day: '2027-02-01' },
        { day: '2028-01-05' },
      ],
      '2027-01-10',
    )
    expect(groups.map((g) => [g.title, g.items.length])).toEqual([
      ['Эта неделя', 2],
      ['Январь', 1],
      ['Февраль', 1],
      ['Январь 2028', 1],
    ])
  })
  it('пустой список — пустые группы', () => expect(groupByPeriod([], '2027-01-10')).toEqual([]))
})

describe('slugify', () => {
  it('транслит, кавычки и скобки', () =>
    expect(slugify('Лекция «Как выбрать роддом» (пример)')).toBe(
      'lekciya-kak-vybrat-roddom-primer',
    ))
  it('ё, щ, мягкий знак, цифры', () =>
    expect(slugify('Ёжик щётка Сеть 2027')).toBe('ezhik-schetka-set-2027'))
  it('не длиннее 80 и без висящего дефиса', () => {
    const s = slugify('Очень длинное название '.repeat(10))
    expect(s.length).toBeLessThanOrEqual(80)
    expect(s.endsWith('-')).toBe(false)
  })
})
