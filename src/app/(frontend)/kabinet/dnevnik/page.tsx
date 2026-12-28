import { Plus } from 'lucide-react'

import { ScreenTitle } from '@/components/catalog/ScreenTitle'
import { DiaryCalendar } from '@/components/diary/DiaryCalendar'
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
  const quiet = session.quietMode
  const doctorCount = entries.filter((e) => e.askDoctor).length

  // Календарь месяца: только во вкладке «Записи» и не в тихом режиме (там нет графиков)
  const showCalendar = tab === 'all' && !quiet && entries.length > 0
  const thisMonth = today.slice(0, 7)
  const minMonth = entries.length ? entries[entries.length - 1].date.slice(0, 7) : thisMonth
  const askedMonth = typeof sp.m === 'string' && /^\d{4}-\d{2}$/.test(sp.m) ? sp.m : null
  const month = askedMonth && askedMonth >= minMonth && askedMonth <= thisMonth ? askedMonth : thisMonth
  const counts = new Map<string, number>()
  for (const e of entries) counts.set(e.date, (counts.get(e.date) ?? 0) + 1)

  return (
    <div className="flex flex-col gap-5">
      <ScreenTitle
        back={{ href: '/kabinet', label: 'Профиль' }}
        title={quiet ? 'Архив' : 'Дневник'}
        lead="Видите только вы. Текст хранится в зашифрованном виде."
      />
      <DiaryTabs current={tab} doctorCount={tab === 'all' ? doctorCount : undefined} />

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
        <div className="flex flex-col gap-6">
          {showCalendar ? (
            <div>
              <DiaryCalendar
                month={month}
                today={today}
                counts={counts}
                minMonth={minMonth}
                hrefFor={(m) => (m === thisMonth ? '/kabinet/dnevnik' : `/kabinet/dnevnik?m=${m}`)}
              />
            </div>
          ) : null}
          <div>
            <DiaryFeed entries={entries} quiet={quiet} today={today} />
          </div>
        </div>
      )}

      <div className="sticky bottom-[calc(var(--spacing-tabbar)+env(safe-area-inset-bottom)+1rem)] z-20 lg:bottom-6 lg:self-end">
        <ButtonLink
          href="/kabinet/dnevnik/novaya"
          size="lg"
          fullWidth
          className="shadow-raised lg:w-auto"
          icon={<Plus aria-hidden="true" className="size-5" strokeWidth={2} />}
        >
          Новая запись
        </ButtonLink>
      </div>
    </div>
  )
}
