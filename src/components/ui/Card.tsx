import Link from 'next/link'
import type { HTMLAttributes, ReactNode } from 'react'

import { cn } from './cn'

export type CardTone = 'surface' | 'sunken' | 'accent' | 'secondary' | 'inverse'
type CardPadding = 'none' | 'md' | 'lg'

const toneClasses: Record<CardTone, string> = {
  surface: 'bg-surface text-ink',
  sunken: 'bg-surface-sunken text-ink',
  accent: 'bg-accent-soft text-ink',
  secondary: 'bg-secondary-soft text-ink',
  inverse: 'bg-inverse text-on-inverse [&_:focus-visible]:outline-on-inverse-accent',
}

const paddingClasses: Record<CardPadding, string> = {
  none: '',
  md: 'p-4',
  lg: 'p-6 lg:p-7',
}

export type CardProps = HTMLAttributes<HTMLElement> & {
  as?: 'div' | 'article' | 'section' | 'li' | 'aside'
  tone?: CardTone
  padding?: CardPadding
}

/**
 * v4: карточкой выделяется только отдельный объект (роддом, специалист, объявление, событие).
 * Радиус 20px, без тени: глубина — «молоко» на «овсе». Списки — ListGroup, не стопка карточек.
 * tone="inverse" — сливовый блок (тёмный акцент экрана, не больше одного).
 */
export function Card({ as: Tag = 'div', tone = 'surface', padding = 'md', className, ...rest }: CardProps) {
  return <Tag className={cn('rounded-lg', toneClasses[tone], paddingClasses[padding], className)} {...rest} />
}

export type CardLinkProps = {
  href: string
  tone?: CardTone
  padding?: CardPadding
  className?: string
  children: ReactNode
  'aria-label'?: string
}

/** Карточка целиком кликабельна. Внутри не должно быть других интерактивных элементов. Hover — смена фона, без подъёма. */
export function CardLink({ href, tone = 'surface', padding = 'md', className, children, ...rest }: CardLinkProps) {
  return (
    <Link
      href={href}
      className={cn(
        'block rounded-lg ring-1 ring-transparent transition-[background-color,box-shadow] duration-200 ease-calm hover:ring-line-strong active:bg-surface-sunken',
        toneClasses[tone],
        paddingClasses[padding],
        className,
      )}
      {...rest}
    >
      {children}
    </Link>
  )
}
