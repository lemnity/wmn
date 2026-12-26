import type { Metadata } from 'next'

import { UrgentPanel } from './UrgentPanel'

export const metadata: Metadata = {
  title: 'Срочно — Мама рядом',
  description: 'Скорая 103, единый номер 112 и телефон вашего роддома. Работает без интернета.',
}

// Страница предкэшируется service worker'ом (public/sw.js) и должна открываться без сети:
// никаких запросов к Payload и данных запроса, только статический HTML.
export const dynamic = 'force-static'

export default function SrochnoPage() {
  return (
    <section aria-labelledby="srochno-title" className="flex flex-col gap-4 lg:max-w-[32rem]">
      <header className="flex flex-col gap-2">
        <h1 id="srochno-title" className="font-display text-title font-semibold tracking-[-0.02em] text-ink lg:text-display-lg">
          Срочно
        </h1>
        <p className="text-body text-ink-muted">
          Сильная боль, кровь, подтекают воды или вам очень плохо: звоните сейчас. Ждать приёма не
          нужно.
        </p>
      </header>
      <UrgentPanel />
    </section>
  )
}
