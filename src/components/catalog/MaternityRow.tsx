import { CircleCheck, Droplets, Info, Video } from 'lucide-react'

import type { MaternityView } from '@/data/types'

import { formatDay, formatRange } from '../mock'
import { ListItem } from '../ui/ListItem'

/** Статус роддома словом с иконкой: мойка или «Принимает», видео, свежесть данных. */
export function MaternityStatus({ maternity }: { maternity: MaternityView }) {
  const w = maternity.washingSoon
  return (
    <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
      {w ? (
        <span className="inline-flex items-center gap-1 text-wash-warning">
          <Droplets aria-hidden="true" className="size-4" strokeWidth={1.75} />
          {maternity.washingNow
            ? `Мойка до ${formatDay(w.endsAt)}`
            : `Мойка ${formatRange(w.startsAt, w.endsAt)}`}
        </span>
      ) : (
        <span className="inline-flex items-center gap-1 text-success">
          <CircleCheck aria-hidden="true" className="size-4" strokeWidth={1.75} />
          Принимает
        </span>
      )}
      {maternity.hasVideo ? (
        <span className="inline-flex items-center gap-1 text-secondary">
          <Video aria-hidden="true" className="size-4" strokeWidth={1.75} />
          Видео
        </span>
      ) : null}
      <span className="inline-flex items-center gap-1">
        {maternity.isStale ? (
          <Info aria-hidden="true" className="size-4" strokeWidth={1.75} />
        ) : null}
        обновлено {formatDay(maternity.contentUpdatedAt)}
      </span>
    </span>
  )
}

/** Роддом строкой списка (оборачивать в <List> из кита). Вся строка ведёт в карточку. */
export function MaternityRow({ maternity }: { maternity: MaternityView }) {
  return (
    <ListItem
      href={`/roddoma/${maternity.slug}`}
      title={maternity.name}
      description={`${maternity.district} · ${maternity.address}`}
      meta={<MaternityStatus maternity={maternity} />}
    />
  )
}
