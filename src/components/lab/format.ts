import type { LabValuePoint } from '@/lib/lab/indicators'

/** Чистые подписи для «Моих анализов» — годятся и для серверных, и для клиентских компонентов. */

export function weekLabel(p: Pick<LabValuePoint, 'week' | 'phase'>): string | null {
  if (!p.week) return null
  return p.phase === 'postpartum' ? `${p.week}-я неделя после родов` : `${p.week} неделя`
}

export function dayShort(day: string): string {
  const [y, m, d] = day.split('-')
  return `${d}.${m}.${y}`
}
