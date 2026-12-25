import { getPayload, type Payload } from 'payload'
import config from '@/payload.config'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import type { Excursion, Maternity, User } from '@/payload-types'

// Запись на экскурсию на живой БД: доступы персонала и пользовательниц, вместимость,
// двойная запись, отмена и письма. sendEmail перехвачен — проверяем, кому и что ушло.

let payload: Payload
const stamp = Date.now()
const created = {
  users: [] as number[],
  maternities: [] as number[],
  excursions: [] as number[],
}

type SentEmail = { to: string; subject: string; text: string; html: string }
let sent: SentEmail[] = []

const FORBIDDEN_IN_SUBJECT = /беремен|роды|родов/i

async function makeMaternity(suffix: string): Promise<Maternity> {
  const m = await payload.create({
    collection: 'maternities',
    overrideAccess: true,
    data: {
      name: `Тестовый роддом ${suffix} (пример)`,
      slug: `test-exc-${suffix}-${stamp}`,
      address: 'ул. Примерная, 1',
      district: 'kalininsky',
    },
  })
  created.maternities.push(m.id)
  return m
}

async function makeUser(
  suffix: string,
  extra: Partial<Pick<User, 'role' | 'maternity'>> = {},
): Promise<User> {
  const u = await payload.create({
    collection: 'users',
    overrideAccess: true,
    data: {
      email: `test-exc-${suffix}-${stamp}@example.local`,
      password: `pw-${stamp}-${suffix}`,
      role: 'user',
      stage: 'pregnant',
      dueDate: new Date('2027-06-01T00:00:00Z').toISOString(),
      ...extra,
    },
  })
  created.users.push(u.id)
  // Как req.user в настоящем запросе: с именем коллекции.
  return { ...u, collection: 'users' } as User
}

async function makeExcursion(
  maternity: Maternity,
  capacity: number,
  inDays: number,
): Promise<Excursion> {
  const e = await payload.create({
    collection: 'excursions',
    overrideAccess: true,
    data: {
      maternity: maternity.id,
      startsAt: new Date(Date.now() + inDays * 86_400_000).toISOString(),
      capacity,
    },
  })
  created.excursions.push(e.id)
  return e
}

function request(user: User, excursion: Excursion, name = 'Анна', withConsent = true) {
  return payload.create({
    collection: 'excursion-requests',
    overrideAccess: false,
    user,
    data: {
      excursion: excursion.id,
      name,
      phone: '+7 (900) 000-00-01',
      status: 'new',
      ...(withConsent ? { sharingConsentAt: new Date().toISOString() } : {}),
    },
  })
}

/** ValidationError Payload в message пишет общий текст, конкретная причина — в data.errors. */
async function expectRejected(promise: Promise<unknown>, reason: RegExp) {
  const err = await promise.then(
    () => null,
    (e: unknown) => e as { data?: { errors?: { message: string }[] } },
  )
  expect(err, 'операция должна была завершиться ошибкой').not.toBeNull()
  expect(err?.data?.errors?.map((x) => x.message).join(' ')).toMatch(reason)
}

let roddomA: Maternity
let roddomB: Maternity
let staffA: User
let staffB: User
let userX: User
let userY: User
let userZ: User
let slot: Excursion

describe('запись на экскурсию', () => {
  beforeAll(async () => {
    payload = await getPayload({ config: await config })
    vi.spyOn(payload, 'sendEmail').mockImplementation(async (message) => {
      sent.push(message as SentEmail)
      return undefined
    })

    roddomA = await makeMaternity('a')
    roddomB = await makeMaternity('b')
    staffA = await makeUser('staff-a', { role: 'maternity_staff', maternity: roddomA.id })
    staffB = await makeUser('staff-b', { role: 'maternity_staff', maternity: roddomB.id })
    userX = await makeUser('x')
    userY = await makeUser('y')
    userZ = await makeUser('z')
    slot = await makeExcursion(roddomA, 2, 7)
  })

  beforeEach(() => {
    sent = []
  })

  afterAll(async () => {
    vi.restoreAllMocks()
    for (const id of created.excursions) {
      await payload.delete({
        collection: 'excursion-requests',
        where: { excursion: { equals: id } },
        overrideAccess: true,
      })
      await payload.delete({ collection: 'excursions', id, overrideAccess: true })
    }
    for (const id of created.users)
      await payload.delete({ collection: 'users', id, overrideAccess: true })
    for (const id of created.maternities)
      await payload.delete({ collection: 'maternities', id, overrideAccess: true })
  })

  it('пользовательница создаёт заявку: статус «Новая», роддом и дата слота подставлены', async () => {
    const r = await request(userX, slot, 'Анна Тестовая')
    expect(r.status).toBe('new')
    expect(typeof r.user === 'object' ? r.user?.id : r.user).toBe(userX.id)
    expect(typeof r.maternity === 'object' ? r.maternity?.id : r.maternity).toBe(roddomA.id)
    expect(r.slotAt && new Date(r.slotAt).toISOString()).toBe(new Date(slot.startsAt).toISOString())
    expect(r.sharingConsentAt).toBeTruthy()
  })

  it('роддому ушло письмо: только имя, телефон, слот и ссылка; тема нейтральная', async () => {
    const r = await request(userY, slot, 'Мария Тестовая')
    expect(sent).toHaveLength(1)
    const [mail] = sent
    expect(mail.to).toBe(staffA.email)
    expect(mail.text).toContain('Мария Тестовая')
    expect(mail.text).toContain('+7 (900) 000-00-01')
    expect(mail.text).toContain(`/admin/collections/excursion-requests/${r.id}`)
    // rules.md 2.4: ни email, ни ПДР пользовательницы
    expect(mail.text).not.toContain(userY.email)
    expect(mail.html).not.toContain(userY.email)
    expect(mail.text).not.toMatch(/ПДР|2027-06-01/)
    expect(mail.subject).not.toMatch(FORBIDDEN_IN_SUBJECT)
    // Сотрудник чужого роддома письмо не получил
    expect(sent.some((m) => m.to === staffB.email)).toBe(false)
  })

  it('слот на 2 места заполнен — третья заявка отклоняется', async () => {
    await expectRejected(request(userZ, slot), /мест нет/)
    expect(sent).toHaveLength(0)
  })

  it('повторная запись на тот же слот отклоняется', async () => {
    const other = await makeExcursion(roddomA, 10, 8)
    await request(userZ, other)
    await expectRejected(request(userZ, other), /уже записаны/)
  })

  it('без согласия на передачу данных роддому заявка не создаётся', async () => {
    const other = await makeExcursion(roddomA, 10, 9)
    await expectRejected(request(userX, other, 'Анна', false), /согласие/)
  })

  it('на прошедший слот записаться нельзя', async () => {
    const past = await makeExcursion(roddomA, 10, -1)
    await expectRejected(request(userX, past), /прошла/)
  })

  it('сотрудник своего роддома видит заявки, чужого — нет; пользовательница видит только свои', async () => {
    const where = { excursion: { equals: slot.id } }
    const asStaffA = await payload.find({
      collection: 'excursion-requests',
      where,
      overrideAccess: false,
      user: staffA,
    })
    expect(asStaffA.totalDocs).toBe(2)

    const asStaffB = await payload.find({
      collection: 'excursion-requests',
      where,
      overrideAccess: false,
      user: staffB,
    })
    expect(asStaffB.totalDocs).toBe(0)

    const asY = await payload.find({
      collection: 'excursion-requests',
      where,
      overrideAccess: false,
      user: userY,
    })
    expect(asY.totalDocs).toBe(1)
    expect(asY.docs[0].name).toBe('Мария Тестовая')

    const asZ = await payload.find({
      collection: 'excursion-requests',
      where,
      overrideAccess: false,
      user: userZ,
    })
    expect(asZ.totalDocs).toBe(0)
  })

  it('сотрудник подтверждает заявку — пользовательнице уходит письмо без «беременность/роды» в теме', async () => {
    const { docs } = await payload.find({
      collection: 'excursion-requests',
      where: { and: [{ excursion: { equals: slot.id } }, { user: { equals: userX.id } }] },
      overrideAccess: true,
    })
    const updated = await payload.update({
      collection: 'excursion-requests',
      id: docs[0].id,
      data: { status: 'confirmed', staffComment: 'Возьмите сменную обувь' },
      overrideAccess: false,
      user: staffA,
    })
    expect(updated.status).toBe('confirmed')
    expect(sent).toHaveLength(1)
    expect(sent[0].to).toBe(userX.email)
    expect(sent[0].subject).toMatch(/подтверждена/)
    expect(sent[0].subject).not.toMatch(FORBIDDEN_IN_SUBJECT)
    expect(sent[0].text).toContain('Возьмите сменную обувь')
  })

  it('сотрудник чужого роддома и пользовательница не могут менять статус', async () => {
    const { docs } = await payload.find({
      collection: 'excursion-requests',
      where: { and: [{ excursion: { equals: slot.id } }, { user: { equals: userY.id } }] },
      overrideAccess: true,
    })
    const id = docs[0].id
    await expect(
      payload.update({
        collection: 'excursion-requests',
        id,
        data: { status: 'confirmed' },
        overrideAccess: false,
        user: staffB,
      }),
    ).rejects.toThrow()
    await expect(
      payload.update({
        collection: 'excursion-requests',
        id,
        data: { status: 'confirmed' },
        overrideAccess: false,
        user: userY,
      }),
    ).rejects.toThrow()
  })

  it('отмена: своя новая — можно, подтверждённая и чужая — нельзя; место освобождается', async () => {
    const own = await payload.find({
      collection: 'excursion-requests',
      where: { and: [{ excursion: { equals: slot.id } }, { user: { equals: userY.id } }] },
      overrideAccess: true,
    })
    const confirmed = await payload.find({
      collection: 'excursion-requests',
      where: { and: [{ excursion: { equals: slot.id } }, { user: { equals: userX.id } }] },
      overrideAccess: true,
    })

    // Чужую не удалить
    const foreign = await payload.delete({
      collection: 'excursion-requests',
      where: { id: { equals: own.docs[0].id } },
      overrideAccess: false,
      user: userZ,
    })
    expect(foreign.docs).toHaveLength(0)

    // Свою подтверждённую не удалить
    const mineConfirmed = await payload.delete({
      collection: 'excursion-requests',
      where: { id: { equals: confirmed.docs[0].id } },
      overrideAccess: false,
      user: userX,
    })
    expect(mineConfirmed.docs).toHaveLength(0)

    // Свою новую — можно
    const mine = await payload.delete({
      collection: 'excursion-requests',
      where: { id: { equals: own.docs[0].id } },
      overrideAccess: false,
      user: userY,
    })
    expect(mine.docs).toHaveLength(1)

    // Место освободилось — теперь Z может записаться
    const r = await request(userZ, slot)
    expect(r.status).toBe('new')
  })

  it('отклонённая заявка не занимает место, а вернуть её при полном слоте нельзя', async () => {
    const { docs } = await payload.find({
      collection: 'excursion-requests',
      where: { and: [{ excursion: { equals: slot.id } }, { user: { equals: userZ.id } }] },
      overrideAccess: true,
    })
    await payload.update({
      collection: 'excursion-requests',
      id: docs[0].id,
      data: { status: 'rejected', staffComment: 'Группа уже собрана' },
      overrideAccess: false,
      user: staffA,
    })
    expect(sent.at(-1)?.to).toBe(userZ.email)
    expect(sent.at(-1)?.subject).not.toMatch(FORBIDDEN_IN_SUBJECT)
    expect(sent.at(-1)?.text).toContain('Группа уже собрана')

    // Освободившееся место занимает Y
    await request(userY, slot)
    await expectRejected(
      payload.update({
        collection: 'excursion-requests',
        id: docs[0].id,
        data: { status: 'confirmed' },
        overrideAccess: false,
        user: staffA,
      }),
      /мест уже нет/,
    )
  })

  it('параллельные заявки на последнее место: проходит ровно одна', async () => {
    const tight = await makeExcursion(roddomB, 1, 10)
    const results = await Promise.allSettled([
      request(userX, tight),
      request(userY, tight),
      request(userZ, tight),
    ])
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1)
    const { totalDocs } = await payload.count({
      collection: 'excursion-requests',
      where: { excursion: { equals: tight.id } },
      overrideAccess: true,
    })
    expect(totalDocs).toBe(1)
  })
})
