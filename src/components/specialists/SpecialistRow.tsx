import { BadgeCheck, ChevronRight } from 'lucide-react'
import Link from 'next/link'

import type { SpecialistListItem } from '@/data/specialists'
import {
  FORMATS,
  primarySpecialization,
  specializationEmoji,
  specializationLabel,
} from '@/lib/specialists/specializations'

import { AdMark } from './AdMark'

/** «Ленинский, Центральный · выезд, онлайн» — где и как работает. */
export function whereLine(s: Pick<SpecialistListItem, 'districts' | 'formats'>): string {
  const formats = FORMATS.filter((f) => s.formats.includes(f.value)).map((f) => f.short)
  const districts = s.districts.length > 2 ? [...s.districts.slice(0, 2), `ещё ${s.districts.length - 2}`] : s.districts
  return [districts.join(', '), formats.join(', ')].filter(Boolean).join(' · ')
}

/**
 * Специалист строкой iOS-группы: слева эмодзи направления в мягкой плитке, имя, направления,
 * где работает; справа — отметка «Проверено» и шеврон. Платное место — с пометкой «Реклама».
 */
export function SpecialistRow({ specialist, preferredSpec }: { specialist: SpecialistListItem; preferredSpec?: string }) {
  const primary = primarySpecialization(specialist.specializations, preferredSpec)
  const specs = specialist.specializations.map(specializationLabel).join(' · ')
  const where = whereLine(specialist)
  return (
    <li className="relative not-first:before:absolute not-first:before:top-0 not-first:before:right-0 not-first:before:left-[4.5rem] not-first:before:h-px not-first:before:bg-line">
      <Link
        href={`/specialisty/${specialist.slug}`}
        className="flex min-h-tap-lg items-center gap-4 px-4 py-3 transition-colors duration-200 ease-calm hover:bg-surface-sunken active:bg-surface-sunken"
      >
        <span
          aria-hidden="true"
          className="emoji inline-flex size-10 shrink-0 items-center justify-center rounded-sm bg-hero text-[1.375rem] leading-none select-none"
        >
          {specializationEmoji(primary)}
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span className="text-body font-semibold text-ink">{specialist.name}</span>
            {specialist.isSponsored ? <AdMark /> : null}
          </span>
          <span className="text-body-sm text-ink-muted">{specs}</span>
          <span className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-caption text-ink-muted">
            {where ? <span>{where}</span> : null}
            <span className="inline-flex items-center gap-1 text-success">
              <BadgeCheck aria-hidden="true" className="size-4" strokeWidth={1.75} />
              Документы проверены
            </span>
          </span>
        </span>
        <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-ink-muted" />
      </Link>
    </li>
  )
}
