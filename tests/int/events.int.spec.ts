import { getPayload, type Payload } from 'payload'
import config from '@/payload.config'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import type { Event, User } from '@/payload-types'

// Запись на мероприятия на живой БД: лимит мест без гонок, без дублей, платные и прошедшие закрыты,
// отмена только своей записи на будущее событие.

let payload: Payload
const stamp = Date.now()
const created = { users: [] as number[], events: [] as number[] }

async function makeUser(suffix: string): Promise<User> {
  const u = await payload.create({
    collection: 'users',
    overrideAccess: true,
    data: {
      email: `test-ev-${suffix}-${stamp}@example.local`,
      password: `pw-${stamp}-${suffix}`,
      role: 'user',
      stage: 'pregnant',
    },
  })
  created.users.push(u.id)
  return { ...u, collection: 'users' } as User
}

async function makeEvent(suffix: string, extra: Partial<Event> = {}): Promise<Event> {
  const e = await payload.create({
    collection: 'events',
    overrideAccess: true,
    data: {
      title: `Тестовая лекция ${suffix} ${stamp} (пример)`,
      type: 'lecture',
      audience: 'all',
      place: 'ул. Примерная, 1',
      price: 0,
      startsAt: new Date(Date.now() + 7 * 86_400_000).toISOString(),
      ...extra,
    },
  })
  created.events.push(e.id)
  return e
}

function register(user: User, event: Event) {
  return payload.create({
    collection: 'event-registrations',
    overrideAccess: false,
    user,
    data: { event: event.id },
  })
}

async function count(event: Event) {
  const { totalDocs } = await payload.count({
    collection: 'event-registrations',
    overrideAccess: true,
    where: { event: { equals: event.id } },
  })
  return totalDocs
}

async function expectRejected(promise: Promise<unknown>, reason: RegExp) {
  const err = await promise.then(
    () => null,
    (e: unknown) => e as { data?: { errors?: { message: string }[] }; message?: string },
  )
  expect(err, 'операция должна была завершиться ошибкой').not.toBeNull()
  const text = err?.data?.errors?.map((x) => x.message).join(' ') || err?.message || ''
  expect(text).toMatch(reason)
}

let users: User[]

describe('запись на мероприятия', () => {
  beforeAll(async () => {
    payload = await getPayload({ config: await config })
    users = []
    for (const s of ['a', 'b', 'c', 'd', 'e']) users.push(await makeUser(s))
  })

  afterAll(async () => {
    for (const id of created.events) {
      await payload.delete({
        collection: 'event-registrations',
        where: { event: { equals: id } },
        overrideAccess: true,
      })
      await payload.delete({ collection: 'events', id, overrideAccess: true })
    }
    for (const id of created.users)
      await payload.delete({ collection: 'users', id, overrideAccess: true })
  })

  it('slug собирается из названия и не повторяется', async () => {
    const a = await makeEvent('slug', { title: `Одинаковое название ${stamp}` })
    const b = await makeEvent('slug2', { title: `Одинаковое название ${stamp}` })
    expect(a.slug).toBe(`odinakovoe-nazvanie-${stamp}`)
    expect(b.slug).toBe(`odinakovoe-nazvanie-${stamp}-2`)
  })

  it('бесплатное — запись сразу, владелица проставляется сервером', async () => {
    const ev = await makeEvent('free')
    const other = users[1]
    const reg = await payload.create({
      collection: 'event-registrations',
      overrideAccess: false,
      user: users[0],
      // Попытка записать другую пользовательницу: setOwner перезапишет на текущую.
      data: { event: ev.id, user: other.id },
    })
    const owner = typeof reg.user === 'object' ? reg.user?.id : reg.user
    expect(owner).toBe(users[0].id)
  })

  it('повторная запись — отказ, в том числе при одновременных нажатиях', async () => {
    const ev = await makeEvent('dup')
    await register(users[0], ev)
    await expectRejected(register(users[0], ev), /уже записаны/)

    const ev2 = await makeEvent('dup-race')
    const results = await Promise.allSettled([
      register(users[1], ev2),
      register(users[1], ev2),
      register(users[1], ev2),
    ])
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1)
    expect(await count(ev2)).toBe(1)
  })

  it('лимит мест не превышается при одновременной записи', async () => {
    const ev = await makeEvent('race', { capacity: 2 })
    const results = await Promise.allSettled(users.map((u) => register(u, ev)))
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(2)
    expect(await count(ev)).toBe(2)
    const rejected = results.filter((r): r is PromiseRejectedResult => r.status === 'rejected')
    for (const r of rejected) {
      const msg = (r.reason as { data?: { errors?: { message: string }[] } }).data?.errors?.[0]
        ?.message
      expect(msg).toMatch(/Мест .* больше нет/)
    }
  })

  it('платное мероприятие — запись пока закрыта для пользовательницы', async () => {
    const ev = await makeEvent('paid', { price: 1500 })
    await expectRejected(register(users[0], ev), /платные мероприятия скоро откроется/)
    expect(await count(ev)).toBe(0)
  })

  it('прошедшее мероприятие — запись закрыта', async () => {
    const ev = await makeEvent('past', {
      startsAt: new Date(Date.now() - 86_400_000).toISOString(),
    })
    await expectRejected(register(users[0], ev), /уже прошло/)
  })

  it('отменить можно только свою запись, и только на будущее событие', async () => {
    const ev = await makeEvent('cancel')
    const mine = await register(users[2], ev)

    // Чужая — access не даст удалить.
    const foreign = await payload.delete({
      collection: 'event-registrations',
      where: { id: { equals: mine.id } },
      overrideAccess: false,
      user: users[3],
    })
    expect(foreign.docs).toHaveLength(0)
    expect(await count(ev)).toBe(1)

    const own = await payload.delete({
      collection: 'event-registrations',
      where: { id: { equals: mine.id } },
      overrideAccess: false,
      user: users[2],
    })
    expect(own.docs).toHaveLength(1)
    expect(await count(ev)).toBe(0)

    // Освободившееся место снова доступно.
    await register(users[2], ev)

    // Запись на прошедшее событие отменить нельзя.
    const past = await makeEvent('cancel-past', {
      startsAt: new Date(Date.now() + 86_400_000).toISOString(),
    })
    const reg = await register(users[3], past)
    await payload.update({
      collection: 'events',
      id: past.id,
      overrideAccess: true,
      data: { startsAt: new Date(Date.now() - 3_600_000).toISOString() },
    })
    const late = await payload.delete({
      collection: 'event-registrations',
      where: { id: { equals: reg.id } },
      overrideAccess: false,
      user: users[3],
    })
    expect(late.docs).toHaveLength(0)
    expect(late.errors).toHaveLength(1)
    expect(await count(past)).toBe(1)
  })

  it('пользовательница видит только свои записи', async () => {
    const { docs } = await payload.find({
      collection: 'event-registrations',
      overrideAccess: false,
      user: users[4],
      depth: 0,
    })
    for (const d of docs) expect(typeof d.user === 'object' ? d.user?.id : d.user).toBe(users[4].id)
  })
})
