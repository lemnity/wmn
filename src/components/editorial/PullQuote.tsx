import type { ReactNode } from 'react'

import { cn } from '../ui/cn'

/** Подсказка дня как журнальная цитата: крупная кавычка, Lora italic, источник после короткой линейки. */
export function PullQuote({ children, source, className }: { children: ReactNode; source?: string; className?: string }) {
  return (
    <figure className={cn('relative pl-10', className)}>
      <span
        aria-hidden="true"
        className="absolute -top-3 left-0 font-display text-[4.5rem] leading-none text-accent/70 select-none"
      >
        «
      </span>
      <blockquote className="font-display text-[1.375rem] leading-[1.4] text-ink italic">{children}</blockquote>
      {source ? (
        <figcaption className="mt-3 flex items-center gap-2 text-caption text-ink-muted">
          <span aria-hidden="true" className="h-px w-6 bg-ink/40" />
          {source}
        </figcaption>
      ) : null}
    </figure>
  )
}
