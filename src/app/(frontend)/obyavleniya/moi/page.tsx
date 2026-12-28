import { ChevronLeft, CircleCheck, Clock, Plus, XCircle, Archive } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import type { ReactNode } from 'react'

import { CancelRequestButton } from '@/components/excursion/CancelRequestButton'
import { ListingPhoto } from '@/components/listings/ListingParts'
import { Badge, type BadgeTone } from '@/components/ui/Badge'
import { ButtonLink } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { formatDayLong, toLocalDay } from '@/data/dates'
import { listMyListings, type MyListingView } from '@/data/listings'
import { getSessionDoc } from '@/data/session'
import {
  LISTING_STATUS_LABELS,
  MAX_ACTIVE_SELL_LISTINGS,
  isActiveSell,
  listingPrice,
  listingTypeLabel,
  type ListingStatus,
} from '@/lib/listings/options'

import { closeListing } from '../actions'

export const metadata: Metadata = { title: 'Мои объявления — Мама рядом' }
export const dynamic = 'force-dynamic'

const STATUS_VIEW: Record<ListingStatus, { tone: BadgeTone; icon: ReactNode }> = {
  pending: { tone: 'secondary', icon: <Clock strokeWidth={2} /> },
  published: { tone: 'success', icon: <CircleCheck strokeWidth={2} /> },
  rejected: { tone: 'neutral', icon: <XCircle strokeWidth={2} /> },
  expired: { tone: 'neutral', icon: <Archive strokeWidth={2} /> },
  closed: { tone: 'neutral', icon: <Archive strokeWidth={2} /> },
}

/** «Мои объявления»: статусы «На проверке / Опубликовано / Отклонено (с причиной) / Снято» и «Снять». */
export default async function MyListingsPage() {
  const user = await getSessionDoc()
  if (!user) redirect(`/login?next=${encodeURIComponent('/obyavleniya/moi')}`)
  if (user.quietMode) redirect('/')

  const mine = await listMyListings(user)
  const activeSell = mine.filter(isActiveSell).length

  return (
    <div className="flex flex-col gap-5">
      <nav aria-label="Назад" className="-ml-3">
        <ButtonLink
          href="/obyavleniya"
          variant="ghost"
          icon={<ChevronLeft aria-hidden="true" className="size-5" strokeWidth={1.75} />}
        >
          Доска объявлений
        </ButtonLink>
      </nav>
      <header className="flex flex-col gap-2">
        <h1 className="text-display font-semibold text-ink">Мои объявления</h1>
        <p className="text-body-sm text-ink-muted">
          Объявление висит 30 дней после публикации. «Продам» — не больше {MAX_ACTIVE_SELL_LISTINGS}{' '}
          активных
          {activeSell ? ` (сейчас ${activeSell})` : ''}.
        </p>
      </header>

      {mine.length ? (
        <ul aria-label="Мои объявления" className="flex flex-col gap-3">
          {mine.map((l) => (
            <li key={l.id}>
              <MyListingRow listing={l} />
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          title="У вас пока нет объявлений"
          description="Отдайте то, что уже не нужно, или найдите то, что пригодится."
        />
      )}

      <ButtonLink
        href="/obyavleniya/new"
        size="lg"
        fullWidth
        icon={<Plus aria-hidden="true" className="size-5" strokeWidth={2} />}
      >
        Разместить объявление
      </ButtonLink>
    </div>
  )
}

function MyListingRow({ listing: l }: { listing: MyListingView }) {
  const status = STATUS_VIEW[l.status]
  const price = listingPrice(l.type, l.price)
  const canClose = l.status === 'pending' || l.status === 'published'
  return (
    <article className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-3 shadow-card">
      <div className="flex gap-3">
        <ListingPhoto
          listing={l}
          sizes="96px"
          className="aspect-[4/3] w-24 shrink-0 self-start rounded-md"
        />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <Badge tone={status.tone} icon={status.icon} className="self-start">
            {LISTING_STATUS_LABELS[l.status]}
          </Badge>
          <h2 className="line-clamp-2 text-body-sm leading-snug font-semibold text-ink">
            <Link
              href={`/obyavleniya/${l.id}`}
              className="hover:underline hover:underline-offset-4"
            >
              {l.title}
            </Link>
          </h2>
          <p className="text-caption text-ink-muted">
            {listingTypeLabel(l.type)}
            {price ? ` · ${price}` : ''} · {l.district}
          </p>
          {l.status === 'published' && l.expiresAt ? (
            <p className="text-caption text-ink-muted">
              Будет снято {formatDayLong(toLocalDay(l.expiresAt))}
            </p>
          ) : null}
        </div>
      </div>
      {l.status === 'rejected' ? (
        <p className="rounded-md bg-surface-sunken px-3 py-2 text-body-sm text-ink">
          <span className="font-semibold">Причина: </span>
          {l.rejectionReason ??
            'модератор не указал причину. Напишите в поддержку, если нужно уточнить.'}
        </p>
      ) : null}
      {canClose ? (
        <CancelRequestButton
          id={l.id}
          action={closeListing}
          labels={{
            start: 'Снять',
            confirm: 'Снять объявление? Его больше никто не увидит.',
            yes: 'Да, снять',
            keep: 'Оставить',
            pending: 'Снимаем…',
          }}
        />
      ) : null}
    </article>
  )
}
