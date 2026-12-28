import Image from 'next/image'

import type { ListingListItem } from '@/data/listings'
import { toneIndex } from '@/lib/specialists/gallery'
import { listingTypeLabel, type ListingType } from '@/lib/listings/options'

import { Badge, type BadgeTone } from '../ui/Badge'
import { cn } from '../ui/cn'
import { LISTING_CATEGORY_ICONS, LISTING_TYPE_ICONS } from './listingIcons'

/** Пастели заглушки (как у специалистов): тон по id, а не случайно — на каждом рендере тот же. */
const PLACEHOLDER_TONES = [
  'bg-accent-soft text-accent',
  'bg-secondary-soft text-secondary',
  'bg-hero text-on-hero',
  'bg-surface-sunken text-on-hero-muted',
] as const

/**
 * Фото 4:3 или мягкая заглушка с иконкой категории — без людей и младенцев (art-direction 5).
 * Обёртка задаёт размер и скругление, внутри — заполнение.
 */
export function ListingPhoto({
  listing,
  sizes,
  priority,
  className,
}: {
  listing: Pick<ListingListItem, 'id' | 'category' | 'photo'>
  sizes: string
  priority?: boolean
  className?: string
}) {
  const Icon = LISTING_CATEGORY_ICONS[listing.category]
  const tone = PLACEHOLDER_TONES[toneIndex(listing.id, PLACEHOLDER_TONES.length)]
  return (
    <div
      className={cn(
        'relative overflow-hidden',
        listing.photo ? 'bg-surface-sunken' : tone,
        className,
      )}
    >
      {listing.photo ? (
        <Image
          src={listing.photo.url}
          alt=""
          fill
          sizes={sizes}
          priority={priority}
          className="object-cover"
        />
      ) : (
        <div aria-hidden="true" className="absolute inset-0 flex items-center justify-center">
          <span className="absolute -right-[14%] -bottom-[24%] size-[62%] rounded-pill bg-surface/35" />
          <span className="absolute -top-[18%] -left-[10%] size-[42%] rounded-pill bg-surface/25" />
          <Icon
            className="relative size-[34%] max-h-12 max-w-12 min-h-6 min-w-6"
            strokeWidth={1.5}
          />
        </div>
      )}
    </div>
  )
}

const TYPE_TONES: Record<ListingType, BadgeTone> = {
  give: 'success',
  need: 'secondary',
  swap: 'accent',
  sell: 'neutral',
}

/** Тег типа: иконка + подпись, цвет — не единственный признак. Красного нет. */
export function ListingTypeTag({ type, className }: { type: ListingType; className?: string }) {
  const Icon = LISTING_TYPE_ICONS[type]
  return (
    <Badge tone={TYPE_TONES[type]} icon={<Icon strokeWidth={2} />} className={className}>
      {listingTypeLabel(type)}
    </Badge>
  )
}
