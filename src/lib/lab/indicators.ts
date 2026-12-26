/**
 * Справочник показателей анализов: только названия, синонимы с бланков и единицы.
 * Норм здесь нет и не будет (rules.md 1.5): сервис не оценивает результаты, а показывает
 * значения женщины и диапазон, напечатанный на её бланке.
 *
 * Модуль чистый — без React и Payload, можно использовать и на клиенте.
 */

export type LabKind = 'cbc' | 'biochem' | 'coag' | 'thyroid' | 'glucose' | 'urine' | 'other'

export const LAB_KINDS: { value: LabKind; label: string }[] = [
  { value: 'cbc', label: 'Общий анализ крови' },
  { value: 'biochem', label: 'Биохимия крови' },
  { value: 'coag', label: 'Коагулограмма' },
  { value: 'thyroid', label: 'Гормоны щитовидной железы' },
  { value: 'glucose', label: 'Глюкоза, ГТТ' },
  { value: 'urine', label: 'Анализ мочи' },
  { value: 'other', label: 'Другое' },
]

export function labKindLabel(kind: string | null | undefined): string {
  return LAB_KINDS.find((k) => k.value === kind)?.label ?? 'Другое'
}

export function isLabKind(value: unknown): value is LabKind {
  return typeof value === 'string' && LAB_KINDS.some((k) => k.value === value)
}

export type Indicator = {
  key: string
  name: string
  /** Как пишут на бланках: сокращения, латиница, варианты. */
  synonyms: string[]
  /** Частые единицы; первая — подсказка по умолчанию. */
  units: string[]
}

export const INDICATORS: Indicator[] = [
  {
    key: 'hgb',
    name: 'Гемоглобин',
    synonyms: ['HGB', 'Hb', 'Hgb', 'гемоглобин'],
    units: ['г/л', 'г/дл'],
  },
  { key: 'rbc', name: 'Эритроциты', synonyms: ['RBC', 'эритроциты', 'эр.'], units: ['×10¹²/л'] },
  { key: 'hct', name: 'Гематокрит', synonyms: ['HCT', 'Ht', 'гематокрит'], units: ['%'] },
  { key: 'mcv', name: 'Средний объём эритроцита', synonyms: ['MCV'], units: ['фл'] },
  {
    key: 'mch',
    name: 'Среднее содержание гемоглобина в эритроците',
    synonyms: ['MCH'],
    units: ['пг'],
  },
  {
    key: 'mchc',
    name: 'Средняя концентрация гемоглобина в эритроците',
    synonyms: ['MCHC'],
    units: ['г/л', 'г/дл'],
  },
  { key: 'wbc', name: 'Лейкоциты', synonyms: ['WBC', 'лейкоциты', 'лейк.'], units: ['×10⁹/л'] },
  { key: 'plt', name: 'Тромбоциты', synonyms: ['PLT', 'тромбоциты', 'тр.'], units: ['×10⁹/л'] },
  {
    key: 'esr',
    name: 'СОЭ',
    synonyms: ['ESR', 'СОЭ', 'скорость оседания эритроцитов'],
    units: ['мм/ч'],
  },
  {
    key: 'neut',
    name: 'Нейтрофилы',
    synonyms: ['NEUT', 'NE', 'нейтрофилы'],
    units: ['%', '×10⁹/л'],
  },
  {
    key: 'lymph',
    name: 'Лимфоциты',
    synonyms: ['LYMPH', 'LY', 'лимфоциты'],
    units: ['%', '×10⁹/л'],
  },
  { key: 'mono', name: 'Моноциты', synonyms: ['MONO', 'MO', 'моноциты'], units: ['%', '×10⁹/л'] },
  { key: 'eos', name: 'Эозинофилы', synonyms: ['EOS', 'EO', 'эозинофилы'], units: ['%', '×10⁹/л'] },
  { key: 'baso', name: 'Базофилы', synonyms: ['BASO', 'BA', 'базофилы'], units: ['%', '×10⁹/л'] },
  {
    key: 'ferritin',
    name: 'Ферритин',
    synonyms: ['ферритин', 'Ferritin', 'FER'],
    units: ['нг/мл', 'мкг/л'],
  },
  {
    key: 'iron',
    name: 'Железо сывороточное',
    synonyms: ['железо', 'Fe', 'сывороточное железо'],
    units: ['мкмоль/л'],
  },
  { key: 'transferrin', name: 'Трансферрин', synonyms: ['трансферрин', 'TRF'], units: ['г/л'] },
  {
    key: 'glucose',
    name: 'Глюкоза',
    synonyms: ['глюкоза', 'GLU', 'Glucose', 'сахар крови', 'глюкоза натощак'],
    units: ['ммоль/л'],
  },
  {
    key: 'hba1c',
    name: 'Гликированный гемоглобин',
    synonyms: ['HbA1c', 'гликированный гемоглобин', 'гликогемоглобин'],
    units: ['%'],
  },
  {
    key: 'total_protein',
    name: 'Общий белок',
    synonyms: ['общий белок', 'TP', 'белок общий'],
    units: ['г/л'],
  },
  { key: 'albumin', name: 'Альбумин', synonyms: ['альбумин', 'ALB'], units: ['г/л'] },
  {
    key: 'creatinine',
    name: 'Креатинин',
    synonyms: ['креатинин', 'CREA', 'CREAT'],
    units: ['мкмоль/л'],
  },
  { key: 'urea', name: 'Мочевина', synonyms: ['мочевина', 'UREA', 'BUN'], units: ['ммоль/л'] },
  {
    key: 'alt',
    name: 'АЛТ',
    synonyms: ['ALT', 'АлАТ', 'аланинаминотрансфераза', 'GPT'],
    units: ['Ед/л'],
  },
  {
    key: 'ast',
    name: 'АСТ',
    synonyms: ['AST', 'АсАТ', 'аспартатаминотрансфераза', 'GOT'],
    units: ['Ед/л'],
  },
  {
    key: 'bili_total',
    name: 'Билирубин общий',
    synonyms: ['билирубин общий', 'общий билирубин', 'TBIL', 'BIL-T'],
    units: ['мкмоль/л'],
  },
  {
    key: 'bili_direct',
    name: 'Билирубин прямой',
    synonyms: ['билирубин прямой', 'прямой билирубин', 'DBIL', 'BIL-D'],
    units: ['мкмоль/л'],
  },
  {
    key: 'alp',
    name: 'Щелочная фосфатаза',
    synonyms: ['щелочная фосфатаза', 'ALP', 'ЩФ'],
    units: ['Ед/л'],
  },
  {
    key: 'cholesterol',
    name: 'Холестерин общий',
    synonyms: ['холестерин', 'холестерин общий', 'CHOL'],
    units: ['ммоль/л'],
  },
  {
    key: 'tsh',
    name: 'ТТГ',
    synonyms: ['TSH', 'тиреотропный гормон', 'ттг'],
    units: ['мМЕ/л', 'мкМЕ/мл'],
  },
  {
    key: 'ft4',
    name: 'Т4 свободный',
    synonyms: ['FT4', 'fT4', 'Т4 св.', 'свободный Т4', 'тироксин свободный', 'T4 free'],
    units: ['пмоль/л'],
  },
  {
    key: 'ft3',
    name: 'Т3 свободный',
    synonyms: ['FT3', 'fT3', 'Т3 св.', 'свободный Т3', 'T3 free'],
    units: ['пмоль/л'],
  },
  {
    key: 'anti_tpo',
    name: 'Антитела к ТПО',
    synonyms: ['анти-ТПО', 'АТ-ТПО', 'anti-TPO', 'антитела к тиреопероксидазе'],
    units: ['МЕ/мл'],
  },
  { key: 'fibrinogen', name: 'Фибриноген', synonyms: ['фибриноген', 'FIB', 'Fbg'], units: ['г/л'] },
  {
    key: 'd_dimer',
    name: 'D-димер',
    synonyms: ['D-димер', 'Д-димер', 'D-dimer', 'DD'],
    units: ['нг/мл', 'мкг/мл FEU'],
  },
  { key: 'aptt', name: 'АЧТВ', synonyms: ['APTT', 'АПТВ', 'ачтв'], units: ['с'] },
  {
    key: 'pt',
    name: 'Протромбиновое время',
    synonyms: ['ПВ', 'PT', 'протромбиновое время'],
    units: ['с'],
  },
  { key: 'inr', name: 'МНО', synonyms: ['INR', 'мно'], units: [''] },
  {
    key: 'pti',
    name: 'Протромбиновый индекс',
    synonyms: ['ПТИ', 'протромбин по Квику', 'протромбиновый индекс'],
    units: ['%'],
  },
  {
    key: 'tt',
    name: 'Тромбиновое время',
    synonyms: ['ТВ', 'TT', 'тромбиновое время'],
    units: ['с'],
  },
  {
    key: 'urine_protein',
    name: 'Белок в моче',
    synonyms: ['белок в моче', 'белок (моча)', 'PRO', 'протеинурия'],
    units: ['г/л'],
  },
  {
    key: 'urine_sg',
    name: 'Удельный вес мочи',
    synonyms: ['удельный вес', 'относительная плотность', 'SG'],
    units: [''],
  },
  { key: 'urine_ph', name: 'pH мочи', synonyms: ['pH', 'реакция мочи'], units: [''] },
  {
    key: 'urine_leu',
    name: 'Лейкоциты в моче',
    synonyms: ['лейкоциты в моче', 'лейкоциты (моча)', 'LEU'],
    units: ['в п/зр', 'кл/мкл'],
  },
  {
    key: 'urine_ery',
    name: 'Эритроциты в моче',
    synonyms: ['эритроциты в моче', 'эритроциты (моча)', 'BLD', 'ERY'],
    units: ['в п/зр', 'кл/мкл'],
  },
  {
    key: 'urine_glu',
    name: 'Глюкоза в моче',
    synonyms: ['глюкоза в моче', 'глюкоза (моча)'],
    units: ['ммоль/л'],
  },
  {
    key: 'gtt_0',
    name: 'ГТТ: глюкоза натощак',
    synonyms: ['ГТТ натощак', 'глюкоза 0 мин', 'ГТТ 0'],
    units: ['ммоль/л'],
  },
  {
    key: 'gtt_60',
    name: 'ГТТ: через 1 час',
    synonyms: ['ГТТ 1 час', 'глюкоза через 1 ч', 'глюкоза 60 мин', 'ГТТ 60'],
    units: ['ммоль/л'],
  },
  {
    key: 'gtt_120',
    name: 'ГТТ: через 2 часа',
    synonyms: ['ГТТ 2 часа', 'глюкоза через 2 ч', 'глюкоза 120 мин', 'ГТТ 120'],
    units: ['ммоль/л'],
  },
  {
    key: 'vit_d',
    name: 'Витамин D (25-OH)',
    synonyms: ['витамин D', '25-OH витамин D', '25(OH)D', 'Vit D'],
    units: ['нг/мл', 'нмоль/л'],
  },
  {
    key: 'b12',
    name: 'Витамин B12',
    synonyms: ['витамин B12', 'B12', 'цианокобаламин'],
    units: ['пг/мл', 'пмоль/л'],
  },
  {
    key: 'folate',
    name: 'Фолиевая кислота',
    synonyms: ['фолиевая кислота', 'фолаты', 'FOL'],
    units: ['нг/мл'],
  },
]

const BY_KEY = new Map(INDICATORS.map((i) => [i.key, i]))

/** Нормализация для сравнения: регистр, ё, пунктуация, пробелы. */
function canon(s: string): string {
  return s
    .toLocaleLowerCase('ru')
    .replace(/ё/g, 'е')
    .replace(/[«»"'`()[\]{}:;,]/g, ' ')
    .replace(/\s*-\s*/g, '-')
    .replace(/\s+/g, ' ')
    .replace(/\.$/, '')
    .trim()
}

const LOOKUP = new Map<string, string>()
for (const ind of INDICATORS) {
  for (const n of [ind.key, ind.name, ...ind.synonyms]) {
    const c = canon(n)
    // Первое вхождение побеждает: «лейкоциты» — кровь, «лейкоциты в моче» — отдельный ключ.
    if (c && !LOOKUP.has(c)) LOOKUP.set(c, ind.key)
  }
}

/** Ключ справочника по названию с бланка или null, если показатель не знаком. */
export function normalizeIndicator(name: string | null | undefined): string | null {
  if (!name) return null
  const c = canon(name)
  if (!c) return null
  const direct = LOOKUP.get(c)
  if (direct) return direct
  // «Гемоглобин (HGB)» и «HGB, гемоглобин» — пробуем части по отдельности.
  for (const part of name.split(/[(),/]/)) {
    const key = LOOKUP.get(canon(part))
    if (key) return key
  }
  return null
}

export function getIndicator(key: string): Indicator | undefined {
  return BY_KEY.get(key)
}

/** Что хранить в поле indicator: ключ справочника, если узнали, иначе текст как ввела женщина. */
export function indicatorToStore(name: string): string {
  return normalizeIndicator(name) ?? name.trim().replace(/\s+/g, ' ').slice(0, 120)
}

/** Название для экрана: из справочника по ключу или сохранённый текст как есть. */
export function indicatorLabel(indicator: string): string {
  return BY_KEY.get(indicator)?.name ?? indicator
}

export function defaultUnit(indicator: string): string {
  return BY_KEY.get(indicator)?.units[0] ?? ''
}

/** Все единицы из справочника — подсказки для поля ввода. */
export const ALL_UNITS: string[] = [...new Set(INDICATORS.flatMap((i) => i.units).filter(Boolean))]

// ——— Числа и диапазоны ———

export type ParsedNumber = {
  value: number
  /** Знак сравнения с бланка: «<0,1» → '<'. */
  comparator: '<' | '>' | '≤' | '≥' | null
}

const NUM_RE = /^([<>≤≥]|<=|>=)?\s*([+-]?\d+(?:[.,]\d+)?)$/

/** «12,5» → 12.5; «<0,1» → 0.1 со знаком '<'; «1 234,5» → 1234.5. Не число — null. */
export function parseNumber(input: string | number | null | undefined): ParsedNumber | null {
  if (typeof input === 'number')
    return Number.isFinite(input) ? { value: input, comparator: null } : null
  if (typeof input !== 'string') return null
  const s = input.trim().replace(/(\d)[\s\u00a0\u202f](?=\d{3}\b)/g, '$1')
  const m = NUM_RE.exec(s)
  if (!m) return null
  const value = Number(m[2]!.replace(',', '.'))
  if (!Number.isFinite(value)) return null
  const raw = m[1] ?? null
  const comparator = raw === '<=' ? '≤' : raw === '>=' ? '≥' : (raw as ParsedNumber['comparator'])
  return { value, comparator }
}

export type ParsedRange = {
  low: number | null
  high: number | null
  /** Текст диапазона, как на бланке (нормализованный): «120–140», «<5». */
  text: string
}

/**
 * Диапазон с бланка: «120–140», «120 - 140», «3,5…5,5», «<5», «до 5», «>1», «от 1».
 * Пусто или непонятно — null (тогда сохраняем только refText как есть).
 */
export function parseRange(input: string | null | undefined): ParsedRange | null {
  if (!input) return null
  const s = input.trim().replace(/\s+/g, ' ')
  if (!s) return null
  const num = String.raw`([+-]?\d+(?:[.,]\d+)?)`
  const toN = (v: string) => Number(v.replace(',', '.'))

  const between = new RegExp(
    String.raw`^(?:от\s*)?${num}\s*(?:-|–|—|…|\.\.\.?|до)\s*${num}$`,
    'i',
  ).exec(s)
  if (between) {
    const low = toN(between[1]!)
    const high = toN(between[2]!)
    if (low > high) return null
    return { low, high, text: `${between[1]}–${between[2]}` }
  }
  const upper = new RegExp(String.raw`^(?:<|<=|≤|до|менее)\s*${num}$`, 'i').exec(s)
  if (upper) return { low: null, high: toN(upper[1]!), text: `<${upper[1]}` }
  const lower = new RegExp(String.raw`^(?:>|>=|≥|от|более)\s*${num}$`, 'i').exec(s)
  if (lower) return { low: toN(lower[1]!), high: null, text: `>${lower[1]}` }
  return null
}

/**
 * Вне диапазона, напечатанного на бланке? true / false; null — диапазона нет, сравнивать не с чем.
 * Это не оценка «норма/не норма», а простое сравнение с её же бланком (rules.md 1.5).
 */
export function isOutsideBlankRange(
  value: number | null | undefined,
  refLow: number | null | undefined,
  refHigh: number | null | undefined,
): boolean | null {
  if (value === null || value === undefined || !Number.isFinite(value)) return null
  const hasLow = typeof refLow === 'number' && Number.isFinite(refLow)
  const hasHigh = typeof refHigh === 'number' && Number.isFinite(refHigh)
  if (!hasLow && !hasHigh) return null
  if (hasLow && value < refLow) return true
  if (hasHigh && value > refHigh) return true
  return false
}

/** Диапазон для подписи: как на бланке, иначе из чисел. */
export function formatRange(
  refLow: number | null,
  refHigh: number | null,
  refText: string | null,
): string | null {
  if (refText && refText.trim()) return refText.trim()
  if (refLow !== null && refHigh !== null) return `${formatNumber(refLow)}–${formatNumber(refHigh)}`
  if (refHigh !== null) return `<${formatNumber(refHigh)}`
  if (refLow !== null) return `>${formatNumber(refLow)}`
  return null
}

/** Число по-русски, без лишних нулей: 12.5 → «12,5». */
export function formatNumber(n: number): string {
  return n.toLocaleString('ru-RU', { maximumFractionDigits: 3, useGrouping: false })
}

// ——— Ряды для графика ———

export type LabValuePoint = {
  id: string
  indicator: string
  /** `YYYY-MM-DD`. */
  takenAt: string
  week: number | null
  phase: 'pregnancy' | 'postpartum' | null
  value: number | null
  valueText: string | null
  unit: string
  refLow: number | null
  refHigh: number | null
  refText: string | null
}

export type LabSeries = {
  /** indicator + единица: разные единицы — разные ряды, чтобы не смешивать шкалы. */
  id: string
  indicator: string
  label: string
  unit: string
  points: LabValuePoint[]
  latest: LabValuePoint
}

/** Ряды по показателям: точки по дате (старые слева), ряды — по дате последнего значения. */
export function buildSeries(values: LabValuePoint[]): LabSeries[] {
  const map = new Map<string, LabValuePoint[]>()
  for (const v of values) {
    const id = seriesId(v.indicator, v.unit)
    const list = map.get(id)
    if (list) list.push(v)
    else map.set(id, [v])
  }
  const out: LabSeries[] = []
  for (const [id, points] of map) {
    points.sort((a, b) => a.takenAt.localeCompare(b.takenAt) || a.id.localeCompare(b.id))
    const latest = points[points.length - 1]!
    out.push({
      id,
      indicator: latest.indicator,
      label: indicatorLabel(latest.indicator),
      unit: latest.unit,
      points,
      latest,
    })
  }
  return out.sort(
    (a, b) =>
      b.latest.takenAt.localeCompare(a.latest.takenAt) || a.label.localeCompare(b.label, 'ru'),
  )
}

export function seriesId(indicator: string, unit: string): string {
  return `${indicator}|${unit.trim()}`
}

/** Текст для дневника: «Ферритин 12 нг/мл (14.02, 25 неделя) — спросить врача». Без оценок. */
export function askDoctorText(
  p: Pick<
    LabValuePoint,
    'indicator' | 'value' | 'valueText' | 'unit' | 'takenAt' | 'week' | 'phase'
  >,
  showWeek = true,
): string {
  const value = formatValue(p)
  const unit = p.unit ? ` ${p.unit}` : ''
  const [, m, d] = p.takenAt.split('-')
  const week =
    showWeek && p.week
      ? `, ${p.week} ${p.phase === 'postpartum' ? 'неделя после родов' : 'неделя'}`
      : ''
  return `${indicatorLabel(p.indicator)} ${value}${unit} (${d}.${m}${week}) — спросить врача`
}

/** Значение как на бланке: текст («<0,1») приоритетнее числа. */
export function formatValue(p: Pick<LabValuePoint, 'value' | 'valueText'>): string {
  if (p.valueText) return p.valueText
  return p.value !== null ? formatNumber(p.value) : ''
}
