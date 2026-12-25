import type { ReactNode } from 'react'

/**
 * Заголовок экрана: только семантические токены (размер, цвет), без собственной стилистики —
 * внешний вид задают токены и кит (src/components/ui).
 */
export function ScreenTitle({
  title,
  lead,
  eyebrow,
}: {
  title: ReactNode
  lead?: ReactNode
  eyebrow?: ReactNode
}) {
  return (
    <header className="flex flex-col gap-2 pt-4">
      {eyebrow ? <p className="text-caption font-medium text-ink-muted">{eyebrow}</p> : null}
      <h1 className="text-display font-semibold text-ink text-balance">{title}</h1>
      {lead ? <p className="text-body-sm text-ink-muted">{lead}</p> : null}
    </header>
  )
}

/** Заголовок раздела внутри экрана. */
export function SectionTitle({
  id,
  children,
  aside,
}: {
  id?: string
  children: ReactNode
  aside?: ReactNode
}) {
  return (
    <div className="mb-3 flex items-baseline justify-between gap-4 px-1">
      <h2 id={id} className="text-title-sm font-semibold text-ink">
        {children}
      </h2>
      {aside}
    </div>
  )
}
