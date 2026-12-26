import type { ReactNode } from 'react'

import { cn } from './cn'

/**
 * Шапка-блок во всю ширину: бежевая с коричневым текстом (тёмная тема — тёмно-коричневая, тихий режим — графитовая).
 * Стоит первым блоком экрана, продолжает AppHeader. Под ней — Curtain.
 * На ПК (lg) — скруглённая панель 24px в правой колонке, без «шторки».
 */
export function HeroHeader({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <section className={cn('-mx-gutter -mt-4 bg-hero px-gutter pt-4 pb-12 text-on-hero lg:mx-0 lg:mt-0 lg:rounded-xl lg:bg-surface lg:px-10 lg:pt-10 lg:pb-10 lg:text-ink lg:shadow-xs', className)}>{children}</section>
  )
}

/** «Шторка»: кремовый фон экрана, заходящий скруглённым верхом на шапку. Внутри — группы и карточки. */
export function Curtain({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn('relative -mx-gutter -mt-6 flex flex-col gap-6 rounded-t-xl bg-canvas px-gutter pt-6 lg:mx-0 lg:mt-8 lg:rounded-none lg:bg-transparent lg:px-0 lg:pt-0', className)}>
      {children}
    </div>
  )
}

/** Круглый аватар с белой обводкой: инициал фиолетовым на мягком фиолетовом. */
export function Avatar({ initial, size = 'lg' }: { initial: string; size?: 'sm' | 'md' | 'lg' }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex items-center justify-center rounded-pill border-4 border-surface bg-accent-soft font-bold text-accent shadow-card',
        size === 'lg' ? 'size-24 text-[2.5rem]' : size === 'md' ? 'size-16 text-title' : 'size-12 border-2 text-title-sm',
      )}
    >
      {initial}
    </span>
  )
}
