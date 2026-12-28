import { Droplets } from 'lucide-react'
import Link from 'next/link'

import { formatDayRange } from '@/data/dates'
import type { WashingWarning } from '@/data/today'

import { Notice } from '../ui/Notice'

const linkClass =
  'inline-flex min-h-tap items-center font-medium underline decoration-wash-warning-ink/40 underline-offset-4 transition-colors duration-200 ease-calm hover:decoration-wash-warning-ink'

/**
 * «Мой роддом закроется на санитарные дни»: санитарные дни своего роддома рядом с ПДР (окно ±14 дней)
 * и 2–3 роддома, которые в это время принимают. Тон спокойный, цвет санитарных дней, не красный:
 * «вас направят в другой — это нормально» (art-direction 6). Одна плашка на «Сегодня»,
 * в профиле и в карточке своего роддома.
 * `scheduleLink` — ссылка «Смотреть график» на страницу своего роддома (на «Сегодня»; в карточке
 * роддома не нужна — график уже на экране).
 */
export function WashingNotice({
  washing,
  scheduleLink = false,
}: {
  washing: WashingWarning
  scheduleLink?: boolean
}) {
  const ranges = washing.periods.map((p) => formatDayRange(p.startsAt, p.endsAt)).join(', ')
  const schedule = scheduleLink ? (
    <Link
      href={washing.maternity.slug ? `/roddoma/${washing.maternity.slug}` : '/roddoma'}
      className={linkClass}
    >
      Смотреть график
    </Link>
  ) : null
  return (
    <Notice
      tone="warning"
      icon={<Droplets strokeWidth={1.75} />}
      title={`Санитарные дни в вашем роддоме: ${ranges}`}
      action={
        washing.alternatives.length ? (
          <div className="flex flex-col gap-1">
            <p className="text-body-sm font-semibold">Какие роддома принимают в эти дни</p>
            <ul className="flex flex-col">
              {washing.alternatives.map((m) => (
                <li key={m.id}>
                  <Link href={`/roddoma/${m.slug}`} className={linkClass}>
                    {m.name}
                  </Link>
                </li>
              ))}
            </ul>
            {schedule}
          </div>
        ) : (
          <div className="flex flex-wrap gap-x-5">
            {schedule}
            <Link href="/roddoma" className={linkClass}>
              Все роддома
            </Link>
          </div>
        )
      }
    >
      Это близко к вашей дате. В санитарные дни роддом не принимает, вас направят в другой. Это
      нормально.
    </Notice>
  )
}
