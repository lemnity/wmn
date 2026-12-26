import type { ReactNode } from 'react'

import { cn } from './cn'

/**
 * Шапка-блок во всю ширину (v4): тёплый овёс на тон глубже фона со сливовым текстом; тёмная тема —
 * сливовая ночь, тихий режим — графит. Стоит первым блоком экрана, продолжает AppHeader. Под ней — Curtain.
 * На ПК (lg) — панель «молоко» радиусом 32px в правой колонке, без «шторки».
 * Заголовок внутри — font-display (Unbounded) text-title / text-display-lg.
 */
export function HeroHeader({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <section
      className={cn(
        '-mx-gutter -mt-4 bg-hero px-gutter pt-4 pb-14 text-on-hero',
        'lg:mx-0 lg:mt-0 lg:rounded-xl lg:bg-surface lg:px-10 lg:pt-10 lg:pb-10 lg:text-ink',
        className,
      )}
    >
      {children}
    </section>
  )
}

/**
 * «Шторка»: фон экрана, заходящий на шапку мягким выгнутым краем (эллипс 50% × 32px —
 * органическая форма вместо ровного скругления). Внутри — группы и карточки.
 */
export function Curtain({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        'relative -mx-gutter -mt-8 flex flex-col gap-6 rounded-t-organic bg-canvas px-gutter pt-9',
        'lg:mx-0 lg:mt-8 lg:rounded-none lg:bg-transparent lg:px-0 lg:pt-0',
        className,
      )}
    >
      {children}
    </div>
  )
}

/** Круглый аватар: инициал лавандой на мягкой лаванде, обводка цветом поверхности. */
export function Avatar({ initial, size = 'lg' }: { initial: string; size?: 'sm' | 'md' | 'lg' }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex items-center justify-center rounded-pill border-4 border-surface bg-accent-soft font-display font-semibold text-accent',
        size === 'lg'
          ? 'size-24 text-[2.25rem]'
          : size === 'md'
            ? 'size-16 text-title'
            : 'size-12 border-2 text-title-sm',
      )}
    >
      {initial}
    </span>
  )
}
