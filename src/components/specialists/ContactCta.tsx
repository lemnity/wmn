'use client'

import { CalendarCheck, MessageCircle } from 'lucide-react'
import { useEffect, useState } from 'react'

import { ButtonLink } from '../ui/Button'
import { cn } from '../ui/cn'

type Props = {
  /** Куда ведёт кнопка. */
  targetId?: string
  /**
   * contact — «Связаться» к контактам; booking — «Записаться» к онлайн-записи
   * (когда у специалиста есть окна: запись — главное действие карточки).
   */
  variant?: 'contact' | 'booking'
  /** Блоки, при видимости которых кнопка прячется. По умолчанию — только цель. */
  hideWhenVisible?: string[]
}

/**
 * Липкая кнопка на странице специалиста (только мобила): висит над нижней навигацией
 * и прячется, как только на экране блок, к которому она ведёт (или он уже выше экрана), —
 * чтобы не было двух одинаковых кнопок рядом и чтобы не перекрывать текст ниже.
 * На ПК не показывается: блоки и так близко.
 */
export function ContactCta({ targetId = 'contacts', variant = 'contact', hideWhenVisible }: Props) {
  const [hidden, setHidden] = useState(false)
  const watchKey = (hideWhenVisible ?? [targetId]).join(' ')

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return
    const targets = watchKey
      .split(' ')
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el))
    if (targets.length === 0) return
    const seen = new Map<Element, boolean>()
    const io = new IntersectionObserver(
      (entries) => {
        // Прячем, когда любой из блоков виден или уже прокручен выше экрана.
        for (const e of entries) seen.set(e.target, e.isIntersecting || e.boundingClientRect.top < 0)
        setHidden([...seen.values()].some(Boolean))
      },
      { rootMargin: '0px 0px -10% 0px' },
    )
    for (const t of targets) io.observe(t)
    return () => io.disconnect()
  }, [watchKey])

  const booking = variant === 'booking'

  return (
    <div
      className={cn(
        'fixed inset-x-4 bottom-[calc(var(--spacing-tabbar)+env(safe-area-inset-bottom)+1rem)] z-20 mx-auto max-w-[40rem] transition-[opacity,translate] duration-200 ease-calm lg:hidden',
        hidden && 'pointer-events-none translate-y-4 opacity-0',
      )}
      aria-hidden={hidden || undefined}
    >
      <ButtonLink
        href={`#${targetId}`}
        size="lg"
        fullWidth
        tabIndex={hidden ? -1 : undefined}
        icon={
          booking ? (
            <CalendarCheck aria-hidden="true" strokeWidth={1.75} />
          ) : (
            <MessageCircle aria-hidden="true" strokeWidth={1.75} />
          )
        }
        className="shadow-raised"
      >
        {booking ? 'Записаться' : 'Связаться'}
      </ButtonLink>
    </div>
  )
}
