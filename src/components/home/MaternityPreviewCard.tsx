import { ArrowUpRight, CircleCheck, Droplets, Video } from 'lucide-react'
import Link from 'next/link'

import { currentWashing, formatDay, formatRange, isWashingNow, type Maternity } from '../mock'

/**
 * Роддом строкой журнального оглавления: порядковый номер, название крупно Lora,
 * статус мойки словом и иконкой, свежесть данных. Без рамки — разделяют тонкие линейки списка.
 */
export function MaternityPreviewCard({ maternity, index }: { maternity: Maternity; index?: number }) {
  const washing = currentWashing(maternity)
  const now = washing ? isWashingNow(washing) : false
  return (
    <Link
      href={`/roddoma/${maternity.slug}`}
      className="group grid grid-cols-[2.25rem_1fr_auto] items-start gap-x-3 py-5"
    >
      <span className="pt-1 font-display text-body-sm italic text-ink-muted tabular-nums">
        {index !== undefined ? String(index + 1).padStart(2, '0') : ''}
      </span>
      <span className="flex min-w-0 flex-col gap-1.5">
        <span className="font-display text-[1.375rem] leading-[1.2] font-semibold text-ink decoration-1 underline-offset-4 group-hover:underline">
          {maternity.name}
        </span>
        <span className="text-body-sm text-ink-muted">
          {maternity.district} · {maternity.address}
        </span>
        <span className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-caption font-medium">
          {washing ? (
            <span className="inline-flex items-center gap-1.5 text-wash-warning">
              <Droplets aria-hidden="true" className="size-4" strokeWidth={1.75} />
              {now ? `Мойка до ${formatDay(washing.endsAt)}` : `Мойка ${formatRange(washing.startsAt, washing.endsAt)}`}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-success">
              <CircleCheck aria-hidden="true" className="size-4" strokeWidth={1.75} />
              Принимает
            </span>
          )}
          {maternity.hasVideo ? (
            <span className="inline-flex items-center gap-1.5 text-secondary">
              <Video aria-hidden="true" className="size-4" strokeWidth={1.75} />
              Видео изнутри
            </span>
          ) : null}
          <span className="text-ink-muted tabular-nums">обновлено {formatDay(maternity.contentUpdatedAt)}</span>
        </span>
      </span>
      <ArrowUpRight
        aria-hidden="true"
        className="mt-1.5 size-5 text-ink-muted transition-transform duration-200 ease-calm group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent"
        strokeWidth={1.5}
      />
    </Link>
  )
}
