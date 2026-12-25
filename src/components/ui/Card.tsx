import Link from 'next/link'
import type { HTMLAttributes, ReactNode } from 'react'

import { cn } from './cn'

export type CardTone = 'surface' | 'sunken' | 'accent' | 'secondary'
type CardPadding = 'none' | 'md' | 'lg'

const toneClasses: Record<CardTone, string> = {
  surface: 'bg-surface shadow-card',
  sunken: 'bg-surface-sunken',
  accent: 'bg-accent-soft',
  secondary: 'bg-secondary-soft',
}

const paddingClasses: Record<CardPadding, string> = {
  none: '',
  md: 'p-4',
  lg: 'p-6',
}

export type CardProps = HTMLAttributes<HTMLElement> & {
  as?: 'div' | 'article' | 'section' | 'li' | 'aside'
  tone?: CardTone
  padding?: CardPadding
}

export function Card({ as: Tag = 'div', tone = 'surface', padding = 'md', className, ...rest }: CardProps) {
  return <Tag className={cn('rounded-lg text-ink', toneClasses[tone], paddingClasses[padding], className)} {...rest} />
}

export type CardLinkProps = {
  href: string
  tone?: CardTone
  padding?: CardPadding
  className?: string
  children: ReactNode
  'aria-label'?: string
}

/** Карточка целиком кликабельна. Внутри не должно быть других интерактивных элементов. */
export function CardLink({ href, tone = 'surface', padding = 'md', className, children, ...rest }: CardLinkProps) {
  return (
    <Link
      href={href}
      className={cn(
        'block rounded-lg text-ink transition-shadow duration-200 ease-calm hover:shadow-raised',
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
