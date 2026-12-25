import { Droplets } from 'lucide-react'
import Link from 'next/link'

import type { WashingWarning } from '@/data/today'

import { formatRange } from '../mock'
import { Notice } from '../ui/Notice'

/**
 * Мойка своего роддома рядом с ПДР (окно ±14 дней) и роддома, которые в это время принимают.
 * Тон спокойный: «вас направят в другой — это нормально» (art-direction 6).
 */
export function WashingNotice({ washing }: { washing: WashingWarning }) {
  const ranges = washing.periods.map((p) => formatRange(p.startsAt, p.endsAt)).join(', ')
  return (
    <Notice
      tone="warning"
      icon={<Droplets strokeWidth={1.75} />}
      title={`${ranges} — мойка в вашем роддоме`}
      action={
        washing.alternatives.length ? (
          <div className="flex flex-col gap-1">
            <p className="text-body-sm font-semibold">Какие роддома принимают в эти дни</p>
            <ul className="flex flex-col">
              {washing.alternatives.map((m) => (
                <li key={m.id}>
                  <Link
                    href={`/roddoma/${m.slug}`}
                    className="inline-flex min-h-tap items-center font-semibold underline underline-offset-4"
                  >
                    {m.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <Link href="/roddoma?free=1" className="inline-flex min-h-tap items-center font-semibold underline underline-offset-4">
            Какие роддома принимают
          </Link>
        )
      }
    >
      Это близко к вашей дате. В дни мойки роддом не принимает, вас направят в другой — это нормально.
    </Notice>
  )
}
