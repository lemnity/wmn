import { getPayload, type Payload } from 'payload'
import config from '@/payload.config'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { getSpecialistSchedule, listMySpecialistBookings } from '@/data/specialistBookings'
import { deleteAccount } from '@/lib/auth/deleteAccount'
import type { Specialist, SpecialistSlot, User } from '@/payload-types'

// Онлайн-запись к специалисту на живой БД: создание, двойная запись (в том числе одновременная),
// «только свои», отмена освобождает окно, удаление аккаунта уносит записи.

let payload: Payload
const stamp = Date.now()
const created = { users: [] as number[], specialists: [] as number[], slots: [] as number[] }

async function makeUser(suffix: string, role: User['role'] = 'user'): Promise<User> {
  const u = await payload.create({
    collection: 'users',
    overrideAccess: true,
    data: {
      email: `test-book-${suffix}-${stamp}@example.local`,
      password: `pw-${stamp}-${suffix}`,
      role,
      stage: 'pregnant',
      dueDate: new Date('2027-06-01T00:00:00Z').toISOString(),
    },
  })
  created.users.push(u.id)
  return { ...u, collection: 'users' } as User
}

async function makeSlot(
  specialist: Specialist,
  inHours: number,
  extra: Partial<SpecialistSlot> = {},
) {
  const s = await payload.create({
    collection: 'specialist-slots',
    overrideAccess: true,
    data: {
      specialist: specialist.id,
      startsAt: new Date(Date.now() + inHours * 3_600_000).toISOString(),
      durationMinutes: 60,
      format: 'online',
      ...extra,
    },
  })
  created.slots.push(s.id)
  return s
}

function book(user: User, slot: SpecialistSlot, withConsent = true) {
  return payload.create({
    collection: 'specialist-bookings',
    overrideAccess: false,
    user,
    data: {
      slot: slot.id,
      name: 'Анна Тестовая',
      phone: '+79000000001',
      comment: 'Хочу обсудить первую встречу',
      status: 'new',
      ...(withConsent ? { sharingConsentAt: new Date().toISOString() } : {}),
    },
  })
}

async function expectRejected(promise: Promise<unknown>, reason: RegExp) {
  const err = await promise.then(
    () => null,
    (e: unknown) => e as { data?: { errors?: { message: string }[] }; message?: string },
  )
  expect(err, 'операция должна была завершиться ошибкой').not.toBeNull()
  expect(err?.data?.errors?.map((x) => x.message).join(' ') ?? err?.message).toMatch(reason)
}

let specialist: Specialist
let userX: User
let userY: User
let editor: User

describe('запись к специалисту', () => {
  beforeAll(async () => {
    payload = await getPayload({ config: await config })
    specialist = await payload.create({
      collection: 'specialists',
      overrideAccess: true,
      data: {
        name: `Тест записи (пример)`,
        slug: `test-book-${stamp}`,
        specializations: ['doula'],
        about: 'Тестовая карточка.',
        formats: ['online', 'visit'],
        status: 'published',
        verifiedAt: new Date('2026-12-01T00:00:00Z').toISOString(),
      },
    })
    created.specialists.push(specialist.id)
    userX = await makeUser('x')
    userY = await makeUser('y')
    editor = await makeUser('ed', 'editor')
  })

  afterAll(async () => {
    for (const id of created.slots) {
      await payload.delete({
        collection: 'specialist-bookings',
        where: { slot: { equals: id } },
        overrideAccess: true,
      })
      await payload.delete({ collection: 'specialist-slots', id, overrideAccess: true })
    }
    for (const id of created.users) {
      await payload.delete({
        collection: 'users',
        where: { id: { equals: id } },
        overrideAccess: true,
      })
    }
    for (const id of created.specialists)
      await payload.delete({ collection: 'specialists', id, overrideAccess: true })
  })

  it('создаёт запись: статус «Новая», специалист, время и формат из окна', async () => {
    const slot = await makeSlot(specialist, 48, { format: 'visit' })
    const b = await book(userX, slot)
    expect(b.status).toBe('new')
    expect(typeof b.user === 'object' ? b.user?.id : b.user).toBe(userX.id)
    expect(typeof b.specialist === 'object' ? b.specialist?.id : b.specialist).toBe(specialist.id)
    expect(b.format).toBe('visit')
    expect(b.slotAt && new Date(b.slotAt).toISOString()).toBe(new Date(slot.startsAt).toISOString())
    expect(b.sharingConsentAt).toBeTruthy()
  })

  it('пользовательница не может сразу поставить «Подтверждена»', async () => {
    const slot = await makeSlot(specialist, 49)
    const b = await payload.create({
      collection: 'specialist-bookings',
      overrideAccess: false,
      user: userX,
      data: {
        slot: slot.id,
        name: 'А',
        phone: '+79000000001',
        status: 'confirmed',
        sharingConsentAt: new Date().toISOString(),
      },
    })
    expect(b.status).toBe('new')
  })

  it('вторая запись на занятое окно отклоняется', async () => {
    const slot = await makeSlot(specialist, 50)
    await book(userX, slot)
    await expectRejected(book(userY, slot), /уже заняли/)
  })

  it('одновременные записи на одно окно: проходит ровно одна', async () => {
    const slot = await makeSlot(specialist, 51)
    const results = await Promise.allSettled([book(userX, slot), book(userY, slot)])
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1)
    const { totalDocs } = await payload.count({
      collection: 'specialist-bookings',
      where: { slot: { equals: slot.id } },
      overrideAccess: true,
    })
    expect(totalDocs).toBe(1)
  })

  it('без согласия, на прошедшее и на закрытое окно — нельзя', async () => {
    await expectRejected(book(userX, await makeSlot(specialist, 52), false), /согласие/)
    await expectRejected(book(userX, await makeSlot(specialist, -2)), /прошло/)
    await expectRejected(
      book(userX, await makeSlot(specialist, 53, { blocked: true })),
      /записи нет/,
    )
  })

  it('видит только свои записи; чужую не может отменить', async () => {
    const slot = await makeSlot(specialist, 54)
    const mine = await book(userY, slot)
    const asX = await payload.find({
      collection: 'specialist-bookings',
      where: { slot: { equals: slot.id } },
      overrideAccess: false,
      user: userX,
    })
    expect(asX.docs).toHaveLength(0)
    const asY = await payload.find({
      collection: 'specialist-bookings',
      where: { slot: { equals: slot.id } },
      overrideAccess: false,
      user: userY,
    })
    expect(asY.docs.map((d) => d.id)).toEqual([mine.id])
    const asEditor = await payload.count({
      collection: 'specialist-bookings',
      where: { slot: { equals: slot.id } },
      overrideAccess: false,
      user: editor,
    })
    expect(asEditor.totalDocs).toBe(1)

    const attempt = await payload.update({
      collection: 'specialist-bookings',
      where: { id: { equals: mine.id } },
      data: { status: 'cancelled' },
      overrideAccess: false,
      user: userX,
    })
    expect(attempt.docs).toHaveLength(0)
  })

  it('отмена: только на «Отменена», окно освобождается и видно в расписании', async () => {
    const slot = await makeSlot(specialist, 55)
    const b = await book(userX, slot)

    let schedule = await getSpecialistSchedule(specialist.id, userY)
    expect(schedule.find((s) => s.id === String(slot.id))).toMatchObject({
      taken: true,
      mine: false,
    })
    schedule = await getSpecialistSchedule(specialist.id, userX)
    expect(schedule.find((s) => s.id === String(slot.id))).toMatchObject({
      taken: false,
      mine: true,
    })

    await expectRejected(
      payload.update({
        collection: 'specialist-bookings',
        id: b.id,
        data: { status: 'confirmed' },
        overrideAccess: false,
        user: userX,
      }),
      /только отменить/,
    )
    const cancelled = await payload.update({
      collection: 'specialist-bookings',
      id: b.id,
      data: { status: 'cancelled' },
      overrideAccess: false,
      user: userX,
    })
    expect(cancelled.status).toBe('cancelled')

    schedule = await getSpecialistSchedule(specialist.id, userY)
    expect(schedule.find((s) => s.id === String(slot.id))).toMatchObject({ taken: false })
    const again = await book(userY, slot)
    expect(again.status).toBe('new')

    // Вернуть отменённую запись, когда окно уже занято, редакция не может.
    await expectRejected(
      payload.update({
        collection: 'specialist-bookings',
        id: b.id,
        data: { status: 'new' },
        overrideAccess: false,
        user: editor,
      }),
      /уже занято/,
    )

    const list = await listMySpecialistBookings(userX)
    expect(list.find((v) => v.id === String(b.id))).toMatchObject({
      status: 'cancelled',
      canCancel: false,
    })
  })

  it('формат окна — только из форматов специалиста', async () => {
    await expectRejected(makeSlot(specialist, 56, { format: 'office' }), /нет формата/)
  })

  it('удаление аккаунта удаляет записи к специалистам', async () => {
    const gone = await makeUser('gone')
    const slot = await makeSlot(specialist, 57)
    const b = await book(gone, slot)
    await deleteAccount(payload, gone.id)
    const left = await payload.count({
      collection: 'specialist-bookings',
      where: { id: { equals: b.id } },
      overrideAccess: true,
    })
    expect(left.totalDocs).toBe(0)
  })
})
