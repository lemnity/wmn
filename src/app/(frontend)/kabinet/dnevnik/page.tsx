import { Plus } from 'lucide-react'

import { ScreenTitle } from '@/components/catalog/ScreenTitle'
import { DiaryFeed } from '@/components/diary/DiaryFeed'
import { DiaryTabs } from '@/components/diary/DiaryTabs'
import { DoctorQuestions } from '@/components/diary/DoctorQuestions'
import { ButtonLink } from '@/components/ui/Button'
import { Notice } from '@/components/ui/Notice'
import { formatDayLong, todayLocalDay } from '@/data/dates'
import { listDiaryEntries } from '@/data/diary'

import { markAskedAction } from '../actions'
import { requireHealthConsent } from '../guard'

export const metadata = { title: 'Дневник — Мама рядом' }

/**
 * Дневник (screens.md 3.12): лента по датам и неделям, вкладка «Вопросы врачу» — список к приёму.
 * Доступен и в тихом режиме: там он называется «Архив», недели скрыты.
 */
export default async function DiaryPage(props: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await props.searchParams
  const tab = sp.tab === 'doctor' ? 'doctor' : 'all'
  const { session, user } = await requireHealthConsent(tab === 'doctor' ? '/kabinet/dnevnik?tab=doctor' : '/kabinet/dnevnik')
  const today = todayLocalDay()
  const entries = await listDiaryEntries(user, { askDoctor: tab === 'doctor' })

  return (
    <div className="flex flex-col gap-5">
      <ScreenTitle
        title={session.quietMode ? 'Архив' : 'Дневник'}
        lead="Видите только вы. Текст хранится в зашифрованном виде."
      />
      <DiaryTabs current={tab} />

      {sp.sohraneno ? (
        <Notice tone="success" live>
          Запись сохранена.
        </Notice>
      ) : sp.udaleno ? (
        <Notice tone="info" live>
          Запись удалена.
        </Notice>
      ) : null}

      {tab === 'doctor' ? (
        <DoctorQuestions
          questions={entries.map((e) => ({ id: e.id, text: e.body, dateLabel: formatDayLong(e.date, today) }))}
          onAsked={markAskedAction}
        />
      ) : (
        <DiaryFeed entries={entries} quiet={session.quietMode} today={today} />
      )}

      <div className="sticky bottom-[calc(var(--spacing-tabbar)+env(safe-area-inset-bottom)+1rem)] z-20">
        <ButtonLink
          href="/kabinet/dnevnik/novaya"
          size="lg"
          fullWidth
          className="shadow-raised"
          icon={<Plus aria-hidden="true" className="size-5" strokeWidth={2} />}
        >
          Новая запись
        </ButtonLink>
      </div>
    </div>
  )
}
