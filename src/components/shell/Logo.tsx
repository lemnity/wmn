import Link from 'next/link'

import { cn } from '../ui/cn'
import { BRAND_COLORS, BRAND_NAME, BRAND_TAGLINE, MARK_PATHS, MARK_VIEWBOX } from './brand'

/** Знак «Мама рядом» инлайн-SVG: цвет линии — currentColor. */
export function BrandMark({ className, strokeWidth = 3.4 }: { className?: string; strokeWidth?: number }) {
  return (
    <svg aria-hidden="true" viewBox={MARK_VIEWBOX} className={cn('shrink-0', className)}>
      <g fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
        {MARK_PATHS.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
    </svg>
  )
}

export type LogoProps = {
  /**
   * header (по умолчанию) — для шапки: цвета из токенов --color-brand-mark и --color-on-hero.
   *   Светлая тема: терракотовый знак + коричневая надпись на бежевом; тёмная — светлые; тихий режим — белые.
   * color — фиксированные цвета эталона, только на светлом фоне (вход, ошибки, печать).
   * white — одноцветный белый: фиолетовые плашки, фото с затемнением.
   * onHero — устаревший синоним header (v2).
   */
  variant?: 'header' | 'color' | 'white' | 'onHero'
  /** Подпись «Челябинск и область»: auto — только если хватает места (от 430px), always / never. */
  tagline?: 'auto' | 'always' | 'never'
  /** Ссылка на главную (в шапке) или просто знак (на экранах входа). */
  href?: string | null
  className?: string
}

/** Логотип «Мама рядом»: знак + надпись Onest (в шапке текст живой, а не картинка — чёткость и доступность). */
const tones = {
  header: { mark: 'text-brand-mark', name: 'text-on-hero', tag: 'text-on-hero-muted' },
  white: { mark: 'text-white', name: 'text-white', tag: 'text-white/85' },
} as const

export function Logo({ variant = 'header', tagline = 'auto', href = '/', className }: LogoProps) {
  const fixed = variant === 'color'
  const tone = variant === 'white' ? tones.white : tones.header
  const compact = !fixed
  const content = (
    <>
      <BrandMark
        className={cn(compact ? 'h-8 w-9' : 'h-12 w-[3.3rem]', !fixed && tone.mark)}
        strokeWidth={compact ? 4.4 : 3.4}
      />
      <span className="flex min-w-0 flex-col">
        <span
          className={cn('font-semibold leading-tight whitespace-nowrap', compact ? 'text-body' : 'text-title', !fixed && tone.name)}
          style={fixed ? { color: BRAND_COLORS.wordmark } : undefined}
        >
          {BRAND_NAME}
        </span>
        {tagline !== 'never' ? (
          <span
            className={cn(
              'text-caption leading-tight whitespace-nowrap',
              !fixed && tone.tag,
              tagline === 'auto' && 'max-[429px]:hidden',
            )}
            style={fixed ? { color: BRAND_COLORS.tagline } : undefined}
          >
            {BRAND_TAGLINE}
          </span>
        ) : null}
      </span>
    </>
  )
  const classes = cn('inline-flex min-h-tap items-center gap-2 rounded-sm', className)
  const style = fixed ? { color: BRAND_COLORS.mark } : undefined
  if (href === null) {
    return (
      <span role="img" aria-label={`${BRAND_NAME}. ${BRAND_TAGLINE}`} className={classes} style={style}>
        {content}
      </span>
    )
  }
  return (
    <Link href={href} aria-label={`${BRAND_NAME} — на главную`} className={classes} style={style}>
      {content}
    </Link>
  )
}
