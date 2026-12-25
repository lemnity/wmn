import { MessageCircle } from 'lucide-react'

import { ButtonLink } from '../ui/Button'

/**
 * Полоса «Чат кормящих мам» — первый блок «Сегодня» после родов (screens.md 4.2).
 * Ссылка из NEXT_PUBLIC_BREASTFEEDING_CHAT_URL; без неё блок не рендерится вовсе.
 */
export function BreastfeedingChat({ url }: { url: string }) {
  return (
    <section aria-labelledby="bf-chat-title" className="flex flex-col gap-3 rounded-md bg-secondary-soft p-4 text-ink">
      <p className="text-caption font-medium text-secondary">Рядом</p>
      <div className="flex items-start gap-3">
        <MessageCircle aria-hidden="true" className="mt-0.5 size-6 shrink-0 text-secondary" strokeWidth={1.75} />
        <div className="flex flex-col gap-1">
          <h2 id="bf-chat-title" className="text-body font-semibold">
            Чат поддержки по грудному вскармливанию
          </h2>
          <p className="text-body-sm text-ink-muted">Если вы кормите грудью и что-то не получается, здесь подскажут.</p>
        </div>
      </div>
      <ButtonLink href={url} variant="secondary" fullWidth target="_blank" rel="noopener noreferrer">
        Открыть чат
      </ButtonLink>
    </section>
  )
}
