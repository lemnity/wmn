import { randomBytes } from 'node:crypto'

import sharp from 'sharp'
import { describe, expect, it } from 'vitest'

import { buildChart, niceStep } from '@/lib/lab/chart'
import { decryptBytes, decryptLabText, encryptBytes, encryptLabText } from '@/lib/lab/fileCrypto'
import {
  askDoctorText,
  buildSeries,
  formatRange,
  indicatorLabel,
  indicatorToStore,
  INDICATORS,
  isOutsideBlankRange,
  normalizeIndicator,
  parseNumber,
  parseRange,
  type LabValuePoint,
} from '@/lib/lab/indicators'
import { extractJsonArray, OCR_SYSTEM_PROMPT, parseOcrResponse } from '@/lib/lab/ocr'
import { LabFileError, prepareLabFile, sniffLabMime } from '@/lib/lab/prepareFile'

describe('справочник показателей', () => {
  it('синонимы приводятся к ключу', () => {
    expect(normalizeIndicator('Гемоглобин')).toBe('hgb')
    expect(normalizeIndicator('HGB')).toBe('hgb')
    expect(normalizeIndicator('hb')).toBe('hgb')
    expect(normalizeIndicator('Гемоглобин (HGB)')).toBe('hgb')
    expect(normalizeIndicator('RBC')).toBe('rbc')
    expect(normalizeIndicator('Лейкоциты')).toBe('wbc')
    expect(normalizeIndicator('Лейкоциты в моче')).toBe('urine_leu')
    expect(normalizeIndicator('PLT')).toBe('plt')
    expect(normalizeIndicator('ТТГ')).toBe('tsh')
    expect(normalizeIndicator('TSH')).toBe('tsh')
    expect(normalizeIndicator('Т4 свободный')).toBe('ft4')
    expect(normalizeIndicator('Д-димер')).toBe('d_dimer')
    expect(normalizeIndicator('D - димер')).toBe('d_dimer')
    expect(normalizeIndicator('ферритин')).toBe('ferritin')
    expect(normalizeIndicator('Фибриноген')).toBe('fibrinogen')
    expect(normalizeIndicator('Белок в моче')).toBe('urine_protein')
    expect(normalizeIndicator('Глюкоза')).toBe('glucose')
    expect(normalizeIndicator('Свой показатель')).toBeNull()
    expect(normalizeIndicator('')).toBeNull()
  })

  it('в справочнике нет норм — только названия, синонимы и единицы', () => {
    for (const i of INDICATORS) {
      expect(Object.keys(i).sort()).toEqual(['key', 'name', 'synonyms', 'units'])
    }
  })

  it('хранение и подпись: ключ или свой текст', () => {
    expect(indicatorToStore(' HGB ')).toBe('hgb')
    expect(indicatorToStore('  Мой   показатель ')).toBe('Мой показатель')
    expect(indicatorLabel('hgb')).toBe('Гемоглобин')
    expect(indicatorLabel('Мой показатель')).toBe('Мой показатель')
  })
})

describe('parseNumber', () => {
  it('десятичная запятая и знаки', () => {
    expect(parseNumber('12,5')).toEqual({ value: 12.5, comparator: null })
    expect(parseNumber('118')).toEqual({ value: 118, comparator: null })
    expect(parseNumber('<0,1')).toEqual({ value: 0.1, comparator: '<' })
    expect(parseNumber('> 5')).toEqual({ value: 5, comparator: '>' })
    expect(parseNumber('<=3')).toEqual({ value: 3, comparator: '≤' })
    expect(parseNumber('1 234,5')).toEqual({ value: 1234.5, comparator: null })
    expect(parseNumber(7)).toEqual({ value: 7, comparator: null })
  })
  it('не число — null', () => {
    expect(parseNumber('отрицательно')).toBeNull()
    expect(parseNumber('')).toBeNull()
    expect(parseNumber('12,5 г/л')).toBeNull()
    expect(parseNumber(null)).toBeNull()
    expect(parseNumber(Number.NaN)).toBeNull()
  })
})

describe('parseRange', () => {
  it('интервал в разных записях', () => {
    expect(parseRange('120–140')).toEqual({ low: 120, high: 140, text: '120–140' })
    expect(parseRange('120 - 140')).toEqual({ low: 120, high: 140, text: '120–140' })
    expect(parseRange('3,5 — 5,5')).toEqual({ low: 3.5, high: 5.5, text: '3,5–5,5' })
    expect(parseRange('от 10 до 20')).toEqual({ low: 10, high: 20, text: '10–20' })
  })
  it('односторонние', () => {
    expect(parseRange('<5')).toEqual({ low: null, high: 5, text: '<5' })
    expect(parseRange('до 0,5')).toEqual({ low: null, high: 0.5, text: '<0,5' })
    expect(parseRange('>1')).toEqual({ low: 1, high: null, text: '>1' })
  })
  it('непонятное и перевёрнутое — null', () => {
    expect(parseRange('см. примечание')).toBeNull()
    expect(parseRange('140-120')).toBeNull()
    expect(parseRange('')).toBeNull()
  })
})

describe('isOutsideBlankRange', () => {
  it('сравнение только с диапазоном бланка', () => {
    expect(isOutsideBlankRange(110, 120, 140)).toBe(true)
    expect(isOutsideBlankRange(150, 120, 140)).toBe(true)
    expect(isOutsideBlankRange(120, 120, 140)).toBe(false)
    expect(isOutsideBlankRange(6, null, 5)).toBe(true)
    expect(isOutsideBlankRange(0.5, 1, null)).toBe(true)
    expect(isOutsideBlankRange(4, null, 5)).toBe(false)
  })
  it('без диапазона — null', () => {
    expect(isOutsideBlankRange(100, null, null)).toBeNull()
    expect(isOutsideBlankRange(null, 1, 2)).toBeNull()
  })
  it('подпись диапазона', () => {
    expect(formatRange(120, 140, null)).toBe('120–140')
    expect(formatRange(null, 5, null)).toBe('<5')
    expect(formatRange(1, null, null)).toBe('>1')
    expect(formatRange(null, null, ' 120 - 140 ')).toBe('120 - 140')
    expect(formatRange(null, null, null)).toBeNull()
  })
})

const pt = (
  id: string,
  takenAt: string,
  value: number | null,
  extra: Partial<LabValuePoint> = {},
): LabValuePoint => ({
  id,
  indicator: 'hgb',
  takenAt,
  week: null,
  phase: 'pregnancy',
  value,
  valueText: null,
  unit: 'г/л',
  refLow: 120,
  refHigh: 140,
  refText: null,
  ...extra,
})

describe('ряды и график', () => {
  it('группирует по показателю и единице, сортирует по дате', () => {
    const series = buildSeries([
      pt('2', '2027-02-14', 118),
      pt('1', '2027-01-10', 125),
      pt('3', '2027-02-01', 30, { indicator: 'ferritin', unit: 'нг/мл' }),
      pt('4', '2027-02-01', 12, { unit: 'г/дл' }),
    ])
    expect(series.map((s) => s.id)).toEqual(['hgb|г/л', 'hgb|г/дл', 'ferritin|нг/мл'])
    expect(series[0]!.points.map((p) => p.id)).toEqual(['1', '2'])
    expect(series[0]!.latest.id).toBe('2')
    expect(series[0]!.label).toBe('Гемоглобин')
  })

  it('шкала, точки и полоса диапазона', () => {
    const m = buildChart([pt('1', '2027-01-10', 125), pt('2', '2027-02-14', 110)])
    expect(m.points).toHaveLength(2)
    expect(m.points[0]!.x).toBeLessThan(m.points[1]!.x)
    // Меньшее значение — ниже (больше y)
    expect(m.points[1]!.y).toBeGreaterThan(m.points[0]!.y)
    expect(m.bands).toHaveLength(1)
    expect(m.min).toBeLessThanOrEqual(110)
    expect(m.max).toBeGreaterThanOrEqual(140)
    expect(m.yTicks.length).toBeGreaterThanOrEqual(2)
  })

  it('одна точка без диапазона и текстовые значения', () => {
    const m = buildChart([
      pt('1', '2027-01-10', 5, { refLow: null, refHigh: null }),
      pt('2', '2027-01-11', null),
    ])
    expect(m.points).toHaveLength(1)
    expect(m.bands).toHaveLength(0)
    expect(buildChart([]).points).toEqual([])
  })

  it('niceStep', () => {
    expect(niceStep(40)).toBe(10)
    expect(niceStep(3)).toBe(1)
    expect(niceStep(0.7)).toBe(0.2)
  })

  it('текст для дневника без оценок', () => {
    const t = askDoctorText({
      indicator: 'ferritin',
      value: 12,
      valueText: null,
      unit: 'нг/мл',
      takenAt: '2027-02-14',
      week: 25,
      phase: 'pregnancy',
    })
    expect(t).toBe('Ферритин 12 нг/мл (14.02, 25 неделя) — спросить врача')
    expect(
      askDoctorText(
        {
          indicator: 'ferritin',
          value: 12,
          valueText: null,
          unit: 'нг/мл',
          takenAt: '2027-02-14',
          week: 25,
          phase: 'pregnancy',
        },
        false,
      ),
    ).toBe('Ферритин 12 нг/мл (14.02) — спросить врача')
  })
})

describe('шифрование файла', () => {
  const key = randomBytes(32)
  it('туда и обратно, в шифротексте нет исходных байтов', () => {
    const plain = Buffer.from('SYNTHETIC-BLANK-1234567890'.repeat(10))
    const enc = encryptBytes(plain, key)
    expect(enc.startsWith('l1.')).toBe(true)
    expect(enc).not.toContain('SYNTHETIC')
    expect(Buffer.from(enc).includes(plain.subarray(0, 16))).toBe(false)
    expect(decryptBytes(enc, key).equals(plain)).toBe(true)
    expect(encryptBytes(plain, key)).not.toBe(enc)
  })
  it('чужой ключ и порча — ошибка', () => {
    const enc = encryptLabText('заметка', key)
    expect(decryptLabText(enc, key)).toBe('заметка')
    expect(() => decryptLabText(enc, randomBytes(32))).toThrow()
    expect(() => decryptBytes('v1.a.b.c', key)).toThrow()
  })
})

describe('подготовка файла', () => {
  it('определяет тип по сигнатуре', async () => {
    const png = await sharp({ create: { width: 4, height: 4, channels: 3, background: '#fff' } })
      .png()
      .toBuffer()
    expect(sniffLabMime(png)).toBe('image/png')
    expect(sniffLabMime(Buffer.from('%PDF-1.4 ...'))).toBe('application/pdf')
    expect(sniffLabMime(Buffer.from('GIF89a'))).toBeNull()
  })

  it('фото: поворот, без метаданных, JPEG, уменьшение', async () => {
    const src = await sharp({
      create: { width: 3000, height: 1000, channels: 3, background: '#eee' },
    })
      .jpeg()
      .withMetadata({ orientation: 6, exif: { IFD0: { Make: 'TestPhone', Model: 'X' } } })
      .toBuffer()
    expect((await sharp(src).metadata()).exif).toBeDefined()
    const out = await prepareLabFile(src)
    expect(out.mime).toBe('image/jpeg')
    const meta = await sharp(out.bytes).metadata()
    expect(meta.exif).toBeUndefined()
    expect(meta.orientation).toBeUndefined()
    // orientation 6 = поворот на 90°: ширина и высота меняются местами, длинная сторона ≤ 2400
    expect(meta.height).toBe(2400)
    expect(meta.width).toBe(800)
    expect(out.bytes.includes(Buffer.from('TestPhone'))).toBe(false)
  })

  it('PDF как есть; чужие типы, пустые и большие — ошибка', async () => {
    const pdf = Buffer.from('%PDF-1.4\n%synthetic\n')
    expect(await prepareLabFile(pdf)).toEqual({ bytes: pdf, mime: 'application/pdf' })
    await expect(prepareLabFile(Buffer.from('hello'))).rejects.toMatchObject({ code: 'bad_type' })
    await expect(prepareLabFile(Buffer.alloc(0))).rejects.toBeInstanceOf(LabFileError)
    const big = Buffer.concat([Buffer.from('%PDF-'), Buffer.alloc(10 * 1024 * 1024)])
    await expect(prepareLabFile(big)).rejects.toMatchObject({ code: 'too_large' })
  })
})

describe('распознавание: фильтр ответа модели', () => {
  it('промпт запрещает выводы и персональные данные', () => {
    expect(OCR_SYSTEM_PROMPT).toMatch(/Без выводов/)
    expect(OCR_SYSTEM_PROMPT).toMatch(/ФИО/)
  })

  it('берёт только ожидаемые поля и числовые значения', () => {
    const text = `Вот результат:\n\`\`\`json
[
  {"indicator": "HGB", "value": "118", "unit": "г/л", "ref": "120-140", "comment": "понижен, анемия", "status": "low"},
  {"indicator": "Ферритин", "value": "12,5", "unit": "нг/мл", "ref": "норма 15-150"},
  {"indicator": "ФИО пациента", "value": "Иванова", "unit": "", "ref": ""},
  {"indicator": "Дата рождения", "value": "1990", "unit": "", "ref": ""},
  {"indicator": "Белок в моче", "value": "отрицательно", "unit": "", "ref": ""},
  {"indicator": "Заключение", "value": "1", "unit": "рекомендуется консультация", "ref": ""},
  {"indicator": "HGB", "value": "119", "unit": "г/л", "ref": ""},
  "строка",
  {"indicator": "D-димер", "value": "<0,1", "unit": "мкг/мл FEU", "ref": "<0,5"}
]
\`\`\`
Гемоглобин понижен — обратитесь к врачу.`
    const rows = parseOcrResponse(text)
    expect(rows).toEqual([
      { indicator: 'hgb', label: 'Гемоглобин', value: '118', unit: 'г/л', ref: '120-140' },
      { indicator: 'ferritin', label: 'Ферритин', value: '12,5', unit: 'нг/мл', ref: '' },
      { indicator: 'd_dimer', label: 'D-димер', value: '<0,1', unit: 'мкг/мл FEU', ref: '<0,5' },
    ])
    for (const r of rows)
      expect(Object.keys(r).sort()).toEqual(['indicator', 'label', 'ref', 'unit', 'value'])
  })

  it('не JSON — пусто', () => {
    expect(parseOcrResponse('Гемоглобин в норме, всё хорошо.')).toEqual([])
    expect(extractJsonArray('{"a":1}')).toBeNull()
    expect(parseOcrResponse('[{"indicator": "HGB"')).toEqual([])
  })
})
