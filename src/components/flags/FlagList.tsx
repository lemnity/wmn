import { ShieldCheck } from 'lucide-react'

import { formatDayNumeric } from '@/data/dates'
import type { RedFlagView } from '@/data/types'

import { RedFlagCard } from '../safety/RedFlagCard'

/** Последняя проверка набора врачом. */
function latestReview(flags: RedFlagView[]): { by?: string; at: string } | null {
  let best: { by?: string; at: string } | null = null
  for (const f of flags) {
    if (f.reviewedAt && (!best || f.reviewedAt > best.at))
      best = { by: f.reviewedBy, at: f.reviewedAt }
  }
  return best
}

/** Список «Красных флагов» одного этапа с подписью о проверке врачом (rules.md 1.4). */
export function FlagList({ flags, title }: { flags: RedFlagView[]; title: string }) {
  const review = latestReview(flags)
  return (
    <section aria-label={title} className="flex flex-col gap-4">
      <p className="flex items-start gap-2 text-caption text-ink-muted">
        <ShieldCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} />
        {review ? (
          <span className="tabular-nums">
            Проверено акушером-гинекологом{review.by ? ` (${review.by})` : ''},{' '}
            {formatDayNumeric(review.at)}
          </span>
        ) : (
          <span>Текст на проверке у акушера-гинеколога.</span>
        )}
      </p>
      {flags.length ? (
        <ul className="grid gap-3 xl:grid-cols-2">
          {flags.map((f) => (
            <li key={f.id} className="flex">
              <RedFlagCard flag={f} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-body text-ink">
          Список готовится вместе с врачом. Если вам очень плохо, больно, идёт кровь или подтекают
          воды, звоните 103.
        </p>
      )}
    </section>
  )
}
