'use client'

import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'

import { cn } from '../ui/cn'

/**
 * Горизонтальная лента со scroll-snap. На телефоне листается пальцем, следующая карточка выглядывает
 * у края (лента выходит в поля экрана: -mx-gutter). На ПК (lg+) — круглые кнопки-стрелки,
 * неактивные у краёв. На ПК лента живёт в BentoPanel (p-6) и тоже выходит в её поля (-mx-6):
 * карточки обрезаются рамкой панели, а не посреди отступа. У карточки внутренний p-2 (рамка при наведении),
 * поэтому на ПК поля ленты 16px, а снизу pb-1 под рамку и -mb-3: фото и текст встают ровно по отступу панели 24px.
 * Порядок карточек приходит с сервера — клиент ничего не перемешивает.
 */
export function GalleryScroller({
  label,
  header,
  action,
  children,
  className,
}: {
  label: string
  /** Заголовок слева (h2 с id). */
  header: ReactNode
  /** Ссылка справа: «Все ›». */
  action?: ReactNode
  children: ReactNode
  className?: string
}) {
  const ref = useRef<HTMLUListElement>(null)
  const [edges, setEdges] = useState({ start: true, end: false })

  const update = useCallback(() => {
    const el = ref.current
    if (!el) return
    setEdges({
      start: el.scrollLeft <= 4,
      end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4,
    })
  }, [])

  useEffect(() => {
    update()
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [update])

  const scroll = (dir: 1 | -1) => {
    const el = ref.current
    if (!el) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    el.scrollBy({ left: dir * el.clientWidth * 0.85, behavior: reduce ? 'auto' : 'smooth' })
  }

  const arrow =
    'inline-flex size-11 items-center justify-center rounded-pill bg-surface text-ink transition-colors duration-200 ease-calm hover:bg-accent-soft hover:text-accent disabled:cursor-default disabled:opacity-40 disabled:hover:bg-surface disabled:hover:text-ink'

  const showArrows = !(edges.start && edges.end)

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <div className="flex items-center justify-between gap-3">
        {header}
        <div className="flex items-center gap-3">
          {action}
          {showArrows ? (
            <div className="hidden gap-2 lg:-my-2 lg:flex">
              <button
                type="button"
                onClick={() => scroll(-1)}
                disabled={edges.start}
                aria-label="Прокрутить назад"
                className={arrow}
              >
                <ChevronLeft aria-hidden="true" className="size-5" strokeWidth={1.75} />
              </button>
              <button
                type="button"
                onClick={() => scroll(1)}
                disabled={edges.end}
                aria-label="Прокрутить вперёд"
                className={arrow}
              >
                <ChevronRight aria-hidden="true" className="size-5" strokeWidth={1.75} />
              </button>
            </div>
          ) : null}
        </div>
      </div>
      <ul
        ref={ref}
        onScroll={update}
        aria-label={label}
        className="-mx-gutter flex snap-x snap-mandatory scroll-px-gutter gap-3 overflow-x-auto overscroll-x-contain px-gutter pt-1 pb-3 [scrollbar-width:none] lg:-mx-6 lg:-mb-3 lg:scroll-px-4 lg:gap-2 lg:px-4 lg:pb-1 [&::-webkit-scrollbar]:hidden"
      >
        {children}
      </ul>
    </div>
  )
}
