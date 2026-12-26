import { ChevronRight } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'

import { cn } from './cn'

export type SectionTitleProps = {
  children: ReactNode
  /** Уровень заголовка. По умолчанию h2. */
  as?: 'h1' | 'h2' | 'h3'
  /**
   * md — 20px Unbounded (секция экрана), lg — 24px (заголовок экрана), xl — 32px (герой),
   * sm — 16px Onest semibold (подпись группы списка: Unbounded мельче 20px не ставим).
   */
  size?: 'sm' | 'md' | 'lg' | 'xl'
  /** Короткое пояснение под заголовком — одной фразой, без «·»-цепочек. */
  description?: ReactNode
  /** Ссылка справа: «Все события», «Календарь». */
  action?: { href: string; label: string }
  /** onInverse — на сливовом блоке. */
  tone?: 'default' | 'onInverse' | 'onHero'
  id?: string
  className?: string
}

const sizes = {
  sm: 'font-sans text-body-sm font-semibold',
  md: 'font-display text-title-sm font-semibold tracking-[-0.01em]',
  lg: 'font-display text-title font-semibold tracking-[-0.02em]',
  xl: 'font-display text-display font-semibold',
}

const tones = {
  default: { title: 'text-ink', sub: 'text-ink-muted', link: 'text-accent' },
  onInverse: {
    title: 'text-on-inverse',
    sub: 'text-on-inverse-muted',
    link: 'text-on-inverse-accent',
  },
  onHero: { title: 'text-on-hero', sub: 'text-on-hero-muted', link: 'text-on-hero' },
}

/**
 * Заголовок секции v4: характер несёт шрифт (Unbounded), а не иконка в квадрате над ним.
 * Без надзаголовков, без капса, без выделения одного слова цветом. Выравнивание — по левому краю.
 */
export function SectionTitle({
  children,
  as: Tag = 'h2',
  size = 'md',
  description,
  action,
  tone = 'default',
  id,
  className,
}: SectionTitleProps) {
  const t = tones[tone]
  return (
    <div className={cn('flex flex-col gap-1', className)}>
      <div className="flex items-baseline justify-between gap-3">
        <Tag id={id} className={cn('min-w-0 text-balance', sizes[size], t.title)}>
          {children}
        </Tag>
        {action ? (
          <Link
            href={action.href}
            className={cn(
              '-my-3 inline-flex min-h-tap shrink-0 items-center gap-0.5 rounded-pill text-body-sm font-medium underline-offset-4 hover:underline',
              t.link,
            )}
          >
            {action.label}
            <ChevronRight aria-hidden="true" className="size-4" strokeWidth={2} />
          </Link>
        ) : null}
      </div>
      {description ? <p className={cn('max-w-[60ch] text-body-sm', t.sub)}>{description}</p> : null}
    </div>
  )
}
