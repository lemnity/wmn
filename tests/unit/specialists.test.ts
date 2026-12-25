import { describe, expect, it } from 'vitest'

import { canSeeContacts, contactsPaidFromEnv, contactsGate } from '@/lib/specialists/access'
import {
  APPLICATION_LIMIT_PER_HOUR,
  checkApplicationRateLimit,
  validateApplicationInput,
} from '@/lib/specialists/application'
import {
  hasActiveSpecialistFilters,
  parseSpecialistParams,
  quietFilters,
  specialistsHref,
  specialistWhere,
} from '@/lib/specialists/filters'
import { publicationErrors } from '@/lib/specialists/publish'
import {
  isSpecialization,
  primarySpecialization,
  SPECIALIZATIONS,
  specializationLabel,
} from '@/lib/specialists/specializations'
import { normalizeVk, normalizeWebsite, telHref } from '@/lib/specialists/contacts'

const guest = { loggedIn: false, isEditor: false, hasAccess: false }
const user = { loggedIn: true, isEditor: false, hasAccess: false }
const paidUser = { loggedIn: true, isEditor: false, hasAccess: true }
const editor = { loggedIn: true, isEditor: true, hasAccess: false }

describe('contactsPaidFromEnv', () => {
  it('по умолчанию контакты платные', () => {
    expect(contactsPaidFromEnv(undefined)).toBe(true)
    expect(contactsPaidFromEnv('')).toBe(true)
    expect(contactsPaidFromEnv('true')).toBe(true)
    expect(contactsPaidFromEnv('yes')).toBe(true)
  })
  it('только явное false открывает контакты вошедшим', () => {
    expect(contactsPaidFromEnv('false')).toBe(false)
    expect(contactsPaidFromEnv(' FALSE ')).toBe(false)
    expect(contactsPaidFromEnv('0')).toBe(false)
  })
})

describe('canSeeContacts', () => {
  it('платный режим: только с доступом, редактор — всегда', () => {
    expect(canSeeContacts(guest, true)).toBe(false)
    expect(canSeeContacts(user, true)).toBe(false)
    expect(canSeeContacts(paidUser, true)).toBe(true)
    expect(canSeeContacts(editor, true)).toBe(true)
  })
  it('бесплатный режим: все вошедшие, гость — нет', () => {
    expect(canSeeContacts(guest, false)).toBe(false)
    expect(canSeeContacts(user, false)).toBe(true)
    expect(canSeeContacts(editor, false)).toBe(true)
  })
  it('доступ без входа не считается (некорректное состояние)', () => {
    expect(canSeeContacts({ loggedIn: false, isEditor: false, hasAccess: true }, true)).toBe(false)
  })
})

describe('contactsGate', () => {
  it('что показать вместо контактов', () => {
    expect(contactsGate(paidUser, true)).toBe('open')
    expect(contactsGate(guest, true)).toBe('login')
    expect(contactsGate(guest, false)).toBe('login')
    expect(contactsGate(user, true)).toBe('paywall')
    expect(contactsGate(user, false)).toBe('open')
  })
})

describe('specializations', () => {
  it('шесть направлений с эмодзи без красных', () => {
    expect(SPECIALIZATIONS.map((s) => s.value)).toEqual([
      'doula',
      'breastfeeding',
      'psychologist',
      'nanny',
      'sleep',
      'massage',
    ])
    for (const s of SPECIALIZATIONS) expect(['❤️', '♥️', '🔴']).not.toContain(s.emoji)
  })
  it('подписи и проверка значения', () => {
    expect(specializationLabel('breastfeeding')).toBe('Консультант по грудному вскармливанию')
    expect(specializationLabel('unknown')).toBe('unknown')
    expect(isSpecialization('doula')).toBe(true)
    expect(isSpecialization('psychotherapist')).toBe(false)
  })
  it('главное направление — выбранное в фильтре, иначе первое', () => {
    expect(primarySpecialization(['doula', 'massage'], 'massage')).toBe('massage')
    expect(primarySpecialization(['doula', 'massage'])).toBe('doula')
    expect(primarySpecialization([], undefined)).toBeNull()
  })
})

describe('filters', () => {
  it('разбирает searchParams и отбрасывает мусор', () => {
    expect(
      parseSpecialistParams({
        spec: 'doula',
        district: 'leninsky',
        format: ['visit', 'online', 'x'],
      }),
    ).toEqual({ spec: 'doula', district: 'leninsky', formats: ['visit', 'online'] })
    expect(parseSpecialistParams({ spec: 'psychotherapist', district: 'moscow' })).toEqual({})
    expect(parseSpecialistParams({ spec: ['nanny', 'doula'] })).toEqual({ spec: 'nanny' })
  })
  it('строит одинаковый URL для одинаковых фильтров', () => {
    expect(specialistsHref({})).toBe('/specialisty')
    expect(specialistsHref({ spec: 'sleep', formats: ['online', 'visit', 'online'] })).toBe(
      '/specialisty?spec=sleep&format=online&format=visit',
    )
    const f = parseSpecialistParams({ spec: 'doula', district: 'centralny', format: 'visit' })
    expect(specialistsHref(f)).toBe('/specialisty?spec=doula&district=centralny&format=visit')
  })
  it('активные фильтры', () => {
    expect(hasActiveSpecialistFilters({})).toBe(false)
    expect(hasActiveSpecialistFilters({ formats: [] })).toBe(false)
    expect(hasActiveSpecialistFilters({ district: 'leninsky' })).toBe(true)
  })
  it('условие для БД', () => {
    expect(specialistWhere({})).toEqual({})
    expect(
      specialistWhere({ spec: 'doula', district: 'leninsky', formats: ['visit', 'office'] }),
    ).toEqual({
      and: [
        { specializations: { in: ['doula'] } },
        { districts: { in: ['leninsky'] } },
        { formats: { in: ['visit'] } },
        { formats: { in: ['office'] } },
      ],
    })
  })
  it('онлайн-специалист подходит любому району', () => {
    expect(specialistWhere({ district: 'leninsky' })).toEqual({
      and: [{ districts: { in: ['leninsky'] } }],
    })
    expect(specialistWhere({ district: 'leninsky', formats: ['online'] })).toEqual({
      and: [{ formats: { in: ['online'] } }],
    })
  })
  it('тихий режим: только психологи', () => {
    expect(quietFilters({ spec: 'doula', district: 'leninsky' })).toEqual({
      spec: 'psychologist',
      district: 'leninsky',
    })
    expect(quietFilters({})).toEqual({ spec: 'psychologist' })
  })
})

describe('publicationErrors', () => {
  const base = {
    status: 'published',
    verifiedAt: '2026-12-01T00:00:00.000Z',
    specializations: ['doula'],
    massageNonMedical: false,
  }
  it('опубликованный проверенный специалист — без ошибок', () => {
    expect(publicationErrors(base)).toEqual([])
  })
  it('без даты проверки документов не публикуется', () => {
    expect(publicationErrors({ ...base, verifiedAt: null })).toEqual([
      { path: 'verifiedAt', message: expect.stringContaining('проверки документов') },
    ])
  })
  it('массаж — только с отметкой о немедицинском массаже', () => {
    const errors = publicationErrors({ ...base, specializations: ['massage'] })
    expect(errors).toHaveLength(1)
    expect(errors[0].path).toBe('massageNonMedical')
    expect(
      publicationErrors({ ...base, specializations: ['massage'], massageNonMedical: true }),
    ).toEqual([])
  })
  it('черновик можно сохранить без проверки', () => {
    expect(
      publicationErrors({
        ...base,
        status: 'draft',
        verifiedAt: null,
        specializations: ['massage'],
      }),
    ).toEqual([])
  })
  it('нужно хотя бы одно направление', () => {
    expect(publicationErrors({ ...base, specializations: [] })[0].path).toBe('specializations')
  })
})

describe('checkApplicationRateLimit', () => {
  const now = new Date('2026-12-26T10:00:00Z')
  const minutesAgo = (m: number) => new Date(now.getTime() - m * 60_000)
  it(`пропускает до ${APPLICATION_LIMIT_PER_HOUR} заявок в час`, () => {
    expect(checkApplicationRateLimit([], now)).toEqual({ allowed: true })
    expect(checkApplicationRateLimit([minutesAgo(5), minutesAgo(10)], now)).toEqual({
      allowed: true,
    })
  })
  it('четвёртая за час — отказ с временем ожидания', () => {
    const r = checkApplicationRateLimit([minutesAgo(50), minutesAgo(5), minutesAgo(1)], now)
    expect(r).toEqual({ allowed: false, retryAfterSec: 10 * 60 })
  })
  it('старые заявки не считаются', () => {
    expect(
      checkApplicationRateLimit([minutesAgo(61), minutesAgo(70), minutesAgo(90)], now),
    ).toEqual({
      allowed: true,
    })
  })
})

describe('validateApplicationInput', () => {
  const ok = {
    name: 'Ирина',
    specializations: ['doula'],
    phone: '8 912 345 67 89',
    email: '',
    about: 'Доула, сопровождаю роды 5 лет.',
    consent: true,
  }
  it('нормализует телефон и email', () => {
    const r = validateApplicationInput({ ...ok, email: ' Irina@Example.local ' })
    expect(r.errors).toEqual({})
    expect(r.value).toMatchObject({ phone: '+7 (912) 345-67-89', email: 'irina@example.local' })
  })
  it('нужен хотя бы один способ связи', () => {
    const r = validateApplicationInput({ ...ok, phone: '', email: '' })
    expect(r.errors.phone).toBeTruthy()
    expect(r.value).toBeNull()
  })
  it('проверяет формат телефона и email', () => {
    expect(validateApplicationInput({ ...ok, phone: '123' }).errors.phone).toBeTruthy()
    expect(
      validateApplicationInput({ ...ok, phone: '', email: 'not-email' }).errors.email,
    ).toBeTruthy()
  })
  it('имя, направление, согласие обязательны; неизвестные направления отбрасываются', () => {
    const r = validateApplicationInput({ ...ok, name: ' ', specializations: ['x'], consent: false })
    expect(Object.keys(r.errors).sort()).toEqual(['consent', 'name', 'specializations'])
  })
  it('ограничивает длину текста', () => {
    expect(validateApplicationInput({ ...ok, about: 'а'.repeat(3001) }).errors.about).toBeTruthy()
  })
})

describe('contacts', () => {
  it('tel: из любого вида номера', () => {
    expect(telHref('+7 351 000-00-01')).toBe('tel:+73510000001')
    expect(telHref('8 (351) 000-00-01')).toBe('tel:+73510000001')
    expect(telHref('abc')).toBeNull()
  })
  it('VK: короткое имя или ссылка → https://vk.com/…', () => {
    expect(normalizeVk('example')).toBe('https://vk.com/example')
    expect(normalizeVk('@example')).toBe('https://vk.com/example')
    expect(normalizeVk('https://vk.com/example')).toBe('https://vk.com/example')
    expect(normalizeVk('vk.com/club1')).toBe('https://vk.com/club1')
    expect(normalizeVk('https://evil.example/vk.com')).toBeNull()
    expect(normalizeVk('')).toBeNull()
  })
  it('сайт: только http(s)', () => {
    expect(normalizeWebsite('example.local')).toBe('https://example.local/')
    expect(normalizeWebsite('https://example.local/a')).toBe('https://example.local/a')
    expect(normalizeWebsite('javascript:alert(1)')).toBeNull()
    expect(normalizeWebsite('')).toBeNull()
  })
})
