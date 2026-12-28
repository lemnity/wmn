import { ChevronRight, MapPin } from 'lucide-react'
import Link from 'next/link'
import { useId } from 'react'

import type { ListingListItem } from '@/data/listings'
import { listingPrice, relativeAge } from '@/lib/listings/options'

import { GalleryScroller } from '../specialists/GalleryScroller'
import { cn } from '../ui/cn'
import { ListingPhoto, ListingTypeTag } from './ListingParts'

/** Наведение карточек доски v4: без подъёма и тени — только тонкая рамка (art-direction-v4 «Движение»). */
const hoverCard =
  'ring-1 ring-transparent transition-shadow duration-200 ease-calm hover:ring-line-strong'

/**
 * Строка ленты (screens.md 3.14): фото 4:3 слева, справа тег типа, заголовок, цена, район и
 * «3 дня назад». Вся карточка — растянутая ссылка с заголовка.
 */
export function ListingRow({ listing, now }: { listing: ListingListItem; now?: Date }) {
  const price = listingPrice(listing.type, listing.price)
  return (
    <article
      className={cn(
        'relative flex w-full gap-3 rounded-lg bg-surface p-3 has-[h3_a:focus-visible]:outline-2 has-[h3_a:focus-visible]:outline-offset-2 has-[h3_a:focus-visible]:outline-focus sm:gap-4',
        hoverCard,
      )}
    >
      <ListingPhoto
        listing={listing}
        sizes="(min-width: 640px) 160px, (min-width: 390px) 128px, 104px"
        className="aspect-[4/3] w-26 shrink-0 self-start rounded-md min-[390px]:w-32 sm:w-40"
      />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <ListingTypeTag type={listing.type} className="self-start" />
        <h3 className="line-clamp-2 text-body-sm leading-snug font-semibold text-ink">
          <Link
            href={`/obyavleniya/${listing.id}`}
            className="outline-none after:absolute after:inset-0 after:rounded-lg"
          >
            {listing.title}
          </Link>
        </h3>
        {price ? <p className="text-body-sm font-bold text-ink tabular-nums">{price}</p> : null}
        <p className="mt-auto flex flex-col pt-1 text-caption text-ink-muted">
          <span className="inline-flex items-center gap-1">
            <MapPin aria-hidden="true" className="size-4 text-accent" strokeWidth={1.75} />
            {listing.district}
          </span>
          <time dateTime={listing.createdAt}>{relativeAge(listing.createdAt, now)}</time>
        </p>
      </div>
    </article>
  )
}

/** Вертикальная карточка для ленты на главной: фото 4:3 сверху, тег, заголовок, цена, район. */
export function ListingTile({ listing, now }: { listing: ListingListItem; now?: Date }) {
  const price = listingPrice(listing.type, listing.price)
  return (
    <Link
      href={`/obyavleniya/${listing.id}`}
      className={cn('group flex h-full flex-col gap-2 rounded-lg bg-surface p-2', hoverCard)}
    >
      <div className="relative">
        <ListingPhoto
          listing={listing}
          sizes="(min-width: 1024px) 220px, 176px"
          className="aspect-[4/3] rounded-md"
        />
        <ListingTypeTag type={listing.type} className="absolute top-2 left-2" />
      </div>
      <span className="flex flex-1 flex-col gap-0.5 px-1 pb-1">
        <span className="line-clamp-2 text-body-sm leading-snug font-semibold text-ink">
          {listing.title}
        </span>
        {price ? (
          <span className="text-body-sm font-bold text-ink tabular-nums">{price}</span>
        ) : null}
        <span className="mt-auto flex flex-col pt-1 text-caption text-ink-muted">
          <span className="line-clamp-1">{listing.district}</span>
          <span>{relativeAge(listing.createdAt, now)}</span>
        </span>
      </span>
    </Link>
  )
}

/**
 * «Объявления» на главной: заголовок, «Все ›» и лента свежих объявлений. Пусто — блока нет.
 * В тихом режиме блок не рендерится вовсе (главная тихого режима его не подключает).
 */
export function ListingGallery({
  listings,
  className,
}: {
  listings: ListingListItem[]
  className?: string
}) {
  const id = useId()
  if (!listings.length) return null
  return (
    <section aria-labelledby={id} className={cn('min-w-0', className)}>
      <GalleryScroller
        label="Свежие объявления"
        header={
          <h2
            id={id}
            className="font-display text-title-sm font-semibold tracking-[-0.01em] text-ink"
          >
            Объявления
          </h2>
        }
        action={
          <Link
            href="/obyavleniya"
            className="-my-3 inline-flex min-h-tap items-center gap-0.5 text-body-sm font-medium text-accent hover:underline hover:underline-offset-4"
          >
            Все
            <ChevronRight aria-hidden="true" className="size-4" />
          </Link>
        }
      >
        {listings.map((l) => (
          <li
            key={l.id}
            className="w-[11rem] shrink-0 snap-start sm:w-[12rem] lg:w-[13rem] xl:w-[13.5rem]"
          >
            <ListingTile listing={l} />
          </li>
        ))}
      </GalleryScroller>
    </section>
  )
}
