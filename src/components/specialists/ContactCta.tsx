'use client'

import { MessageCircle } from 'lucide-react'
import { useEffect, useState } from 'react'

import { ButtonLink } from '../ui/Button'
import { cn } from '../ui/cn'

/**
 * Липкая «Связаться» на странице специалиста (только мобила): висит над нижней навигацией
 * и прячется, как только на экране блок контактов (#contacts) — чтобы не было двух
 * одинаковых кнопок рядом с пейволлом и чтобы не перекрывать текст ниже.
 * На ПК не показывается: контакты и так близко.
 */
export function ContactCta({ targetId = 'contacts' }: { targetId?: string }) {
  const [hidden, setHidden] = useState(false)

  useEffect(() => {
    const target = document.getElementById(targetId)
    if (!target || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(
      ([entry]) => {
        // Прячем, когда контакты видны или уже прокручены выше экрана.
        setHidden(Boolean(entry && (entry.isIntersecting || entry.boundingClientRect.top < 0)))
      },
      { rootMargin: '0px 0px -10% 0px' },
    )
    io.observe(target)
    return () => io.disconnect()
  }, [targetId])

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
        icon={<MessageCircle aria-hidden="true" strokeWidth={1.75} />}
        className="shadow-raised"
      >
        Связаться
      </ButtonLink>
    </div>
  )
}
