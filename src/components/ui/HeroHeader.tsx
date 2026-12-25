import type { ReactNode } from 'react'

import { cn } from './cn'

/**
 * Цветная шапка-блок во всю ширину (фиолетовая, в тихом режиме графитовая) с белым текстом.
 * Стоит первым блоком экрана, продолжает AppHeader. Под ней — Curtain.
 */
export function HeroHeader({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <section className={cn('-mx-gutter -mt-4 bg-hero px-gutter pt-4 pb-12 text-on-hero', className)}>{children}</section>
  )
}

/** «Шторка»: серый фон экрана, заходящий скруглённым верхом на шапку. Внутри — группы и карточки. */
export function Curtain({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn('relative -mx-gutter -mt-6 flex flex-col gap-6 rounded-t-xl bg-canvas px-gutter pt-6', className)}>
      {children}
    </div>
  )
}

/** Круглый аватар с белой обводкой: инициал или эмодзи. */
export function Avatar({ initial, size = 'lg' }: { initial: string; size?: 'md' | 'lg' }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex items-center justify-center rounded-pill border-4 border-on-hero bg-on-hero/20 font-bold text-on-hero',
        size === 'lg' ? 'size-24 text-[2.5rem]' : 'size-16 text-title',
      )}
    >
      {initial}
    </span>
  )
}
