import Link from 'next/link'

import { CountUp } from '../ui/CountUp'
import { cn } from '../ui/cn'

export type HomeFact = { value: number; label: string; href: string }

/**
 * Живые факты гостевой главной: крупное число (Gilroy, досчитывает вместе с тропинкой) и подпись,
 * каждое — ссылка в раздел. Не плитки: колонки с тонкой линией слева. Цифры из БД, нулевые скрыты.
 */
export function HomeFacts({
  facts,
  note,
  tone = 'default',
  className,
  columns = 4,
}: {
  facts: HomeFact[]
  /** Мелкая подпись под строкой: «данные роддомов обновлены 2 дня назад». */
  note?: string
  tone?: 'default' | 'onHero'
  className?: string
  /** 4 — в строку от sm (мобильная), 2 — сеткой 2×2 (узкий блок ПК). */
  columns?: 2 | 4
}) {
  const shown = facts.filter((f) => f.value > 0)
  if (!shown.length) return null
  const onHero = tone === 'onHero'
  return (
    <div className={cn('flex flex-col gap-3', className)}>
      <ul
        className={cn(
          'grid grid-cols-2 gap-x-4',
          columns === 4 ? 'gap-y-2 sm:grid-cols-4' : 'gap-y-4',
        )}
      >
        {shown.map((f) => (
          <li key={f.href}>
            <Link
              href={f.href}
              className={cn(
                'group flex min-h-tap-lg flex-col justify-center border-l-2 py-1 pl-3 transition-colors duration-200 ease-calm',
                onHero
                  ? 'border-on-hero/25 text-on-hero hover:border-on-hero'
                  : 'border-line-strong text-ink hover:border-accent',
              )}
            >
              <span className="font-display text-display leading-none font-bold tracking-[-0.02em]">
                <CountUp value={f.value} />
              </span>
              <span
                className={cn(
                  'mt-1 text-body-sm group-hover:underline group-hover:underline-offset-4',
                  onHero ? 'text-on-hero-muted' : 'text-ink-muted',
                )}
              >
                {f.label}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {note ? (
        <p className={cn('text-caption', onHero ? 'text-on-hero-muted' : 'text-ink-muted')}>
          {note}
        </p>
      ) : null}
    </div>
  )
}
