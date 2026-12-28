import { CircleCheck, CircleSlash, Clock } from 'lucide-react'
import type { ReactNode } from 'react'

import type { CancelState } from '@/app/(frontend)/kabinet/zapisi/actions'
import type { ExcursionRequestStatus, MyRequestView } from '@/data/excursions'

import { formatDateTime } from '../mock'
import { Badge, type BadgeTone } from '../ui/Badge'
import { ButtonLink } from '../ui/Button'
import { cn } from '../ui/cn'

import { CancelRequestButton } from './CancelRequestButton'

const MONTHS_SHORT = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек']

export const STATUS_VIEW: Record<ExcursionRequestStatus, { label: string; tone: BadgeTone; icon: ReactNode }> = {
  new: { label: 'Новая, ждёт ответа', tone: 'secondary', icon: <Clock strokeWidth={2} /> },
  confirmed: { label: 'Подтверждена', tone: 'success', icon: <CircleCheck strokeWidth={2} /> },
  rejected: { label: 'Роддом отклонил', tone: 'neutral', icon: <CircleSlash strokeWidth={2} /> },
}

function DayMark({ iso }: { iso?: string }) {
  if (!iso) return <span className="w-12 shrink-0" />
  const [, m, d] = iso.slice(0, 10).split('-').map(Number)
  return (
    <span aria-hidden="true" className="flex w-12 shrink-0 flex-col items-center pt-0.5 leading-none">
      <span className="font-display text-title font-semibold text-accent tabular-nums">{d}</span>
      <span className="mt-1 text-caption text-ink-muted">{MONTHS_SHORT[m - 1]}</span>
    </span>
  )
}

/** «Мои записи» — screens.md 3.23: строки, день крупной цифрой, статус словом с иконкой. */
export function MyRequestsList({
  items,
  cancelAction,
}: {
  items: MyRequestView[]
  cancelAction: (prev: CancelState, formData: FormData) => Promise<CancelState>
}) {
  return (
    <ul aria-label="Заявки на экскурсии" className="overflow-hidden rounded-lg bg-surface">
      {items.map((r) => {
        const status = STATUS_VIEW[r.status]
        return (
          <li
            key={r.id}
            data-testid="excursion-request"
            className={cn(
              'relative flex gap-4 px-4 py-4',
              'not-first:before:absolute not-first:before:top-0 not-first:before:right-0 not-first:before:left-20 not-first:before:h-px not-first:before:bg-line',
              
            )}
          >
            <DayMark iso={r.slotAt} />
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <p className="text-body-sm font-semibold text-ink">{r.maternityName}</p>
              <p className="text-caption text-ink-muted tabular-nums">
                Экскурсия, {r.slotAt ? formatDateTime(r.slotAt) : 'дата уточняется'}
              </p>
              <div className="mt-1 flex flex-wrap gap-2">
                {r.isPast ? (
                  <Badge tone="neutral">Прошла</Badge>
                ) : (
                  <Badge tone={status.tone} icon={status.icon}>
                    {status.label}
                  </Badge>
                )}
              </div>
              {r.staffComment ? (
                <p className="mt-1 text-body-sm text-ink">
                  <span className="text-ink-muted">{r.status === 'rejected' ? 'Причина: ' : 'От роддома: '}</span>
                  {r.staffComment}
                </p>
              ) : null}
              {r.status === 'rejected' && r.maternitySlug ? (
                <ButtonLink href={`/roddoma/${r.maternitySlug}/ekskursiya`} variant="ghost" className="-ml-4 self-start">
                  Выбрать другую дату
                </ButtonLink>
              ) : null}
              {r.canCancel ? <CancelRequestButton id={r.id} action={cancelAction} /> : null}
            </div>
          </li>
        )
      })}
    </ul>
  )
}
