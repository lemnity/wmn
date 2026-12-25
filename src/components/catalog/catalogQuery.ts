import { isDistrict, isService } from '@/data/labels'
import type { MaternityFilters } from '@/data/types'

type SearchParams = Record<string, string | string[] | undefined>

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)
const all = (v: string | string[] | undefined) =>
  v === undefined ? [] : Array.isArray(v) ? v : [v]

/** Разбор searchParams каталога. Неизвестные значения молча отбрасываем — URL правят руками. */
export function parseCatalogParams(sp: SearchParams): MaternityFilters {
  const district = first(sp.district)
  const q = first(sp.q)?.slice(0, 80)
  const services = Array.from(new Set(all(sp.service).filter(isService)))
  return {
    q: q?.trim() || undefined,
    district: isDistrict(district) ? district : undefined,
    services: services.length ? services : undefined,
    acceptingNow: first(sp.free) === '1' || undefined,
    hasVideo: first(sp.video) === '1' || undefined,
  }
}

/** Обратно в строку запроса: одинаковые фильтры дают одинаковый URL. */
export function catalogHref(f: MaternityFilters): string {
  const p = new URLSearchParams()
  if (f.q) p.set('q', f.q)
  if (f.district) p.set('district', f.district)
  for (const s of f.services ?? []) p.append('service', s)
  if (f.acceptingNow) p.set('free', '1')
  if (f.hasVideo) p.set('video', '1')
  const qs = p.toString()
  return qs ? `/roddoma?${qs}` : '/roddoma'
}

export function hasActiveFilters(f: MaternityFilters): boolean {
  return Boolean(f.q || f.district || f.services?.length || f.acceptingNow || f.hasVideo)
}
