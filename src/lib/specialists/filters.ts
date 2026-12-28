import { DISTRICTS } from '@/data/labels'
import type { DistrictValue } from '@/data/types'

import { isFormat, isSpecialization, type FormatValue, type SpecializationValue } from './specializations'

/** Фильтры каталога специалистов. Живут в URL: /specialisty?spec=doula&district=leninsky&format=visit */
export type SpecialistFilters = {
  spec?: SpecializationValue
  district?: DistrictValue
  formats?: FormatValue[]
}

type SearchParams = Record<string, string | string[] | undefined>

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)
const all = (v: string | string[] | undefined) => (v === undefined ? [] : Array.isArray(v) ? v : [v])
const isDistrict = (v: unknown): v is DistrictValue =>
  typeof v === 'string' && DISTRICTS.some((d) => d.value === v)

/** Неизвестные значения молча отбрасываем — URL правят руками. */
export function parseSpecialistParams(sp: SearchParams): SpecialistFilters {
  const out: SpecialistFilters = {}
  const spec = first(sp.spec)
  if (isSpecialization(spec)) out.spec = spec
  const district = first(sp.district)
  if (isDistrict(district)) out.district = district
  const formats = Array.from(new Set(all(sp.format).filter(isFormat)))
  if (formats.length) out.formats = formats
  return out
}

export function specialistsHref(f: SpecialistFilters): string {
  const p = new URLSearchParams()
  if (f.spec) p.set('spec', f.spec)
  if (f.district) p.set('district', f.district)
  for (const fmt of Array.from(new Set(f.formats ?? []))) p.append('format', fmt)
  const qs = p.toString()
  return qs ? `/specialisty?${qs}` : '/specialisty'
}

export function hasActiveSpecialistFilters(f: SpecialistFilters): boolean {
  return Boolean(f.spec || f.district || f.formats?.length)
}

type Condition = Record<string, { in: string[] }>

/**
 * Условие where для Payload (простой объект, без импорта Payload).
 * Район не сужает онлайн-поиск: если выбран «Онлайн», район не важен.
 */
export function specialistWhere(f: SpecialistFilters): { and?: Condition[] } {
  const and: Condition[] = []
  const formats = f.formats ?? []
  if (f.spec) and.push({ specializations: { in: [f.spec] } })
  if (f.district && !formats.includes('online')) and.push({ districts: { in: [f.district] } })
  for (const fmt of formats) and.push({ formats: { in: [fmt] } })
  return and.length ? { and } : {}
}

/** Тихий режим: из каталога остаются только психологи (screens.md 3.24). */
export function quietFilters(f: SpecialistFilters): SpecialistFilters {
  return { ...f, spec: 'psychologist' }
}
