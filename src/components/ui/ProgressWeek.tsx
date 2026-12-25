import { cn } from './cn'

export type ProgressWeekProps = {
  week: number
  /** pregnancy — «неделя 24 из 40»; postpartum — «12-я неделя после родов» (из 40). */
  stage?: 'pregnancy' | 'postpartum'
  total?: number
  /** День недели 1–7, если известен. */
  day?: number
  /** hero — крупная цифра (шапка «Сегодня»); compact — строка. */
  size?: 'hero' | 'compact'
  /** onHero — белым по цветной шапке; default — на светлом фоне. */
  tone?: 'default' | 'onHero'
  className?: string
}

/**
 * Неделя текущего этапа: крупная цифра + шкала из 40 засечек. Цифра продублирована текстом для диктора.
 * В тихом режиме не показывается: экраны не должны его рендерить, in-[.quiet]:hidden — страховка.
 */
export function ProgressWeek({
  week,
  stage = 'pregnancy',
  total = 40,
  day,
  size = 'hero',
  tone = 'default',
  className,
}: ProgressWeekProps) {
  const clamped = Math.min(Math.max(week, 1), total)
  const postpartum = stage === 'postpartum'
  const onHero = tone === 'onHero'
  const label = postpartum ? 'неделя после родов' : 'неделя'
  const valueText = postpartum ? `${week}-я неделя после родов из ${total}` : `Неделя ${week} из ${total}`
  const fill = onHero ? 'bg-on-hero' : postpartum ? 'bg-secondary' : 'bg-accent'
  const empty = onHero ? 'bg-on-hero/30' : 'bg-ink/15'

  return (
    <div className={cn('flex flex-col gap-3 in-[.quiet]:hidden', className)}>
      <p className="sr-only">
        {valueText}
        {day ? `, день ${day}` : ''}
      </p>
      <div aria-hidden="true" className={cn('flex items-end gap-3', onHero && 'justify-center')}>
        <span
          className={cn(
            'font-bold leading-[0.85] tracking-[-0.03em] tabular-nums',
            onHero ? 'text-on-hero' : postpartum ? 'text-secondary' : 'text-accent',
            size === 'hero' ? 'text-[5.5rem]' : 'text-[3rem]',
          )}
        >
          {week}
        </span>
        <span className="flex flex-col pb-1 text-left">
          <span className={cn('text-body font-semibold', onHero ? 'text-on-hero' : 'text-ink')}>{label}</span>
          <span className={cn('text-caption tabular-nums', onHero ? 'text-on-hero-muted' : 'text-ink-muted')}>
            из {total}
            {day ? ` · день ${day}` : ''}
          </span>
        </span>
      </div>
      <div
        role="progressbar"
        aria-label={postpartum ? 'Неделя после родов' : 'Неделя'}
        aria-valuemin={1}
        aria-valuemax={total}
        aria-valuenow={clamped}
        aria-valuetext={valueText}
        className="flex h-2 items-center gap-[3px]"
      >
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className={cn('h-2 flex-1 rounded-pill', i < clamped ? fill : empty)} />
        ))}
      </div>
    </div>
  )
}
