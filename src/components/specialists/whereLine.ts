import type { SpecialistListItem } from '@/data/specialists'
import { FORMATS } from '@/lib/specialists/specializations'

type Where = Pick<SpecialistListItem, 'districts' | 'formats'>

/** Районы (до двух и «ещё N») и форматы по отдельности — чтобы показывать строками, без «·». */
export function whereParts(s: Where): { districts: string; formats: string } {
  const formats = FORMATS.filter((f) => s.formats.includes(f.value)).map((f) => f.short)
  const districts =
    s.districts.length > 2 ? [...s.districts.slice(0, 2), `ещё ${s.districts.length - 2}`] : s.districts
  return { districts: districts.join(', '), formats: formats.join(', ') }
}

/** «Ленинский, Центральный; выезд, онлайн» — где и как работает, одной строкой (для описаний). */
export function whereLine(s: Where): string {
  const { districts, formats } = whereParts(s)
  return [districts, formats].filter(Boolean).join('; ')
}
