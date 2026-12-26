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
  /** onHero — по цветной шапке; onInverse — на тёмной бенто-карточке (ПК); default — на светлом фоне. */
  tone?: 'default' | 'onHero' | 'onInverse'
  /** По умолчанию на шапке цифра по центру; главная (home.md 5) ставит её по левому краю. */
  align?: 'start' | 'center'
  className?: string
}

/**
 * Неделя текущего этапа: крупная цифра (Unbounded) + шкала из 40 засечек. Цифра продублирована текстом для диктора.
 * v4: для главного места экрана используйте ui/Path («Тропинка») — ProgressWeek остаётся компактной шкалой.
 * В тихом режиме не показывается: экраны не должны его рендерить, in-[.quiet]:hidden — страховка.
 */
export function ProgressWeek({
  week,
  stage = 'pregnancy',
  total = 40,
  day,
  size = 'hero',
  tone = 'default',
  align,
  className,
}: ProgressWeekProps) {
  const clamped = Math.min(Math.max(week, 1), total)
  const postpartum = stage === 'postpartum'
  const onHero = tone === 'onHero'
  const onInverse = tone === 'onInverse'
  const centered = (align ?? (onHero ? 'center' : 'start')) === 'center'
  const label = postpartum ? 'неделя после родов' : 'неделя'
  const valueText = postpartum ? `${week}-я неделя после родов из ${total}` : `Неделя ${week} из ${total}`
  const fill = onInverse
    ? postpartum
      ? 'bg-on-inverse-secondary'
      : 'bg-on-inverse-accent'
    : postpartum
      ? 'bg-secondary'
      : 'bg-accent'
  const empty = onHero ? 'bg-on-hero/20' : onInverse ? 'bg-on-inverse/20' : 'bg-ink/15'
  const numberColor = onHero
    ? 'text-on-hero'
    : onInverse
      ? postpartum
        ? 'text-on-inverse-secondary'
        : 'text-on-inverse'
      : postpartum
        ? 'text-secondary'
        : 'text-accent'

  return (
    <div className={cn('flex flex-col gap-3 in-[.quiet]:hidden', className)}>
      <p className="sr-only">
        {valueText}
        {day ? `, день ${day}` : ''}
      </p>
      <div aria-hidden="true" className={cn('flex items-end gap-3', centered && 'justify-center')}>
        <span
          className={cn(
            'font-display leading-[0.85] font-semibold tracking-[-0.04em] tabular-nums',
            numberColor,
            size === 'hero' ? 'text-[4.5rem]' : 'text-[2.5rem]',
          )}
        >
          {week}
        </span>
        <span className="flex flex-col pb-1 text-left">
          <span className={cn('text-body font-semibold', onHero ? 'text-on-hero' : onInverse ? 'text-on-inverse' : 'text-ink')}>
            {label}
          </span>
          <span
            className={cn(
              'text-caption tabular-nums',
              onHero ? 'text-on-hero-muted' : onInverse ? 'text-on-inverse-muted' : 'text-ink-muted',
            )}
          >
            из {total}
            {day ? `, день ${day}` : ''}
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
          <span
            key={i}
            className={cn(
              'flex-1 rounded-pill',
              i < clamped ? fill : empty,
              // Текущая неделя чуть выше остальных — точка «вы здесь» без отдельного маркера
              i === clamped - 1 ? 'h-3' : 'h-2',
            )}
          />
        ))}
      </div>
    </div>
  )
}
