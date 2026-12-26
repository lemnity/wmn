import { getPayload, type Payload } from 'payload'
import config from '@/payload.config'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

// Проверяем самые чувствительные правила на живой БД:
// дневник шифруется и не виден редактору, автор не может сам опубликовать объявление,
// пользователь, созданный сервером, не становится админом.

let payload: Payload
const stamp = Date.now()
const createdUsers: (string | number)[] = []

async function makeUser(role: 'user' | 'editor', suffix: string) {
  const user = await payload.create({
    collection: 'users',
    overrideAccess: true,
    data: {
      email: `test-${suffix}-${stamp}@example.local`,
      password: `pw-${stamp}-${suffix}`,
      role,
      stage: 'pregnant',
      dueDate: new Date('2027-06-01T00:00:00Z').toISOString(),
    },
  })
  createdUsers.push(user.id)
  return user
}

describe('доступы', () => {
  beforeAll(async () => {
    payload = await getPayload({ config: await config })
  })

  afterAll(async () => {
    for (const id of createdUsers) {
      await payload.delete({ collection: 'diary-entries', where: { user: { equals: id } }, overrideAccess: true })
      await payload.delete({ collection: 'listings', where: { author: { equals: id } }, overrideAccess: true })
      await payload.delete({ collection: 'users', id, overrideAccess: true })
    }
  })

  it('пользователь, созданный сервером, не становится админом', async () => {
    const user = await makeUser('user', 'plain')
    const fresh = await payload.findByID({ collection: 'users', id: user.id, overrideAccess: true })
    expect(fresh.role).toBe('user')
  })

  it('дневник: в БД шифротекст, владелица читает текст, редактор — нет', async () => {
    const owner = await makeUser('user', 'diary')
    const editor = await makeUser('editor', 'diary-editor')
    const secret = 'Сегодня спросить врача про отёки'

    const entry = await payload.create({
      collection: 'diary-entries',
      overrideAccess: false,
      user: owner,
      data: { body: secret } as never,
    })

    const raw = await payload.db.drizzle.execute(
      `select body_encrypted from diary_entries where id = ${Number(entry.id)}` as never,
    )
    const stored = JSON.stringify(raw)
    expect(stored).not.toContain('отёки')
    expect(stored).toContain('v1.')

    const asOwner = await payload.findByID({
      collection: 'diary-entries',
      id: entry.id,
      overrideAccess: false,
      user: owner,
    })
    expect((asOwner as { body?: string }).body).toBe(secret)

    await expect(
      payload.findByID({ collection: 'diary-entries', id: entry.id, overrideAccess: false, user: editor }),
    ).rejects.toThrow()
  })

  it('объявление: автор не может сам опубликовать', async () => {
    const author = await makeUser('user', 'listing')
    const listing = await payload.create({
      collection: 'listings',
      overrideAccess: false,
      user: author,
      data: {
        type: 'give',
        category: 'books',
        title: 'Книги про первый год',
        body: 'Отдам три книги',
        district: 'centralny',
        contactKind: 'vk',
        contactValue: 'https://vk.com/id1',
      } as never,
    })
    expect(listing.status).toBe('pending')

    await expect(
      payload.update({
        collection: 'listings',
        id: listing.id,
        overrideAccess: false,
        user: author,
        data: { status: 'published' } as never,
      }),
    ).rejects.toThrow()
  })
})
