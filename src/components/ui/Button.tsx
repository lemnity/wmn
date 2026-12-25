import Link from 'next/link'
import { LoaderCircle } from 'lucide-react'
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from 'react'

import { cn } from './cn'

/**
 * inverse — главная кнопка на шапке-блоке (HeroHeader). v3: на бежевой шапке это фиолетовая pill
 * с тенью (как primary). В тихом режиме и тёмной теме цвет берётся из токенов accent.
 */
export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'inverse'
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
  secondary:
    'bg-surface text-accent border border-border hover:bg-accent-soft active:bg-accent-soft disabled:hover:bg-surface',
  ghost: 'bg-transparent text-accent hover:bg-accent-soft active:bg-accent-soft disabled:hover:bg-transparent',
  inverse: 'bg-accent text-on-accent shadow-raised hover:bg-accent-strong active:bg-accent-strong disabled:hover:bg-accent',
}

const sizeClasses: Record<ButtonSize, string> = {
  md: 'min-h-tap px-4 text-body-sm',
  lg: 'min-h-tap-lg px-6 text-body-sm',
}

export function buttonClasses({ variant = 'primary', size = 'md', fullWidth }: StyleProps = {}) {
  return cn(
    'inline-flex items-center justify-center gap-2 rounded-pill font-semibold select-none',
    'transition-colors duration-200 ease-calm',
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
