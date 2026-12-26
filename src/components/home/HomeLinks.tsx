import { ChevronRight } from 'lucide-react'
import Link from 'next/link'
import { useId, type ReactNode } from 'react'

import { BentoPanel, type BentoSize } from '../ui/Bento'
import { cn } from '../ui/cn'
import { SectionTitle } from '../ui/SectionTitle'

export type HomeLink = {
  href: string
  icon: ReactNode
  title: string
  subtitle?: ReactNode
  /** urgent — только «Красные флаги». */
  iconTone?: 'accent' | 'urgent' | 'secondary'
}

const iconTones = { accent: 'text-accent', urgent: 'text-urgent-ink', secondary: 'text-secondary' }

/**
 * Разделы одной панелью на ПК вместо ряда одинаковых квадратов: строки-ссылки (иконка, название,
 * подпись) переносятся и растягиваются, так что последний ряд всегда заполнен.
 */
export function HomeLinks({
  links,
  label,
  size = 'full',
  layout = 'wrap',
  title,
  glow = false,
  className,
}: {
  links: HomeLink[]
  /** Имя региона для диктора: «Разделы». Видимый заголовок — title. */
  label: string
  size?: BentoSize
  /** wrap — в строку с переносом; rows — столбиком с тонкими разделителями. */
  layout?: 'wrap' | 'rows'
  title?: string
  /** rows: матовая панель с мягким цветным свечением за ней (персик + лаванда), иконки в круглых подложках. */
  glow?: boolean
  className?: string
}) {
  const id = useId()
  const rows = layout === 'rows'
  const items = (
    <ul className={rows ? 'flex flex-1 flex-col' : 'flex flex-wrap gap-1'}>
      {links.map((l) => (
        <li
          key={l.href}
          className={
            rows
              ? cn(
                  'relative flex flex-1 not-first:before:absolute not-first:before:top-0 not-first:before:right-3 not-first:before:h-px not-first:before:bg-line',
                  // разделитель начинается от текста: за иконкой 22px или круглой подложкой 40px
                  glow ? 'not-first:before:left-16' : 'not-first:before:left-12',
                )
              : 'flex min-w-[10rem] flex-1'
          }
        >
          <Link
            href={l.href}
            className={cn(
              'group flex min-h-tap-lg flex-1 gap-3 rounded-md px-3 py-3.5 transition-[background-color,box-shadow] duration-200 ease-calm motion-reduce:transition-none',
              glow
                ? 'hover:bg-[color-mix(in_oklab,var(--color-surface)_70%,transparent)] hover:shadow-[0_10px_24px_-16px_color-mix(in_oklab,var(--color-plum)_45%,transparent)]'
                : 'hover:bg-surface-sunken',
              // rows: строки делят высоту панели поровну (панель вровень с соседом по ряду), текст по центру строки
              rows ? 'items-center' : 'items-start',
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                'inline-flex shrink-0',
                glow
                  ? 'size-10 items-center justify-center rounded-full bg-[color-mix(in_oklab,var(--color-accent)_12%,var(--color-surface))] [&_svg]:size-5'
                  : 'mt-0.5 [&_svg]:size-[22px]',
                iconTones[l.iconTone ?? 'accent'],
              )}
            >
              {l.icon}
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="text-body-sm font-semibold text-ink">{l.title}</span>
              {l.subtitle ? (
                <span className="text-caption text-ink-muted">{l.subtitle}</span>
              ) : null}
            </span>
            {rows ? (
              <ChevronRight
                aria-hidden="true"
                className="mt-0.5 size-5 shrink-0 text-ink-muted transition-colors group-hover:text-accent"
              />
            ) : null}
          </Link>
        </li>
      ))}
    </ul>
  )

  // wrap — отдельная полоса под сеткой (не элемент BentoGrid: там у ряда минимум 11rem и была бы пустота).
  // Перенос с растяжением — последний ряд всегда заполнен, без пустых ячеек.
  if (!rows) {
    return (
      <nav aria-label={label} className={cn('rounded-lg bg-surface p-2', className)}>
        {items}
      </nav>
    )
  }

  return (
    <BentoPanel
      size={size}
      labelledBy={title ? id : undefined}
      className={cn('gap-2', glow ? 'isolate overflow-hidden' : undefined, className)}
    >
      {glow ? (
        // Свечение за матовой панелью: два размытых пятна, под текстом (-z-10 внутри isolate)
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
          <span className="absolute -top-16 -right-10 size-56 rounded-full bg-peach/45 blur-3xl dark:bg-peach/15" />
          <span className="absolute -bottom-20 -left-12 size-60 rounded-full bg-lavender/25 blur-3xl dark:bg-lavender/20" />
        </span>
      ) : null}
      {title ? (
        <SectionTitle id={id} className="mb-1">
          {title}
        </SectionTitle>
      ) : null}
      <nav aria-label={title ? undefined : label} className="-mx-3 flex flex-1 flex-col">
        {items}
      </nav>
    </BentoPanel>
  )
}
