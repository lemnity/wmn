import type { SeedData } from '../helpers'

type Urgency = SeedData<'red-flags'>['urgency']

/**
 * Красные флаги — ЧЕРНОВИК-плейсхолдер для интерфейса. Формулировки утверждает
 * акушер-гинеколог; описания в сиде получают пометку DRAFT, reviewedBy/reviewedAt пустые.
 */
export const RED_FLAGS: Record<
  'pregnancy' | 'postpartum',
  { title: string; description: string; urgency: Urgency }[]
> = {
  pregnancy: [
    {
      title: 'Кровотечение',
      description: 'Звоните 103 или 112 сразу, не ждите, что пройдёт само.',
      urgency: 'call_emergency',
    },
    {
      title: 'Сильная или нарастающая боль в животе',
      description: 'Звоните 103 или 112.',
      urgency: 'call_emergency',
    },
    {
      title: 'Подтекание или излитие вод',
      description: 'Поезжайте в роддом. Запомните время и цвет жидкости.',
      urgency: 'go_maternity',
    },
    {
      title: 'Малыш перестал шевелиться или шевелится заметно реже',
      description: 'Поезжайте в роддом, не откладывайте до утра.',
      urgency: 'go_maternity',
    },
    {
      title: 'Сильная головная боль, мушки перед глазами',
      description: 'Звоните 103 или 112.',
      urgency: 'call_emergency',
    },
    {
      title: 'Температура выше 38 °C',
      description: 'Обратитесь к врачу в течение суток, при ухудшении — звоните 103.',
      urgency: 'doctor_soon',
    },
    {
      title: 'Резкие отёки лица и рук',
      description: 'Обратитесь к врачу в ближайшие сутки.',
      urgency: 'doctor_soon',
    },
  ],
  postpartum: [
    {
      title: 'Обильное кровотечение',
      description: 'Звоните 103 или 112 сразу.',
      urgency: 'call_emergency',
    },
    {
      title: 'Температура выше 38 °C',
      description: 'Обратитесь к врачу в течение суток, при ухудшении — звоните 103.',
      urgency: 'doctor_soon',
    },
    {
      title: 'Сильная боль в животе или в области швов',
      description: 'Обратитесь к врачу в ближайшие сутки, при сильной боли — звоните 103.',
      urgency: 'doctor_soon',
    },
    {
      title: 'Боль, покраснение и уплотнение в груди с температурой',
      description: 'Обратитесь к врачу в течение суток.',
      urgency: 'doctor_soon',
    },
    {
      title: 'Боль в груди, одышка, нехватка воздуха',
      description: 'Звоните 103 или 112.',
      urgency: 'call_emergency',
    },
    {
      title: 'Отёк и боль в одной ноге',
      description: 'Обратитесь к врачу в тот же день.',
      urgency: 'doctor_soon',
    },
    {
      title: 'Долгое чувство безнадёжности, мысли навредить себе или малышу',
      description:
        'Это не ваша вина, помощь есть. Звоните 112 или на горячую линию из раздела «Куда обратиться».',
      urgency: 'call_emergency',
    },
    {
      title: 'Сильная головная боль, мушки перед глазами',
      description: 'Звоните 103 или 112.',
      urgency: 'call_emergency',
    },
  ],
}

type BagCategory = SeedData<'bag-items'>['category']

/** Сумка в роддом: 3 группы — документы, для мамы, для малыша. */
export const BAG_ITEMS: { title: string; category: BagCategory; note?: string }[] = [
  { title: 'Паспорт', category: 'documents' },
  { title: 'Полис ОМС', category: 'documents' },
  { title: 'СНИЛС', category: 'documents' },
  { title: 'Обменная карта', category: 'documents', note: 'Выдают в женской консультации' },
  { title: 'Родовой сертификат (электронный — номер)', category: 'documents' },
  { title: 'Договор с роддомом, если роды платные', category: 'documents' },
  { title: 'Копии документов в отдельном файле', category: 'documents' },
  { title: 'Халат и ночная сорочка', category: 'mom_ward' },
  { title: 'Моющиеся тапочки', category: 'mom_ward' },
  { title: 'Носки', category: 'mom_ward' },
  { title: 'Бутылка воды без газа', category: 'mom_ward' },
  { title: 'Зубная щётка и паста', category: 'mom_ward' },
  { title: 'Расчёска и резинка для волос', category: 'mom_ward' },
  { title: 'Полотенце', category: 'mom_ward' },
  { title: 'Послеродовые прокладки', category: 'mom_ward' },
  { title: 'Бюстгальтер для кормления', category: 'mom_ward' },
  { title: 'Телефон и зарядка с длинным проводом', category: 'mom_ward' },
  { title: 'Кружка и ложка', category: 'mom_ward' },
  { title: 'Подгузники для новорождённых', category: 'baby' },
  { title: 'Влажные салфетки без запаха', category: 'baby' },
  { title: 'Боди или распашонки — 3–4 шт.', category: 'baby' },
  { title: 'Ползунки — 3–4 шт.', category: 'baby' },
  { title: 'Шапочка', category: 'baby' },
  { title: 'Носочки', category: 'baby' },
  { title: 'Пелёнки', category: 'baby' },
  { title: 'Детский крем под подгузник', category: 'baby' },
]

type Topic = NonNullable<SeedData<'support-contacts'>['topics']>[number]
type SupportKind = SeedData<'support-contacts'>['kind']

/** Вымышленные НКО: названия с «(пример)», телефоны несуществующие, сайты — example.org. */
export const SUPPORT_CONTACTS: {
  name: string
  kind: SupportKind
  topics: Topic[]
  description: string
  phone: string
  url: string
  hours: string
}[] = [
  {
    name: 'Фонд «Рядом с мамой» (пример)',
    kind: 'nko',
    topics: ['crisis', 'legal'],
    description:
      'Помощь женщинам в трудной жизненной ситуации: временное жильё, вещи, консультации.',
    phone: '+7 351 000-00-01',
    url: 'https://example.org/ryadom-s-mamoj',
    hours: 'Пн–Пт, 9:00–18:00',
  },
  {
    name: 'Горячая линия «Тёплый голос» (пример)',
    kind: 'hotline',
    topics: ['crisis', 'psychology'],
    description: 'Анонимная психологическая поддержка по телефону.',
    phone: '+7 351 000-00-02',
    url: 'https://example.org/teplyj-golos',
    hours: 'Круглосуточно',
  },
  {
    name: 'Клуб грудного вскармливания «Молочный путь» (пример)',
    kind: 'nko',
    topics: ['breastfeeding'],
    description: 'Бесплатные консультации по грудному вскармливанию, выезд на дом.',
    phone: '+7 351 000-00-03',
    url: 'https://example.org/molochnyj-put',
    hours: 'Ежедневно, 10:00–20:00',
  },
  {
    name: 'Центр «Спокойный сон» (пример)',
    kind: 'psychological',
    topics: ['sleep', 'psychology'],
    description: 'Консультации по сну малыша и восстановлению сил мамы.',
    phone: '+7 351 000-00-04',
    url: 'https://example.org/spokojnyj-son',
    hours: 'Пн–Сб, 10:00–19:00',
  },
  {
    name: 'Правовая приёмная «Мама в праве» (пример)',
    kind: 'legal',
    topics: ['legal'],
    description: 'Помощь с пособиями, выплатами и трудовыми вопросами.',
    phone: '+7 351 000-00-05',
    url: 'https://example.org/mama-v-prave',
    hours: 'Вт, Чт, 14:00–18:00',
  },
  {
    name: 'Сообщество «Мамы Южного Урала» (пример)',
    kind: 'community',
    topics: ['breastfeeding', 'other'],
    description: 'Чат и встречи мам: поддержка, прогулки, обмен опытом.',
    phone: '+7 351 000-00-06',
    url: 'https://example.org/mamy-yuzhnogo-urala',
    hours: 'Чат — круглосуточно',
  },
]

type EventType = SeedData<'events'>['type']

/**
 * Мероприятия (вымышленные). `dayOffset` — от сегодня; `fixedDate` — точная дата (форум).
 * `registeredBy` — кого из тестовых пользовательниц сид записывает (так одно событие заполнено целиком).
 */
export const EVENTS: {
  title: string
  slug: string
  type: EventType
  audience: SeedData<'events'>['audience']
  description: string
  place: string
  isOnline?: boolean
  price: number
  capacity?: number
  accessDiscountPercent?: number
  maternitySlug?: string
  dayOffset?: number
  fixedDate?: string
  hour: number
  externalUrl?: string
  registeredBy?: ('anna' | 'maria')[]
}[] = [
  {
    title: 'Лекция «Как выбрать роддом» (пример)',
    slug: 'lekciya-kak-vybrat-roddom-primer',
    type: 'lecture',
    audience: 'pregnancy',
    description: 'Бесплатная лекция в женской консультации: на что смотреть при выборе роддома.',
    place: 'Женская консультация (пример), ул. Примерная, 10',
    price: 0,
    capacity: 30,
    dayOffset: 3,
    hour: 18,
  },
  {
    title: 'Курс для будущих родителей в перинатальном центре (пример)',
    slug: 'kurs-dlya-budushchih-roditeley-primer',
    type: 'course',
    audience: 'pregnancy',
    description: 'Цикл из четырёх встреч в роддоме: подготовка к родам, первые дни дома.',
    place: 'Областной перинатальный центр (пример), конференц-зал',
    price: 0,
    capacity: 20,
    maternitySlug: 'perinatalnyj-centr-primer',
    dayOffset: 17,
    hour: 17,
  },
  {
    title: 'Встреча «Грудное вскармливание без тревоги» (пример)',
    slug: 'vstrecha-gv-bez-trevogi-primer',
    type: 'lecture',
    audience: 'all',
    description: 'Небольшая встреча с консультантом по ГВ: вопросы и ответы. Мест мало.',
    place: 'Библиотека (пример), ул. Условная, 3',
    price: 0,
    capacity: 2,
    dayOffset: 9,
    hour: 11,
    registeredBy: ['anna', 'maria'],
  },
  {
    title: 'Вебинар «Сон в первые месяцы» (пример)',
    slug: 'vebinar-son-v-pervye-mesyacy-primer',
    type: 'webinar',
    audience: 'postpartum',
    description: 'Онлайн-встреча со специалистом по сну. Ссылку пришлём на email после записи.',
    place: 'Онлайн',
    isOnline: true,
    price: 0,
    dayOffset: 12,
    hour: 20,
  },
  {
    title: 'Мастер-класс по партнёрским родам (пример)',
    slug: 'master-klass-partnerskie-rody-primer',
    type: 'masterclass',
    audience: 'pregnancy',
    description: 'Практическое занятие для пар: как партнёр может поддержать в родах.',
    place: 'Студия «Вместе» (пример), ул. Условная, 5',
    price: 2000,
    capacity: 12,
    accessDiscountPercent: 10,
    dayOffset: 24,
    hour: 12,
  },
  {
    title: 'Уральский беременный форум (пример)',
    slug: 'uralskiy-forum-primer',
    type: 'forum',
    audience: 'all',
    description: 'Большой форум для будущих родителей: лекции, мастер-классы, выставка.',
    place: 'Конгресс-холл (пример), г. Челябинск',
    price: 1500,
    capacity: 500,
    accessDiscountPercent: 20,
    fixedDate: '2027-04-24',
    hour: 10,
    externalUrl: 'https://example.org/forum',
  },
]

export const MEDIA_CONTENT: SeedData<'media-content'>[] = [
  {
    title: 'Видеоэкскурсия: как проходит поступление в роддом (пример)',
    kind: 'video',
    description: 'Короткое видео о том, что происходит в приёмном отделении.',
    url: 'https://example.com/video/postuplenie',
    durationMinutes: 8,
    premium: false,
  },
  {
    title: 'Подкаст «Разговор с заведующей» — выпуск 1 (пример)',
    kind: 'podcast',
    description: 'Беседа о том, как подготовиться к родам и что взять с собой.',
    url: 'https://example.com/podcast/vypusk-1',
    durationMinutes: 35,
    premium: false,
  },
  {
    title: 'Видеокурс «Первые недели с малышом» (пример)',
    kind: 'video',
    description: 'Видеокурс по «Доступу до родов»: уход, сон, кормление.',
    url: 'https://example.com/video/kurs-pervye-nedeli',
    durationMinutes: 90,
    premium: true,
  },
  {
    title: 'Подкаст «Разговор с заведующей» — выпуск 2 (пример)',
    kind: 'podcast',
    description: 'Что важно знать о первых сутках в палате.',
    url: 'https://example.com/podcast/vypusk-2',
    durationMinutes: 40,
    premium: true,
  },
]
