import { CircleCheck, Droplets, Info } from 'lucide-react'
import type { ReactNode } from 'react'

import { cn } from './cn'

/** Тона плашек. Красного нет: для экстренного — только «Срочно» и «Красные флаги». */
export type NoticeTone = 'info' | 'warning' | 'success'

const toneClasses: Record<NoticeTone, { box: string; icon: string; title: string }> = {
  info: { box: 'bg-secondary-soft text-ink', icon: 'text-secondary', title: 'text-ink' },
  warning: { box: 'bg-wash-warning-soft text-wash-warning-ink', icon: 'text-wash-warning-ink', title: 'text-wash-warning-ink' },
  success: { box: 'bg-success-soft text-ink', icon: 'text-success', title: 'text-ink' },
}

const defaultIcons: Record<NoticeTone, ReactNode> = {
  info: <Info strokeWidth={1.75} />,
  warning: <Droplets strokeWidth={1.75} />,
  success: <CircleCheck strokeWidth={1.75} />,
}

export type NoticeProps = {
  tone?: NoticeTone
  title?: string
  children?: ReactNode
  icon?: ReactNode
  action?: ReactNode
  /** Объявить изменение экранному диктору (для плашек, появляющихся после действия). */
  live?: boolean
  className?: string
}

export function Notice({ tone = 'info', title, children, icon, action, live, className }: NoticeProps) {
  const t = toneClasses[tone]
  return (
    <div role={live ? 'status' : undefined} className={cn('flex gap-3 rounded-lg p-4', t.box, className)}>
      <span aria-hidden="true" className={cn('mt-0.5 inline-flex shrink-0 [&_svg]:size-5', t.icon)}>
        {icon ?? defaultIcons[tone]}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        {title ? <p className={cn('text-body-sm font-semibold', t.title)}>{title}</p> : null}
        {children ? <div className="text-body-sm">{children}</div> : null}
        {action ? <div className="mt-2">{action}</div> : null}
      </div>
    </div>
  )
}
