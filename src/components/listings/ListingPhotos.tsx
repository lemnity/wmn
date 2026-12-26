import Image from 'next/image'

import type { ListingDetailView } from '@/data/listings'

import { ListingPhoto } from './ListingParts'

/**
 * Галерея карточки: фото 4:3 лентой со scroll-snap (листается пальцем, на ПК — колесом/тачпадом,
 * без JS). Номер «2 из 4» на каждом фото. Нет фото — заглушка с иконкой категории.
 */
export function ListingPhotos({ listing }: { listing: ListingDetailView }) {
  const photos = listing.photos
  if (!photos.length) {
    return (
      <ListingPhoto
        listing={listing}
        sizes="(min-width: 1024px) 560px, 100vw"
        className="aspect-[4/3] w-full rounded-xl"
      />
    )
  }
  return (
    <ul
      aria-label="Фото"
      className="flex snap-x snap-mandatory gap-2 overflow-x-auto overscroll-x-contain rounded-xl [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {photos.map((p, i) => (
        <li
          key={p.url}
          className="relative aspect-[4/3] w-full shrink-0 snap-center overflow-hidden rounded-xl bg-surface-sunken"
        >
          <Image
            src={p.url}
            alt={`Фото ${i + 1} из ${photos.length}: ${listing.title}`}
            fill
            sizes="(min-width: 1024px) 560px, 100vw"
            priority={i === 0}
            className="object-cover"
          />
          {photos.length > 1 ? (
            <span
              aria-hidden="true"
              className="absolute right-2 bottom-2 rounded-pill bg-surface/90 px-2.5 py-0.5 text-caption font-medium text-ink tabular-nums shadow-xs"
            >
              {i + 1} / {photos.length}
            </span>
          ) : null}
        </li>
      ))}
    </ul>
  )
}
