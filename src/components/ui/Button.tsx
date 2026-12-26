import Link from 'next/link'
import { LoaderCircle } from 'lucide-react'
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from 'react'

import { cn } from './cn'

/**
 * primary — единственная залитая кнопка экрана (лавандовая заливка, белый текст 5.74:1).
 * tonal — второстепенное действие: мягкая лавандовая заливка с тёмным текстом (8.06:1), v3.2.
 * secondary — белая с тонкой рамкой; ghost — без фона.
 * inverse — главная кнопка на шапке-блоке (HeroHeader): как primary, с низкой тенью.
 */
export type ButtonVariant = 'primary' | 'tonal' | 'secondary' | 'ghost' | 'inverse'
/** md — 44px (минимальная тап-зона), lg — 56px (главное действие экрана). */
export type ButtonSize = 'md' | 'lg'

type StyleProps = {
  variant?: ButtonVariant
  size?: ButtonSize
  fullWidth?: boolean
}

const variantClasses: Record<ButtonVariant, string> = {
  // На экране не больше одной primary-кнопки (art-direction 2.4).
  primary:
    'bg-accent text-on-accent shadow-xs hover:bg-accent-strong active:bg-accent-strong disabled:hover:bg-accent',
  tonal:
    'bg-accent-tint text-accent-ink hover:bg-accent-soft active:bg-accent-soft disabled:hover:bg-accent-tint',
  secondary:
    'bg-surface text-accent-ink border border-line-strong hover:border-accent/40 hover:bg-accent-soft active:bg-accent-soft disabled:hover:bg-surface',
  ghost: 'bg-transparent text-accent hover:bg-accent-soft active:bg-accent-soft disabled:hover:bg-transparent',
  inverse: 'bg-accent text-on-accent shadow-card hover:bg-accent-strong active:bg-accent-strong disabled:hover:bg-accent',
}

const sizeClasses: Record<ButtonSize, string> = {
  md: 'min-h-tap px-5 text-body-sm',
  lg: 'min-h-tap-lg px-6 text-body-sm',
}

export function buttonClasses({ variant = 'primary', size = 'md', fullWidth }: StyleProps = {}) {
  return cn(
    'inline-flex items-center justify-center gap-2 rounded-pill font-semibold select-none',
    'transition-[background-color,border-color,color,box-shadow,scale] duration-200 ease-calm',
    'motion-safe:active:scale-[0.98] disabled:active:scale-100',
    'disabled:cursor-not-allowed disabled:opacity-60',
    variantClasses[variant],
    sizeClasses[size],
    fullWidth && 'w-full',
  )
}

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> &
  StyleProps & {
    /** Показывает спиннер, блокирует повторное нажатие, сообщает aria-busy. */
    loading?: boolean
    /** Текст на время загрузки, например «Отправляем…». По умолчанию остаётся основной. */
    loadingLabel?: string
    icon?: ReactNode
  }

export function Button({
  variant,
  size,
  fullWidth,
  loading = false,
  loadingLabel,
  icon,
  className,
  children,
  disabled,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(buttonClasses({ variant, size, fullWidth }), className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? (
        <LoaderCircle
          aria-hidden="true"
          className="size-5 animate-spin motion-reduce:animate-none"
          strokeWidth={1.75}
        />
      ) : (
        icon
      )}
      <span>{loading && loadingLabel ? loadingLabel : children}</span>
    </button>
  )
}

export type ButtonLinkProps = AnchorHTMLAttributes<HTMLAnchorElement> &
  StyleProps & {
    href: string
    icon?: ReactNode
  }

/** Ссылка, которая выглядит как кнопка. Внутренние адреса идут через next/link, tel:/внешние — через <a>. */
export function ButtonLink({ variant, size, fullWidth, icon, className, children, href, ...rest }: ButtonLinkProps) {
  const classes = cn(buttonClasses({ variant, size, fullWidth }), className)
  const content = (
    <>
      {icon}
      <span>{children}</span>
    </>
  )
  if (href.startsWith('/')) {
    return (
      <Link href={href} className={classes} {...rest}>
        {content}
      </Link>
    )
  }
  return (
    <a href={href} className={classes} {...rest}>
      {content}
    </a>
  )
}
