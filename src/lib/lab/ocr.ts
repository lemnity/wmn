import { indicatorLabel, normalizeIndicator, parseNumber, parseRange } from './indicators'

/**
 * Распознавание бланка: промпт и фильтр ответа модели. Чистые функции, без сети.
 *
 * Модель только переписывает цифры (rules.md 1.5). Всё, что похоже на вывод, оценку
 * или персональные данные, отбрасывается здесь, даже если модель нарушила промпт.
 */

export const OCR_SYSTEM_PROMPT = [
  'Ты переписываешь показатели с фотографии бланка лабораторного анализа.',
  'Ответь только JSON-массивом объектов вида {"indicator": string, "value": string, "unit": string, "ref": string}.',
  'indicator — название показателя как на бланке; value — результат как на бланке; unit — единицы; ref — референсный интервал как напечатан на бланке, или пустая строка.',
  'Без выводов, оценок, пометок «норма», «повышен», «понижен», советов и комментариев.',
  'Не включай ФИО, дату рождения, номер полиса, адрес, телефон, номер заказа и другие персональные данные.',
  'Если показателей нет или фото не читается — ответь [].',
].join(' ')

export const OCR_USER_PROMPT = 'Перепиши показатели с этого бланка в JSON.'

export type OcrRow = {
  /** Ключ справочника или текст с бланка. */
  indicator: string
  /** Название для экрана. */
  label: string
  /** Значение строкой, как на бланке (женщина правит перед сохранением). */
  value: string
  unit: string
  ref: string
}

const MAX_ROWS = 60
const MAX_LEN = { indicator: 80, value: 24, unit: 24, ref: 40 } as const

/** Слова оценок и выводов: такие строки не показываем вовсе. */
const VERDICT_RE =
  /(заключ|вывод|коммент|интерпрет|норм|отклон|повыш|пониж|превыш|патолог|диагноз|рекоменд|совет|обратит|консульт|вероятн|возможн|анеми|диабет|опасн|тревож|плох|хорош|high|low|normal|abnormal)/i

/** Признаки персональных данных в названии или значении. */
const PII_RE =
  /(фио|ф\.и\.о|пациент|дата рождения|д\.р\.|г\.р\.|возраст|полис|снилс|паспорт|адрес|телефон|врач|направлени|заказ|№|номер)/i

function str(v: unknown, max: number): string | null {
  if (typeof v === 'number' && Number.isFinite(v)) return String(v)
  if (typeof v !== 'string') return null
  const s = v.replace(/\s+/g, ' ').trim()
  if (!s || s.length > max) return null
  return s
}

/** Достаёт первый JSON-массив из ответа (модель может обернуть его в ```json … ```). */
export function extractJsonArray(text: string): unknown[] | null {
  const start = text.indexOf('[')
  const end = text.lastIndexOf(']')
  if (start === -1 || end <= start) return null
  try {
    const parsed: unknown = JSON.parse(text.slice(start, end + 1))
    return Array.isArray(parsed) ? parsed : null
  } catch {
    return null
  }
}

/**
 * Фильтр ответа: только ожидаемые поля, только числовые значения (или «<0,1»),
 * без выводов и персональных данных, без дублей. Возвращает строки для экрана проверки.
 */
export function parseOcrResponse(text: string): OcrRow[] {
  const arr = extractJsonArray(text)
  if (!arr) return []
  const rows: OcrRow[] = []
  const seen = new Set<string>()
  for (const item of arr) {
    if (rows.length >= MAX_ROWS) break
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue
    const o = item as Record<string, unknown>
    const name = str(o.indicator, MAX_LEN.indicator)
    const value = str(o.value, MAX_LEN.value)
    if (!name || !value) continue
    if (VERDICT_RE.test(name) || PII_RE.test(name)) continue
    // Значение — только число как на бланке. Слова («повышен», «отрицательно») не переносим.
    if (!parseNumber(value)) continue
    // Оценку проверяем по исходной строке: длинный «комментарий» в unit не должен проскочить пустым.
    const rawUnit = typeof o.unit === 'string' ? o.unit : ''
    if (VERDICT_RE.test(rawUnit) || PII_RE.test(rawUnit)) continue
    const unit = str(o.unit, MAX_LEN.unit) ?? ''
    let ref = str(o.ref, MAX_LEN.ref) ?? ''
    if (ref && (VERDICT_RE.test(ref) || PII_RE.test(ref))) ref = ''
    if (ref && !parseRange(ref)) ref = ''

    const indicator = normalizeIndicator(name) ?? name
    const key = `${indicator}|${unit}`
    if (seen.has(key)) continue
    seen.add(key)
    rows.push({ indicator, label: indicatorLabel(indicator), value, unit, ref })
  }
  return rows
}
