// @vitest-environment node
// jsdom подменяет Uint8Array, и file-type в Payload не распознаёт загружаемый файл — здесь нужен node.
import { readFile } from 'node:fs/promises'
import path from 'node:path'

import { getPayload, type Payload } from 'payload'
import sharp from 'sharp'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import config from '@/payload.config'
import { createListing, ListingCreateError } from '@/data/listingCreate'
import { getListingForViewer, listMyListings, listPublishedListings } from '@/data/listings'
import { MAX_ACTIVE_SELL_LISTINGS, parseListingInput } from '@/lib/listings/options'
import { prepareListingPhoto } from '@/lib/listings/preparePhoto'
import type { Listing, User } from '@/payload-types'

// Доска объявлений на живой БД: кто видит контакт (field access), что видно чужим,
// лимит «Продам», жалобы и EXIF в сохранённых фото.

let payload: Payload
const stamp = Date.now()
const createdUsers: number[] = []

async function makeUser(suffix: string): Promise<User> {
  const user = await payload.create({
    collection: 'users',
    overrideAccess: true,
    data: {
      email: `test-listing-${suffix}-${stamp}@example.local`,
      password: `pw-${stamp}-${suffix}`,
      role: 'user',
      stage: 'pregnant',
      dueDate: new Date('2027-06-01T00:00:00Z').toISOString(),
    },
  })
  createdUsers.push(user.id)
  return user
}

async function makeListing(author: User, overrides: Partial<Listing> = {}): Promise<Listing> {
  return payload.create({
    collection: 'listings',
    overrideAccess: true,
    data: {
      author: author.id,
      type: 'give',
      category: 'toys',
      title: `Тест ${stamp} (пример)`,
      body: 'Тестовое объявление для проверки прав.',
      district: 'leninsky',
      contactKind: 'phone',
      contactValue: '+7 (351) 000-00-99',
      status: 'published',
      ...overrides,
    } as never,
  })
}

let author: User
let other: User

beforeAll(async () => {
  payload = await getPayload({ config })
  author = await makeUser('author')
  other = await makeUser('other')
})

afterAll(async () => {
  // Сначала жалобы всех тестовых пользовательниц: иначе FK на объявление валит транзакцию удаления.
  const users = { in: createdUsers }
  await payload.delete({
    collection: 'listing-reports',
    where: { reporter: users },
    overrideAccess: true,
  })
  const r = await payload.delete({
    collection: 'listings',
    where: { author: users },
    overrideAccess: true,
  })
  if (r.errors.length) throw new Error(`Не удалось убрать тестовые объявления: ${r.errors.length}`)
  await payload.delete({ collection: 'media', where: { uploadedBy: users }, overrideAccess: true })
  await payload.delete({ collection: 'users', where: { id: users }, overrideAccess: true })
})

describe('видимость и контакт', () => {
  it('гость видит опубликованное без контакта, вошедшая — с контактом; email автора не отдаётся', async () => {
    const l = await makeListing(author)

    const asGuest = await getListingForViewer(String(l.id), null)
    expect(asGuest).not.toBeNull()
    expect(asGuest?.contact).toBeNull()
    expect(JSON.stringify(asGuest)).not.toContain('000-00-99')
    expect(JSON.stringify(asGuest)).not.toContain(author.email)

    // Прямо через Local API с правами гостя поле тоже не приходит.
    const raw = await payload.findByID({ collection: 'listings', id: l.id, overrideAccess: false })
    expect('contactValue' in raw ? raw.contactValue : undefined).toBeUndefined()

    const asOther = await getListingForViewer(String(l.id), other)
    expect(asOther?.contact).toEqual({ kind: 'phone', value: '+7 (351) 000-00-99' })
    expect(asOther?.isMine).toBe(false)
    expect(JSON.stringify(asOther)).not.toContain(author.email)
  })

  it('неопубликованное не видно чужим и гостю, но видно автору', async () => {
    const pending = await makeListing(author, {
      status: 'pending',
      title: `На проверке ${stamp} (пример)`,
    })
    const rejected = await makeListing(author, {
      status: 'rejected',
      title: `Отклонено ${stamp} (пример)`,
    })

    for (const l of [pending, rejected]) {
      expect(await getListingForViewer(String(l.id), null)).toBeNull()
      expect(await getListingForViewer(String(l.id), other)).toBeNull()
      const mine = await getListingForViewer(String(l.id), author)
      expect(mine?.isMine).toBe(true)
      expect(mine?.isPublic).toBe(false)
    }
    const feed = await listPublishedListings({})
    expect(feed.some((x) => x.id === String(pending.id) || x.id === String(rejected.id))).toBe(
      false,
    )
    const my = await listMyListings(author)
    expect(my.map((x) => x.status)).toEqual(expect.arrayContaining(['pending', 'rejected']))
  })

  it('истёкшее опубликованное не видно в ленте и по ссылке', async () => {
    const l = await makeListing(author, { title: `Истекло ${stamp} (пример)` })
    await payload.update({
      collection: 'listings',
      id: l.id,
      overrideAccess: true,
      data: { expiresAt: new Date(Date.now() - 60_000).toISOString() },
    })
    expect(await getListingForViewer(String(l.id), other)).toBeNull()
    expect((await listPublishedListings({})).some((x) => x.id === String(l.id))).toBe(false)
  })

  it('мусорный id — null, а не ошибка', async () => {
    expect(await getListingForViewer('abc', null)).toBeNull()
    expect(await getListingForViewer('1; drop', other)).toBeNull()
  })
})

describe('создание от имени пользовательницы', () => {
  const input = (type: 'give' | 'sell') => {
    const r = parseListingInput({
      type,
      title: 'Коляска (пример)',
      body: 'Тестовое объявление, всё целое.',
      price: type === 'sell' ? '1000' : '',
      category: 'strollers',
      district: 'centralny',
      contactKind: 'vk',
      contactValue: 'vk.com/example',
    })
    if (!r.ok) throw new Error('bad input')
    return r.data
  }

  it('статус всегда pending, фото сохраняются без EXIF', async () => {
    const jpeg = await sharp({
      create: { width: 80, height: 60, channels: 3, background: { r: 220, g: 200, b: 230 } },
    })
      .jpeg()
      .withExif({ IFD0: { Copyright: 'home geo (test)' } })
      .toBuffer()
    const photo = await prepareListingPhoto(jpeg, 'image/jpeg')
    const id = await createListing(other, input('give'), [photo])

    const doc = await payload.findByID({
      collection: 'listings',
      id,
      depth: 1,
      overrideAccess: true,
    })
    expect(doc.status).toBe('pending')
    const media = doc.photos?.[0]
    expect(media && typeof media === 'object').toBe(true)
    if (!media || typeof media !== 'object') return
    expect(media.filename).toMatch(/^listing-[0-9a-f-]+\.webp$/)

    const staticDir = payload.collections.media.config.upload.staticDir ?? 'media'
    const file = await readFile(path.resolve(staticDir, media.filename!))
    const meta = await sharp(file).metadata()
    expect(meta.exif).toBeUndefined()
    expect(meta.xmp).toBeUndefined()
  })

  it(`лимит: не больше ${MAX_ACTIVE_SELL_LISTINGS} активных «Продам»`, async () => {
    const seller = await makeUser('seller')
    for (let i = 0; i < MAX_ACTIVE_SELL_LISTINGS; i += 1) {
      await makeListing(seller, {
        type: 'sell',
        price: 100,
        status: i % 2 ? 'pending' : 'published',
      })
    }
    await expect(createListing(seller, input('sell'), [])).rejects.toBeInstanceOf(
      ListingCreateError,
    )
    // «Отдам» лимит не трогает.
    await expect(createListing(seller, input('give'), [])).resolves.toBeTypeOf('number')
    // И хук коллекции держит лимит, даже если обойти проверку в createListing.
    await expect(
      payload.create({
        collection: 'listings',
        overrideAccess: false,
        user: seller,
        data: { ...input('sell'), price: 100 } as never,
      }),
    ).rejects.toThrow()
  })
})

describe('жалобы и снятие', () => {
  it('жалобу видит только модерация; повторная от той же — отклоняется', async () => {
    const l = await makeListing(author, { title: `Жалоба ${stamp} (пример)` })
    const report = await payload.create({
      collection: 'listing-reports',
      overrideAccess: false,
      user: other,
      data: { listing: l.id, reason: 'spam' } as never,
    })
    await expect(
      payload.findByID({
        collection: 'listing-reports',
        id: report.id,
        overrideAccess: false,
        user: other,
      }),
    ).rejects.toThrow()
    await expect(
      payload.create({
        collection: 'listing-reports',
        overrideAccess: false,
        user: other,
        data: { listing: l.id, reason: 'fraud' } as never,
      }),
    ).rejects.toThrow()
  })

  it('снять может только автор', async () => {
    const l = await makeListing(author, { title: `Снять ${stamp} (пример)` })
    await expect(
      payload.update({
        collection: 'listings',
        id: l.id,
        overrideAccess: false,
        user: other,
        data: { status: 'closed' },
      }),
    ).rejects.toThrow()
    const closed = await payload.update({
      collection: 'listings',
      id: l.id,
      overrideAccess: false,
      user: author,
      data: { status: 'closed' },
    })
    expect(closed.status).toBe('closed')
    expect(await getListingForViewer(String(l.id), other)).toBeNull()
  })
})
