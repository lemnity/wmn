import { HeartHandshake, MessageCircle, NotebookPen, Phone } from 'lucide-react'

import type { SupportContactView } from '@/data/types'

import { telHref } from '../shell/phone'
import { UrgentButton } from '../shell/UrgentButton'
import { Curtain, HeroHeader } from '../ui/HeroHeader'
import { ListGroup, ListRow } from '../ui/ListGroup'

/**
 * Главная в тихом режиме (screens.md 3.20): «Мы рядом», поддержка, дневник-архив, ИИ-помощник.
 * Ни недель, ни цифр, ни роддомов, ни эмодзи, ни мероприятий (rules.md 1.6).
 */
export function QuietHome({
  psychologist,
  hotline,
}: {
  psychologist?: SupportContactView
  hotline?: SupportContactView
}) {
  return (
    <div className="flex flex-col">
      <HeroHeader>
        <div className="flex flex-col items-center gap-2 pt-6 text-center">
          <h1 className="text-title font-bold">Мы рядом</h1>
          <p className="max-w-[32ch] text-body-sm text-on-hero-muted">
            Если захотите поговорить, контакты поддержки здесь. Дневник по-прежнему видите только вы.
          </p>
        </div>
      </HeroHeader>

      <Curtain>
        <ListGroup aria-label="Поддержка">
          <ListRow
            href={psychologist?.phone ? telHref(psychologist.phone) : '/podderzhka?tema=psychology'}
            icon={<Phone strokeWidth={1.75} />}
            label="Поговорить с психологом"
            description={psychologist ? [psychologist.name, psychologist.hours].filter(Boolean).join(' · ') : undefined}
          />
          <ListRow
            href={hotline?.phone ? telHref(hotline.phone) : '/podderzhka?tema=crisis'}
            icon={<HeartHandshake strokeWidth={1.75} />}
            label="Телефон доверия"
            description={hotline ? [hotline.name, hotline.hours].filter(Boolean).join(' · ') : undefined}
          />
          <ListRow href="/podderzhka" icon={<HeartHandshake strokeWidth={1.75} />} label="Все контакты поддержки" />
        </ListGroup>

        <ListGroup aria-label="Моё">
          <ListRow href="/kabinet/dnevnik" icon={<NotebookPen strokeWidth={1.75} />} label="Дневник" description="Архив" />
          <ListRow href="/chat" icon={<MessageCircle strokeWidth={1.75} />} label="ИИ-помощник" />
        </ListGroup>

        <p className="px-4 text-caption text-ink-muted">Тихий режим можно выключить в профиле.</p>

        <UrgentButton size="block" />
      </Curtain>
    </div>
  )
}
