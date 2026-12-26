import { Info } from 'lucide-react'

/** Обязательный дисклеймер каталога (rules.md 1.5, PRD 5.3.2). */
export const SPECIALISTS_DISCLAIMER =
  'Специалисты каталога не оказывают медицинскую помощь. Если беспокоит самочувствие, обратитесь к врачу, а если срочно, звоните 103.'

export function SpecialistsDisclaimer({ className }: { className?: string }) {
  return (
    <p className={className ?? 'flex max-w-[65ch] items-start gap-2 text-caption text-ink-muted'}>
      <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} />
      <span>{SPECIALISTS_DISCLAIMER}</span>
    </p>
  )
}
