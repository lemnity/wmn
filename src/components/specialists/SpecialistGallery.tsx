import { ChevronRight } from 'lucide-react'
import Link from 'next/link'
import { useId } from 'react'

import type { SpecialistListItem } from '@/data/specialists'

import { cn } from '../ui/cn'
import { GalleryScroller } from './GalleryScroller'
import { SpecialistCard } from './SpecialistCard'

/**
 * «Помогающие специалисты» на главной: заголовок, «Все ›» и лента фото-карточек.
 * Набор и порядок выбирает сервер (listRandomSpecialists) — на каждый запрос свой.
 * Пустой список — блока нет.
 */
export function SpecialistGallery({
  specialists,
  title = 'Помогающие специалисты',
  href = '/specialisty',
  className,
}: {
  specialists: SpecialistListItem[]
  title?: string
  href?: string
  className?: string
}) {
  const id = useId()
  if (!specialists.length) return null
  return (
    <section aria-labelledby={id} className={cn('min-w-0', className)}>
      <GalleryScroller
        label="Специалисты"
        header={
          <h2
            id={id}
            className="font-display text-title-sm font-semibold tracking-[-0.01em] text-ink"
          >
            {title}
          </h2>
        }
        action={
          <Link
            href={href}
            className="-my-3 inline-flex min-h-tap items-center gap-0.5 text-body-sm font-medium text-accent hover:underline hover:underline-offset-4"
          >
            Все
            <ChevronRight aria-hidden="true" className="size-4" />
          </Link>
        }
      >
        {specialists.map((s) => (
          <li
            key={s.id}
            className="w-[9.5rem] shrink-0 snap-start sm:w-[10.5rem] lg:w-[12rem] xl:w-[12.5rem]"
          >
            <SpecialistCard specialist={s} sizes="(min-width: 1024px) 200px, 168px" />
          </li>
        ))}
      </GalleryScroller>
    </section>
  )
}
