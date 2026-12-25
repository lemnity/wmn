import { Info } from 'lucide-react'

/** Обязательный дисклеймер каталога (rules.md 1.5, PRD 5.3.2). */
export const SPECIALISTS_DISCLAIMER =
  'Специалисты каталога не оказывают медицинскую помощь. Если что-то беспокоит в самочувствии — к врачу, а срочно — 103.'

export function SpecialistsDisclaimer({ className }: { className?: string }) {
  return (
    <p className={className ?? 'flex items-start gap-2 px-1 text-caption text-ink-muted'}>
      <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} />
      <span>{SPECIALISTS_DISCLAIMER}</span>
    </p>
  )
}
