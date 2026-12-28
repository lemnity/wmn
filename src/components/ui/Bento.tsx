import { ArrowUpRight } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'

import { cn } from './cn'

/**
 * Бенто-сетка для ПК (docs/design/desktop.md). v4: блоки разного размера и разного фона
 * (молоко / слива / лаванда / шапка), без теней и одинаковых рамок; feature-блок — радиус 32px,
 * остальные — 20px. Две колонки до xl, четыре — от 1280px.
 */
export function BentoGrid({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        'grid grid-cols-2 gap-3 lg:auto-rows-[minmax(10.5rem,auto)] lg:gap-6 xl:auto-rows-[minmax(11rem,auto)] xl:grid-cols-4 2xl:gap-8',
        className,
      )}
    >
      {children}
    </div>
  )
}

/** Секция бенто: заголовок без капса (art-direction 3) и сетка. */
export function BentoSection({
  title,
  children,
  className,
}: {
  title?: string
  children: ReactNode
  className?: string
}) {
  return (
    <section className={cn('flex flex-col gap-4', className)}>
      {title ? (
        <h2 className="px-1 font-display text-title-sm font-medium tracking-[-0.01em] text-ink">
          {title}
        </h2>
      ) : null}
      <BentoGrid>{children}</BentoGrid>
    </section>
  )
}

export type BentoSize = 'square' | 'wide' | 'tall' | 'feature' | 'full'
/** accent — мягкий фиолетовый, не заливка; wash — только мойка своего роддома. Красного тона нет. */
export type BentoTone = 'surface' | 'accent' | 'dark' | 'lavender' | 'blue' | 'peach' | 'wash'
export type BentoIconTone = 'accent' | 'urgent' | 'secondary' | 'wash'

const sizes: Record<BentoSize, string> = {
  square: 'col-span-1',
  wide: 'col-span-2',
  tall: 'col-span-1 lg:row-span-2',
  feature: 'col-span-2 lg:row-span-2',
  full: 'col-span-full',
}

const tones: Record<BentoTone, { card: string; sub: string; iconBox: string; pill: string }> = {
  surface: {
    card: 'bg-surface text-ink border-transparent',
    sub: 'text-ink-muted',
    iconBox: '',
    pill: 'bg-accent text-on-accent',
  },
  accent: {
    card: 'bg-accent-soft text-ink border-transparent',
    sub: 'text-ink-muted',
    iconBox: '',
    pill: 'bg-accent text-on-accent',
  },
  dark: {
    card: 'bg-inverse text-on-inverse border-transparent',
    sub: 'text-on-inverse-muted',
    iconBox: '',
    pill: 'bg-on-inverse text-inverse',
  },
  lavender: {
    card: 'bg-accent-soft text-ink border-transparent',
    sub: 'text-ink-muted',
    iconBox: '',
    pill: 'bg-accent text-on-accent',
  },
  blue: {
    card: 'bg-secondary-soft text-ink border-transparent',
    sub: 'text-ink-muted',
    iconBox: '',
    pill: 'bg-secondary text-on-secondary',
  },
  peach: {
    card: 'bg-hero text-ink border-transparent',
    sub: 'text-ink-muted',
    iconBox: '',
    pill: 'bg-accent text-on-accent',
  },
  wash: {
    card: 'bg-wash-warning-soft text-wash-warning-ink border-transparent',
    sub: 'text-wash-warning-ink',
    iconBox: '',
    pill: 'bg-accent text-on-accent',
  },
}

const iconTones: Record<BentoIconTone, string> = {
  accent: 'text-accent',
  urgent: 'text-urgent-ink',
  secondary: 'text-secondary',
  wash: 'text-wash-warning-ink',
}

/** Рамка карточки без ссылки: общий вид для BentoCard и BentoPanel. */
function frameClasses(size: BentoSize, tone: BentoTone) {
  return cn(
    'relative flex min-h-40 flex-col border p-5 lg:p-6',
    size === 'feature' ? 'rounded-xl lg:p-8' : 'rounded-lg',
    sizes[size],
    tones[tone].card,
  )
}

/**
 * Иконка карточки, 24px, свободная — без квадратной подложки (v4: «апп-иконки» убраны).
 * Пропсы прежние; tone влияет только на цвет на сливе.
 */
export function BentoIcon({
  icon,
  tone = 'surface',
  iconTone = 'accent',
}: {
  icon: ReactNode
  tone?: BentoTone
  iconTone?: BentoIconTone
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex shrink-0 [&_svg]:size-6',
        tone === 'dark' ? 'text-on-inverse-accent' : iconTones[iconTone],
      )}
    >
      {icon}
    </span>
  )
}

/** Цвет вторичного текста для тона карточки (описание, meta). */
export function bentoSubText(tone: BentoTone): string {
  return tones[tone].sub
}

/**
 * Карточка-панель без растянутой ссылки: внутри свои кнопки и ссылки (задания с чекбоксами,
 * неделя с кнопкой, список событий). Вложенных ссылок нет — каждая цель отдельная.
 */
export function BentoPanel({
  size = 'square',
  tone = 'surface',
  labelledBy,
  className,
  children,
}: {
  size?: BentoSize
  tone?: BentoTone
  /** id заголовка внутри — имя региона для диктора. */
  labelledBy?: string
  className?: string
  children: ReactNode
}) {
  return (
    <section
      aria-labelledby={labelledBy}
      className={cn(
        frameClasses(size, tone),
        // Фиолетовое кольцо фокуса на тёмной карточке теряется (2.5:1) — берём светлый акцент.
        tone === 'dark' && '[&_:focus-visible]:outline-on-inverse-accent',
        className,
      )}
    >
      {children}
    </section>
  )
}

export type BentoCardProps = {
  href: string
  title: ReactNode
  /** Подпись под заголовком мелко, как домен в референсе. */
  subtitle?: ReactNode
  /** Линейная иконка lucide, 24px, без подложки. */
  icon?: ReactNode
  /** urgent — только «Красные флаги». */
  iconTone?: BentoIconTone
  size?: BentoSize
  tone?: BentoTone
  /** Визуал: справа у широкой карточки, снизу у остальных. */
  media?: ReactNode
  /** Фон на всю карточку (иллюстрация + подложка под текст). Декоративный: aria-hidden, под контентом. */
  backdrop?: ReactNode
  /**
   * Текст и кнопка — на матовой стеклянной плашке поверх backdrop (отступ 1rem, радиус на ступень меньше).
   * backdrop-filter делает плашку контейнером для растянутой ссылки, поэтому фон — та же ссылка
   * (tabIndex -1, скрыта от диктора), а слой контента пропускает клики насквозь.
   */
  glass?: boolean
  /** Маленькая pill-кнопка внизу: «Начать», «Войти». */
  action?: string
  /** primary — единственная фиолетовая pill экрана (на dark — светло-фиолетовая, 7.52:1). */
  actionVariant?: 'primary' | 'secondary'
  /** Крупный факт между иконкой и заголовком. */
  children?: ReactNode
  className?: string
}

/** Карточка бенто: вся площадь кликабельна (ссылка с заголовка). Наведение — проявляется рамка, без подъёма и теней. */
export function BentoCard({
  href,
  title,
  subtitle,
  icon,
  iconTone = 'accent',
  size = 'square',
  tone = 'surface',
  media,
  backdrop,
  glass = false,
  action,
  actionVariant,
  children,
  className,
}: BentoCardProps) {
  const t = tones[tone]
  const external = /^https?:/.test(href)
  // tel: и mailto: — обычная ссылка без новой вкладки.
  const plainAnchor = !external && !href.startsWith('/')
  const horizontal = Boolean(media) && (size === 'wide' || size === 'full')
  const onGlass = glass && Boolean(backdrop)
  // Ссылка — растянутый псевдоэлемент на заголовке: диктор читает только заголовок (desktop.md 4).
  const linkClasses = cn(
    'outline-none after:absolute after:inset-0',
    size === 'feature' ? 'after:rounded-xl' : 'after:rounded-lg',
  )
  const titleText = (
    <span
      className={cn(
        'leading-snug text-balance',
        size === 'feature'
          ? 'font-display text-title-sm font-medium tracking-[-0.01em]'
          : 'text-body font-semibold',
      )}
    >
      {title}
    </span>
  )
  return (
    <article
      className={cn(
        'relative flex min-h-40 border transition-[border-color] duration-200 ease-calm has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-focus',
        onGlass ? 'p-3 lg:p-4' : 'p-5 lg:p-6',
        size === 'feature' ? 'rounded-xl lg:p-8' : 'rounded-lg',
        tone === 'dark' ? 'hover:border-on-inverse/25' : 'hover:border-line-strong',
        horizontal ? 'flex-row items-center justify-between gap-6' : 'flex-col',
        sizes[size],
        t.card,
        // isolate: фон с -z-10 рисуется над заливкой карточки, но под текстом и растянутой ссылкой
        backdrop ? 'isolate' : undefined,
        className,
      )}
    >
      {backdrop ? (
        onGlass && !external && !plainAnchor ? (
          <Link
            href={href}
            tabIndex={-1}
            aria-hidden="true"
            className={cn(
              'absolute inset-0 -z-10 overflow-hidden',
              size === 'feature' ? 'rounded-xl' : 'rounded-lg',
            )}
          >
            {backdrop}
          </Link>
        ) : (
          <div
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute inset-0 -z-10 overflow-hidden',
              size === 'feature' ? 'rounded-xl' : 'rounded-lg',
            )}
          >
            {backdrop}
          </div>
        )
      ) : null}
      <div
        className={cn(
          'flex min-w-0 flex-1 flex-col self-stretch',
          onGlass ? 'pointer-events-none' : undefined,
        )}
      >
        {icon || external ? (
          <div className="flex items-start justify-between gap-3">
            {icon ? (
              <span
                aria-hidden="true"
                className={cn(
                  'inline-flex shrink-0 [&_svg]:size-6',
                  tone === 'dark' ? 'text-on-inverse-accent' : iconTones[iconTone],
                )}
              >
                {icon}
              </span>
            ) : (
              <span />
            )}
            {external ? <ArrowUpRight aria-hidden="true" className={cn('size-5', t.sub)} /> : null}
          </div>
        ) : null}
        {children ? <div className={icon || external ? 'mt-4' : undefined}>{children}</div> : null}
        <div
          className={cn(
            'mt-auto flex flex-col gap-1',
            onGlass ? 'glass pointer-events-auto rounded-md p-4 lg:p-5' : 'pt-4',
          )}
        >
          <h3>
            {external ? (
              <a href={href} target="_blank" rel="noopener noreferrer" className={linkClasses}>
                {titleText}
              </a>
            ) : plainAnchor ? (
              <a href={href} className={linkClasses}>
                {titleText}
              </a>
            ) : (
              <Link href={href} className={linkClasses}>
                {titleText}
              </Link>
            )}
          </h3>
          {subtitle ? <p className={cn('text-caption leading-snug', t.sub)}>{subtitle}</p> : null}
          {action ? (
            <span
              aria-hidden="true"
              className={cn(
                'mt-3 inline-flex min-h-tap w-fit items-center rounded-pill px-4 text-body-sm font-semibold',
                actionVariant === 'primary' && tone === 'dark'
                  ? 'bg-on-inverse-accent text-inverse'
                  : actionVariant === 'secondary' && tone !== 'dark'
                    ? 'border border-line-strong bg-surface text-accent-ink'
                    : t.pill,
              )}
            >
              {action}
            </span>
          ) : null}
        </div>
      </div>
      {media ? (
        <div
          aria-hidden="true"
          className={cn(
            'overflow-hidden rounded-md',
            horizontal ? 'h-32 w-40 shrink-0' : 'mt-4 w-full',
          )}
        >
          {media}
        </div>
      ) : null}
    </article>
  )
}
