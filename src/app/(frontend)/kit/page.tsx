import type { Metadata } from 'next'
import type { ReactNode } from 'react'

import { Kicker } from '@/components/editorial/Kicker'
import { KitShowcase } from '@/components/kit/KitShowcase'
import {
  mockMaternities,
  mockMemberSession,
  mockPastDueSession,
  mockPostpartumSession,
} from '@/components/mock'
import { MaternityDetail } from '@/components/screens/MaternityDetail'
import { TodayScreen } from '@/components/screens/TodayScreen'

export const metadata: Metadata = {
  title: 'UI-кит — Скоро встреча',
  robots: { index: false, follow: false },
}

function ScreenPreview({ id, title, note, children }: { id: string; title: string; note: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-4 border-t-2 border-ink/60 pt-6">
      <div>
        <Kicker>Экран</Kicker>
        <h2 id={id} className="font-display text-title font-semibold">
          {title}
        </h2>
        <p className="text-caption text-ink-muted">{note}</p>
      </div>
      <div className="-mx-gutter bg-canvas px-gutter pb-8">{children}</div>
    </section>
  )
}

export default function KitPage() {
  return (
    <div className="flex flex-col gap-16">
      <KitShowcase />
      <ScreenPreview id="scr-today" title="«Сегодня», жду малыша" note="mockMemberSession · неделя 25">
        <TodayScreen session={mockMemberSession} />
      </ScreenPreview>
      <ScreenPreview id="scr-today-pp" title="«Сегодня», после родов" note="mockPostpartumSession · 12-я неделя">
        <TodayScreen session={mockPostpartumSession} />
      </ScreenPreview>
      <ScreenPreview id="scr-today-due" title="«Сегодня», срок прошёл ПДР" note="mockPastDueSession · бережный вопрос">
        <TodayScreen session={mockPastDueSession} />
      </ScreenPreview>
      <ScreenPreview id="scr-maternity" title="Карточка роддома" note="mockMaternities[0]">
        <MaternityDetail maternity={mockMaternities[0]} />
      </ScreenPreview>
    </div>
  )
}
