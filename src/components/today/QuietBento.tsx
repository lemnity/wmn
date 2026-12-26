import { HeartHandshake, MessageCircle, NotebookPen, Phone } from 'lucide-react'
import Link from 'next/link'

import type { SupportContactView } from '@/data/types'

import { telHref } from '../shell/phone'
import { BentoCard, BentoGrid } from '../ui/Bento'
import type { QuietHomeProps } from './QuietHome'

/** «Центр …, 9:00–21:00 · +7 …»: на ПК номер виден текстом — позвонить может быть не с чего. */
function contactLine(c: SupportContactView | undefined, fallback: string): string {
  if (!c?.phone) return 'Контакты на странице поддержки'
  return [c.name, c.hours, c.phone].filter(Boolean).join(' · ') || fallback
}

/**
 * Тихий режим на ПК (home.md 9.4): без тёмной карточки, без недель и чисел, без знака логотипа и картинок.
 * Порядок — 1 / 2 / 3+4 / 5: без дыр в 2 и 4 колонки.
 */
export function QuietBento({ psychologist, hotline }: QuietHomeProps) {
  return (
    <div data-wide className="flex flex-col gap-8">
      <header className="flex flex-col gap-2 px-1">
        <h1 className="text-[2.25rem] leading-tight font-bold tracking-[-0.02em] text-ink">
          Мы рядом
        </h1>
        <p className="max-w-[52ch] text-body text-ink-muted">
          Если захотите поговорить, контакты здесь. Дневник видите только вы.
        </p>
      </header>

      <BentoGrid>
        <BentoCard
          href={psychologist?.phone ? telHref(psychologist.phone) : '/podderzhka?tema=psychology'}
          size="wide"
          icon={<Phone strokeWidth={1.75} />}
          title="Поговорить с психологом"
          subtitle={contactLine(psychologist, 'Психологическая помощь')}
        />
        <BentoCard
          href={hotline?.phone ? telHref(hotline.phone) : '/podderzhka?tema=crisis'}
          size="wide"
          icon={<HeartHandshake strokeWidth={1.75} />}
          title="Телефон доверия"
          subtitle={contactLine(hotline, 'Бесплатно, круглосуточно')}
        />
        <BentoCard
          href="/kabinet/dnevnik"
          icon={<NotebookPen strokeWidth={1.75} />}
          title="Дневник"
          subtitle="Архив"
        />
        <BentoCard href="/chat" icon={<MessageCircle strokeWidth={1.75} />} title="ИИ‑помощник" />
        <BentoCard
          href="/podderzhka"
          size="wide"
          tone="lavender"
          icon={<HeartHandshake strokeWidth={1.75} />}
          title="Все контакты поддержки"
          subtitle="Психологи, НКО, телефоны доверия"
        />
      </BentoGrid>

      <p className="px-1 text-caption text-ink-muted">
        Тихий режим можно выключить в{' '}
        <Link href="/kabinet" className="underline underline-offset-4 hover:no-underline">
          профиле
        </Link>
        .
      </p>
    </div>
  )
}
