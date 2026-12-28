import type { CollectionSlug, Payload, Where } from 'payload'

import { dueDateFromWeek, localToday } from '@/lib/pregnancy'

import { DAILY, TIP_SOURCE } from './data/daily'
import { EXCURSIONS, MATERNITIES, WASHING } from './data/maternities'
import { BAG_ITEMS, EVENTS, MEDIA_CONTENT, RED_FLAGS, SUPPORT_CONTACTS } from './data/reference'
import { SPECIALISTS } from './data/specialists'
import { POSTPARTUM_WEEKS, PREGNANCY_WEEKS, type WeekSeed } from './data/weeks'
import { atLocalTime, dayFromToday, draft, richText, Seeder, type SeedStats } from './helpers'

/** Неделя беременности Анны в день запуска сида: под неё есть подсказки и задания дня. */
const ANNA_WEEK = 25

export const SEED_EMAILS = {
  admin: 'admin@example.local',
  editor: 'editor@example.local',
  staff: 'staff.roddom1@example.local',
  anna: 'anna@example.local',
  maria: 'maria@example.local',
  /** Занимает окна специалистов в сиде, чтобы были видны полностью занятые дни. */
  booker: 'zapis.primer@example.local',
} as const

/** Специалисты (пример) с онлайн-записью в сиде: остальные — без окон, только контакты. */
const SLOT_SPECIALISTS = ['irina-doula-primer', 'anna-psiholog-primer', 'elena-son-primer']
const SLOT_HOURS = [10, 12, 15, 18]

const readSeedPassword = (): string => {
  const password = process.env.SEED_PASSWORD
  if (!password || password.length < 8) {
    throw new Error(
      'Задайте SEED_PASSWORD в .env (не короче 8 символов), например: openssl rand -hex 12',
    )
  }
  return password
}

/** Идемпотентно заполняет БД вымышленными данными. Возвращает сводку изменений. */
export async function seed(payload: Payload): Promise<SeedStats> {
  const password = readSeedPassword()
  const s = new Seeder(payload)
  const today = localToday()
  const annaDueDate = dueDateFromWeek(ANNA_WEEK, 1, today)

  // --- Роддома, санитарные дни, экскурсии ---
  const maternityIds: Record<string, number | string> = {}
  for (const m of MATERNITIES) {
    maternityIds[m.slug] = await s.upsert('maternities', { slug: { equals: m.slug } }, m)
  }
  for (const [slug, periods] of Object.entries(WASHING)) {
    const maternity = maternityIds[slug] as number
    for (const p of periods) {
      const start = dayFromToday(p.startOffset, p.fromDueDate ? annaDueDate : today)
      await s.upsert(
        'washing-periods',
        { and: [{ maternity: { equals: maternity } }, { note: { equals: p.note } }] },
        {
          maternity,
          note: p.note,
          startsAt: start.toISOString(),
          endsAt: dayFromToday(p.days - 1, start).toISOString(),
        },
      )
    }
  }
  for (const id of Object.values(maternityIds)) {
    for (const e of EXCURSIONS) {
      await s.upsert(
        'excursions',
        { and: [{ maternity: { equals: id } }, { note: { equals: e.note } }] },
        {
          maternity: id as number,
          note: e.note,
          capacity: e.capacity,
          startsAt: atLocalTime(dayFromToday(e.dayOffset, today), e.hour),
        },
      )
    }
  }

  // --- Недели ---
  const weekData = (phase: 'pregnancy' | 'postpartum', week: number, w: WeekSeed) => ({
    phase,
    week,
    title: w.title,
    body: richText(w.paragraphs.map((text, i) => (i === 0 ? draft(text) : text))),
    checklist: w.checklist.map((text) => ({ text })),
    reviewedBy: null,
    reviewedAt: null,
  })
  for (const [phase, weeks] of [
    ['pregnancy', PREGNANCY_WEEKS],
    ['postpartum', POSTPARTUM_WEEKS],
  ] as const) {
    for (const [weekKey, w] of Object.entries(weeks)) {
      const week = Number(weekKey)
      await s.upsert(
        'pregnancy-weeks',
        { and: [{ phase: { equals: phase } }, { week: { equals: week } }] },
        weekData(phase, week, w),
      )
    }
  }

  // --- Подсказки и задания дня ---
  for (const { phase, week, days } of DAILY) {
    for (const [i, d] of days.entries()) {
      const day = i + 1
      const key: Where = {
        and: [{ phase: { equals: phase } }, { week: { equals: week } }, { day: { equals: day } }],
      }
      await s.upsert('daily-tips', key, {
        phase,
        week,
        day,
        text: draft(d.tip),
        source: TIP_SOURCE,
        reviewedBy: null,
        reviewedAt: null,
      })
      await s.syncGroup(
        'daily-tasks',
        key,
        d.tasks.map((t) => ({
          phase,
          week,
          day,
          text: t.text,
          kind: t.kind,
          link: t.link ?? null,
        })),
      )
    }
  }

  // --- Справочники ---
  for (const phase of ['pregnancy', 'postpartum'] as const) {
    for (const [order, f] of RED_FLAGS[phase].entries()) {
      await s.upsert(
        'red-flags',
        { and: [{ phase: { equals: phase } }, { title: { equals: f.title } }] },
        {
          phase,
          title: f.title,
          description: draft(f.description),
          urgency: f.urgency,
          order,
          reviewedBy: null,
          reviewedAt: null,
        },
      )
    }
  }
  for (const [order, b] of BAG_ITEMS.entries()) {
    await s.upsert(
      'bag-items',
      { and: [{ category: { equals: b.category } }, { title: { equals: b.title } }] },
      { title: b.title, category: b.category, note: b.note ?? null, order },
    )
  }
  for (const [order, c] of SUPPORT_CONTACTS.entries()) {
    await s.upsert(
      'support-contacts',
      { name: { equals: c.name } },
      { ...c, showInQuietMode: true, order },
    )
  }
  const eventIds: Record<string, number> = {}
  for (const e of EVENTS) {
    const day = e.fixedDate
      ? new Date(`${e.fixedDate}T00:00:00.000Z`)
      : dayFromToday(e.dayOffset ?? 0, today)
    // Ключ — название: у событий из ранних сидов slug ещё не было.
    eventIds[e.slug] = (await s.upsert(
      'events',
      { title: { equals: e.title } },
      {
        title: e.title,
        slug: e.slug,
        type: e.type,
        audience: e.audience,
        isOnline: e.isOnline ?? false,
        description: e.description,
        place: e.place,
        price: e.price,
        capacity: e.capacity ?? null,
        accessDiscountPercent: e.accessDiscountPercent ?? null,
        maternity: e.maternitySlug ? (maternityIds[e.maternitySlug] as number) : null,
        externalUrl: e.externalUrl ?? null,
        startsAt: atLocalTime(day, e.hour),
      },
    )) as number
  }
  for (const m of MEDIA_CONTENT) {
    await s.upsert('media-content', { title: { equals: m.title } }, m)
  }

  // --- Помогающие специалисты (вымышленные) ---
  const specialistIds: Record<string, number> = {}
  for (const { verifiedDaysAgo, ...sp } of SPECIALISTS) {
    specialistIds[sp.slug] = (await s.upsert(
      'specialists',
      { slug: { equals: sp.slug } },
      {
        ...sp,
        verifiedAt: verifiedDaysAgo === null ? null : dayFromToday(-verifiedDaysAgo, today).toISOString(),
      },
    )) as number
  }

  // --- Пользователи (пароль — только из SEED_PASSWORD) ---
  const roddom1 = maternityIds['roddom-1-primer'] as number
  const user = (email: string) => ({ email: { equals: email } })
  await s.upsert('users', user(SEED_EMAILS.admin), {
    email: SEED_EMAILS.admin,
    password,
    name: 'Администратор (пример)',
    role: 'admin',
    stage: 'pregnant',
  })
  await s.upsert('users', user(SEED_EMAILS.editor), {
    email: SEED_EMAILS.editor,
    password,
    name: 'Редактор (пример)',
    role: 'editor',
    stage: 'pregnant',
  })
  await s.upsert('users', user(SEED_EMAILS.staff), {
    email: SEED_EMAILS.staff,
    password,
    name: 'Сотрудник роддома № 1 (пример)',
    role: 'maternity_staff',
    maternity: roddom1,
    stage: 'pregnant',
  })
  const annaId = await s.upsert('users', user(SEED_EMAILS.anna), {
    email: SEED_EMAILS.anna,
    password,
    name: 'Анна (пример)',
    role: 'user',
    stage: 'pregnant',
    dueDate: annaDueDate.toISOString(),
    birthDate: null,
    preferredMaternity: roddom1,
    quietMode: false,
  })
  const mariaId = await s.upsert('users', user(SEED_EMAILS.maria), {
    email: SEED_EMAILS.maria,
    password,
    name: 'Мария (пример)',
    role: 'user',
    stage: 'postpartum',
    dueDate: dayFromToday(-7, today).toISOString(),
    birthDate: dayFromToday(-10, today).toISOString(),
    preferredMaternity: maternityIds['perinatalnyj-centr-primer'] as number,
    quietMode: false,
  })

  // Согласия тестовых пользовательниц: без них интерфейс «Моей недели» может их не пускать.
  for (const id of [annaId, mariaId] as number[]) {
    for (const type of ['pd', 'health'] as const) {
      await s.upsert(
        'consents',
        { and: [{ user: { equals: id } }, { type: { equals: type } }] },
        { user: id, type, version: 'seed-1' },
      )
    }
  }

  // --- Онлайн-запись к специалистам: окна на 14 дней ---
  // Каждый 6-й день без окон, дни 2 и 9 заняты целиком (неактивны в календаре), в день 1 занято одно окно.
  const bookerId = (await s.upsert('users', user(SEED_EMAILS.booker), {
    email: SEED_EMAILS.booker,
    password,
    name: 'Тестовая запись (пример)',
    role: 'user',
    stage: 'pregnant',
    dueDate: dayFromToday(120, today).toISOString(),
  })) as number
  for (const [si, slug] of SLOT_SPECIALISTS.entries()) {
    const sp = SPECIALISTS.find((x) => x.slug === slug)
    const specialistId = specialistIds[slug]
    if (!sp || !specialistId) continue
    const formats = sp.formats ?? ['online']
    for (let day = 0; day < 14; day++) {
      if ((day + si) % 6 === 5) continue
      for (const [hi, hour] of SLOT_HOURS.entries()) {
        const startsAt = atLocalTime(dayFromToday(day, today), hour)
        const slotId = (await s.upsert(
          'specialist-slots',
          { and: [{ specialist: { equals: specialistId } }, { startsAt: { equals: startsAt } }] },
          {
            specialist: specialistId,
            startsAt,
            durationMinutes: 60,
            format: formats[(day + hi) % formats.length],
            blocked: false,
          },
        )) as number
        const taken = day === 2 || day === 9 || (day === 1 && hi === 1)
        if (taken) {
          await s.upsert(
            'specialist-bookings',
            { and: [{ slot: { equals: slotId } }, { user: { equals: bookerId } }] },
            {
              slot: slotId,
              user: bookerId,
              name: 'Тестовая запись (пример)',
              phone: '+79000000000',
              status: 'confirmed',
            },
          )
        }
      }
    }
  }

  // Записи на мероприятия: одно событие заполнено целиком, чтобы было видно «Мест нет».
  const seedUsers = { anna: annaId as number, maria: mariaId as number }
  for (const e of EVENTS) {
    for (const who of e.registeredBy ?? []) {
      const userId = seedUsers[who]
      await s.upsert(
        'event-registrations',
        { and: [{ user: { equals: userId } }, { event: { equals: eventIds[e.slug] } }] },
        { user: userId, event: eventIds[e.slug] },
      )
    }
  }

  // --- Объявления ---
  const listings: Parameters<typeof s.upsert<'listings'>>[2][] = [
    {
      author: annaId as number,
      type: 'need',
      category: 'strollers',
      status: 'pending',
      title: 'Ищу автокресло 0+ (пример)',
      body: 'Нужно автокресло для новорождённого, можно б/у в хорошем состоянии.',
      district: 'centralny',
      contactKind: 'phone',
      contactValue: '+7 351 000-00-07',
    },
    {
      author: mariaId as number,
      type: 'sell',
      price: 3500,
      category: 'furniture',
      status: 'published',
      title: 'Продам детскую кроватку (пример)',
      body: 'Кроватка с матрасом, пользовались полгода. Самовывоз.',
      district: 'kalininsky',
      contactKind: 'phone',
      contactValue: '+7 351 000-00-08',
    },
    {
      author: mariaId as number,
      type: 'give',
      category: 'baby_clothes',
      status: 'published',
      title: 'Отдам вещи на новорождённого (пример)',
      body: 'Пакет боди и ползунков 56–62, всё постирано.',
      district: 'kalininsky',
      contactKind: 'vk',
      contactValue: 'https://vk.com/example',
    },
    {
      author: annaId as number,
      type: 'give',
      category: 'toys',
      status: 'published',
      title: 'Отдам развивающий коврик (пример)',
      body: 'Коврик с дугами, всё целое, постирано. Забрать у остановки, время согласуем.',
      district: 'leninsky',
      contactKind: 'phone',
      contactValue: '+7 351 000-00-09',
    },
    {
      author: mariaId as number,
      type: 'swap',
      category: 'baby_clothes',
      status: 'published',
      title: 'Меняю зимний комбинезон 68 на 74 (пример)',
      body: 'Комбинезон-трансформер, носили один сезон. Хочу такой же на размер больше.',
      district: 'sovetsky',
      contactKind: 'vk',
      contactValue: 'https://vk.com/example',
    },
    {
      author: mariaId as number,
      type: 'sell',
      price: 6000,
      category: 'strollers',
      status: 'published',
      title: 'Продам коляску 2 в 1 (пример)',
      body: 'Люлька и прогулочный блок, дождевик в комплекте. Колёса не скрипят.',
      district: 'kurchatovsky',
      contactKind: 'phone',
      contactValue: '+7 351 000-00-10',
    },
    {
      author: annaId as number,
      type: 'need',
      category: 'maternity_clothes',
      status: 'published',
      title: 'Ищу джинсы для беременных, размер 46 (пример)',
      body: 'Можно б/у, главное — с мягким поясом. Заберу сама в пределах города.',
      district: 'centralny',
      contactKind: 'phone',
      contactValue: '+7 351 000-00-11',
    },
    {
      author: mariaId as number,
      type: 'sell',
      price: 300,
      category: 'books',
      status: 'published',
      title: 'Продам книги про первый год (пример)',
      body: 'Три книги про уход и развитие, без пометок. Цена за все.',
      district: 'metallurgichesky',
      contactKind: 'vk',
      contactValue: 'https://vk.com/example',
    },
    {
      author: mariaId as number,
      type: 'give',
      category: 'furniture',
      status: 'published',
      title: 'Отдам стульчик для кормления (пример)',
      body: 'Складной, регулируется по высоте. Есть царапины на подносе.',
      district: 'traktorozavodsky',
      contactKind: 'phone',
      contactValue: '+7 351 000-00-12',
    },
    {
      author: annaId as number,
      type: 'sell',
      price: 1500,
      category: 'other',
      status: 'rejected',
      rejectionReason: 'Медицинские изделия размещать нельзя (пример).',
      title: 'Продам молокоотсос (пример)',
      body: 'Пример отклонённого объявления: медизделия на доске запрещены.',
      district: 'centralny',
      contactKind: 'phone',
      contactValue: '+7 351 000-00-13',
    },
  ]
  for (const l of listings) {
    await s.upsert(
      'listings',
      { and: [{ author: { equals: l.author } }, { title: { equals: l.title } }] },
      l,
    )
  }

  return s.stats
}

/** Все коллекции из конфига (кроме служебных payload-*) — для сводки счётчиков. */
export async function countAll(payload: Payload): Promise<Record<string, number>> {
  const result: Record<string, number> = {}
  for (const { slug } of payload.config.collections) {
    if (slug.startsWith('payload-')) continue
    const { totalDocs } = await payload.count({ collection: slug as CollectionSlug })
    result[slug] = totalDocs
  }
  return result
}
