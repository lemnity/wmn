import { cn } from '../ui/cn'

/**
 * Пометка платного размещения (rules.md 7.2, 38-ФЗ «О рекламе»). Нейтральная, не красная;
 * рекламодатель и erid — рядом, когда известны (маркировка через ОРД — на будущее).
 */
export function AdMark({
  advertiser,
  erid,
  className,
}: {
  advertiser?: string | null
  erid?: string | null
  className?: string
}) {
  const details = [advertiser, erid ? `erid: ${erid}` : null].filter(Boolean).join(' · ')
  return (
    <span className={cn('inline-flex flex-wrap items-center gap-x-2 gap-y-0.5', className)}>
      <span className="inline-flex items-center rounded-xs border border-line bg-surface-sunken px-1.5 py-px text-caption font-medium text-ink-muted">
        Реклама
      </span>
      {details ? <span className="text-caption text-ink-muted">{details}</span> : null}
    </span>
  )
}
