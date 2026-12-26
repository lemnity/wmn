import type { CSSProperties } from 'react'

import { cn } from './cn'

export type CountUpProps = {
  /** Итоговое целое число. Дробные и ≥ 10 000 показываются статично (без досчёта). */
  value: number
  /** С какого числа начинать. По умолчанию 0. */
  from?: number
  /** Досчитывать при монтировании (только motion-safe). */
  animate?: boolean
  className?: string
}

/**
 * Досчёт числа (art-direction-v4.md, «Движение»): 0 → value за 1 с вместе с прорисовкой тропинки.
 * Чистый CSS (@property --count-up + counter()), поэтому работает в серверных компонентах и с SSR:
 * без мигания «итог → 0 → итог» после гидратации. При reduced-motion и в браузерах без @property —
 * сразу итог. Диктор читает итог из sr-only, анимированные цифры скрыты.
 *
 * Шрифт и размер задаёт родитель: <span className="font-display text-display"><CountUp value={25} /></span>.
 */
export function CountUp({ value, from = 0, animate = true, className }: CountUpProps) {
  const animatable = Number.isInteger(value) && Number.isInteger(from) && Math.abs(value) < 10000
  if (!animatable) {
    return <span className={cn('tabular-nums', className)}>{value.toLocaleString('ru-RU')}</span>
  }
  return (
    <span className={cn('tabular-nums', className)}>
      <span className="sr-only">{value}</span>
      <span
        aria-hidden="true"
        className={cn('count-up', animate && 'motion-safe:animate-count-up')}
        style={{ '--count-to': value, '--count-from': from } as CSSProperties}
      />
    </span>
  )
}
