import type { SeedData } from '../helpers'

/** Вымышленные роддома. Названия помечены «(пример)», телефоны — несуществующие. */
export const MATERNITIES: Omit<SeedData<'maternities'>, 'contentUpdatedAt'>[] = [
  {
    name: 'Роддом № 1 (пример)',
    slug: 'roddom-1-primer',
    address: 'г. Челябинск, ул. Примерная, 1',
    district: 'centralny',
    phones: [
      { label: 'Приёмное отделение', number: '+7 351 000-00-01', isEmergency: true },
      { label: 'Справочная', number: '+7 351 000-00-02', isEmergency: false },
    ],
    services: ['partner_birth', 'joint_stay', 'family_room', 'oms_no_referral', 'epidural'],
    videoUrl: 'https://example.com/video/roddom-1-primer',
  },
  {
    name: 'Областной перинатальный центр (пример)',
    slug: 'perinatalnyj-centr-primer',
    address: 'г. Челябинск, пр. Условный, 15',
    district: 'kalininsky',
    phones: [
      { label: 'Приёмное отделение', number: '+7 351 000-00-03', isEmergency: true },
      { label: 'Запись на экскурсию', number: '+7 351 000-00-04', isEmergency: false },
    ],
    services: [
      'perinatal_center',
      'nicu',
      'partner_birth',
      'joint_stay',
      'epidural',
      'paid_contract',
    ],
    videoUrl: 'https://example.com/video/perinatalnyj-centr-primer',
  },
  {
    name: 'Городской роддом Курчатовского района (пример)',
    slug: 'roddom-kurchatovskij-primer',
    address: 'г. Челябинск, ул. Вымышленная, 42',
    district: 'kurchatovsky',
    phones: [
      { label: 'Приёмное отделение', number: '+7 351 000-00-05', isEmergency: true },
      { label: 'Платные услуги', number: '+7 351 000-00-06', isEmergency: false },
    ],
    services: ['partner_birth', 'joint_stay', 'vertical_birth', 'paid_contract', 'oms_no_referral'],
    videoUrl: 'https://example.com/video/roddom-kurchatovskij-primer',
  },
]

/**
 * Санитарные дни — смещения в днях от сегодняшнего дня; `fromDueDate` — от ПДР тестовой Анны.
 * Ключ идемпотентности — роддом + note.
 * Только у роддома № 1 (его выбрала Анна) санитарные дни пересекаются с окном ПДР ±14 дней:
 * так проверяются и предупреждение, и подбор альтернатив (у остальных окно свободно).
 */
export type WashingSeed = { note: string; startOffset: number; days: number; fromDueDate?: boolean }

export const WASHING: Record<string, WashingSeed[]> = {
  'roddom-1-primer': [
    {
      note: 'Плановая санитарная обработка (пример) — пересекается с ПДР тестовой пользовательницы',
      startOffset: -5,
      days: 14,
      fromDueDate: true,
    },
    { note: 'Плановые санитарные дни отделения (пример)', startOffset: 30, days: 14 },
  ],
  'perinatalnyj-centr-primer': [
    { note: 'Плановые санитарные дни родильного отделения (пример)', startOffset: 14, days: 14 },
    { note: 'Плановые санитарные дни послеродового отделения (пример)', startOffset: 160, days: 10 },
  ],
  'roddom-kurchatovskij-primer': [
    { note: 'Плановая санитарная обработка (пример)', startOffset: 55, days: 14 },
    { note: 'Плановые санитарные дни отделения (пример)', startOffset: 200, days: 14 },
  ],
}

/** Экскурсии: через 7, 14 и 21 день, ключ — роддом + note. */
export const EXCURSIONS: { note: string; dayOffset: number; hour: number; capacity: number }[] = [
  {
    note: 'Экскурсия № 1 (пример). Встречаемся у главного входа, возьмите сменную обувь.',
    dayOffset: 7,
    hour: 11,
    capacity: 10,
  },
  {
    note: 'Экскурсия № 2 (пример). Встречаемся у главного входа, возьмите сменную обувь.',
    dayOffset: 14,
    hour: 15,
    capacity: 8,
  },
  {
    note: 'Экскурсия № 3 (пример). Встречаемся у главного входа, возьмите сменную обувь.',
    dayOffset: 21,
    hour: 11,
    capacity: 12,
  },
]
