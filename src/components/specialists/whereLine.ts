import type { SpecialistListItem } from '@/data/specialists'
import { FORMATS } from '@/lib/specialists/specializations'

/** «Ленинский, Центральный · выезд, онлайн» — где и как работает. */
export function whereLine(s: Pick<SpecialistListItem, 'districts' | 'formats'>): string {
  const formats = FORMATS.filter((f) => s.formats.includes(f.value)).map((f) => f.short)
  const districts = s.districts.length > 2 ? [...s.districts.slice(0, 2), `ещё ${s.districts.length - 2}`] : s.districts
  return [districts.join(', '), formats.join(', ')].filter(Boolean).join(' · ')
}
