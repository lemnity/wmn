import { CalendarDays, CircleCheck, Droplets, Info, Video } from 'lucide-react'
import Link from 'next/link'

import type { MaternityView } from '@/data/types'

import { formatDay, formatDateTime, formatRange } from '../mock'
import { Badge } from '../ui/Badge'
import { cn } from '../ui/cn'
import { ListItem } from '../ui/ListItem'
import { DateTimeline } from './DateTimeline'

/** Санитарные дни словами: «Санитарные дни до 4 марта» (идут сейчас) или «Санитарные дни 9–22 января». */
export function washingText(maternity: MaternityView): string | null {
  const w = maternity.washingSoon
  if (!w) return null
  return maternity.washingNow
    ? `Санитарные дни до ${formatDay(w.endsAt)}`
    : `Санитарные дни ${formatRange(w.startsAt, w.endsAt)}`
}

/** Статус роддома чипами: санитарные дни или «Принимает», видео. Цвет дублирует иконка и слово. */
export function MaternityStatus({ maternity }: { maternity: MaternityView }) {
  const wash = washingText(maternity)
  return (
    <span className="flex flex-wrap items-center gap-1.5">
      {wash ? (
        // На 360px «Санитарные дни 19 февраля – 4 марта» не влезает в карточку — разрешаем перенос
        <Badge
          tone="wash"
          icon={<Droplets strokeWidth={1.75} />}
          className="max-w-full whitespace-normal [&_svg]:shrink-0"
        >
          {wash}
        </Badge>
      ) : (
        <Badge tone="success" icon={<CircleCheck strokeWidth={1.75} />}>
          Принимает
        </Badge>
      )}
      {maternity.hasVideo ? (
        <Badge tone="secondary" icon={<Video strokeWidth={1.75} />}>
          Есть видео
        </Badge>
      ) : null}
    </span>
  )
}

/** Роддом строкой списка (оборачивать в <List> из кита). Вся строка ведёт в карточку. */
export function MaternityRow({ maternity }: { maternity: MaternityView }) {
  return (
    <ListItem
      href={`/roddoma/${maternity.slug}`}
      title={maternity.name}
      description={
        <>
          <span className="block">{maternity.district}</span>
          <span className="block">{maternity.address}</span>
        </>
      }
      meta={<MaternityStatus maternity={maternity} />}
    />
  )
}

/**
 * Роддом карточкой каталога: отдельный объект, поэтому карточка (art-direction-v4 «Форма и сетка»).
 * Внутри — лента ближайших 60 дней с санитарными днями и экскурсией. Ссылка растянута с названия,
 * других интерактивных элементов в карточке нет.
 */
export function MaternityCard({
  maternity,
  today,
  className,
}: {
  maternity: MaternityView
  today: string
  className?: string
}) {
  const wash = washingText(maternity)
  const w = maternity.washingSoon
  const exc = maternity.nextExcursionAt
  const timelineLabel = [
    wash ? `${wash}.` : 'В ближайшие 60 дней санитарных дней нет.',
    exc ? `Ближайшая экскурсия ${formatDateTime(exc)}.` : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <article
      className={cn(
        'relative flex flex-col gap-4 rounded-lg bg-surface p-5 ring-1 ring-transparent transition-shadow duration-200 ease-calm hover:ring-line-strong has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-focus',
        className,
      )}
    >
      <div className="flex flex-col gap-1">
        <h3 className="text-title-sm font-semibold text-balance text-ink">
          <Link
            href={`/roddoma/${maternity.slug}`}
            className="after:absolute after:inset-0 after:rounded-lg focus-visible:outline-none"
          >
            {maternity.name}
          </Link>
        </h3>
        <p className="text-body-sm text-ink-muted">{maternity.district}</p>
        <p className="text-body-sm text-ink-muted">{maternity.address}</p>
      </div>

      <MaternityStatus maternity={maternity} />

      <DateTimeline
        start={today}
        days={60}
        periods={w ? [{ start: w.startsAt, end: w.endsAt }] : []}
        points={exc ? [{ at: exc }] : []}
        label={timelineLabel}
      />

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-caption text-ink-muted">
        {exc ? (
          <span className="inline-flex items-center gap-1.5 text-ink">
            <CalendarDays aria-hidden="true" className="size-4 text-accent" strokeWidth={1.75} />
            Экскурсия {formatDay(exc)}
          </span>
        ) : (
          <span>Экскурсий пока нет</span>
        )}
        <span className="inline-flex items-center gap-1 tabular-nums">
          {maternity.isStale ? (
            <Info aria-hidden="true" className="size-4" strokeWidth={1.75} />
          ) : null}
          Обновлено {formatDay(maternity.contentUpdatedAt)}
        </span>
      </div>
    </article>
  )
}
