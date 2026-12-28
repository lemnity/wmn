import Image from 'next/image'
import Link from 'next/link'

import type { SpecialistListItem } from '@/data/specialists'
import { initials, toneIndex } from '@/lib/specialists/gallery'
import { primarySpecialization, specializationLabel } from '@/lib/specialists/specializations'

import { cn } from '../ui/cn'
import { SpecIcon } from './specIcons'

/**
 * Тона заглушки без фото — пастели art-direction (hero, accent-soft, secondary-soft) и бежевый sunken.
 * Цвет выбирается по id (toneIndex), а не случайно: на каждом рендере тот же.
 */
const PLACEHOLDER_TONES = [
  'bg-hero text-on-hero',
  'bg-accent-soft text-accent',
  'bg-secondary-soft text-secondary',
  'bg-surface-sunken text-on-hero-muted',
] as const

/**
 * Фото специалиста или заглушка: монограмма крупно и иконка направления в углу. Людей и младенцев
 * не рисуем (art-direction 5). Обёртка задаёт размер и скругление, внутри — заполнение.
 */
export function SpecialistPhoto({
  specialist,
  preferredSpec,
  sizes,
  priority,
  size = 'card',
  className,
}: {
  specialist: Pick<SpecialistListItem, 'id' | 'name' | 'photoUrl' | 'specializations'>
  preferredSpec?: string
  /** `sizes` для next/image. */
  sizes: string
  priority?: boolean
  /** card — в карточке галереи, hero — в шапке списка, portrait — крупный портрет на странице специалиста. */
  size?: 'card' | 'hero' | 'portrait'
  className?: string
}) {
  const primary = primarySpecialization(specialist.specializations, preferredSpec)
  const tone = PLACEHOLDER_TONES[toneIndex(specialist.id, PLACEHOLDER_TONES.length)]
  return (
    <div
      className={cn(
        'relative overflow-hidden',
        specialist.photoUrl ? 'bg-surface-sunken' : tone,
        className,
      )}
    >
      {specialist.photoUrl ? (
        <Image
          src={specialist.photoUrl}
          alt=""
          fill
          sizes={sizes}
          priority={priority}
          className="object-cover"
        />
      ) : (
        <div aria-hidden="true" className="absolute inset-0 flex items-center justify-center">
          {/* Мягкий круг-«ореол» за монограммой — чтобы заглушка не была плоской плашкой. */}
          <span className="absolute -right-[18%] -bottom-[22%] size-[70%] rounded-pill bg-surface/35" />
          <span className="absolute -top-[14%] -left-[16%] size-[45%] rounded-pill bg-surface/25" />
          <span
            className={cn(
              'relative font-display font-semibold tracking-[-0.02em] select-none',
              size === 'portrait'
                ? 'text-[3rem] leading-none min-[390px]:text-[3.5rem] sm:text-[4.5rem]'
                : size === 'hero'
                  ? 'text-[2.75rem] leading-none'
                  : 'text-[2.5rem] leading-none',
            )}
          >
            {initials(specialist.name)}
          </span>
          <span
            className={cn(
              'absolute inline-flex items-center justify-center rounded-pill bg-surface/80 text-current',
              size === 'hero'
                ? 'right-1.5 bottom-1.5 size-7 [&_svg]:size-4'
                : 'right-2.5 bottom-2.5 size-8 [&_svg]:size-4',
            )}
          >
            <SpecIcon value={primary} strokeWidth={1.75} />
          </span>
        </div>
      )}
    </div>
  )
}

/**
 * Фото-карточка специалиста: «молоко» без тени, сверху фото 1:1
 * со скруглением 12px, под ним имя акцентом (до 2 строк), направление и цена мелко.
 * Платное размещение — бейдж «Реклама» на фото (38-ФЗ, rules.md 7.2): белый с тёмным текстом, не красный.
 * Вся карточка — одна ссылка на /specialisty/[slug].
 */
export function SpecialistCard({
  specialist,
  preferredSpec,
  sizes = '(min-width: 1280px) 220px, (min-width: 1024px) 200px, 45vw',
  className,
}: {
  specialist: SpecialistListItem
  preferredSpec?: string
  sizes?: string
  className?: string
}) {
  const primary = primarySpecialization(specialist.specializations, preferredSpec)
  const specs = (
    primary
      ? [primary, ...specialist.specializations.filter((s) => s !== primary)]
      : specialist.specializations
  )
    .map(specializationLabel)
    .join(', ')
  return (
    <Link
      href={`/specialisty/${specialist.slug}`}
      className={cn(
        'group flex h-full flex-col gap-2.5 rounded-lg bg-surface p-2 ring-1 ring-transparent',
        'transition-shadow duration-200 ease-calm hover:ring-line-strong',
        className,
      )}
    >
      <div className="relative">
        <SpecialistPhoto
          specialist={specialist}
          preferredSpec={preferredSpec}
          sizes={sizes}
          className="aspect-square rounded-md"
        />
        {specialist.isSponsored ? (
          <span className="absolute top-2 left-2 inline-flex items-center rounded-xs bg-surface px-2 py-0.5 text-caption font-semibold text-ink">
            Реклама
          </span>
        ) : null}
      </div>
      <span className="flex flex-1 flex-col gap-0.5 px-1 pb-1">
        <span className="line-clamp-2 text-body-sm leading-snug font-semibold text-ink group-hover:text-accent">
          {specialist.name}
        </span>
        <span className="line-clamp-1 text-caption text-ink-muted">{specs}</span>
        {specialist.priceFrom ? (
          <span className="mt-auto line-clamp-1 pt-1 text-caption font-medium text-ink tabular-nums">
            {specialist.priceFrom}
          </span>
        ) : null}
      </span>
    </Link>
  )
}
