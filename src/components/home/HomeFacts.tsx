import Link from 'next/link'

import { cn } from '../ui/cn'

export type HomeFact = { value: number; label: string; href: string }

/**
 * Строка фактов гостевой главной (home.md 10.5): крупное число + подпись, каждая — ссылка.
 * Цифры живые (из БД), не «маркетинговые»; нулевые факты не показываем.
 */
export function HomeFacts({
  facts,
  note,
  tone = 'default',
  className,
  listClassName,
}: {
  facts: HomeFact[]
  /** Мелкая подпись под строкой: «данные роддомов обновлены 2 дня назад». */
  note?: string
  tone?: 'default' | 'onHero'
  className?: string
  /** Классы сетки фактов: на ПК — те же отступы, что у BentoGrid, чтобы плитки встали в колонки. */
  listClassName?: string
}) {
  const shown = facts.filter((f) => f.value > 0)
  if (!shown.length) return null
  const onHero = tone === 'onHero'
  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <ul
        className={cn(
          'grid grid-cols-2 gap-2 sm:grid-cols-4',
          shown.length === 3 && 'grid-cols-3 sm:grid-cols-3',
          listClassName,
        )}
      >
        {shown.map((f) => (
          <li key={f.href}>
            <Link
              href={f.href}
              className={cn(
                'flex min-h-tap flex-col rounded-lg border px-4 py-3 transition-colors duration-200 ease-calm',
                onHero
                  ? 'border-transparent bg-on-hero/10 text-on-hero hover:bg-on-hero/15'
                  : 'border-line bg-surface text-ink shadow-xs hover:border-line-strong',
              )}
            >
              <span className="text-[1.75rem] leading-none font-bold tracking-[-0.02em]">
                {f.value}
              </span>
              <span
                className={cn(
                  'mt-1 text-caption',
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
        <p className={cn('text-caption', onHero && 'px-1', onHero ? 'text-on-hero-muted' : 'text-ink-muted')}>
          {note}
        </p>
      ) : null}
    </div>
  )
}
