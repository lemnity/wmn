import type { Metadata } from 'next'
import type { ReactNode } from 'react'

import { KitShowcase } from '@/components/kit/KitShowcase'
import {
  mockMaternities,
  mockMemberSession,
  mockPastDueSession,
  mockPostpartumSession,
} from '@/components/mock'
import { MaternityDetail } from '@/components/screens/MaternityDetail'
import { ProfileScreen } from '@/components/screens/ProfileScreen'
import { TodayScreen } from '@/components/screens/TodayScreen'

export const metadata: Metadata = {
  title: 'UI-кит — Скоро встреча',
  robots: { index: false, follow: false },
}

function ScreenPreview({ id, title, note, children }: { id: string; title: string; note: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-4 pt-6">
      <div className="px-1">
        <p className="text-caption font-medium text-ink-muted">Экран · {note}</p>
        <h2 id={id} className="text-title font-bold">
          {title}
        </h2>
      </div>
      {/* pt-4 компенсирует -mt-4 у HeroHeader внутри превью */}
      <div className="-mx-gutter overflow-hidden border-y border-line bg-canvas px-gutter pt-4 pb-8">{children}</div>
    </section>
  )
}

export default function KitPage() {
  return (
    <div className="flex flex-col gap-12">
      <KitShowcase />
      <ScreenPreview id="scr-profile" title="Профиль" note="по референсу заказчика">
        <ProfileScreen session={mockMemberSession} />
      </ScreenPreview>
      <ScreenPreview id="scr-today" title="«Сегодня», жду малыша" note="mockMemberSession">
        <TodayScreen session={mockMemberSession} />
      </ScreenPreview>
      <ScreenPreview id="scr-today-pp" title="«Сегодня», после родов" note="mockPostpartumSession">
        <TodayScreen session={mockPostpartumSession} />
      </ScreenPreview>
      <ScreenPreview id="scr-today-due" title="«Сегодня», срок прошёл ПДР" note="mockPastDueSession">
        <TodayScreen session={mockPastDueSession} />
      </ScreenPreview>
      <ScreenPreview id="scr-maternity" title="Карточка роддома" note="мок, на ките">
        <MaternityDetail maternity={mockMaternities[0]} />
      </ScreenPreview>
    </div>
  )
}
