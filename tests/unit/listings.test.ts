import sharp from 'sharp'
import { describe, expect, it } from 'vitest'

import {
  MAX_ACTIVE_SELL_LISTINGS,
  canAddSellListing,
  hasActiveListingFilters,
  listingFilterWhere,
  listingPrice,
  listingsHref,
  parseListingInput,
  parseListingParams,
  relativeAge,
  sortListings,
} from '@/lib/listings/options'
import { ListingPhotoError, prepareListingPhoto } from '@/lib/listings/preparePhoto'

describe('фильтры доски в URL', () => {
  it('разбирает известные значения и отбрасывает мусор', () => {
    expect(parseListingParams({ tip: 'give', district: 'leninsky', cat: 'toys' })).toEqual({
      type: 'give',
      district: 'leninsky',
      category: 'toys',
    })
    expect(parseListingParams({ tip: 'free', district: 'moscow', cat: ['books', 'toys'] })).toEqual(
      { category: 'books' },
    )
  })

  it('собирает ссылку и обратно', () => {
    const f = { type: 'sell' as const, district: 'centralny' as const }
    const href = listingsHref(f)
    expect(href).toBe('/obyavleniya?tip=sell&district=centralny')
    const sp = Object.fromEntries(new URL(href, 'http://x').searchParams)
    expect(parseListingParams(sp)).toEqual(f)
    expect(listingsHref({})).toBe('/obyavleniya')
  })

  it('условия where и признак активных фильтров', () => {
    expect(listingFilterWhere({})).toEqual([])
    expect(listingFilterWhere({ type: 'give', category: 'books' })).toEqual([
      { type: { equals: 'give' } },
      { category: { equals: 'books' } },
    ])
    expect(hasActiveListingFilters({})).toBe(false)
    expect(hasActiveListingFilters({ district: 'region' })).toBe(true)
  })
})

describe('sortListings: бесплатные первыми, потом свежие', () => {
  const items = [
    { id: 'a', type: 'sell' as const, price: 500, createdAt: '2026-12-25T10:00:00Z' },
    { id: 'b', type: 'give' as const, price: null, createdAt: '2026-12-20T10:00:00Z' },
    { id: 'c', type: 'need' as const, price: null, createdAt: '2026-12-26T10:00:00Z' },
    { id: 'd', type: 'sell' as const, price: 0, createdAt: '2026-12-21T10:00:00Z' },
    { id: 'e', type: 'give' as const, price: null, createdAt: '2026-12-24T10:00:00Z' },
  ]
  it('порядок', () => {
    expect(sortListings(items).map((x) => x.id)).toEqual(['e', 'd', 'b', 'c', 'a'])
  })
  it('не мутирует вход', () => {
    const copy = [...items]
    sortListings(items)
    expect(items).toEqual(copy)
  })
})

describe('relativeAge — по календарным дням Челябинска', () => {
  const now = new Date('2026-12-26T10:00:00Z') // 15:00 в Челябинске
  it('сегодня и вчера', () => {
    expect(relativeAge('2026-12-26T01:00:00Z', now)).toBe('Сегодня')
    // 25 декабря 20:00 UTC = 26 декабря 01:00 в Челябинске — уже «сегодня»
    expect(relativeAge('2026-12-25T20:00:00Z', now)).toBe('Сегодня')
    expect(relativeAge('2026-12-25T18:00:00Z', now)).toBe('Вчера')
  })
  it('дни с правильным склонением', () => {
    expect(relativeAge('2026-12-23T10:00:00Z', now)).toBe('3 дня назад')
    expect(relativeAge('2026-12-21T10:00:00Z', now)).toBe('5 дней назад')
  })
  it('недели и больше месяца', () => {
    expect(relativeAge('2026-12-18T10:00:00Z', now)).toBe('Неделю назад')
    expect(relativeAge('2026-12-10T10:00:00Z', now)).toBe('2 недели назад')
    expect(relativeAge('2026-11-01T10:00:00Z', now)).toBe('Больше месяца назад')
  })
  it('будущее (часы сервера чуть разошлись) — «Сегодня»', () => {
    expect(relativeAge('2026-12-26T12:00:00Z', now)).toBe('Сегодня')
  })
})

describe('цена', () => {
  it('«Отдам» — бесплатно, «Продам» — сумма, остальным цены нет', () => {
    expect(listingPrice('give', null)).toBe('Бесплатно')
    expect(listingPrice('sell', 3500)?.replace(/\s/g, ' ')).toBe('3 500 ₽')
    expect(listingPrice('sell', 0)).toBe('Бесплатно')
    expect(listingPrice('need', 100)).toBeNull()
    expect(listingPrice('swap', null)).toBeNull()
  })
})

describe('лимит активных «Продам»', () => {
  const sell = (status: string) => ({ type: 'sell', status })
  it(`до ${MAX_ACTIVE_SELL_LISTINGS} активных можно`, () => {
    const mine = Array.from({ length: MAX_ACTIVE_SELL_LISTINGS - 1 }, () => sell('published'))
    expect(canAddSellListing(mine)).toBe(true)
  })
  it('десятый активный — уже нельзя; снятые и отклонённые не считаются', () => {
    const mine = [
      ...Array.from({ length: 5 }, () => sell('published')),
      ...Array.from({ length: 5 }, () => sell('pending')),
    ]
    expect(canAddSellListing(mine)).toBe(false)
    const withClosed = [
      ...mine.slice(0, 9),
      sell('closed'),
      sell('rejected'),
      sell('expired'),
      { type: 'give', status: 'published' },
    ]
    expect(canAddSellListing(withClosed)).toBe(true)
  })
})

describe('parseListingInput', () => {
  const base = {
    type: 'give',
    title: 'Отдам коврик',
    body: 'Коврик с дугами, всё целое.',
    category: 'toys',
    district: 'leninsky',
    contactKind: 'phone',
    contactValue: '8 (912) 345-67-89',
  }
  it('валидные данные: телефон приводится к одному виду, цена у «Отдам» — null', () => {
    const r = parseListingInput({ ...base, price: '500' })
    expect(r.ok).toBe(true)
    if (r.ok) {
      expect(r.data.contactValue).toBe('+7 (912) 345-67-89')
      expect(r.data.price).toBeNull()
    }
  })
  it('«Продам» без цены — ошибка, с ценой — число', () => {
    const bad = parseListingInput({ ...base, type: 'sell' })
    expect(bad.ok).toBe(false)
    if (!bad.ok) expect(bad.errors.price).toBeTruthy()
    const good = parseListingInput({ ...base, type: 'sell', price: '3 500' })
    expect(good.ok && good.data.price).toBe(3500)
  })
  it('VK приводится к ссылке, чужие сайты не принимаются', () => {
    const ok = parseListingInput({ ...base, contactKind: 'vk', contactValue: '@mama_example' })
    expect(ok.ok && ok.data.contactValue).toBe('https://vk.com/mama_example')
    const bad = parseListingInput({
      ...base,
      contactKind: 'vk',
      contactValue: 'https://evil.example/vk.com',
    })
    expect(bad.ok).toBe(false)
  })
  it('ошибки по полям', () => {
    const r = parseListingInput({
      type: 'nope',
      title: 'a',
      body: 'коротко',
      category: 'x',
      district: 'y',
      contactKind: 'phone',
      contactValue: '123',
    })
    expect(r.ok).toBe(false)
    if (!r.ok)
      expect(Object.keys(r.errors).sort()).toEqual([
        'body',
        'category',
        'contactValue',
        'district',
        'title',
        'type',
      ])
  })
})

describe('prepareListingPhoto — EXIF удаляется', () => {
  it('JPEG с EXIF (в т. ч. ориентацией) выходит без метаданных', async () => {
    const withExif = await sharp({
      create: { width: 64, height: 48, channels: 3, background: { r: 200, g: 180, b: 220 } },
    })
      .jpeg()
      .withMetadata({ orientation: 6 })
      .withExif({ IFD0: { Copyright: 'secret home address' } })
      .toBuffer()
    const before = await sharp(withExif).metadata()
    expect(before.exif).toBeDefined()
    expect(before.orientation).toBe(6)

    const out = await prepareListingPhoto(withExif, 'image/jpeg')
    const meta = await sharp(out).metadata()
    expect(meta.format).toBe('webp')
    expect(meta.exif).toBeUndefined()
    expect(meta.xmp).toBeUndefined()
    expect(meta.iptc).toBeUndefined()
    expect(meta.orientation).toBeUndefined()
    // Ориентация 6 применена поворотом: 64×48 → 48×64.
    expect([meta.width, meta.height]).toEqual([48, 64])
  })
  it('неподходящий тип и битый файл — понятные коды', async () => {
    await expect(prepareListingPhoto(Buffer.from('gif'), 'image/gif')).rejects.toMatchObject({
      code: 'bad_type',
    })
    await expect(
      prepareListingPhoto(Buffer.from('не картинка'), 'image/jpeg'),
    ).rejects.toBeInstanceOf(ListingPhotoError)
  })
})
