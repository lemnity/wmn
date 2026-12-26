import type { SeedData } from '../helpers'

/**
 * Вымышленные помогающие специалисты (rules.md 5.4): имена с пометкой «(пример)»,
 * телефоны-заглушки +7 351 000-00-2x, без фото. `verifiedDaysAgo` — когда «проверили документы».
 */
export type SpecialistSeed = Omit<SeedData<'specialists'>, 'verifiedAt' | 'status'> & {
  verifiedDaysAgo: number | null
  status: 'draft' | 'published' | 'hidden'
}

export const SPECIALISTS: SpecialistSeed[] = [
  {
    slug: 'irina-doula-primer',
    name: 'Ирина Доулова (пример)',
    specializations: ['doula'],
    about:
      'Сопровождаю в последние недели беременности и в родах: помогаю составить план родов, рассказываю про позы и дыхание, ' +
      'бываю рядом в родзале, если роддом разрешает партнёрские роды. После родов — две встречи дома.',
    education: 'Курс подготовки доул (пример), 2019. Курс «Психологическая поддержка в родах» (пример), 2021.',
    experienceYears: 6,
    priceFrom: 'от 25 000 ₽ за сопровождение',
    districts: ['centralny', 'sovetsky', 'leninsky'],
    formats: ['visit', 'online'],
    contacts: { phone: '+7 351 000-00-21', vk: 'https://vk.com/example', website: null },
    isSponsored: false,
    verifiedDaysAgo: 20,
    status: 'published',
  },
  {
    slug: 'olga-gv-primer',
    name: 'Ольга Молочкова (пример)',
    specializations: ['breastfeeding'],
    about:
      'Помогаю наладить грудное вскармливание: прикладывание, удобные позы, сцеживание, возвращение к груди после смеси. ' +
      'Приезжаю домой в первые дни после выписки, консультирую онлайн.',
    education: 'Курс консультантов по грудному вскармливанию (пример), 2018.',
    experienceYears: 7,
    priceFrom: 'от 3 000 ₽ за визит',
    districts: ['kalininsky', 'kurchatovsky'],
    formats: ['visit', 'online'],
    contacts: { phone: '+7 351 000-00-22', vk: null, website: 'https://example.com' },
    isSponsored: true,
    adAdvertiser: 'ИП Молочкова О. (пример), ИНН 000000000000',
    adErid: null,
    verifiedDaysAgo: 35,
    status: 'published',
  },
  {
    slug: 'anna-psiholog-primer',
    name: 'Анна Спокойнова (пример)',
    specializations: ['psychologist'],
    about:
      'Психолог-консультант. Работаю с тревогой во время беременности, страхом родов, усталостью и чувством одиночества после родов. ' +
      'Не ставлю диагнозы и не назначаю лекарства: если нужна помощь врача, подскажу, куда обратиться.',
    education: 'Высшее психологическое образование (пример), 2012. Повышение квалификации по перинатальной психологии (пример), 2020.',
    experienceYears: 11,
    priceFrom: 'от 2 500 ₽ за встречу',
    districts: ['centralny'],
    formats: ['office', 'online'],
    contacts: { phone: '+7 351 000-00-23', vk: 'https://vk.com/example', website: null },
    isSponsored: false,
    verifiedDaysAgo: 10,
    status: 'published',
  },
  {
    slug: 'mariya-psiholog-primer',
    name: 'Мария Тишина (пример)',
    specializations: ['psychologist', 'sleep'],
    about:
      'Психолог и консультант по детскому сну. Помогаю, когда тяжело после родов и когда ребёнок плохо засыпает: ' +
      'вместе ищем режим, который подходит всей семье. Только онлайн.',
    education: 'Высшее психологическое образование (пример), 2015. Курс консультантов по детскому сну (пример), 2022.',
    experienceYears: 8,
    priceFrom: 'от 2 000 ₽ онлайн',
    districts: [],
    formats: ['online'],
    contacts: { phone: '+7 351 000-00-24', vk: null, website: null },
    isSponsored: false,
    verifiedDaysAgo: 5,
    status: 'published',
  },
  {
    slug: 'svetlana-nyanya-primer',
    name: 'Светлана Заботина (пример)',
    specializations: ['nanny'],
    about:
      'Няня для малышей с первых недель. Помогаю по дому, гуляю с ребёнком, могу остаться на ночь, чтобы мама выспалась. ' +
      'Есть справка об отсутствии судимости и медицинская книжка.',
    education: 'Педагогический колледж (пример), 2005. Курс первой помощи детям (пример), 2023.',
    experienceYears: 15,
    priceFrom: 'от 350 ₽ в час',
    districts: ['traktorozavodsky', 'centralny'],
    formats: ['visit'],
    contacts: { phone: '+7 351 000-00-25', vk: null, website: null },
    isSponsored: false,
    verifiedDaysAgo: 40,
    status: 'published',
  },
  {
    slug: 'elena-son-primer',
    name: 'Елена Сонина (пример)',
    specializations: ['sleep'],
    about:
      'Консультант по детскому сну. Помогаю выстроить мягкий режим и ритуалы засыпания без «выплакивания». ' +
      'Первая консультация онлайн, дальше — сопровождение в мессенджере две недели.',
    education: 'Курс консультантов по детскому сну (пример), 2021.',
    experienceYears: 4,
    priceFrom: 'от 4 000 ₽ за программу',
    districts: ['metallurgichesky'],
    formats: ['online', 'visit'],
    contacts: { phone: '+7 351 000-00-26', vk: 'https://vk.com/example', website: null },
    isSponsored: false,
    verifiedDaysAgo: 15,
    status: 'published',
  },
  {
    slug: 'tatyana-massazh-primer',
    name: 'Татьяна Лёгкая (пример)',
    specializations: ['massage'],
    massageNonMedical: true,
    about:
      'Немедицинский расслабляющий массаж для беременных и после родов: спина, шея, стопы. ' +
      'Лечебный массаж не делаю. Перед первым визитом прошу уточнить у своего врача, нет ли ограничений.',
    education: 'Курс общего расслабляющего массажа (пример), 2017. Курс массажа для беременных (пример), 2019.',
    experienceYears: 9,
    priceFrom: 'от 2 000 ₽ за сеанс',
    districts: ['leninsky', 'sovetsky'],
    formats: ['visit', 'office'],
    contacts: { phone: '+7 351 000-00-27', vk: null, website: null },
    isSponsored: false,
    verifiedDaysAgo: 25,
    status: 'published',
  },
  {
    // Черновик: документы ещё не проверены — в каталоге не виден.
    slug: 'natalya-doula-chernovik-primer',
    name: 'Наталья Новикова (пример, черновик)',
    specializations: ['doula', 'breastfeeding'],
    about: 'Доула и консультант по ГВ. Карточка ждёт проверки документов редакцией.',
    education: null,
    experienceYears: 2,
    priceFrom: null,
    districts: ['region'],
    formats: ['visit'],
    contacts: { phone: '+7 351 000-00-28', vk: null, website: null },
    isSponsored: false,
    verifiedDaysAgo: null,
    status: 'draft',
  },
]
