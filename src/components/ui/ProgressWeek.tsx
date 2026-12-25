import { cn } from './cn'

export type ProgressWeekProps = {
  week: number
  /** pregnancy — «неделя 24 из 40»; postpartum — «12-я неделя после родов» (из 40). */
  stage?: 'pregnancy' | 'postpartum'
  total?: number
  /** День недели 1–7, если известен. */
  day?: number
  /** hero — огромная цифра как графический элемент (разворот «Сегодня»); compact — строка. */
  size?: 'hero' | 'compact'
  className?: string
}

/**
 * Неделя текущего этапа. Цифра — главный графический элемент экрана, шкала из 40 тонких засечек.
 * В тихом режиме не показывается (art-direction 2.3): экраны не должны его рендерить, in-[.quiet]:hidden — страховка.
 */
export function ProgressWeek({ week, stage = 'pregnancy', total = 40, day, size = 'hero', className }: ProgressWeekProps) {
  const clamped = Math.min(Math.max(week, 1), total)
  const postpartum = stage === 'postpartum'
  const label = postpartum ? 'неделя после родов' : 'неделя'
  const valueText = postpartum ? `${week}-я неделя после родов из ${total}` : `Неделя ${week} из ${total}`

  return (
    <div className={cn('flex flex-col gap-4 in-[.quiet]:hidden', className)}>
      <p className="sr-only">
        {valueText}
        {day ? `, день ${day}` : ''}
      </p>
      <div aria-hidden="true" className="flex items-end gap-4">
        <span
          className={cn(
            'font-display font-semibold leading-[0.8] tracking-[-0.04em] tabular-nums',
            postpartum ? 'text-secondary' : 'text-accent',
            size === 'hero' ? 'text-[8.5rem]' : 'text-[3.5rem]',
          )}
        >
          {week}
        </span>
        <span className="flex flex-col pb-1">
          <span className="font-display text-title-sm italic text-ink">{label}</span>
          <span className="text-caption text-ink-muted tabular-nums">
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
        className="flex h-3 items-end gap-[3px]"
      >
        {Array.from({ length: total }, (_, i) => {
          const n = i + 1
          const done = n <= clamped
          const major = n % 10 === 0
          return (
            <span
              key={n}
              className={cn(
                'flex-1 rounded-[1px]',
                major ? 'h-3' : 'h-2',
                done ? (postpartum ? 'bg-secondary' : 'bg-accent') : 'bg-ink/15',
                n === clamped && 'h-3',
              )}
            />
          )
        })}
      </div>
    </div>
  )
}
