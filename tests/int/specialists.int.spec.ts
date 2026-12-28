import { getPayload, type Payload } from 'payload'
import config from '@/payload.config'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'

import type { Specialist, User } from '@/payload-types'

// Каталог специалистов на живой БД: кто видит контакты (field access), что не публикуется
// и кто читает заявки «Хочу в каталог».

let payload: Payload
const stamp = Date.now()
const createdUsers: number[] = []
const createdSpecialists: number[] = []
const createdApplications: number[] = []
const createdAccesses: number[] = []
const envBefore = process.env.SPECIALISTS_CONTACTS_PAID

async function makeUser(role: 'user' | 'editor', suffix: string): Promise<User> {
  const user = await payload.create({
    collection: 'users',
    overrideAccess: true,
    data: {
      email: `test-spec-${suffix}-${stamp}@example.local`,
      password: `pw-${stamp}-${suffix}`,
      role,
      stage: 'pregnant',
      dueDate: new Date('2027-06-01T00:00:00Z').toISOString(),
    },
  })
  createdUsers.push(user.id)
  return user
}

async function makeSpecialist(
  suffix: string,
  overrides: Partial<Specialist> = {},
): Promise<Specialist> {
  const doc = await payload.create({
    collection: 'specialists',
    overrideAccess: true,
    data: {
      name: `Тест ${suffix} (пример)`,
      slug: `test-${suffix}-${stamp}`,
      specializations: ['doula'],
      about: 'Тестовая карточка.',
      status: 'published',
      verifiedAt: new Date('2026-12-01T00:00:00Z').toISOString(),
      contacts: { phone: '+7 351 000-00-99', vk: null, website: null },
      ...overrides,
    },
  })
  createdSpecialists.push(doc.id)
  return doc
}

async function readAs(slug: string, user?: User) {
  const { docs } = await payload.find({
    collection: 'specialists',
    where: { slug: { equals: slug } },
    overrideAccess: false,
    ...(user ? { user } : {}),
  })
  return docs[0]
}

afterAll(async () => {
  for (const id of createdApplications) {
    await payload.delete({ collection: 'specialist-applications', id, overrideAccess: true })
  }
  for (const id of createdSpecialists) {
    await payload.delete({ collection: 'specialists', id, overrideAccess: true })
  }
  for (const id of createdAccesses) {
    await payload.delete({ collection: 'accesses', id, overrideAccess: true })
  }
  for (const id of createdUsers) {
    await payload.delete({ collection: 'users', id, overrideAccess: true })
  }
})

describe('каталог специалистов', () => {
  let published: Specialist

  beforeAll(async () => {
    payload = await getPayload({ config: await config })
    published = await makeSpecialist('pub')
  })

  afterEach(() => {
    if (envBefore === undefined) delete process.env.SPECIALISTS_CONTACTS_PAID
    else process.env.SPECIALISTS_CONTACTS_PAID = envBefore
  })

  it('гость видит карточку без контактов', async () => {
    delete process.env.SPECIALISTS_CONTACTS_PAID
    const doc = await readAs(published.slug)
    expect(doc?.name).toBe(published.name)
    expect(doc).not.toHaveProperty('contacts')
  })

  it('вошедшая без доступа — без контактов', async () => {
    delete process.env.SPECIALISTS_CONTACTS_PAID
    const user = await makeUser('user', 'noaccess')
    const doc = await readAs(published.slug, user)
    expect(doc).toBeDefined()
    expect(doc).not.toHaveProperty('contacts')
  })

  it('с действующим доступом — с контактами; с истёкшим — без', async () => {
    delete process.env.SPECIALISTS_CONTACTS_PAID
    const paid = await makeUser('user', 'paid')
    const expired = await makeUser('user', 'expired')
    const active = await payload.create({
      collection: 'accesses',
      overrideAccess: true,
      data: {
        user: paid.id,
        kind: 'pregnancy_once',
        validUntil: new Date(Date.now() + 86_400_000).toISOString(),
      },
    })
    const old = await payload.create({
      collection: 'accesses',
      overrideAccess: true,
      data: {
        user: expired.id,
        kind: 'pregnancy_once',
        validUntil: new Date(Date.now() - 86_400_000).toISOString(),
      },
    })
    createdAccesses.push(active.id, old.id)

    expect((await readAs(published.slug, paid))?.contacts?.phone).toBe('+7 351 000-00-99')
    expect(await readAs(published.slug, expired)).not.toHaveProperty('contacts')
  })

  it('при SPECIALISTS_CONTACTS_PAID=false контакты видит любая вошедшая, гость — нет', async () => {
    process.env.SPECIALISTS_CONTACTS_PAID = 'false'
    const user = await makeUser('user', 'free')
    expect((await readAs(published.slug, user))?.contacts?.phone).toBe('+7 351 000-00-99')
    expect(await readAs(published.slug)).not.toHaveProperty('contacts')
  })

  it('редактор видит контакты всегда', async () => {
    const editor = await makeUser('editor', 'ed')
    expect((await readAs(published.slug, editor))?.contacts?.phone).toBe('+7 351 000-00-99')
  })

  it('по контактам нельзя искать без доступа (нет оракула)', async () => {
    await expect(
      payload.find({
        collection: 'specialists',
        where: { 'contacts.phone': { exists: true } },
        overrideAccess: false,
      }),
    ).rejects.toThrow()
  })

  it('черновик и карточка без даты проверки не видны', async () => {
    const draft = await makeSpecialist('draft', { status: 'draft', verifiedAt: null })
    const unverified = await makeSpecialist('unverified')
    // Снимаем дату проверки в обход хуков — как если бы данные испортили напрямую в БД.
    await payload.db.updateOne({
      collection: 'specialists',
      where: { id: { equals: unverified.id } },
      data: { verifiedAt: null },
    })
    const user = await makeUser('user', 'vis')
    expect(await readAs(draft.slug)).toBeUndefined()
    expect(await readAs(draft.slug, user)).toBeUndefined()
    expect(await readAs(unverified.slug)).toBeUndefined()
  })

  it('без даты проверки документов опубликовать нельзя', async () => {
    await expect(makeSpecialist('noverify', { verifiedAt: null })).rejects.toThrow(/verifiedAt/)
    const draft = await makeSpecialist('later', { status: 'draft', verifiedAt: null })
    await expect(
      payload.update({
        collection: 'specialists',
        id: draft.id,
        overrideAccess: true,
        data: { status: 'published' },
      }),
    ).rejects.toThrow(/verifiedAt/)
  })

  it('массаж без отметки «немедицинский» не публикуется, с отметкой — да', async () => {
    await expect(makeSpecialist('massage-bad', { specializations: ['massage'] })).rejects.toThrow(
      /massageNonMedical/,
    )
    const ok = await makeSpecialist('massage-ok', {
      specializations: ['massage'],
      massageNonMedical: true,
    })
    expect(ok.status).toBe('published')
  })

  it('дату проверки ставит редактор — он и записывается в verifiedBy', async () => {
    const editor = await makeUser('editor', 'verifier')
    const draft = await makeSpecialist('verify-by', { status: 'draft', verifiedAt: null })
    const updated = await payload.update({
      collection: 'specialists',
      id: draft.id,
      overrideAccess: false,
      user: editor,
      data: { verifiedAt: new Date('2026-12-20T00:00:00Z').toISOString(), status: 'published' },
    })
    const verifiedBy =
      typeof updated.verifiedBy === 'object' ? updated.verifiedBy?.id : updated.verifiedBy
    expect(verifiedBy).toBe(editor.id)
  })

  it('пользовательница не может создать или изменить карточку', async () => {
    const user = await makeUser('user', 'writer')
    await expect(
      payload.update({
        collection: 'specialists',
        id: published.id,
        overrideAccess: false,
        user,
        data: { name: 'X' },
      }),
    ).rejects.toThrow()
  })
})

describe('заявки «Хочу в каталог»', () => {
  const ip = `203.0.113.${stamp % 250}-${stamp}`
  const context = { clientIp: ip, skipSpecialistEmails: true }

  const apply = (data: Record<string, unknown>, ctx = context) =>
    payload.create({
      collection: 'specialist-applications',
      overrideAccess: false,
      context: ctx,
      data: {
        name: 'Заявитель (пример)',
        specializations: ['doula'],
        phone: '+7 (351) 000-00-98',
        status: 'new',
        consentAt: new Date().toISOString(),
        ...data,
      } as never,
    })

  it('гость создаёт заявку; статус всегда «Новая», хэш IP вместо адреса', async () => {
    const created = await apply({ status: 'accepted' })
    createdApplications.push(created.id)
    const raw = await payload.findByID({
      collection: 'specialist-applications',
      id: created.id,
      overrideAccess: true,
    })
    expect(raw.status).toBe('new')
    expect(raw.ipHash).toMatch(/^[0-9a-f]{64}$/)
    expect(raw.ipHash).not.toContain('203.0.113')
  })

  it('без согласия заявка не принимается', async () => {
    await expect(apply({ consentAt: null })).rejects.toThrow()
  })

  it('читает только редакция', async () => {
    const user = await makeUser('user', 'reader')
    const editor = await makeUser('editor', 'reader-ed')
    await expect(
      payload.find({ collection: 'specialist-applications', overrideAccess: false }),
    ).rejects.toThrow()
    await expect(
      payload.find({ collection: 'specialist-applications', overrideAccess: false, user }),
    ).rejects.toThrow()
    const { docs } = await payload.find({
      collection: 'specialist-applications',
      overrideAccess: false,
      user: editor,
      where: { id: { in: createdApplications } },
    })
    expect(docs.length).toBe(createdApplications.length)
    expect(docs[0]).not.toHaveProperty('ipHash')
  })

  it('не больше 3 заявок в час с одного IP', async () => {
    const ctx = { clientIp: `198.51.100.1-${stamp}`, skipSpecialistEmails: true }
    for (let i = 0; i < 3; i++) {
      const doc = await apply({}, ctx)
      createdApplications.push(doc.id)
    }
    await expect(apply({}, ctx)).rejects.toThrow(/Слишком много заявок/)
  })
})
