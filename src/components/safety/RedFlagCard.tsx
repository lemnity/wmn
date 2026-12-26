import { Phone, TriangleAlert } from 'lucide-react'

import type { RedFlag } from '../mock'

/** Карточка «Красного флага». Одно из двух мест, где разрешён --color-urgent*. */
export function RedFlagCard({ flag, headingLevel = 3 }: { flag: RedFlag; headingLevel?: 2 | 3 }) {
  const Heading = headingLevel === 2 ? 'h2' : 'h3'
  return (
    <article className="flex w-full flex-col gap-3 rounded-lg bg-urgent-soft p-4 lg:p-5">
      <div className="flex items-start gap-3">
        <TriangleAlert aria-hidden="true" className="mt-0.5 size-6 shrink-0 text-urgent-ink" strokeWidth={1.75} />
        <div className="flex flex-col gap-1">
          <Heading className="text-title-sm font-semibold text-urgent-ink">{flag.title}</Heading>
          <p className="text-body text-ink">{flag.body}</p>
        </div>
      </div>
      <a
        href="tel:103"
        className="mt-auto inline-flex min-h-tap items-center justify-center gap-2 self-start rounded-pill bg-urgent px-5 text-body-sm font-semibold text-on-urgent hover:bg-urgent-strong"
      >
        <Phone aria-hidden="true" className="size-5" strokeWidth={2} />
        Позвонить 103
      </a>
    </article>
  )
}
