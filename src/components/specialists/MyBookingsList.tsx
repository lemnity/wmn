import { CircleCheck, CircleSlash, Clock } from 'lucide-react'
import type { ReactNode } from 'react'

import type { CancelState } from '@/app/(frontend)/kabinet/zapisi/actions'
import type { MySpecialistBookingView, SpecialistBookingStatus } from '@/data/specialistBookings'
import { formatLabel } from '@/lib/specialists/specializations'

import { CancelRequestButton } from '../excursion/CancelRequestButton'
import { formatDateTime } from '../mock'
import { Badge, type BadgeTone } from '../ui/Badge'
import { ButtonLink } from '../ui/Button'

const MONTHS_SHORT = [
  'янв',
  'фев',
  'мар',
  'апр',
  'мая',
  'июн',
  'июл',
  'авг',
  'сен',
  'окт',
  'ноя',
  'дек',
]

const STATUS_VIEW: Record<
  SpecialistBookingStatus,
  { label: string; tone: BadgeTone; icon: ReactNode }
> = {
  new: { label: 'Новая, ждёт ответа', tone: 'secondary', icon: <Clock strokeWidth={2} /> },
  confirmed: { label: 'Подтверждена', tone: 'success', icon: <CircleCheck strokeWidth={2} /> },
  declined: {
    label: 'Специалист отклонил',
    tone: 'neutral',
    icon: <CircleSlash strokeWidth={2} />,
  },
  cancelled: { label: 'Вы отменили', tone: 'neutral', icon: <CircleSlash strokeWidth={2} /> },
}

const CANCEL_LABELS = {
  start: 'Отменить запись',
  confirm: 'Отменить запись? Время освободится для других.',
}

function DayMark({ iso }: { iso?: string }) {
  if (!iso) return <span className="w-12 shrink-0" />
  const [, m, d] = iso.slice(0, 10).split('-').map(Number)
  return (
    <span
      aria-hidden="true"
      className="flex w-12 shrink-0 flex-col items-center pt-0.5 leading-none"
    >
      <span className="font-display text-title font-semibold text-accent tabular-nums">{d}</span>
      <span className="mt-1 text-caption text-ink-muted">{MONTHS_SHORT[m - 1]}</span>
    </span>
  )
}

/** Записи к специалистам в «Моих записях»: как экскурсии — день крупной цифрой, статус словом. */
export function MyBookingsList({
  items,
  cancelAction,
}: {
  items: MySpecialistBookingView[]
  cancelAction: (prev: CancelState, formData: FormData) => Promise<CancelState>
}) {
  return (
    <ul aria-label="Записи к специалистам" className="overflow-hidden rounded-lg bg-surface">
      {items.map((b) => {
        const status = STATUS_VIEW[b.status]
        const live = b.status === 'new' || b.status === 'confirmed'
        return (
          <li
            key={b.id}
            data-testid="specialist-booking"
            className="relative flex gap-4 px-4 py-4 not-first:before:absolute not-first:before:top-0 not-first:before:right-0 not-first:before:left-20 not-first:before:h-px not-first:before:bg-line"
          >
            <DayMark iso={b.slotAt} />
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <p className="text-body-sm font-semibold text-ink">{b.specialistName}</p>
              <p className="text-caption text-ink-muted tabular-nums">
                {b.slotAt ? formatDateTime(b.slotAt) : 'Время уточняется'}
              </p>
              {b.format ? (
                <p className="text-caption text-ink-muted">{formatLabel(b.format)}</p>
              ) : null}
              <div className="mt-1 flex flex-wrap gap-2">
                {b.isPast && live ? (
                  <Badge tone="neutral">Прошла</Badge>
                ) : (
                  <Badge tone={status.tone} icon={status.icon}>
                    {status.label}
                  </Badge>
                )}
              </div>
              {b.status === 'declined' && b.specialistSlug ? (
                <ButtonLink
                  href={`/specialisty/${b.specialistSlug}#zapis`}
                  variant="ghost"
                  className="-ml-4 self-start"
                >
                  Выбрать другое время
                </ButtonLink>
              ) : null}
              {b.canCancel ? (
                <CancelRequestButton id={b.id} action={cancelAction} labels={CANCEL_LABELS} />
              ) : null}
            </div>
          </li>
        )
      })}
    </ul>
  )
}
